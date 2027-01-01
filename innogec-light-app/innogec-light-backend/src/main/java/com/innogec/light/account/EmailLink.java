package com.innogec.light.account;

import java.time.Duration;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Lien à usage unique envoyé par e-mail. */
@Entity
class EmailLink {

	enum Purpose {
		VERIFY_EMAIL(Duration.ofDays(3)), RESET_PASSWORD(Duration.ofHours(1));

		private final Duration lifetime;

		Purpose(Duration lifetime) {
			this.lifetime = lifetime;
		}
	}

	@Id
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(length = 64)
	private String tokenHash;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private Account account;

	@Enumerated(EnumType.STRING)
	private Purpose purpose;

	private Instant createdAt;

	private Instant expiresAt;

	protected EmailLink() {
	}

	EmailLink(String tokenHash, Account account, Purpose purpose, Instant now) {
		this.tokenHash = tokenHash;
		this.account = account;
		this.purpose = purpose;
		this.createdAt = now;
		this.expiresAt = now.plus(purpose.lifetime);
	}

	boolean isUsable(Purpose expected, Instant now) {
		return purpose == expected && now.isBefore(expiresAt);
	}

	Account getAccount() {
		return account;
	}
}
