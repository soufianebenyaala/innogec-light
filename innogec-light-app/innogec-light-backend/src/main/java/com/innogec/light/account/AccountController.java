package com.innogec.light.account;

import java.util.Optional;

import com.innogec.light.config.Text;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class AccountController {

	private final AccountService accounts;
	private final TokenService tokens;
	private final TokenCookies cookies;

	AccountController(AccountService accounts, TokenService tokens, TokenCookies cookies) {
		this.accounts = accounts;
		this.tokens = tokens;
		this.cookies = cookies;
	}

	record AccountView(Role role, String email, Profile profile) {
	}

	/** account : null si personne n'est connecté. canRefresh : une connexion précédente peut être reprise. */
	record SessionView(AccountView account, boolean canRefresh) {
	}

	record Credentials(@NotNull @Size(max = 254) String email, @NotNull @Size(max = 200) String password) {
	}

	// BCrypt ignore ce qui dépasse 72 octets : la limite évite une fausse impression de sécurité.
	record Registration(
			@NotNull @Pattern(regexp = Text.EMAIL, message = "Vérifiez le format de l’e-mail.") @Size(max = 254) String email,
			@NotNull @Size(min = 10, max = 72, message = "Choisissez un mot de passe de 10 à 72 caractères.") String password,
			@NotNull @Valid Profile profile) {
	}

	@GetMapping("/auth/session")
	SessionView session(@AuthenticationPrincipal AccountPrincipal principal, @CookieValue(name = TokenCookies.REFRESH, required = false) String refresh) {
		if (principal == null) {
			return new SessionView(null, refresh != null);
		}
		Account account = accounts.get(principal.id());
		return new SessionView(new AccountView(account.getRole(), account.getEmail(), account.getProfile()), false);
	}

	@PostMapping("/auth/login")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void login(@Valid @RequestBody Credentials credentials, HttpServletRequest request, HttpServletResponse response) {
		cookies.write(response, tokens.open(accounts.authenticate(credentials.email(), credentials.password(), request.getRemoteAddr())));
	}

	@PostMapping("/auth/register")
	@ResponseStatus(HttpStatus.CREATED)
	void register(@Valid @RequestBody Registration registration, HttpServletResponse response) {
		cookies.write(response, tokens.open(accounts.create(Role.CUSTOMER, registration.email(), registration.password(), registration.profile())));
	}

	/** Donne un nouveau jeton d'accès et remplace le jeton de renouvellement. 401 si la connexion est terminée. */
	@PostMapping("/auth/refresh")
	ResponseEntity<Void> refresh(@CookieValue(name = TokenCookies.REFRESH, required = false) String refresh, HttpServletResponse response) {
		return (refresh == null ? Optional.<TokenService.Tokens>empty() : tokens.refresh(refresh)).map(renewed -> {
			cookies.write(response, renewed);
			return ResponseEntity.noContent().<Void>build();
		}).orElseGet(() -> {
			cookies.clear(response);
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		});
	}

	@PostMapping("/auth/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void logout(@CookieValue(name = TokenCookies.REFRESH, required = false) String refresh, HttpServletResponse response) {
		if (refresh != null) {
			tokens.close(refresh);
		}
		cookies.clear(response);
	}

	@PutMapping("/profile")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void saveProfile(@AuthenticationPrincipal AccountPrincipal principal, @Valid @RequestBody Profile profile) {
		accounts.saveProfile(principal.id(), profile);
	}
}
