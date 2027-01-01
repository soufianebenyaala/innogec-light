package com.innogec.light.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.innogec.light.mail.MailMessage;
import com.innogec.light.request.SubscriptionRequest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class NotificationService {

	private final NotificationRepository notifications;
	private final ApplicationEventPublisher events;

	NotificationService(NotificationRepository notifications, ApplicationEventPublisher events) {
		this.notifications = notifications;
		this.events = events;
	}

	/** Prévient le client dans son espace et par e-mail. detail : message libre de l'équipe, repris s'il existe. */
	public void notify(SubscriptionRequest request, String title, String text, String detail, Instant at) {
		String message = detail.isBlank() ? text : "%s Message : « %s »".formatted(text, detail);
		notifications.save(new Notification(request, title, message, at));
		events.publishEvent(new MailMessage(request.getCustomer().getProfile().contactEmail(), "%s (%s)".formatted(title, request.getReference()),
				title, message, "Voir ma demande", "/espace/demandes/" + request.getReference()));
	}

	@Transactional(readOnly = true)
	List<Notification.View> list(UUID customerId) {
		return notifications.findByCustomer(customerId).stream().map(Notification::toView).toList();
	}

	/** id null : tout marquer comme lu. */
	public void markRead(UUID customerId, Long id) {
		notifications.markRead(customerId, id);
	}
}
