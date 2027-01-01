package com.innogec.light.account;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;

@Entity
public class Account {

	@Id
	private UUID id;

	@Enumerated(EnumType.STRING)
	private Role role;

	/** E-mail de connexion, en minuscules. L'e-mail de contact du profil peut être différent. */
	private String email;

	/** null pour un compte créé avec Google. */
	private String passwordHash;

	private String googleId;

	/** null tant que la personne n'a pas prouvé que l'adresse est la sienne. */
	private Instant emailVerifiedAt;

	@Embedded
	private Profile profile;

	private Instant createdAt;

	protected Account() {
	}

	public Account(Role role, String email, String passwordHash, Profile profile) {
		this.id = UUID.randomUUID();
		this.role = role;
		this.email = normalize(email);
		this.passwordHash = passwordHash;
		this.profile = profile;
		this.createdAt = Instant.now();
	}

	public static String normalize(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	public UUID getId() {
		return id;
	}

	public Role getRole() {
		return role;
	}

	public String getEmail() {
		return email;
	}

	String getPasswordHash() {
		return passwordHash;
	}

	void setPasswordHash(String passwordHash) {
		this.passwordHash = passwordHash;
	}

	public boolean isEmailVerified() {
		return emailVerifiedAt != null;
	}

	void markEmailVerified() {
		emailVerifiedAt = Instant.now();
	}

	void setGoogleId(String googleId) {
		this.googleId = googleId;
	}

	public Profile getProfile() {
		return profile;
	}

	public void setProfile(Profile profile) {
		this.profile = profile;
	}
}
