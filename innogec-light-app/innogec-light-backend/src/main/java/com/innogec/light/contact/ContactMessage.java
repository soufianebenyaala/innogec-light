package com.innogec.light.contact;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

/** Message du formulaire de contact, lu par l'administration. */
@Entity
class ContactMessage {

	record View(long id, String name, String email, String organization, String topic, String message, Instant at, boolean handled) {
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String name;

	private String email;

	private String organization;

	private String topic;

	private String message;

	private Instant at;

	private boolean handled;

	protected ContactMessage() {
	}

	ContactMessage(String name, String email, String organization, String topic, String message) {
		this.name = name;
		this.email = email;
		this.organization = organization;
		this.topic = topic;
		this.message = message;
		this.at = Instant.now();
	}

	void markHandled() {
		handled = true;
	}

	View toView() {
		return new View(id, name, email, organization, topic, message, at, handled);
	}
}
