package com.innogec.light.account;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Freine la recherche de mots de passe : après plusieurs échecs, cet e-mail est bloqué
 * un moment pour cette adresse IP. Le compteur est en mémoire, donc propre à chaque serveur.
 */
@Component
class LoginThrottle {

	private static final int MAX_FAILURES = 5;
	private static final Duration WINDOW = Duration.ofMinutes(10);

	private record Attempts(int count, Instant until) {
	}

	private final Map<String, Attempts> failures = new ConcurrentHashMap<>();

	boolean isBlocked(String email, String address) {
		Attempts attempts = failures.get(key(email, address));
		return attempts != null && attempts.count() >= MAX_FAILURES && Instant.now().isBefore(attempts.until());
	}

	void recordFailure(String email, String address) {
		Instant now = Instant.now();
		failures.values().removeIf(attempts -> now.isAfter(attempts.until()));
		failures.merge(key(email, address), new Attempts(1, now.plus(WINDOW)), (previous, first) -> new Attempts(previous.count() + 1, first.until()));
	}

	void reset(String email, String address) {
		failures.remove(key(email, address));
	}

	private static String key(String email, String address) {
		return Account.normalize(email) + " " + address;
	}
}
