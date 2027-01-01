package com.innogec.light.account;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import com.innogec.light.account.EmailLink.Purpose;
import com.innogec.light.config.BusinessException;
import com.innogec.light.mail.MailMessage;
import com.innogec.light.mail.Mailer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Inscription avec confirmation de l'e-mail, et mot de passe oublié. */
@Service
@Transactional
class AccountEmailService {

	private static final int MAX_LINKS = 3;
	private static final Duration WINDOW = Duration.ofMinutes(15);
	static final int ADMIN_PASSWORD_LENGTH = 12;

	private final AccountService service;
	private final AccountRepository accounts;
	private final EmailLinkRepository links;
	private final RefreshTokenRepository refreshTokens;
	private final PasswordEncoder passwords;
	private final LoginThrottle throttle;
	private final Mailer mailer;
	private final ApplicationEventPublisher events;

	AccountEmailService(AccountService service, AccountRepository accounts, EmailLinkRepository links, RefreshTokenRepository refreshTokens,
			PasswordEncoder passwords, LoginThrottle throttle, Mailer mailer, ApplicationEventPublisher events) {
		this.service = service;
		this.accounts = accounts;
		this.links = links;
		this.refreshTokens = refreshTokens;
		this.passwords = passwords;
		this.throttle = throttle;
		this.mailer = mailer;
		this.events = events;
	}

	/** Sans serveur d'e-mails, aucune confirmation n'est possible : le compte est accepté tel quel. */
	Account register(String email, String password, Profile profile) {
		Account account = service.create(Role.CUSTOMER, email, password, profile, !mailer.isConfigured());
		if (!account.isEmailVerified()) {
			sendVerification(account);
		}
		return account;
	}

	void resendVerification(UUID accountId) {
		Account account = service.get(accountId);
		if (account.isEmailVerified()) {
			return;
		}
		if (hasTooManyLinks(account, Purpose.VERIFY_EMAIL)) {
			throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, "Plusieurs e-mails viennent d’être envoyés. Vérifiez vos courriers indésirables, puis réessayez dans 15 minutes.");
		}
		sendVerification(account);
	}

	void verify(String token) {
		markVerified(use(token, Purpose.VERIFY_EMAIL));
	}

	/** Ne dit jamais si le compte existe, ni si un e-mail est parti. */
	void requestReset(String email) {
		accounts.findByEmail(Account.normalize(email)).filter(account -> !hasTooManyLinks(account, Purpose.RESET_PASSWORD)).ifPresent(account -> events.publishEvent(
				new MailMessage(account.getEmail(), "Choisissez un nouveau mot de passe", "Choisissez un nouveau mot de passe",
						"Vous avez demandé à changer le mot de passe de votre compte Innogec Light. Ce lien est valable 1 heure et ne sert qu’une fois.\n\n"
								+ "Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.",
						"Choisir un mot de passe", "/nouveau-mot-de-passe#" + createLink(account, Purpose.RESET_PASSWORD))));
	}

	/**
	 * Le lien a été reçu par e-mail : l'adresse est donc aussi confirmée. Toutes les connexions sont terminées,
	 * un jeton d'accès déjà remis reste valable 15 minutes au plus.
	 */
	void resetPassword(String token, String password, String address) {
		Account account = use(token, Purpose.RESET_PASSWORD);
		if (account.getRole() == Role.ADMIN && password.length() < ADMIN_PASSWORD_LENGTH) {
			throw BusinessException.invalid("Un compte d’administration demande un mot de passe de 12 caractères au moins.");
		}
		account.setPasswordHash(passwords.encode(password));
		refreshTokens.deleteAllOf(account.getId());
		throttle.reset(account.getEmail(), address);
		markVerified(account);
		events.publishEvent(new MailMessage(account.getEmail(), "Votre mot de passe a changé", "Votre mot de passe a changé",
				"Le mot de passe de votre compte Innogec Light vient d’être changé et vos appareils ont été déconnectés.\n\n"
						+ "Si ce n’était pas vous, choisissez tout de suite un nouveau mot de passe.",
				"Ce n’était pas moi", "/mot-de-passe-oublie"));
	}

	private void markVerified(Account account) {
		if (!account.isEmailVerified()) {
			account.markEmailVerified();
			events.publishEvent(new EmailVerified(account.getId()));
		}
	}

	private void sendVerification(Account account) {
		events.publishEvent(new MailMessage(account.getEmail(), "Confirmez votre adresse e-mail", "Confirmez votre adresse e-mail",
				"Votre espace client Innogec Light est créé. Confirmez votre adresse pour que votre demande parte à notre équipe. Ce lien est valable 3 jours.\n\n"
						+ "Si vous n’avez pas créé de compte, ignorez cet e-mail.",
				"Confirmer mon adresse", "/confirmer-email#" + createLink(account, Purpose.VERIFY_EMAIL)));
	}

	private boolean hasTooManyLinks(Account account, Purpose purpose) {
		return links.countRecent(account.getId(), purpose, Instant.now().minus(WINDOW)) >= MAX_LINKS;
	}

	private String createLink(Account account, Purpose purpose) {
		Instant now = Instant.now();
		links.deleteExpired(account.getId(), now);
		String token = SecretToken.create();
		links.save(new EmailLink(SecretToken.hash(token), account, purpose, now));
		return token;
	}

	private Account use(String token, Purpose purpose) {
		Account account = links.lockByHash(SecretToken.hash(token)).filter(link -> link.isUsable(purpose, Instant.now())).map(EmailLink::getAccount)
			.orElseThrow(() -> new BusinessException(HttpStatus.GONE, "Ce lien a expiré ou a déjà servi."));
		links.deleteAll(account.getId(), purpose);
		return account;
	}
}
