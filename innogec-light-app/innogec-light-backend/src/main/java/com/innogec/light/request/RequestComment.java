package com.innogec.light.request;

import java.time.Instant;

import com.innogec.light.account.Role;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

/** Message échangé avec le client, ou commentaire interne que seule l'administration voit. */
@Entity
class RequestComment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private SubscriptionRequest request;

	@Enumerated(EnumType.STRING)
	private Role author;

	private boolean internal;

	private String text;

	private Instant at;

	protected RequestComment() {
	}

	RequestComment(SubscriptionRequest request, Role author, boolean internal, String text, Instant at) {
		this.request = request;
		this.author = author;
		this.internal = internal;
		this.text = text;
		this.at = at;
	}

	boolean isInternal() {
		return internal;
	}

	RequestViews.Comment toView() {
		return new RequestViews.Comment(author, text, at);
	}
}
