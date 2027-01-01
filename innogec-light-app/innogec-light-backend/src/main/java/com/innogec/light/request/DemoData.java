package com.innogec.light.request;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.innogec.light.account.Account;
import com.innogec.light.account.AccountRepository;
import com.innogec.light.account.AccountService;
import com.innogec.light.account.Profile;
import com.innogec.light.account.Role;
import com.innogec.light.document.Upload;
import com.innogec.light.notification.NotificationService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Données fictives du profil « demo », créées une seule fois. Elles rejouent de vraies actions du parcours :
 * historique, notifications et documents sont donc cohérents. Les mots de passe sont publics,
 * ce profil ne doit jamais être activé en production.
 */
@Component
@org.springframework.context.annotation.Profile("demo")
class DemoData implements ApplicationRunner {

	private static final String CUSTOMER_EMAIL = "customer@demo-innogec.fr";
	private static final String ADMIN_EMAIL = "admin@demo-innogec.fr";
	private static final String INVESTIGATOR = "Centre investigateur";
	private static final String SPONSOR = "Promoteur / CRO / Biotech";

	private final AccountService accounts;
	private final AccountRepository accountRepository;
	private final RequestService requests;
	private final NotificationService notifications;

	DemoData(AccountService accounts, AccountRepository accountRepository, RequestService requests, NotificationService notifications) {
		this.accounts = accounts;
		this.accountRepository = accountRepository;
		this.requests = requests;
		this.notifications = notifications;
	}

	/** Étape rejouée : heures avant maintenant, action, puis message ou nom du justificatif. */
	private record Step(int hoursAgo, Action action, String detail) {
	}

	private static Step step(int hoursAgo, Action action) {
		return new Step(hoursAgo, action, "");
	}

	@Override
	@Transactional
	public void run(ApplicationArguments arguments) {
		if (accountRepository.existsByEmail(CUSTOMER_EMAIL)) {
			return;
		}
		Actor admin = new Actor(Role.ADMIN, accounts.create(Role.ADMIN, ADMIN_EMAIL, "Admin123!",
				new Profile("Admin Démo", "Équipe Innogec Light", ADMIN_EMAIL, "", "", "")).getId());
		Profile demo = new Profile("Client Démo", "Centre de Recherche Clinique Démo", "client@demo.example", "+216 00 000 000",
				"1 rue de la Démonstration, Tunis", "Tunisie");
		Actor customer = customer(CUSTOMER_EMAIL, "Demo123!", demo);

		play(admin, customer, 6, 5, form(demo, INVESTIGATOR, "CRC Démo Pilote", "crc-demo-pilote", "", "", false, false, "",
				"Première instance, pour un essai pilote."), 1200, List.of(
						step(1199, Action.SUBMIT), step(1176, Action.REQUEST_PAYMENT),
						new Step(1100, Action.SUBMIT_PROOF, "justificatif-virement-pilote.pdf"), step(1080, Action.CONFIRM_PROOF),
						step(1056, Action.APPROVE_PAYMENT), step(1052, Action.APPROVE_REQUEST), step(1000, Action.COMPLETE)));
		// Les notifications de la demande terminée sont déjà lues.
		notifications.markRead(customer.accountId(), null);

		play(admin, customer, 20, 15, form(demo, INVESTIGATOR, "CRC Démo", "crc-demo", "Étude", "Participant", true, true, "",
				"Nous aimerions démarrer avec l’équipe de cardiologie."), 75, List.of(step(74, Action.SUBMIT), step(27, Action.REQUEST_PAYMENT)));

		Profile tilleuls = new Profile("Camille Exemple", "Clinique des Tilleuls", "camille@tilleuls.example", "+33 1 00 00 00 01", "12 avenue des Tilleuls, Lyon", "France");
		play(admin, customer(tilleuls), 4, 8, form(tilleuls, INVESTIGATOR, "Clinique des Tilleuls", "clinique-tilleuls", "", "", false, false, "", ""),
				6, List.of(step(5, Action.SUBMIT)));

		Profile aurore = new Profile("Dominique Modèle", "Biotech Aurore", "dominique@aurore.example", "+33 1 00 00 00 02", "8 quai de l’Exemple, Nantes", "France");
		play(admin, customer(aurore), 32, 41, form(aurore, SPONSOR, "Aurore Études", "aurore-etudes", "", "", false, true, "", ""),
				170, List.of(step(169, Action.SUBMIT), step(140, Action.REQUEST_PAYMENT), new Step(30, Action.SUBMIT_PROOF, "preuve-virement-aurore.pdf")));

		Profile meridien = new Profile("Alex Specimen", "Institut Méridien", "alex@meridien.example", "", "3 place du Test, Montpellier", "France");
		String reference = play(admin, customer(meridien), 18, 22, form(meridien, INVESTIGATOR, "Méridien", "meridien", "", "", false, false, "", ""),
				220, List.of(step(219, Action.SUBMIT), step(190, Action.REQUEST_PAYMENT), new Step(52, Action.SUBMIT_PROOF, "virement-meridien.pdf"), step(48, Action.CONFIRM_PROOF)));
		requests.addInternalComment(admin, reference, "Référence du virement à rapprocher avec la comptabilité.", Instant.now());

		Profile boreal = new Profile("Sacha Témoin", "Réseau CRO Boréal", "sacha@boreal.example", "", "25 rue du Modèle, Liège", "Belgique");
		play(admin, customer(boreal), 80, 120, form(boreal, SPONSOR, "Boréal", "boreal", "", "", false, false, "À étudier avec votre équipe.", ""),
				130, List.of(step(129, Action.SUBMIT), new Step(100, Action.REQUEST_INFO, "Pouvez-vous préciser les outils à interfacer (DPI, e-CRF) ?")));

		Profile helios = new Profile("Charlie Type", "Centre Hélios", "charlie@helios.example", "", "40 boulevard Fictif, Nice", "France");
		play(admin, customer(helios), 9, 10, form(helios, INVESTIGATOR, "Hélios", "helios", "", "", false, false, "", ""),
				400, List.of(step(399, Action.SUBMIT), step(380, Action.REQUEST_PAYMENT), new Step(300, Action.SUBMIT_PROOF, "virement-helios.pdf"),
						step(290, Action.CONFIRM_PROOF), step(270, Action.APPROVE_PAYMENT), step(260, Action.APPROVE_REQUEST)));

		Profile delta = new Profile("Lou Prototype", "Association Delta", "lou@delta.example", "", "7 impasse Imaginaire, Lille", "France");
		play(admin, customer(delta), 3, 2, form(delta, INVESTIGATOR, "Delta", "delta", "", "", false, false, "", ""),
				600, List.of(step(599, Action.SUBMIT), new Step(560, Action.REJECT_REQUEST, "Votre projet ne porte pas sur la gestion d’essais cliniques.")));
	}

	/** Organisation fictive : son mot de passe est aléatoire, personne ne s'y connecte. */
	private Actor customer(Profile profile) {
		return customer(profile.contactEmail(), UUID.randomUUID().toString(), profile);
	}

	private Actor customer(String email, String password, Profile profile) {
		Account account = accounts.create(Role.CUSTOMER, email, password, profile);
		return new Actor(Role.CUSTOMER, account.getId());
	}

	private String play(Actor admin, Actor customer, int trials, int users, RequestForm form, int createdHoursAgo, List<Step> steps) {
		Instant now = Instant.now();
		String reference = requests.saveOrder(customer, null, new RequestOrder(trials, users, form, true, false, false), null,
				now.minus(Duration.ofHours(createdHoursAgo))).reference();
		for (Step step : steps) {
			Instant at = now.minus(Duration.ofHours(step.hoursAgo()));
			switch (step.action()) {
				case SUBMIT -> requests.submit(customer, reference, at);
				case SUBMIT_PROOF -> requests.submitProof(customer, reference, new PaymentDeclaration("BANK_TRANSFER", null, "", "", null, ""), Upload.sample(step.detail()), at);
				default -> requests.decide(admin, reference, step.action(), null, step.detail(), at);
			}
		}
		return reference;
	}

	private static RequestForm form(Profile profile, String structureType, String instanceName, String subdomain, String trialLabel, String patientLabel,
			boolean mandatoryCriteria, boolean visitAlerts, String preBillingNeeds, String message) {
		return new RequestForm(profile.organization(), structureType, profile.country(), profile.address(), profile.fullName(), profile.contactEmail(), profile.phone(),
				instanceName, subdomain, "fr", null, trialLabel, patientLabel, "", mandatoryCriteria, visitAlerts, !preBillingNeeds.isEmpty(), preBillingNeeds,
				"#116344", "JJ/MM/AAAA", message);
	}
}
