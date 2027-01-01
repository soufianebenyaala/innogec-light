package com.innogec.light.config;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.StringUtils;

/** Règles commerciales réglables dans application.yml, sans toucher au code. */
@ConfigurationProperties("innogec")
public record InnogecProperties(String siteUrl, Login login, @DefaultValue Admin admin, @DefaultValue Mail mail, List<Plan> plans, Payment payment) {

	public InnogecProperties {
		Plan last = plans.getLast();
		if (last.maxTrials() != null || last.maxUsers() != null) {
			throw new IllegalArgumentException("Le dernier plan doit être sans limite, pour couvrir tous les volumes.");
		}
	}

	public record Login(Duration accessTokenLifetime, Duration refreshTokenLifetime, String signingKey, boolean secureCookies, String googleClientId,
			String googleClientSecret) {

		public boolean hasGoogle() {
			return StringUtils.hasText(googleClientId) && StringUtils.hasText(googleClientSecret);
		}
	}

	public record Admin(String email, String password) {
	}

	/** redirectTo : pour les essais, tous les e-mails partent vers cette seule adresse. */
	public record Mail(String from, String admin, String redirectTo) {
	}

	/** Une limite ou un prix null signifie « sans limite » ou « à définir ». */
	public record Plan(String id, String name, Integer maxTrials, Integer maxUsers, BigDecimal monthlyPrice, boolean onQuote) {

		boolean covers(int trials, int users) {
			return (maxTrials == null || trials <= maxTrials) && (maxUsers == null || users <= maxUsers);
		}
	}

	public record Payment(@DefaultValue("1") int monthsBilled, List<BankDetail> bankDetails) {
	}

	public record BankDetail(String label, String value) {

		public BankDetail {
			value = StringUtils.hasText(value) ? value.trim() : null;
		}
	}

	/** Le plan est toujours déduit des volumes, jamais choisi par le client. */
	public Plan planFor(int trials, int users) {
		return plans.stream().filter(plan -> plan.covers(trials, users)).findFirst().orElseThrow();
	}
}
