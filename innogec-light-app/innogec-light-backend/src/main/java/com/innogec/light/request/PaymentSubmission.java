package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.innogec.light.document.Document;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

/** Un justificatif envoyé et ce que le client déclare du virement. */
@Entity
class PaymentSubmission {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private SubscriptionRequest request;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private Document document;

	private Instant at;

	private String method;

	private LocalDate paidOn;

	private String transferReference;

	private String accountHolder;

	private BigDecimal paidAmount;

	private String comment;

	private String rejectionReason = "";

	protected PaymentSubmission() {
	}

	PaymentSubmission(SubscriptionRequest request, Document document, PaymentDeclaration declaration, Instant at) {
		this.request = request;
		this.document = document;
		this.at = at;
		this.method = declaration.method();
		this.paidOn = declaration.paidOn();
		this.transferReference = declaration.transferReference();
		this.accountHolder = declaration.accountHolder();
		this.paidAmount = declaration.paidAmount();
		this.comment = declaration.comment();
	}

	Document getDocument() {
		return document;
	}

	void setRejectionReason(String rejectionReason) {
		this.rejectionReason = rejectionReason;
	}

	RequestViews.Submission toView() {
		return new RequestViews.Submission(document.getId(), at, method, paidOn, transferReference, accountHolder, paidAmount, comment, rejectionReason);
	}
}
