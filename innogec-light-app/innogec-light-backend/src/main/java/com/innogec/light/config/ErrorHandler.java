package com.innogec.light.config;

import java.util.Map;
import java.util.TreeMap;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Toutes les erreurs suivent le format ProblemDetail ; « detail » est affichable tel quel. */
@RestControllerAdvice
class ErrorHandler extends ResponseEntityExceptionHandler {

	@ExceptionHandler
	ProblemDetail handle(BusinessException exception) {
		return ProblemDetail.forStatusAndDetail(exception.status(), exception.getMessage());
	}

	@Override
	protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException exception, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
			.body(ProblemDetail.forStatusAndDetail(HttpStatus.CONTENT_TOO_LARGE, "Ce fichier est trop lourd. La limite est de 10 Mo."));
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		Map<String, String> errors = new TreeMap<>();
		exception.getFieldErrors().forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, "Certaines informations sont incorrectes. Vérifiez votre saisie.");
		problem.setProperty("errors", errors);
		return ResponseEntity.status(status).body(problem);
	}
}
