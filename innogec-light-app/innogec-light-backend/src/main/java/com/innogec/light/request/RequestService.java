package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Year;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import com.innogec.light.account.AccountPrincipal;
import com.innogec.light.account.AccountService;
import com.innogec.light.account.EmailVerified;
import com.innogec.light.account.Role;
import com.innogec.light.config.BusinessException;
import com.innogec.light.config.InnogecProperties;
import com.innogec.light.document.Document;
import com.innogec.light.document.DocumentService;
import com.innogec.light.document.Upload;
import com.innogec.light.mail.MailMessage;
import com.innogec.light.notification.NotificationService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Règles des demandes. Chaque méthode vérifie que la demande appartient bien à la personne connectée. */
@Service
@Transactional
public class RequestService {

	private static final int RECENT_EVENTS = 8;

	private final RequestRepository requests;
	private final AccountService accounts;
	private final DocumentService documents;
	private final NotificationService notifications;
	private final InnogecProperties properties;
	private final ApplicationEventPublisher events;

	RequestService(RequestRepository requests, AccountService accounts, DocumentService documents, NotificationService notifications,
			InnogecProperties properties, ApplicationEventPublisher events) {
		this.requests = requests;
		this.accounts = accounts;
		this.documents = documents;
		this.notifications = notifications;
		this.properties = properties;
		this.events = events;
	}

	/* ---------- Lecture ---------- */

	@Transactional(readOnly = true)
	List<RequestViews.Detail> listForCustomer(UUID customerId) {
		return requests.findByCustomerIdOrderByUpdatedAtDesc(customerId).stream().map(request -> request.toView(Role.CUSTOMER)).toList();
	}

	/** L'administration ne voit pas les brouillons. */
	@Transactional(readOnly = true)
	List<RequestViews.Summary> listForAdmin() {
		return requests.findByStatusNotOrderByUpdatedAtDesc(RequestStatus.DRAFT).stream().map(SubscriptionRequest::toSummary).toList();
	}

	@Transactional(readOnly = true)
	List<RequestViews.Activity> recentActivity() {
		return requests.findRecentEvents(Limit.of(RECENT_EVENTS)).stream().map(event -> {
			RequestViews.Summary request = event.getRequest().toSummary();
			return new RequestViews.Activity(request.reference(), request.organization(), event.toView());
		}).toList();
	}

	@Transactional(readOnly = true)
	RequestViews.Detail find(AccountPrincipal viewer, String reference) {
		SubscriptionRequest request = requests.findByReference(reference).orElseThrow(RequestService::unknown);
		return checkAccess(request, Actor.of(viewer)).toView(Actor.of(viewer).role());
	}

	/* ---------- Actions du client ---------- */

	/** draftReference : brouillon à remplacer, ou null pour une nouvelle demande. */
	RequestViews.Detail saveOrder(Actor customer, String draftReference, RequestOrder order, Upload logo, Instant at) {
		String planId = properties.planFor(order.trials(), order.users()).id();
		SubscriptionRequest request;
		if (draftReference == null) {
			requests.incrementNumber();
			String reference = "IL-%d-%04d".formatted(Year.now().getValue(), requests.lastNumber());
			request = requests.save(new SubscriptionRequest(reference, accounts.get(customer.accountId()), planId, order.trials(), order.users(), order.form(), at));
		} else {
			request = lockDraft(customer, draftReference);
			request.configure(planId, order.trials(), order.users(), order.form(), at);
		}
		if (logo != null || !order.keepLogo()) {
			request.removeLogo();
		}
		if (logo != null) {
			request.addDocument(documents.store(request, Document.Type.LOGO, logo, at));
		}
		accounts.saveProfile(customer.accountId(), order.form().toProfile());
		request.setSubmitOnVerification(false);
		if (order.submit()) {
			submit(request, customer, at);
		}
		return request.toView(Role.CUSTOMER);
	}

	RequestViews.Detail submit(Actor customer, String reference, Instant at) {
		SubscriptionRequest request = lock(customer, reference);
		submit(request, customer, at);
		return request.toView(Role.CUSTOMER);
	}

	/** Dans la même transaction que la confirmation : les demandes en attente partent, ou rien ne change. */
	@EventListener
	void submitAwaiting(EmailVerified event) {
		Actor customer = new Actor(Role.CUSTOMER, event.accountId());
		requests.lockAwaitingEmail(event.accountId()).forEach(request -> submit(request, customer, Instant.now()));
	}

	void deleteDraft(Actor customer, String reference) {
		requests.delete(lockDraft(customer, reference));
	}

	RequestViews.Detail submitProof(Actor customer, String reference, PaymentDeclaration declaration, Upload proof, Instant at) {
		SubscriptionRequest request = lock(customer, reference);
		request.requirePossible(Action.SUBMIT_PROOF, customer.role());
		boolean isDuplicate = request.getDocuments().stream().anyMatch(document -> document.getType() == Document.Type.PAYMENT_PROOF
				&& document.getName().equals(proof.name()) && document.getSize() == proof.content().length);
		if (isDuplicate) {
			throw BusinessException.conflict("Vous avez déjà envoyé ce fichier. Choisissez un autre justificatif.");
		}
		request.addSubmission(documents.store(request, Document.Type.PAYMENT_PROOF, proof, at), declaration, at);
		perform(request, Action.SUBMIT_PROOF, customer, "", at);
		return request.toView(Role.CUSTOMER);
	}

	RequestViews.Detail answerInfo(Actor customer, String reference, String text, Upload file, Instant at) {
		SubscriptionRequest request = lock(customer, reference);
		request.requirePossible(Action.ANSWER_INFO, customer.role());
		if (text.isBlank() && file == null) {
			throw BusinessException.invalid("Écrivez votre message avant de l’envoyer.");
		}
		if (file != null) {
			request.addDocument(documents.store(request, Document.Type.ADDITIONAL, file, at));
		}
		if (!text.isBlank()) {
			request.addComment(customer.role(), false, text, at);
		}
		perform(request, Action.ANSWER_INFO, customer, "", at);
		return request.toView(Role.CUSTOMER);
	}

	/* ---------- Actions de l'administration ---------- */

	RequestViews.Detail decide(Actor admin, String reference, Action action, BigDecimal amount, String message, Instant at) {
		SubscriptionRequest request = lock(admin, reference);
		perform(request, action, admin, message, at);
		if (action == Action.REQUEST_PAYMENT) {
			request.setAmount(amount);
		}
		return request.toView(Role.ADMIN);
	}

	void addInternalComment(Actor admin, String reference, String text, Instant at) {
		lock(admin, reference).addComment(admin.role(), true, text, at);
	}

	/* ---------- Échanges, des deux côtés ---------- */

	void addComment(Actor author, String reference, String text, Instant at) {
		SubscriptionRequest request = lock(author, reference);
		if (request.isDraft()) {
			throw BusinessException.conflict("Envoyez d’abord votre demande pour écrire à notre équipe.");
		}
		request.addComment(author.role(), false, text, at);
		if (author.role() == Role.ADMIN) {
			notifications.notify(request, "Nouveau message de notre équipe", "Une réponse vous attend.", text, at);
		} else {
			mailAdmin(request, "Nouveau message d’un client", text);
		}
	}

	/* ---------- Outils ---------- */

	/** Notre équipe ne reçoit que des demandes dont l'adresse est confirmée. */
	private void submit(SubscriptionRequest request, Actor customer, Instant at) {
		if (request.getCustomer().isEmailVerified()) {
			perform(request, Action.SUBMIT, customer, "", at);
		} else {
			request.requirePossible(Action.SUBMIT, customer.role());
			request.setSubmitOnVerification(true);
		}
	}

	private void perform(SubscriptionRequest request, Action action, Actor actor, String message, Instant at) {
		request.perform(action, actor, message, at);
		if (action.notificationTitle() != null) {
			notifications.notify(request, action.notificationTitle(), action.notificationText(), message, at);
		}
		switch (action) {
			case SUBMIT -> mailAdmin(request, "Nouvelle demande à examiner", "");
			case SUBMIT_PROOF -> mailAdmin(request, "Justificatif de paiement à vérifier", "");
			case ANSWER_INFO -> mailAdmin(request, "Réponse d’un client", "");
			default -> {
			}
		}
	}

	private void mailAdmin(SubscriptionRequest request, String title, String text) {
		String reference = request.getReference();
		String organization = request.toSummary().organization();
		events.publishEvent(new MailMessage(properties.mail().admin(), "%s : %s, %s".formatted(title, reference, organization), title,
				"Demande %s, %s.%s".formatted(reference, organization, text.isBlank() ? "" : "\n\n" + text),
				"Ouvrir la demande", "/administration/demandes/" + reference));
	}

	private SubscriptionRequest lock(Actor actor, String reference) {
		return checkAccess(requests.lockByReference(reference).orElseThrow(RequestService::unknown), actor);
	}

	private SubscriptionRequest lockDraft(Actor customer, String reference) {
		SubscriptionRequest request = lock(customer, reference);
		if (!request.isDraft()) {
			throw BusinessException.conflict("Cette demande est déjà envoyée, elle ne peut plus être modifiée.");
		}
		return request;
	}

	/** Une demande inaccessible se comporte comme une demande inexistante, pour ne rien révéler. */
	private static SubscriptionRequest checkAccess(SubscriptionRequest request, Actor actor) {
		boolean isAllowed = actor.role() == Role.ADMIN ? !request.isDraft() : Objects.equals(request.getCustomer().getId(), actor.accountId());
		if (!isAllowed) {
			throw unknown();
		}
		return request;
	}

	private static BusinessException unknown() {
		return BusinessException.notFound("Demande introuvable.");
	}
}
