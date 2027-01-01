package com.innogec.light.request;

import java.time.LocalDate;

import com.innogec.light.account.Profile;
import com.innogec.light.config.Text;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Réponses du formulaire de demande, enregistrées telles quelles en JSON. */
public record RequestForm(
		@NotBlank(message = "Indiquez le nom de votre organisation.") @Size(max = 160) String organization,
		@NotBlank @Size(max = 80) String structureType,
		@NotBlank(message = "Indiquez votre pays.") @Size(max = 100) String country,
		@Size(max = 300) String address,
		@NotBlank(message = "Indiquez votre nom complet.") @Size(max = 160) String fullName,
		@Pattern(regexp = Text.EMAIL, message = "Vérifiez le format de l’e-mail.") @Size(max = 254) String email,
		@Pattern(regexp = Text.PHONE, message = "Saisissez 8 à 15 chiffres.") @Size(max = 40) String phone,
		@NotBlank(message = "Donnez un nom à l’instance.") @Size(max = 80) String instanceName,
		@Pattern(regexp = "[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?", message = "Vérifiez le sous-domaine.") String subdomain,
		@Pattern(regexp = "fr|en") String language,
		@FutureOrPresent(message = "Choisissez une date à partir d’aujourd’hui.") LocalDate startDate,
		@Size(max = 30) String trialLabel,
		@Size(max = 30) String patientLabel,
		@Size(max = 30) String visitLabel,
		boolean mandatoryCriteria,
		boolean visitAlerts,
		boolean preBilling,
		@Size(max = 4000) String preBillingNeeds,
		@Pattern(regexp = "#[0-9a-fA-F]{6}") String color,
		@Pattern(regexp = "JJ/MM/AAAA|AAAA-MM-JJ") String dateFormat,
		@Size(max = 4000) String message) {

	public RequestForm {
		organization = Text.clean(organization);
		structureType = Text.clean(structureType);
		country = Text.clean(country);
		address = Text.clean(address);
		fullName = Text.clean(fullName);
		email = Text.clean(email);
		phone = Text.clean(phone);
		instanceName = Text.clean(instanceName);
		subdomain = Text.clean(subdomain);
		language = Text.clean(language);
		trialLabel = Text.clean(trialLabel);
		patientLabel = Text.clean(patientLabel);
		visitLabel = Text.clean(visitLabel);
		preBillingNeeds = Text.clean(preBillingNeeds);
		color = Text.clean(color);
		dateFormat = Text.clean(dateFormat);
		message = Text.clean(message);
	}

	Profile toProfile() {
		return new Profile(fullName, organization, email, phone, address, country);
	}
}
