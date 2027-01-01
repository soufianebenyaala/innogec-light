package com.innogec.light.config;

/** Règles de saisie communes. Le site applique les mêmes, le serveur a le dernier mot. */
public final class Text {

	public static final String EMAIL = "[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)*\\.[^\\s@.]{2,}";

	/** Vide, ou 8 à 15 chiffres avec les séparateurs habituels. */
	public static final String PHONE = "|\\+?(?:[\\s().-]*\\d){8,15}[\\s().-]*";

	private Text() {
	}

	public static String clean(String value) {
		return value == null ? "" : value.trim();
	}
}
