package com.innogec.light.account;

import java.io.IOException;

import com.innogec.light.config.BusinessException;
import com.innogec.light.config.InnogecProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.config.annotation.web.configurers.oauth2.client.OAuth2LoginConfigurer;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/**
 * Connexion avec Google, sur redirection : aucun script de Google n'est chargé sur le site.
 * Au retour, la personne reçoit les mêmes jetons qu'avec un mot de passe.
 */
@Component
public class GoogleLogin {

	static final String START_PATH = "/api/auth/oauth2";
	static final String CALLBACK_PATH = "/api/auth/oauth2/callback";
	private static final String LOGIN_PAGE = "/connexion";

	private final InnogecProperties properties;
	private final AccountService accounts;
	private final TokenService tokens;
	private final TokenCookies cookies;

	GoogleLogin(InnogecProperties properties, AccountService accounts, TokenService tokens, TokenCookies cookies) {
		this.properties = properties;
		this.accounts = accounts;
		this.tokens = tokens;
		this.cookies = cookies;
	}

	public boolean isEnabled() {
		return properties.login().hasGoogle();
	}

	public void configure(OAuth2LoginConfigurer<?> login) {
		ClientRegistration google = CommonOAuth2Provider.GOOGLE.getBuilder("google")
			.clientId(properties.login().googleClientId())
			.clientSecret(properties.login().googleClientSecret())
			.redirectUri(properties.siteUrl() + CALLBACK_PATH + "/{registrationId}")
			.build();
		login.clientRegistrationRepository(new InMemoryClientRegistrationRepository(google))
			.loginPage(LOGIN_PAGE)
			.authorizationEndpoint(endpoint -> endpoint.baseUri(START_PATH))
			.redirectionEndpoint(endpoint -> endpoint.baseUri(CALLBACK_PATH + "/*"))
			.successHandler(this::onSuccess)
			.failureHandler((request, response, exception) -> leave(request, response, "google"));
	}

	private void onSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException {
		try {
			Account account = accounts.forGoogle(GoogleIdentity.of((OidcUser) authentication.getPrincipal()));
			cookies.write(response, tokens.open(account));
			leave(request, response, null);
		} catch (BusinessException exception) {
			leave(request, response, "compte");
		}
	}

	/** La session du serveur ne sert qu'à l'aller-retour vers Google. */
	private void leave(HttpServletRequest request, HttpServletResponse response, String error) throws IOException {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		response.sendRedirect(properties.siteUrl() + LOGIN_PAGE + (error == null ? "" : "?erreur=" + error));
	}
}
