package com.innogec.light.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import com.innogec.light.config.InnogecProperties.Plan;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class InnogecPropertiesTests {

	private final InnogecProperties properties = new InnogecProperties(null, null, null, null, List.of(
			new Plan("essentiel", "Essentiel", 10, 10, null, false),
			new Plan("pro", "Pro", 50, 50, null, false),
			new Plan("entreprise", "Entreprise", null, null, null, true)), null);

	@ParameterizedTest
	@CsvSource({ "1,1,essentiel", "10,10,essentiel", "11,1,pro", "1,11,pro", "50,50,pro", "51,1,entreprise", "1,9999,entreprise" })
	void choosesTheFirstPlanThatCoversBothVolumes(int trials, int users, String expected) {
		assertThat(properties.planFor(trials, users).id()).isEqualTo(expected);
	}

	@ParameterizedTest
	@ValueSource(strings = { "", "+33 1 23 45 67 89", "01.23.45.67", "(216) 00-000-000" })
	void acceptsUsualPhoneNumbers(String phone) {
		assertThat(phone).matches(Text.PHONE);
	}

	@Test
	void refusesIncompletePhoneNumbers() {
		assertThat("1234567").doesNotMatch(Text.PHONE);
		assertThat("1234567890123456").doesNotMatch(Text.PHONE);
		assertThat("téléphone").doesNotMatch(Text.PHONE);
	}
}
