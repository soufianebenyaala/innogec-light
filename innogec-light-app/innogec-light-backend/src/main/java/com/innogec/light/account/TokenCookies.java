package com.innogec.light.account;

import java.time.Duration;

import com.innogec.light.config.InnogecProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;
import org.springframework.web.util.WebUtils;

/**
 * Les deux jetons voyagent dans des cookies HttpOnly : un script malveillant ne peut pas les lire.
 * Comme le navigateur les joint seul aux requêtes, la protection anti-CSRF reste indispensable.
 */
@Component
public class TokenCookies {

	public static final String ACCESS = "innogec_access";
	static final String REFRESH = "innogec_refresh";
	private static final String ACCESS_PATH = "/api";
	private static final String REFRESH_PATH = "/api/auth";

	private final InnogecProperties.Login settings;

	TokenCookies(InnogecProperties properties) {
		this.settings = properties.login();
	}

	void write(HttpServletResponse response, TokenService.Tokens tokens) {
		add(response, ACCESS, tokens.access(), ACCESS_PATH, settings.accessTokenLifetime());
		add(response, REFRESH, tokens.refresh(), REFRESH_PATH, settings.refreshTokenLifetime());
	}

	void clear(HttpServletResponse response) {
		add(response, ACCESS, "", ACCESS_PATH, Duration.ZERO);
		add(response, REFRESH, "", REFRESH_PATH, Duration.ZERO);
	}

	/** Valeur du cookie, ou null. */
	public static String read(HttpServletRequest request, String name) {
		Cookie cookie = WebUtils.getCookie(request, name);
		return cookie == null ? null : cookie.getValue();
	}

	private void add(HttpServletResponse response, String name, String value, String path, Duration lifetime) {
		ResponseCookie cookie = ResponseCookie.from(name, value).httpOnly(true).secure(settings.secureCookies()).sameSite("Lax").path(path).maxAge(lifetime).build();
		response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
	}
}
