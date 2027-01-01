package com.innogec.light.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import javax.crypto.spec.SecretKeySpec;

import com.innogec.light.config.InnogecProperties;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Jeton d'accès : signé, court, vérifié sans lire la base.
 * Jeton de renouvellement : aléatoire, remplacé à chaque usage. S'il est présenté une seconde fois, il a
 * probablement été volé, et toute la connexion est annulée.
 */
@Service
@Transactional
public class TokenService {

	private static final int MIN_KEY_LENGTH = 32;
	private static final String ROLE = "role";

	record Tokens(String access, String refresh) {
	}

	private final RefreshTokenRepository refreshTokens;
	private final InnogecProperties.Login settings;
	private final JwtEncoder encoder;
	private final JwtDecoder decoder;
	private final SecureRandom random = new SecureRandom();

	TokenService(RefreshTokenRepository refreshTokens, InnogecProperties properties) {
		this.refreshTokens = refreshTokens;
		this.settings = properties.login();
		SecretKeySpec key = new SecretKeySpec(signingKey(), "HmacSHA256");
		this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
		this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
	}

	Tokens open(Account account) {
		refreshTokens.deleteExpired(account.getId(), Instant.now());
		return issue(account, UUID.randomUUID());
	}

	/** Vide si la connexion est terminée. Ne lève pas d'erreur, qui annulerait la suppression des jetons volés. */
	Optional<Tokens> refresh(String refreshToken) {
		Instant now = Instant.now();
		RefreshToken token = refreshTokens.lockByHash(hash(refreshToken)).orElse(null);
		if (token == null) {
			return Optional.empty();
		}
		if (token.isExpired(now) || token.isReplayed(now)) {
			refreshTokens.deleteFamily(token.getFamily());
			return Optional.empty();
		}
		token.markUsed(now);
		return Optional.of(issue(token.getAccount(), token.getFamily()));
	}

	void close(String refreshToken) {
		refreshTokens.lockByHash(hash(refreshToken)).ifPresent(token -> refreshTokens.deleteFamily(token.getFamily()));
	}

	@Transactional(propagation = Propagation.SUPPORTS)
	public Optional<AccountPrincipal> read(String accessToken) {
		try {
			Jwt jwt = decoder.decode(accessToken);
			return Optional.of(new AccountPrincipal(UUID.fromString(jwt.getSubject()), Role.valueOf(jwt.getClaimAsString(ROLE))));
		} catch (JwtException exception) {
			return Optional.empty();
		}
	}

	private Tokens issue(Account account, UUID family) {
		Instant now = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
			.subject(account.getId().toString())
			.claim(ROLE, account.getRole().name())
			.issuedAt(now)
			.expiresAt(now.plus(settings.accessTokenLifetime()))
			.build();
		String access = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
		String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes());
		refreshTokens.save(new RefreshToken(hash(refresh), family, account, now.plus(settings.refreshTokenLifetime())));
		return new Tokens(access, refresh);
	}

	private byte[] signingKey() {
		if (!StringUtils.hasText(settings.signingKey())) {
			return randomBytes();
		}
		byte[] key = settings.signingKey().getBytes(StandardCharsets.UTF_8);
		if (key.length < MIN_KEY_LENGTH) {
			throw new IllegalStateException("INNOGEC_SIGNING_KEY doit contenir au moins 32 caractères.");
		}
		return key;
	}

	private byte[] randomBytes() {
		byte[] bytes = new byte[MIN_KEY_LENGTH];
		random.nextBytes(bytes);
		return bytes;
	}

	/** Le jeton est long et aléatoire : une empreinte simple suffit, sans le sel nécessaire à un mot de passe. */
	private static String hash(String token) {
		try {
			return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException(exception);
		}
	}
}
