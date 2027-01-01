package com.innogec.light.request;

import java.time.Instant;
import java.util.UUID;

import com.innogec.light.account.Role;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

/** Ligne de l'historique : ce qui s'est passé, quand, et qui l'a fait. Jamais modifiée. */
@Entity
class TimelineEvent {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private SubscriptionRequest request;

	private String action;

	@Enumerated(EnumType.STRING)
	private Role actor;

	private UUID accountId;

	private Instant at;

	private String message;

	@Enumerated(EnumType.STRING)
	private RequestStatus status;

	protected TimelineEvent() {
	}

	TimelineEvent(SubscriptionRequest request, String action, Actor actor, Instant at, String message) {
		this.request = request;
		this.action = action;
		this.actor = actor.role();
		this.accountId = actor.accountId();
		this.at = at;
		this.message = message;
		this.status = request.getStatus();
	}

	SubscriptionRequest getRequest() {
		return request;
	}

	RequestViews.Event toView() {
		return new RequestViews.Event(Action.eventLabel(action), at, actor, message, status);
	}
}
