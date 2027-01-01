package com.innogec.light.account;

import java.util.UUID;

/** L'adresse de connexion de ce compte vient d'être confirmée. */
public record EmailVerified(UUID accountId) {
}
