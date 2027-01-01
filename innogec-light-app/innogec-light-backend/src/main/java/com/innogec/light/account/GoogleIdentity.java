package com.innogec.light.account;

import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.util.StringUtils;

/** Ce que Google atteste. isEmailManagedByGoogle : adresse Gmail ou domaine géré avec Google Workspace. */
record GoogleIdentity(String id, String email, boolean isEmailVerified, boolean isEmailManagedByGoogle, String name) {

	static GoogleIdentity of(OidcUser user) {
		String email = user.getEmail();
		boolean isManaged = email.endsWith("@gmail.com") || StringUtils.hasText(user.getClaimAsString("hd"));
		String name = StringUtils.hasText(user.getFullName()) ? user.getFullName() : email;
		return new GoogleIdentity(user.getSubject(), email, Boolean.TRUE.equals(user.getEmailVerified()), isManaged, name);
	}
}
