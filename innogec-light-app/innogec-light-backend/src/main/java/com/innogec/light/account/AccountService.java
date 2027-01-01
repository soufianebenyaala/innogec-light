package com.innogec.light.account;

import java.util.Optional;
import java.util.UUID;

import com.innogec.light.config.BusinessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AccountService {

	private final AccountRepository accounts;
	private final PasswordEncoder passwords;
	private final LoginThrottle throttle;

	/** Comparé quand le compte n'existe pas, pour que la réponse prenne le même temps. */
	private final String unusedHash;

	AccountService(AccountRepository accounts, PasswordEncoder passwords, LoginThrottle throttle) {
		this.accounts = accounts;
		this.passwords = passwords;
		this.throttle = throttle;
		this.unusedHash = passwords.encode(UUID.randomUUID().toString());
	}

	/** address : adresse IP du visiteur. */
	@Transactional(readOnly = true)
	public Account authenticate(String email, String password, String address) {
		if (throttle.isBlocked(email, address)) {
			throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, "Trop de tentatives. Réessayez dans quelques minutes.");
		}
		Optional<Account> account = accounts.findByEmail(Account.normalize(email));
		String expected = account.map(Account::getPasswordHash).orElse(unusedHash);
		if (!passwords.matches(password, expected)) {
			throttle.recordFailure(email, address);
			throw new BusinessException(HttpStatus.UNAUTHORIZED, "E-mail ou mot de passe incorrect.");
		}
		throttle.reset(email, address);
		return account.orElseThrow();
	}

	/**
	 * Compte correspondant à une identité Google, créé au besoin.
	 * Un compte client existant n'est pas relié, même confirmé : une autre personne a pu le créer et en garder le
	 * mot de passe. « Mot de passe oublié » permet au propriétaire de l'adresse de le reprendre. Un compte d'administration vient
	 * de la configuration du serveur, il est donc relié si Google fait autorité sur l'adresse.
	 */
	public Account forGoogle(GoogleIdentity identity) {
		return accounts.findByGoogleId(identity.id()).orElseGet(() -> {
			if (!identity.isEmailVerified()) {
				throw BusinessException.conflict("Google n’a pas vérifié cette adresse e-mail.");
			}
			Account account = accounts.findByEmail(Account.normalize(identity.email())).orElse(null);
			if (account == null) {
				account = accounts.save(new Account(Role.CUSTOMER, identity.email(), null, new Profile(identity.name(), "", identity.email(), "", "", "")));
				account.markEmailVerified();
			} else if (account.getRole() != Role.ADMIN || !identity.isEmailManagedByGoogle()) {
				throw BusinessException.conflict("Un compte existe déjà avec cet e-mail. Connectez-vous avec votre mot de passe.");
			}
			account.setGoogleId(identity.id());
			return account;
		});
	}

	@Transactional(readOnly = true)
	public Account get(UUID id) {
		return accounts.findById(id).orElseThrow(() -> BusinessException.notFound("Ce compte n’existe plus."));
	}

	/** Compte créé par l'application elle-même, dont l'adresse est connue. */
	public Account create(Role role, String email, String password, Profile profile) {
		return create(role, email, password, profile, true);
	}

	Account create(Role role, String email, String password, Profile profile, boolean isVerified) {
		Account account = new Account(role, email, passwords.encode(password), profile);
		if (isVerified) {
			account.markEmailVerified();
		}
		try {
			return accounts.saveAndFlush(account);
		} catch (DataIntegrityViolationException exception) {
			throw BusinessException.conflict("Un compte existe déjà avec cet e-mail. Connectez-vous pour continuer.");
		}
	}

	public void saveProfile(UUID id, Profile profile) {
		get(id).setProfile(profile);
	}
}
