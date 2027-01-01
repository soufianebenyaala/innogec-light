package com.innogec.light.document;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import com.innogec.light.account.AccountPrincipal;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DocumentController {

	private final DocumentService documents;

	DocumentController(DocumentService documents) {
		this.documents = documents;
	}

	@GetMapping("/api/documents/{id}")
	ResponseEntity<byte[]> open(@AuthenticationPrincipal AccountPrincipal viewer, @PathVariable UUID id) {
		DocumentService.File file = documents.open(viewer, id);
		return ResponseEntity.ok()
			.contentType(MediaType.parseMediaType(file.mime()))
			.header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(file.name(), StandardCharsets.UTF_8).build().toString())
			.body(file.content());
	}
}
