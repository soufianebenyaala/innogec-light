package com.innogec.light.account;

import java.util.UUID;

/** Personne connectée, lue dans le jeton d'accès. */
public record AccountPrincipal(UUID id, Role role) {

	public boolean isAdmin() {
		return role == Role.ADMIN;
	}
}
