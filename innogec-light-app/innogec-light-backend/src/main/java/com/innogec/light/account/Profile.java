package com.innogec.light.account;

import com.innogec.light.config.Text;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Coordonnées du client. Elles préremplissent ses demandes. */
@Embeddable
public record Profile(
		@NotBlank(message = "Indiquez le nom du contact.") @Size(max = 160) String fullName,
		@NotBlank(message = "Indiquez le nom de votre organisation.") @Size(max = 160) String organization,
		@Pattern(regexp = Text.EMAIL, message = "Vérifiez le format de l’e-mail.") @Size(max = 254) String contactEmail,
		@Pattern(regexp = Text.PHONE, message = "Saisissez 8 à 15 chiffres.") @Size(max = 40) String phone,
		@Size(max = 300) String address,
		@NotBlank(message = "Indiquez votre pays.") @Size(max = 100) String country) {

	public Profile {
		fullName = Text.clean(fullName);
		organization = Text.clean(organization);
		contactEmail = Text.clean(contactEmail);
		phone = Text.clean(phone);
		address = Text.clean(address);
		country = Text.clean(country);
	}
}
