package com.innogec.light.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/** Jetons aléatoires remis à une personne. La base n'en garde que l'empreinte. */
final class SecretToken {

	private static final int LENGTH = 32;
	private static final SecureRandom RANDOM = new SecureRandom();

	private SecretToken() {
	}

	static byte[] randomBytes() {
		byte[] bytes = new byte[LENGTH];
		RANDOM.nextBytes(bytes);
		return bytes;
	}

	static String create() {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes());
	}

	/** Le jeton est long et aléatoire : une empreinte simple suffit, sans le sel nécessaire à un mot de passe. */
	static String hash(String token) {
		try {
			return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException(exception);
		}
	}
}
