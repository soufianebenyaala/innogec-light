package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import com.innogec.light.account.Account;
import com.innogec.light.account.Role;
import com.innogec.light.config.BusinessException;
import com.innogec.light.document.Document;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Demande d'abonnement. Son statut ne change que par {@link #perform}. */
@Entity
public class SubscriptionRequest {

	@Id
	private UUID id;

	private String reference;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private Account customer;

	@Enumerated(EnumType.STRING)
	private RequestStatus status = RequestStatus.DRAFT;

	@Enumerated(EnumType.STRING)
	private PaymentStatus paymentStatus = PaymentStatus.NOT_REQUESTED;

	@Enumerated(EnumType.STRING)
	private RequestStatus resumeStatus;

	@Enumerated(EnumType.STRING)
	private PaymentStatus resumePaymentStatus;

	private String planId;

	private int trials;

	private int users;

	@JdbcTypeCode(SqlTypes.JSON)
	private RequestForm form;

	private Instant consentAt;

	/** Le client a confirmé l'envoi avant son e-mail : la demande part à la confirmation. */
	private boolean submitOnVerification;

	private BigDecimal amount;

	private String instructions = "";

	private Instant paymentRequestedAt;

	private Instant createdAt;

	private Instant submittedAt;

	private Instant updatedAt;

	@OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
	@OrderBy("id")
	private List<TimelineEvent> timeline = new ArrayList<>();

	@OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
	@OrderBy("id")
	private List<RequestComment> comments = new ArrayList<>();

	@OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
	@OrderBy("id")
	private List<PaymentSubmission> submissions = new ArrayList<>();

	@OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("at")
	private List<Document> documents = new ArrayList<>();

	protected SubscriptionRequest() {
	}

	SubscriptionRequest(String reference, Account customer, String planId, int trials, int users, RequestForm form, Instant at) {
		this.id = UUID.randomUUID();
		this.reference = reference;
		this.customer = customer;
		this.createdAt = at;
		configure(planId, trials, users, form, at);
		record(Action.CREATED, new Actor(Role.CUSTOMER, customer.getId()), at, "");
	}

	/** Remplace la configuration. Le client vient de donner son accord au traitement de ces informations. */
	void configure(String planId, int trials, int users, RequestForm form, Instant at) {
		this.planId = planId;
		this.trials = trials;
		this.users = users;
		this.form = form;
		this.consentAt = at;
		this.updatedAt = at;
	}

	/** Seul endroit où le statut change. */
	void perform(Action action, Actor actor, String message, Instant at) {
		requirePossible(action, actor.role());
		if (action.isMessageRequired() && message.isBlank()) {
			throw BusinessException.invalid("Un message est nécessaire pour cette action.");
		}
		switch (action) {
			case SUBMIT -> {
				submittedAt = at;
				submitOnVerification = false;
			}
			case REQUEST_PAYMENT -> {
				instructions = message;
				paymentRequestedAt = at;
			}
			case CONFIRM_PROOF, REOPEN_PAYMENT -> reviewProof(Document.Status.UNDER_VERIFICATION, "");
			case APPROVE_PAYMENT -> reviewProof(Document.Status.ACCEPTED, "");
			case REJECT_PAYMENT -> reviewProof(Document.Status.REJECTED, message);
			case REQUEST_INFO -> {
				resumeStatus = status;
				resumePaymentStatus = paymentStatus;
				if (paymentStatus == PaymentStatus.PROOF_SUBMITTED || paymentStatus == PaymentStatus.UNDER_VERIFICATION) {
					paymentStatus = PaymentStatus.INFO_REQUESTED;
				}
			}
			default -> {
			}
		}
		if (action == Action.ANSWER_INFO) {
			status = resumeStatus;
			paymentStatus = resumePaymentStatus;
		} else {
			status = action.to();
			if (action.payment() != null) {
				paymentStatus = action.payment();
			}
		}
		if (status != RequestStatus.INFO_REQUESTED) {
			resumeStatus = null;
			resumePaymentStatus = null;
		}
		record(action.name(), actor, at, message);
	}

	void requirePossible(Action action, Role role) {
		if (action.by() != role) {
			throw BusinessException.invalid("Cette action n’est pas prévue pour votre compte.");
		}
		if (!action.isPossibleFrom(status)) {
			throw BusinessException.conflict("Cette action n’est plus possible : le statut de la demande a changé.");
		}
	}

	private void record(String action, Actor actor, Instant at, String message) {
		timeline.add(new TimelineEvent(this, action, actor, at, message));
		updatedAt = at;
	}

	private void reviewProof(Document.Status documentStatus, String reason) {
		PaymentSubmission submission = submissions.getLast();
		submission.setRejectionReason(reason);
		submission.getDocument().setStatus(documentStatus);
	}

	void addComment(Role author, boolean internal, String text, Instant at) {
		comments.add(new RequestComment(this, author, internal, text, at));
		if (!internal) {
			updatedAt = at;
		}
	}

	void addDocument(Document document) {
		documents.add(document);
	}

	void addSubmission(Document document, PaymentDeclaration declaration, Instant at) {
		documents.add(document);
		submissions.add(new PaymentSubmission(this, document, declaration, at));
	}

	void removeLogo() {
		documents.removeIf(document -> document.getType() == Document.Type.LOGO);
	}

	List<Action> possibleActions(Role role) {
		return Arrays.stream(Action.values()).filter(action -> action.by() == role && action.isPossibleFrom(status)).toList();
	}

	public boolean isDraft() {
		return status == RequestStatus.DRAFT;
	}

	public UUID getId() {
		return id;
	}

	public String getReference() {
		return reference;
	}

	public Account getCustomer() {
		return customer;
	}

	RequestStatus getStatus() {
		return status;
	}

	void setSubmitOnVerification(boolean submitOnVerification) {
		this.submitOnVerification = submitOnVerification;
	}

	void setAmount(BigDecimal amount) {
		this.amount = amount;
	}

	List<Document> getDocuments() {
		return documents;
	}

	RequestViews.Detail toView(Role viewer) {
		boolean isAdmin = viewer == Role.ADMIN;
		return new RequestViews.Detail(reference, status, submitOnVerification && !customer.isEmailVerified(), paymentStatus, resumeStatus, planId, trials, users, form, createdAt, submittedAt, updatedAt,
				new RequestViews.Payment("PAY-" + reference, amount, instructions, paymentRequestedAt,
						submissions.stream().map(PaymentSubmission::toView).toList()),
				timeline.stream().map(TimelineEvent::toView).toList(),
				comments.stream().filter(comment -> !comment.isInternal()).map(RequestComment::toView).toList(),
				isAdmin ? comments.stream().filter(RequestComment::isInternal).map(RequestComment::toView).toList() : null,
				documents.stream().map(Document::toView).toList(),
				possibleActions(viewer));
	}

	RequestViews.Summary toSummary() {
		return new RequestViews.Summary(reference, form.organization(), form.fullName(), form.email(), planId, status, paymentStatus, createdAt, updatedAt);
	}
}
