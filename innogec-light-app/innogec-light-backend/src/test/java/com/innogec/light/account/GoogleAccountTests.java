package com.innogec.light.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Optional;

import com.innogec.light.config.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.AdditionalAnswers;
import org.mockito.ArgumentMatchers;
import org.mockito.Mockito;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;

/** Qui peut entrer avec Google, et dans quel compte. */
@SuppressWarnings("deprecation")
class GoogleAccountTests {

	private static final String EMAIL = "camille@client.example.org";

	private final AccountRepository accounts = Mockito.mock();
	private final AccountService service = new AccountService(accounts, NoOpPasswordEncoder.getInstance(), new LoginThrottle());

	@BeforeEach
	void saveReturnsTheAccount() {
		Mockito.when(accounts.save(ArgumentMatchers.any())).then(AdditionalAnswers.returnsFirstArg());
	}

	private static GoogleIdentity identity(boolean isVerified, boolean isManaged) {
		return new GoogleIdentity("google-1", EMAIL, isVerified, isManaged, "Camille");
	}

	private void existing(Role role) {
		Account account = new Account(role, EMAIL, "secret", new Profile("Camille", "", EMAIL, "", "", ""));
		Mockito.when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account));
	}

	@Test
	void createsACustomerWithoutPassword() {
		Account account = service.forGoogle(identity(true, false));
		assertThat(account.getRole()).isEqualTo(Role.CUSTOMER);
		assertThat(account.getPasswordHash()).isNull();
		assertThat(account.isEmailVerified()).isTrue();
	}

	@Test
	void refusesAnUnverifiedEmail() {
		assertThatThrownBy(() -> service.forGoogle(identity(false, false))).isInstanceOf(BusinessException.class);
	}

	@Test
	void neverEntersACustomerAccountProtectedByAPassword() {
		existing(Role.CUSTOMER);
		assertThatThrownBy(() -> service.forGoogle(identity(true, true))).isInstanceOf(BusinessException.class);
	}

	@Test
	void linksTheAdministratorOnlyWhenGoogleManagesTheAddress() {
		existing(Role.ADMIN);
		assertThatThrownBy(() -> service.forGoogle(identity(true, false))).isInstanceOf(BusinessException.class);
		assertThat(service.forGoogle(identity(true, true)).getRole()).isEqualTo(Role.ADMIN);
	}
}
