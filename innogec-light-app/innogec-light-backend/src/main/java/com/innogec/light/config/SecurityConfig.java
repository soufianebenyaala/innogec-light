package com.innogec.light.config;

import java.io.IOException;

import com.innogec.light.account.AccessTokenFilter;
import com.innogec.light.account.GoogleLogin;
import com.innogec.light.account.TokenService;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import tools.jackson.databind.json.JsonMapper;

/**
 * Chaque requête est reconnue par son jeton d'accès, le serveur ne garde pas de session.
 * Chaque écriture exige le jeton anti-CSRF qu'Angular renvoie automatiquement.
 */
@Configuration
class SecurityConfig {

	private final JsonMapper json;

	SecurityConfig(JsonMapper json) {
		this.json = json;
	}

	@Bean
	SecurityFilterChain api(HttpSecurity http, TokenService tokens, GoogleLogin google) throws Exception {
		if (google.isEnabled()) {
			http.oauth2Login(google::configure);
		}
		return http
			.authorizeHttpRequests(requests -> requests
				.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
				.requestMatchers("/api/config", "/api/contact", "/api/auth/**").permitAll()
				.requestMatchers("/api/admin/**").hasRole("ADMIN")
				.requestMatchers("/api/documents/**").authenticated()
				.requestMatchers("/api/**").hasRole("CUSTOMER")
				.anyRequest().denyAll())
			.csrf(CsrfConfigurer::spa)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.addFilterBefore(new AccessTokenFilter(tokens), UsernamePasswordAuthenticationFilter.class)
			.logout(AbstractHttpConfigurer::disable)
			.exceptionHandling(errors -> errors
				.authenticationEntryPoint((request, response, exception) -> write(response, HttpStatus.UNAUTHORIZED, "Votre session est terminée. Reconnectez-vous."))
				.accessDeniedHandler((request, response, exception) -> write(response, HttpStatus.FORBIDDEN, "Vous n’avez pas accès à cette page.")))
			.build();
	}

	private void write(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		response.setCharacterEncoding("UTF-8");
		json.writeValue(response.getWriter(), ProblemDetail.forStatusAndDetail(status, detail));
	}
}
