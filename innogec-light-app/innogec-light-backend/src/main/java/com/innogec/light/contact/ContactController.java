package com.innogec.light.contact;

import java.util.List;

import com.innogec.light.config.BusinessException;
import com.innogec.light.config.InnogecProperties;
import com.innogec.light.config.Text;
import com.innogec.light.mail.MailMessage;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ContactController {

	private final ContactRepository messages;
	private final InnogecProperties properties;
	private final ApplicationEventPublisher events;

	ContactController(ContactRepository messages, InnogecProperties properties, ApplicationEventPublisher events) {
		this.messages = messages;
		this.properties = properties;
		this.events = events;
	}

	public record ContactForm(
			@NotBlank(message = "Indiquez votre nom.") @Size(max = 160) String name,
			@Pattern(regexp = Text.EMAIL, message = "Vérifiez le format de l’e-mail.") @Size(max = 254) String email,
			@Size(max = 160) String organization,
			@Size(max = 80) String topic,
			@NotBlank(message = "Écrivez votre message.") @Size(max = 4000) String message) {

		public ContactForm {
			name = Text.clean(name);
			email = Text.clean(email);
			organization = Text.clean(organization);
			topic = Text.clean(topic);
			message = Text.clean(message);
		}
	}

	@PostMapping("/api/contact")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void send(@Valid @RequestBody ContactForm form) {
		messages.save(new ContactMessage(form.name(), form.email(), form.organization(), form.topic(), form.message()));
		events.publishEvent(new MailMessage(properties.mail().admin(), "Nouveau message de contact", "Nouveau message de contact",
				"De %s, %s.\n\n%s".formatted(form.name(), form.email(), form.message()), "Lire les messages", "/administration/messages"));
	}

	@GetMapping("/api/admin/messages")
	List<ContactMessage.View> list() {
		return messages.findAllByOrderByHandledAscAtDesc().stream().map(ContactMessage::toView).toList();
	}

	@PostMapping("/api/admin/messages/{id}/handled")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void markHandled(@PathVariable long id) {
		messages.findById(id).orElseThrow(() -> BusinessException.notFound("Message introuvable.")).markHandled();
	}
}
