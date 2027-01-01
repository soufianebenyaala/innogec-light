package com.innogec.light;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

/** L'application démarre avec le profil de démonstration, même sans serveur d'e-mails. */
@SpringBootTest
@ActiveProfiles("demo")
@Import(TestDatabase.class)
class DemoDataTests {

	@Autowired
	private JdbcClient database;

	@Test
	void createsTheEightFictionalRequests() {
		assertThat(database.sql("select count(*) from subscription_request").query(Integer.class).single()).isEqualTo(8);
		assertThat(database.sql("select count(distinct status) from subscription_request").query(Integer.class).single()).isEqualTo(8);
	}
}
