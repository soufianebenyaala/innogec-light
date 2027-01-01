package com.innogec.light.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Demande envoyée par le site. keepLogo : garder le logo déjà enregistré avec le brouillon. */
public record RequestOrder(
		@Min(1) @Max(9999) int trials,
		@Min(1) @Max(9999) int users,
		@NotNull @Valid RequestForm form,
		@AssertTrue(message = "Votre accord est nécessaire pour traiter la demande.") boolean consent,
		boolean keepLogo,
		boolean submit) {
}
