package com.innogec.light.document;

import java.time.Instant;
import java.util.UUID;

import com.innogec.light.request.SubscriptionRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

/** Fichier joint à une demande. Son contenu est dans {@link DocumentContent}. */
@Entity
public class Document {

	public enum Type {
		PAYMENT_PROOF, ADDITIONAL, LOGO
	}

	public enum Status {
		RECEIVED, UNDER_VERIFICATION, ACCEPTED, REJECTED
	}

	public record View(UUID id, Type type, Status status, String name, String mime, long size, boolean sample, Instant at) {
	}

	@Id
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private SubscriptionRequest request;

	@Enumerated(EnumType.STRING)
	private Type type;

	@Enumerated(EnumType.STRING)
	private Status status = Status.RECEIVED;

	private String name;

	private String mime;

	private long size;

	/** Donnée fictive de démonstration : aucun fichier n'est joint. */
	private boolean sample;

	private Instant at;

	protected Document() {
	}

	Document(SubscriptionRequest request, Type type, Upload upload, Instant at) {
		this.id = UUID.randomUUID();
		this.request = request;
		this.type = type;
		this.name = upload.name();
		this.mime = upload.mime();
		this.size = upload.content().length;
		this.sample = upload.isSample();
		this.at = at;
	}

	public UUID getId() {
		return id;
	}

	public Type getType() {
		return type;
	}

	public String getName() {
		return name;
	}

	public long getSize() {
		return size;
	}

	String getMime() {
		return mime;
	}

	SubscriptionRequest getRequest() {
		return request;
	}

	public void setStatus(Status status) {
		this.status = status;
	}

	public View toView() {
		return new View(id, type, status, name, mime, size, sample, at);
	}
}
