package com.innogec.light.document;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
class DocumentContent {

	@Id
	private UUID documentId;

	@Column(length = 16_777_215)
	private byte[] content;

	protected DocumentContent() {
	}

	DocumentContent(UUID documentId, byte[] content) {
		this.documentId = documentId;
		this.content = content;
	}

	byte[] getContent() {
		return content;
	}
}
