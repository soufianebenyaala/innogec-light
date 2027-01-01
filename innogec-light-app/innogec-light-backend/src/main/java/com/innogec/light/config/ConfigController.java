package com.innogec.light.config;

import java.util.List;

import com.innogec.light.mail.Mailer;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Réglages publics, lus par le site à son ouverture. */
@RestController
class ConfigController {

	private final PublicConfig config;

	ConfigController(InnogecProperties properties, Environment environment, Mailer mailer) {
		this.config = new PublicConfig(environment.acceptsProfiles(Profiles.of("demo")), properties.login().hasGoogle(), mailer.isConfigured(),
				properties.plans(), properties.payment());
	}

	record PublicConfig(boolean demo, boolean googleLogin, boolean emails, List<InnogecProperties.Plan> plans, InnogecProperties.Payment payment) {
	}

	@GetMapping("/api/config")
	PublicConfig config() {
		return config;
	}
}
