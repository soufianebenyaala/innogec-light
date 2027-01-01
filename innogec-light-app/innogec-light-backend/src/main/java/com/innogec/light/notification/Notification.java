package com.innogec.light.notification;

import java.time.Instant;

import com.innogec.light.account.Account;
import com.innogec.light.request.SubscriptionRequest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
class Notification {

	record View(long id, String reference, String title, String message, Instant at, boolean read) {
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private Account customer;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private SubscriptionRequest request;

	private String title;

	private String message;

	private Instant at;

	@Column(name = "is_read")
	private boolean read;

	protected Notification() {
	}

	Notification(SubscriptionRequest request, String title, String message, Instant at) {
		this.customer = request.getCustomer();
		this.request = request;
		this.title = title;
		this.message = message;
		this.at = at;
	}

	View toView() {
		return new View(id, request.getReference(), title, message, at, read);
	}
}
