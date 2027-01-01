package com.innogec.light.account;

import com.innogec.light.config.InnogecProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Crée le premier compte d'administration. Il n'existe aucune inscription publique pour ce rôle. */
@Component
class AdminInitializer implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

	private final InnogecProperties.Admin admin;
	private final AccountRepository accounts;
	private final AccountService service;

	AdminInitializer(InnogecProperties properties, AccountRepository accounts, AccountService service) {
		this.admin = properties.admin();
		this.accounts = accounts;
		this.service = service;
	}

	@Override
	public void run(ApplicationArguments arguments) {
		if (!StringUtils.hasText(admin.email()) || accounts.existsByEmail(Account.normalize(admin.email()))) {
			return;
		}
		if (admin.password() == null || admin.password().length() < AccountEmailService.ADMIN_PASSWORD_LENGTH) {
			throw new IllegalStateException("INNOGEC_ADMIN_PASSWORD doit contenir au moins 12 caractères.");
		}
		service.create(Role.ADMIN, admin.email(), admin.password(), new Profile("Administration", "Innogec Light", admin.email(), "", "", ""));
		log.info("Compte d'administration créé.");
	}
}
