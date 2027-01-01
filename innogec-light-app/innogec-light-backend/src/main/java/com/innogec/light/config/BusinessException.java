package com.innogec.light.config;

import org.springframework.http.HttpStatus;

/** Refus attendu, avec un message destiné à la personne qui utilise le site. */
public class BusinessException extends RuntimeException {

	private final HttpStatus status;

	public BusinessException(HttpStatus status, String message) {
		super(message);
		this.status = status;
	}

	public static BusinessException invalid(String message) {
		return new BusinessException(HttpStatus.BAD_REQUEST, message);
	}

	public static BusinessException conflict(String message) {
		return new BusinessException(HttpStatus.CONFLICT, message);
	}

	public static BusinessException notFound(String message) {
		return new BusinessException(HttpStatus.NOT_FOUND, message);
	}

	HttpStatus status() {
		return status;
	}
}
