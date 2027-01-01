package com.innogec.light.mail;

import java.nio.charset.StandardCharsets;

import com.innogec.light.config.InnogecProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.task.TaskExecutor;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.util.StringUtils;
import org.springframework.web.util.HtmlUtils;

/**
 * Envoie les e-mails après l'enregistrement, sans faire attendre la personne.
 * Un échec est noté dans le journal et ne bloque jamais le parcours : la notification reste visible sur le site.
 */
@Component
public class Mailer {

	private static final Logger log = LoggerFactory.getLogger(Mailer.class);

	private final JavaMailSender sender;
	private final InnogecProperties.Mail settings;
	private final String siteUrl;
	private final TaskExecutor executor;
	private final boolean isConfigured;

	/** Les données de démonstration rejouées au démarrage ne doivent écrire à personne. */
	private volatile boolean isReady;

	Mailer(JavaMailSender sender, InnogecProperties properties, TaskExecutor executor,
			@Value("${spring.mail.host:}") String host) {
		this.sender = sender;
		this.settings = properties.mail();
		this.siteUrl = properties.siteUrl();
		this.executor = executor;
		this.isConfigured = StringUtils.hasText(host) && StringUtils.hasText(settings.from());
		if (!isConfigured) {
			log.warn("Aucun e-mail ne sera envoyé : renseignez INNOGEC_SMTP_HOST et INNOGEC_MAIL_FROM.");
		}
	}

	/** Sans serveur d'envoi, le site ne demande pas de confirmation et masque « Mot de passe oublié ». */
	public boolean isConfigured() {
		return isConfigured;
	}

	@EventListener(ApplicationReadyEvent.class)
	void start() {
		isReady = true;
	}

	@TransactionalEventListener
	void onCommit(MailMessage message) {
		String to = StringUtils.hasText(settings.redirectTo()) ? settings.redirectTo() : message.to();
		// « .example » est réservé aux adresses fictives : rien ne peut y être livré.
		if (isConfigured && isReady && StringUtils.hasText(to) && !to.endsWith(".example")) {
			executor.execute(() -> send(to, message));
		}
	}

	private void send(String to, MailMessage message) {
		try {
			MimeMessage mail = sender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(mail, true, StandardCharsets.UTF_8.name());
			helper.setFrom(settings.from());
			helper.setTo(to);
			helper.setSubject(message.subject().replaceAll("\\s+", " "));
			String url = siteUrl + message.path();
			helper.setText(message.text() + "\n\n" + message.button() + " : " + url, html(message, url));
			sender.send(mail);
		} catch (MessagingException | MailException exception) {
			log.error("E-mail non envoyé : {}", message.title(), exception);
		}
	}

	private static String html(MailMessage message, String url) {
		return """
				<!DOCTYPE html>
				<html lang="fr">
				<body style="margin:0;padding:32px 16px;background:#f2f6f4;font:16px/1.55 Lexend,'Segoe UI',Arial,sans-serif;color:#1c2f28">
				<div style="max-width:560px;margin:0 auto;overflow:hidden;border-radius:24px;background:#fff">
				<p style="margin:0;padding:20px 32px;background:#0c3b2e;color:#fff;font-weight:600">Innogec Light</p>
				<div style="padding:28px 32px 36px">
				<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">%s</h1>
				<p style="margin:0 0 24px;white-space:pre-line">%s</p>
				<a href="%s" style="display:inline-block;padding:13px 24px;border-radius:26px;background:#08805a;color:#fff;font-weight:600;text-decoration:none">%s</a>
				</div>
				</div>
				</body>
				</html>
				""".formatted(HtmlUtils.htmlEscape(message.title(), "UTF-8"), HtmlUtils.htmlEscape(message.text(), "UTF-8"), HtmlUtils.htmlEscape(url, "UTF-8"),
				HtmlUtils.htmlEscape(message.button(), "UTF-8"));
	}
}
