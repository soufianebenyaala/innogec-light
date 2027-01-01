package com.innogec.light.request;

import java.util.UUID;

import com.innogec.light.account.AccountPrincipal;
import com.innogec.light.account.Role;

/** Personne à l'origine d'un changement. */
public record Actor(Role role, UUID accountId) {

	static Actor of(AccountPrincipal principal) {
		return new Actor(principal.role(), principal.id());
	}
}
