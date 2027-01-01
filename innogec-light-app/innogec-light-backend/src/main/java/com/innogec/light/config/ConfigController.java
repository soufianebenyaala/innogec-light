package com.innogec.light.config;

import java.util.List;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Réglages publics, lus par le site à son ouverture. */
@RestController
class ConfigController {

	private final PublicConfig config;

	ConfigController(InnogecProperties properties, Environment environment) {
		this.config = new PublicConfig(environment.acceptsProfiles(Profiles.of("demo")), properties.login().hasGoogle(),
				properties.plans(), properties.payment());
	}

	record PublicConfig(boolean demo, boolean googleLogin, List<InnogecProperties.Plan> plans, InnogecProperties.Payment payment) {
	}

	@GetMapping("/api/config")
	PublicConfig config() {
		return config;
	}
}
