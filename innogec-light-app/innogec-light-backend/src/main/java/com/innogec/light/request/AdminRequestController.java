package com.innogec.light.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.innogec.light.account.AccountPrincipal;
import com.innogec.light.config.Text;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Examen des demandes par l'administration. L'accès est réservé au rôle ADMIN dans SecurityConfig. */
@RestController
@RequestMapping("/api/admin")
class AdminRequestController {

	private final RequestService requests;

	AdminRequestController(RequestService requests) {
		this.requests = requests;
	}

	/** amount ne sert qu'à REQUEST_PAYMENT. Vide, le client lit « À confirmer ». */
	record Decision(@NotNull Action action, @Positive @Digits(integer = 9, fraction = 2) BigDecimal amount, @Size(max = 4000) String message) {

		Decision {
			message = Text.clean(message);
		}
	}

	@GetMapping("/requests")
	List<RequestViews.Summary> list() {
		return requests.listForAdmin();
	}

	@GetMapping("/activity")
	List<RequestViews.Activity> activity() {
		return requests.recentActivity();
	}

	@GetMapping("/requests/{reference}")
	RequestViews.Detail find(@AuthenticationPrincipal AccountPrincipal admin, @PathVariable String reference) {
		return requests.find(admin, reference);
	}

	@PostMapping("/requests/{reference}/decisions")
	RequestViews.Detail decide(@AuthenticationPrincipal AccountPrincipal admin, @PathVariable String reference, @Valid @RequestBody Decision decision) {
		return requests.decide(Actor.of(admin), reference, decision.action(), decision.amount(), decision.message(), Instant.now());
	}

	@PostMapping("/requests/{reference}/comments")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void comment(@AuthenticationPrincipal AccountPrincipal admin, @PathVariable String reference, @Valid @RequestBody CommentBody comment) {
		requests.addComment(Actor.of(admin), reference, comment.text(), Instant.now());
	}

	@PostMapping("/requests/{reference}/internal-comments")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void internalComment(@AuthenticationPrincipal AccountPrincipal admin, @PathVariable String reference, @Valid @RequestBody CommentBody comment) {
		requests.addInternalComment(Actor.of(admin), reference, comment.text(), Instant.now());
	}
}
