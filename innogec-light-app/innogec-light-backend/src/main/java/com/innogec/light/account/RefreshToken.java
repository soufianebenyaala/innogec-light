package com.innogec.light.account;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
class RefreshToken {

	/** Deux onglets peuvent présenter le même jeton presque en même temps : ce n'est pas un vol. */
	private static final Duration GRACE = Duration.ofSeconds(20);

	@Id
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(length = 64)
	private String tokenHash;

	private UUID family;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private Account account;

	private Instant expiresAt;

	private Instant usedAt;

	protected RefreshToken() {
	}

	RefreshToken(String tokenHash, UUID family, Account account, Instant expiresAt) {
		this.tokenHash = tokenHash;
		this.family = family;
		this.account = account;
		this.expiresAt = expiresAt;
	}

	boolean isExpired(Instant now) {
		return now.isAfter(expiresAt);
	}

	boolean isReplayed(Instant now) {
		return usedAt != null && now.isAfter(usedAt.plus(GRACE));
	}

	void markUsed(Instant now) {
		if (usedAt == null) {
			usedAt = now;
		}
	}

	UUID getFamily() {
		return family;
	}

	Account getAccount() {
		return account;
	}
}
