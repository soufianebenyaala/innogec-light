package com.innogec.light.request;

import java.time.Instant;
import java.util.List;

import com.innogec.light.account.AccountPrincipal;
import com.innogec.light.config.Text;
import com.innogec.light.document.Upload;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Demandes du client connecté. */
@RestController
@RequestMapping("/api/requests")
class CustomerRequestController {

	private final RequestService requests;

	CustomerRequestController(RequestService requests) {
		this.requests = requests;
	}

	@GetMapping
	List<RequestViews.Detail> list(@AuthenticationPrincipal AccountPrincipal customer) {
		return requests.listForCustomer(customer.id());
	}

	@GetMapping("/{reference}")
	RequestViews.Detail find(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference) {
		return requests.find(customer, reference);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	RequestViews.Detail create(@AuthenticationPrincipal AccountPrincipal customer, @Valid @RequestPart RequestOrder order,
			@RequestPart(required = false) MultipartFile logo) {
		return requests.saveOrder(Actor.of(customer), null, order, Upload.logo(logo), Instant.now());
	}

	@PutMapping("/{reference}")
	RequestViews.Detail updateDraft(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference,
			@Valid @RequestPart RequestOrder order, @RequestPart(required = false) MultipartFile logo) {
		return requests.saveOrder(Actor.of(customer), reference, order, Upload.logo(logo), Instant.now());
	}

	@DeleteMapping("/{reference}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void deleteDraft(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference) {
		requests.deleteDraft(Actor.of(customer), reference);
	}

	@PostMapping("/{reference}/submit")
	RequestViews.Detail submit(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference) {
		return requests.submit(Actor.of(customer), reference, Instant.now());
	}

	@PostMapping("/{reference}/proofs")
	RequestViews.Detail submitProof(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference,
			@Valid @RequestPart PaymentDeclaration payment, @RequestPart MultipartFile file) {
		return requests.submitProof(Actor.of(customer), reference, payment, Upload.document(file), Instant.now());
	}

	@PostMapping("/{reference}/answer")
	RequestViews.Detail answer(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference,
			@RequestParam(defaultValue = "") String text, @RequestPart(required = false) MultipartFile file) {
		return requests.answerInfo(Actor.of(customer), reference, Text.clean(text), file == null ? null : Upload.document(file), Instant.now());
	}

	@PostMapping("/{reference}/comments")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void comment(@AuthenticationPrincipal AccountPrincipal customer, @PathVariable String reference, @Valid @RequestBody CommentBody comment) {
		requests.addComment(Actor.of(customer), reference, comment.text(), Instant.now());
	}
}
