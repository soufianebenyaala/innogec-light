package com.innogec.light.mail;

/** E-mail à envoyer une fois les données enregistrées. path : page du site ouverte par le bouton. */
public record MailMessage(String to, String subject, String title, String text, String button, String path) {
}
