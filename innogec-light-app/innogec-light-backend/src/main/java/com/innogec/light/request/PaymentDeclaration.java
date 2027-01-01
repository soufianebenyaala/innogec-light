package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.innogec.light.config.Text;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Déclaration du client, facultative sauf le moyen de paiement. Elle ne prouve rien : l'équipe contrôle le compte. */
public record PaymentDeclaration(
		@Pattern(regexp = "BANK_TRANSFER|OTHER") String method,
		LocalDate paidOn,
		@Size(max = 60) String transferReference,
		@Size(max = 80) String accountHolder,
		@Positive @Digits(integer = 9, fraction = 2) BigDecimal paidAmount,
		@Size(max = 4000) String comment) {

	public PaymentDeclaration {
		method = Text.clean(method);
		transferReference = Text.clean(transferReference);
		accountHolder = Text.clean(accountHolder);
		comment = Text.clean(comment);
	}
}
