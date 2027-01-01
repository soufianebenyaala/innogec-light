package com.innogec.light.account;

import java.io.IOException;
import java.util.List;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Reconnaît la personne grâce au cookie d'accès. Le module « resource server » de Spring n'est pas utilisé :
 * il désactive la protection anti-CSRF dès qu'un jeton est présent, ce qui serait dangereux avec des cookies.
 */
public class AccessTokenFilter extends OncePerRequestFilter {

	private final TokenService tokens;

	public AccessTokenFilter(TokenService tokens) {
		this.tokens = tokens;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
		String token = TokenCookies.read(request, TokenCookies.ACCESS);
		if (token != null) {
			tokens.read(token).ifPresent(principal -> {
				SecurityContext context = SecurityContextHolder.createEmptyContext();
				context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null,
						List.of(new SimpleGrantedAuthority("ROLE_" + principal.role()))));
				SecurityContextHolder.setContext(context);
			});
		}
		chain.doFilter(request, response);
	}
}
