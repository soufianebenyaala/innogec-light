package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.innogec.light.account.Role;
import com.innogec.light.document.Document;

/** Réponses de l'API sur les demandes. */
final class RequestViews {

	private RequestViews() {
	}

	/** awaitingEmail : brouillon qui partira à la confirmation de l'e-mail. « internalComments » est absent des réponses faites au client. */
	record Detail(String reference, RequestStatus status, boolean awaitingEmail, PaymentStatus paymentStatus, RequestStatus resumeStatus, String planId, int trials, int users,
			RequestForm form, Instant createdAt, Instant submittedAt, Instant updatedAt, Payment payment, List<Event> timeline, List<Comment> comments,
			@JsonInclude(JsonInclude.Include.NON_NULL) List<Comment> internalComments, List<Document.View> documents, List<Action> actions) {
	}

	record Payment(String reference, BigDecimal amount, String instructions, Instant requestedAt, List<Submission> submissions) {
	}

	record Submission(UUID documentId, Instant at, String method, LocalDate paidOn, String transferReference, String accountHolder, BigDecimal paidAmount,
			String comment, String rejectionReason) {
	}

	record Event(String label, Instant at, Role by, String message, RequestStatus status) {
	}

	record Comment(Role by, String text, Instant at) {
	}

	record Summary(String reference, String organization, String fullName, String email, String planId, RequestStatus status, PaymentStatus paymentStatus,
			Instant createdAt, Instant updatedAt) {
	}

	record Activity(String reference, String organization, Event event) {
	}
}
