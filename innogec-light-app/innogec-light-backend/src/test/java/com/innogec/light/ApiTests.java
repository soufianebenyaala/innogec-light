package com.innogec.light;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.util.List;
import java.util.Properties;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import com.jayway.jsonpath.JsonPath;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

/** Parcours complets, à travers la vraie sécurité et une vraie base MySQL. Seul l'envoi des e-mails est simulé. */
@SpringBootTest(properties = { "innogec.admin.email=admin@test.example.org", "innogec.admin.password=un-mot-de-passe-long",
		"innogec.mail.admin=admin@test.example.org", "innogec.mail.from=site@test.example.org", "spring.mail.host=smtp.test",
		"innogec.login.google-client-id=test-client", "innogec.login.google-client-secret=test-secret" })
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class ApiTests {

	/** Jetons reçus à la connexion. */
	private record Login(Cookie access, Cookie refresh) {

		static Login from(MockHttpServletResponse response) {
			return new Login(response.getCookie("innogec_access"), response.getCookie("innogec_refresh"));
		}
	}

	private static final String PASSWORD = "correct-horse-battery";
	private static final byte[] PDF = "%PDF-1.7 justificatif".getBytes();
	private static final byte[] PNG = { (byte) 0x89, 0x50, 0x4e, 0x47, 1, 2 };

	@Autowired
	private MockMvc mvc;

	@Autowired
	private JdbcClient database;

	@MockitoBean
	private JavaMailSender mail;

	private String email;
	private Login customer;
	private Login admin;

	@BeforeEach
	void signIn() throws Exception {
		when(mail.createMimeMessage()).thenAnswer(call -> new MimeMessage(Session.getInstance(new Properties())));
		email = UUID.randomUUID() + "@client.example.org";
		customer = register(email);
		admin = login("admin@test.example.org", "un-mot-de-passe-long");
	}

	/* ---------- Parcours ---------- */

	@Test
	void followsARequestFromTheFormToItsCompletion() throws Exception {
		String reference = createRequest(customer, true, logo());
		find(customer, reference)
			.andExpect(jsonPath("$.status").value("SUBMITTED"))
			.andExpect(jsonPath("$.planId").value("pro"))
			.andExpect(jsonPath("$.documents[*].type", contains("LOGO")));

		decide(reference, "REQUEST_PAYMENT", "Merci d’indiquer la référence.", "1200.50").andExpect(status().isOk());
		find(customer, reference)
			.andExpect(jsonPath("$.payment.reference").value("PAY-" + reference))
			.andExpect(jsonPath("$.payment.amount").value(1200.50));

		sendProof(customer, reference, "virement.pdf", PDF).andExpect(status().isOk());
		decide(reference, "CONFIRM_PROOF", "", null).andExpect(jsonPath("$.paymentStatus").value("UNDER_VERIFICATION"));
		decide(reference, "REJECT_PAYMENT", "", null).andExpect(status().isBadRequest());
		decide(reference, "REJECT_PAYMENT", "Montant incorrect.", null).andExpect(jsonPath("$.status").value("AWAITING_PAYMENT"));

		sendProof(customer, reference, "virement.pdf", PDF).andExpect(status().isConflict());
		sendProof(customer, reference, "virement-corrige.pdf", PDF).andExpect(status().isOk());
		decide(reference, "CONFIRM_PROOF", "", null).andExpect(status().isOk());
		decide(reference, "APPROVE_PAYMENT", "", null).andExpect(jsonPath("$.status").value("PAYMENT_APPROVED"));
		decide(reference, "APPROVE_REQUEST", "", null).andExpect(status().isOk());
		decide(reference, "COMPLETE", "", null).andExpect(jsonPath("$.actions", hasSize(0)));

		find(customer, reference)
			.andExpect(jsonPath("$.status").value("COMPLETED"))
			.andExpect(jsonPath("$.payment.submissions[0].rejectionReason").value("Montant incorrect."))
			.andExpect(jsonPath("$.timeline", hasSize(11)))
			.andExpect(jsonPath("$.documents[?(@.type == 'PAYMENT_PROOF')].status", contains("REJECTED", "ACCEPTED")));
	}

	@Test
	void resumesWhereItWasAfterAnInformationRequest() throws Exception {
		String reference = createRequest(customer, true, null);
		decide(reference, "REQUEST_PAYMENT", "", null);
		sendProof(customer, reference, "virement.pdf", PDF);
		decide(reference, "REQUEST_INFO", "Quel est le titulaire ?", null).andExpect(jsonPath("$.paymentStatus").value("INFO_REQUESTED"));

		mvc.perform(multipart("/api/requests/{reference}/answer", reference).cookie(customer.access()).with(csrf())).andExpect(status().isBadRequest());
		mvc.perform(multipart("/api/requests/{reference}/answer", reference).param("text", "La clinique.").cookie(customer.access()).with(csrf()))
			.andExpect(jsonPath("$.status").value("PROOF_SUBMITTED"))
			.andExpect(jsonPath("$.paymentStatus").value("PROOF_SUBMITTED"))
			.andExpect(jsonPath("$.comments[0].text").value("La clinique."));
	}

	@Test
	void editsThenDeletesADraft() throws Exception {
		String reference = createRequest(customer, false, logo());
		find(admin, "/api/admin/requests/", reference).andExpect(status().isNotFound());

		send(customer, multipart(HttpMethod.PUT, "/api/requests/{reference}", reference).file(order(false, 3, 4)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.planId").value("essentiel"))
			.andExpect(jsonPath("$.documents", hasSize(1)));
		send(customer, delete("/api/requests/{reference}", reference)).andExpect(status().isNoContent());
		find(customer, reference).andExpect(status().isNotFound());
	}

	@Test
	void aSubmittedRequestCanNoLongerBeEditedOrDeleted() throws Exception {
		String reference = createRequest(customer, true, null);
		send(customer, multipart(HttpMethod.PUT, "/api/requests/{reference}", reference).file(order(true, 3, 4))).andExpect(status().isConflict());
		send(customer, delete("/api/requests/{reference}", reference)).andExpect(status().isConflict());
	}

	@Test
	void paymentIsNeverApprovedWithoutAVerifiedProof() throws Exception {
		String reference = createRequest(customer, true, null);
		decide(reference, "APPROVE_PAYMENT", "", null).andExpect(status().isConflict());
		decide(reference, "APPROVE_REQUEST", "", null).andExpect(status().isConflict());
		decide(reference, "SUBMIT_PROOF", "", null).andExpect(status().isBadRequest());
	}

	/* ---------- Accès ---------- */

	@Test
	void aCustomerNeverReachesTheDataOfAnother() throws Exception {
		String reference = createRequest(customer, true, null);
		decide(reference, "REQUEST_PAYMENT", "", null);
		String body = sendProof(customer, reference, "virement.pdf", PDF).andReturn().getResponse().getContentAsString();
		String document = JsonPath.read(body, "$.documents[0].id");
		Login other = register(UUID.randomUUID() + "@client.example.org");

		mvc.perform(get("/api/requests").cookie(other.access())).andExpect(jsonPath("$", hasSize(0)));
		find(other, reference).andExpect(status().isNotFound());
		sendProof(other, reference, "autre.pdf", PDF).andExpect(status().isNotFound());
		mvc.perform(get("/api/documents/{id}", document).cookie(other.access())).andExpect(status().isNotFound());
		mvc.perform(get("/api/documents/{id}", document)).andExpect(status().isUnauthorized());
		mvc.perform(get("/api/documents/{id}", document).cookie(customer.access())).andExpect(content().bytes(PDF)).andExpect(content().contentType("application/pdf"));
		mvc.perform(get("/api/documents/{id}", document).cookie(admin.access())).andExpect(status().isOk());
	}

	@Test
	void separatesCustomersAndAdministrators() throws Exception {
		mvc.perform(get("/api/admin/requests")).andExpect(status().isUnauthorized());
		mvc.perform(get("/api/admin/requests").cookie(customer.access())).andExpect(status().isForbidden());
		mvc.perform(get("/api/requests").cookie(admin.access())).andExpect(status().isForbidden());
		mvc.perform(post("/api/notifications/read").cookie(customer.access())).andExpect(status().isForbidden()); // Jeton anti-CSRF absent
	}

	@Test
	void internalCommentsStayInternal() throws Exception {
		String reference = createRequest(customer, true, null);
		send(admin, json(post("/api/admin/requests/{reference}/internal-comments", reference), "{\"text\": \"À rappeler\"}")).andExpect(status().isNoContent());
		find(admin, "/api/admin/requests/", reference).andExpect(jsonPath("$.internalComments[0].text").value("À rappeler"));
		String seen = find(customer, reference).andReturn().getResponse().getContentAsString();
		assertThat(seen).doesNotContain("À rappeler", "internalComments");
	}

	@Test
	void replacesTheRefreshTokenAndCancelsTheLoginWhenAnOldOneComesBack() throws Exception {
		Login first = login(email, PASSWORD);
		Login second = Login.from(refresh(first.refresh()).andExpect(status().isNoContent()).andReturn().getResponse());
		assertThat(second.refresh().getValue()).isNotEqualTo(first.refresh().getValue());
		mvc.perform(get("/api/requests").cookie(second.access())).andExpect(status().isOk());

		refresh(first.refresh()).andExpect(status().isNoContent()); // Deux onglets en même temps
		database.sql("update refresh_token set used_at = used_at - interval 1 minute where used_at is not null").update();
		refresh(first.refresh()).andExpect(status().isUnauthorized());
		refresh(second.refresh()).andExpect(status().isUnauthorized());
		refresh(customer.refresh()).andExpect(status().isNoContent()); // Une autre connexion n'est pas touchée
	}

	@Test
	void keepsTokensOutOfReachOfScriptsAndEndsThemAtLogout() throws Exception {
		assertThat(customer.access().isHttpOnly()).isTrue();
		assertThat(customer.refresh().isHttpOnly()).isTrue();
		assertThat(customer.refresh().getPath()).isEqualTo("/api/auth");
		mvc.perform(get("/api/auth/session").cookie(customer.refresh())).andExpect(jsonPath("$.canRefresh").value(true));
		mvc.perform(get("/api/requests").cookie(new Cookie("innogec_access", customer.access().getValue() + "x"))).andExpect(status().isUnauthorized());

		mvc.perform(post("/api/auth/logout").cookie(customer.refresh()).with(csrf())).andExpect(status().isNoContent());
		refresh(customer.refresh()).andExpect(status().isUnauthorized());
	}

	@Test
	void sendsVisitorsToGoogle() throws Exception {
		mvc.perform(get("/api/config")).andExpect(jsonPath("$.googleLogin").value(true));
		String target = mvc.perform(get("/api/auth/oauth2/google")).andExpect(status().isFound()).andReturn().getResponse().getRedirectedUrl();
		assertThat(target).startsWith("https://accounts.google.com/")
			.contains("redirect_uri=http://localhost:4200/api/auth/oauth2/callback/google", "code_challenge=", "nonce=", "state=");
		mvc.perform(get("/api/auth/oauth2/callback/google").param("code", "faux").param("state", "faux"))
			.andExpect(header().string("Location", "http://localhost:4200/connexion?erreur=google"));
	}

	@Test
	void slowsDownPasswordGuessing() throws Exception {
		for (int attempt = 0; attempt < 5; attempt++) {
			attemptLogin(email, "mauvais").andExpect(status().isUnauthorized());
		}
		attemptLogin(email, PASSWORD).andExpect(status().isTooManyRequests());
	}

	/* ---------- Confirmation de l'e-mail et mot de passe oublié ---------- */

	@Test
	void sendsTheRequestOnlyOnceTheEmailIsConfirmed() throws Exception {
		String address = UUID.randomUUID() + "@client.example.org";
		Login login = registerUnverified(address);
		String token = receiveToken(address, "/confirmer-email#");
		mvc.perform(get("/api/auth/session").cookie(login.access())).andExpect(jsonPath("$.account.emailVerified").value(false));
		String waiting = createRequest(login, true, null);
		String draft = createRequest(login, false, null);
		find(login, waiting).andExpect(jsonPath("$.status").value("DRAFT")).andExpect(jsonPath("$.awaitingEmail").value(true));
		find(admin, "/api/admin/requests/", waiting).andExpect(status().isNotFound());

		resetPassword(token, PASSWORD).andExpect(status().isGone()); // Un lien ne sert qu'à son propre usage
		String body = "{\"token\": \"%s\"}".formatted(token);
		use("verify-email", body).andExpect(status().isNoContent());
		use("verify-email", body).andExpect(status().isGone());

		mvc.perform(get("/api/auth/session").cookie(login.access())).andExpect(jsonPath("$.account.emailVerified").value(true));
		find(login, waiting).andExpect(jsonPath("$.status").value("SUBMITTED")).andExpect(jsonPath("$.awaitingEmail").value(false));
		find(login, draft).andExpect(jsonPath("$.status").value("DRAFT"));
		find(admin, "/api/admin/requests/", waiting).andExpect(status().isOk());
	}

	@Test
	void limitsTheNumberOfConfirmationEmails() throws Exception {
		String address = UUID.randomUUID() + "@client.example.org";
		Login login = registerUnverified(address);
		send(null, post("/api/verification-email")).andExpect(status().isUnauthorized());
		send(login, post("/api/verification-email")).andExpect(status().isNoContent());
		send(login, post("/api/verification-email")).andExpect(status().isNoContent());
		send(login, post("/api/verification-email")).andExpect(status().isTooManyRequests());
	}

	@Test
	void replacesAForgottenPasswordAndEndsEveryLogin() throws Exception {
		for (int attempt = 0; attempt < 5; attempt++) {
			attemptLogin(email, "mauvais");
		}
		forgotPassword(email.toUpperCase()).andExpect(status().isNoContent());
		String token = receiveToken(email, "/nouveau-mot-de-passe#");
		resetPassword(token, "court").andExpect(status().isBadRequest());
		resetPassword(token, "un-nouveau-mot-de-passe").andExpect(status().isNoContent());
		resetPassword(token, "encore-un-mot-de-passe").andExpect(status().isGone());

		refresh(customer.refresh()).andExpect(status().isUnauthorized());
		attemptLogin(email, PASSWORD).andExpect(status().isUnauthorized());
		login(email, "un-nouveau-mot-de-passe");
	}

	@Test
	void resettingThePasswordAlsoConfirmsTheEmail() throws Exception {
		String address = UUID.randomUUID() + "@client.example.org";
		String reference = createRequest(registerUnverified(address), true, null);
		forgotPassword(address);
		resetPassword(receiveToken(address, "/nouveau-mot-de-passe#"), "un-nouveau-mot-de-passe").andExpect(status().isNoContent());
		find(login(address, "un-nouveau-mot-de-passe"), reference).andExpect(jsonPath("$.status").value("SUBMITTED"));
	}

	@Test
	void anExpiredLinkChangesNothing() throws Exception {
		forgotPassword(email);
		String token = receiveToken(email, "/nouveau-mot-de-passe#");
		database.sql("update email_link set expires_at = now(6) - interval 1 day where purpose = 'RESET_PASSWORD'").update();
		resetPassword(token, "un-nouveau-mot-de-passe").andExpect(status().isGone());
		login(email, PASSWORD);
	}

	@Test
	void neverTellsWhetherAnAccountExists() throws Exception {
		String unknown = UUID.randomUUID() + "@client.example.org";
		forgotPassword(unknown).andExpect(status().isNoContent());
		for (int attempt = 0; attempt < 5; attempt++) {
			forgotPassword(email).andExpect(status().isNoContent());
		}
		assertThat(database.sql("select count(*) from email_link link join account on account.id = link.account_id where account.email = ? and purpose = 'RESET_PASSWORD'")
			.param(email).query(Integer.class).single()).isEqualTo(3);
	}

	@Test
	void anAdministratorNeedsALongerPassword() throws Exception {
		forgotPassword("admin@test.example.org");
		String token = receiveToken("admin@test.example.org", "/nouveau-mot-de-passe#");
		resetPassword(token, "dix-caract").andExpect(status().isBadRequest());
		login("admin@test.example.org", "un-mot-de-passe-long");
	}

	@Test
	void refusesASecondAccountWithTheSameEmail() throws Exception {
		attemptRegistration(email.toUpperCase(), PASSWORD).andExpect(status().isConflict());
		attemptRegistration("court@client.example.org", "court").andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.password").exists());
	}

	/* ---------- Saisie et fichiers ---------- */

	@Test
	void refusesFilesThatAreNotWhatTheyClaim() throws Exception {
		String reference = createRequest(customer, true, null);
		decide(reference, "REQUEST_PAYMENT", "", null);
		sendProof(customer, reference, "virement.pdf", "<script>".getBytes()).andExpect(status().isBadRequest());
		sendProof(customer, reference, "virement.html", PDF).andExpect(status().isBadRequest());
		sendProof(customer, reference, "virement.pdf", new byte[0]).andExpect(status().isBadRequest());
		find(customer, reference).andExpect(jsonPath("$.status").value("AWAITING_PAYMENT"));
	}

	@Test
	void refusesAnIncompleteOrder() throws Exception {
		String order = orderJson(true, 20, 15).replace("\"crc-demo\"", "\"CRC démo\"").replace("\"consent\": true", "\"consent\": false");
		MockMultipartFile part = new MockMultipartFile("order", "", MediaType.APPLICATION_JSON_VALUE, order.getBytes());
		send(customer, multipart("/api/requests").file(part))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.errors['form.subdomain']").exists())
			.andExpect(jsonPath("$.errors.consent").exists());
	}

	/* ---------- Notifications, e-mails et contact ---------- */

	@Test
	void informsTheCustomerAndTheAdministrator() throws Exception {
		String reference = createRequest(customer, true, null);
		decide(reference, "REQUEST_PAYMENT", "Sous 30 jours", null);

		String list = mvc.perform(get("/api/notifications").cookie(customer.access())).andExpect(jsonPath("$", hasSize(2)))
			.andExpect(jsonPath("$[0].message").value("Les instructions de paiement sont disponibles. Message : « Sous 30 jours »"))
			.andReturn().getResponse().getContentAsString();
		int id = JsonPath.read(list, "$[0].id");
		send(admin, post("/api/notifications/{id}/read", id)).andExpect(status().isForbidden());
		send(customer, post("/api/notifications/{id}/read", id)).andExpect(status().isNoContent());
		mvc.perform(get("/api/notifications").cookie(customer.access())).andExpect(jsonPath("$[*].read", contains(true, false)));

		ArgumentCaptor<MimeMessage> sent = ArgumentCaptor.forClass(MimeMessage.class);
		verify(mail, timeout(5000).times(4)).send(sent.capture());
		List<String> recipients = sent.getAllValues().stream().filter(message -> !isLinkMail(message)).flatMap(ApiTests::recipients).toList();
		assertThat(recipients).containsExactlyInAnyOrder("camille@client.example.org", "camille@client.example.org", "admin@test.example.org");
	}

	@Test
	void keepsContactMessagesForTheAdministrator() throws Exception {
		String message = "{\"name\": \"Camille\", \"email\": \"camille@client.example.org\", \"topic\": \"Autre question\", \"message\": \"Bonjour %s\"}".formatted(email);
		send(null, json(post("/api/contact"), message)).andExpect(status().isNoContent());
		mvc.perform(get("/api/admin/messages").cookie(admin.access())).andExpect(jsonPath("$[*].message", hasItem("Bonjour " + email)));
		verify(mail, timeout(5000).atLeast(1)).send(any(MimeMessage.class));
	}

	@Test
	void savesTheProfile() throws Exception {
		send(customer, json(put("/api/profile"), profileJson("Nouvelle organisation"))).andExpect(status().isNoContent());
		mvc.perform(get("/api/auth/session").cookie(customer.access()))
			.andExpect(jsonPath("$.account.role").value("CUSTOMER"))
			.andExpect(jsonPath("$.account.profile.organization").value("Nouvelle organisation"));
		mvc.perform(get("/api/auth/session")).andExpect(jsonPath("$.account").isEmpty());
	}

	/* ---------- Outils ---------- */

	private static boolean isLinkMail(MimeMessage message) {
		return text(message).contains("/confirmer-email#");
	}

	private static Stream<String> recipients(MimeMessage message) {
		try {
			return Stream.of(message.getAllRecipients()).map(Object::toString);
		} catch (jakarta.mail.MessagingException exception) {
			throw new IllegalStateException(exception);
		}
	}

	private Login register(String address) throws Exception {
		Login login = registerUnverified(address);
		use("verify-email", "{\"token\": \"%s\"}".formatted(receiveToken(address, "/confirmer-email#"))).andExpect(status().isNoContent());
		return login;
	}

	private Login registerUnverified(String address) throws Exception {
		attemptRegistration(address, PASSWORD).andExpect(status().isCreated());
		return login(address, PASSWORD);
	}

	private ResultActions use(String endpoint, String body) throws Exception {
		return send(null, json(post("/api/auth/" + endpoint), body));
	}

	private ResultActions forgotPassword(String address) throws Exception {
		return use("forgot-password", "{\"email\": \"%s\"}".formatted(address));
	}

	private ResultActions resetPassword(String token, String password) throws Exception {
		return use("reset-password", "{\"token\": \"%s\", \"password\": \"%s\"}".formatted(token, password));
	}

	/** Attend l'e-mail envoyé à cette adresse et lit le jeton de son lien. */
	private String receiveToken(String address, String path) {
		AtomicReference<String> token = new AtomicReference<>();
		verify(mail, timeout(5000).atLeastOnce()).send(argThat((MimeMessage message) -> {
			if (message == null || !recipients(message).toList().contains(address)) {
				return false;
			}
			Matcher link = Pattern.compile(Pattern.quote(path) + "([\\w-]{43})").matcher(text(message));
			if (!link.find()) {
				return false;
			}
			token.set(link.group(1));
			return true;
		}));
		return token.get();
	}

	private static String text(MimeMessage message) {
		try {
			Object content = message.getContent();
			while (content instanceof MimeMultipart parts) {
				content = parts.getBodyPart(0).getContent();
			}
			return content.toString();
		} catch (jakarta.mail.MessagingException | IOException exception) {
			throw new IllegalStateException(exception);
		}
	}

	private ResultActions attemptRegistration(String address, String password) throws Exception {
		return send(null, json(post("/api/auth/register"), "{\"email\": \"%s\", \"password\": \"%s\", \"profile\": %s}".formatted(address, password, profileJson("Clinique"))));
	}

	private Login login(String address, String password) throws Exception {
		return Login.from(attemptLogin(address, password).andExpect(status().isNoContent()).andReturn().getResponse());
	}

	private ResultActions attemptLogin(String address, String password) throws Exception {
		return send(null, json(post("/api/auth/login"), "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(address, password)));
	}

	private ResultActions refresh(Cookie refresh) throws Exception {
		return mvc.perform(post("/api/auth/refresh").cookie(refresh).with(csrf()));
	}

	private ResultActions send(Login session, AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
		if (session != null) {
			request.cookie(session.access());
		}
		return mvc.perform(request.with(csrf()));
	}

	private static AbstractMockHttpServletRequestBuilder<?> json(AbstractMockHttpServletRequestBuilder<?> request, String body) {
		return request.contentType(MediaType.APPLICATION_JSON).content(body);
	}

	private ResultActions find(Login session, String reference) throws Exception {
		return find(session, "/api/requests/", reference);
	}

	private ResultActions find(Login session, String path, String reference) throws Exception {
		return mvc.perform(get(path + reference).cookie(session.access()));
	}

	private String createRequest(Login session, boolean submit, MockMultipartFile logo) throws Exception {
		var request = multipart("/api/requests").file(order(submit, 20, 15));
		if (logo != null) {
			request.file(logo);
		}
		String body = send(session, request).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return JsonPath.read(body, "$.reference");
	}

	private ResultActions decide(String reference, String action, String message, String amount) throws Exception {
		return send(admin, json(post("/api/admin/requests/{reference}/decisions", reference),
				"{\"action\": \"%s\", \"message\": \"%s\", \"amount\": %s}".formatted(action, message, amount)));
	}

	private ResultActions sendProof(Login session, String reference, String name, byte[] file) throws Exception {
		return send(session, multipart("/api/requests/{reference}/proofs", reference)
			.file(new MockMultipartFile("payment", "", MediaType.APPLICATION_JSON_VALUE, "{\"method\": \"BANK_TRANSFER\", \"paidAmount\": 1200.5}".getBytes()))
			.file(new MockMultipartFile("file", name, "application/pdf", file)));
	}

	private static MockMultipartFile logo() {
		return new MockMultipartFile("logo", "logo.png", "image/png", PNG);
	}

	private static MockMultipartFile order(boolean submit, int trials, int users) {
		return new MockMultipartFile("order", "", MediaType.APPLICATION_JSON_VALUE, orderJson(submit, trials, users).getBytes());
	}

	private static String profileJson(String organization) {
		return "{\"fullName\": \"Camille\", \"organization\": \"%s\", \"contactEmail\": \"camille@client.example.org\", \"country\": \"France\"}".formatted(organization);
	}

	private static String orderJson(boolean submit, int trials, int users) {
		return """
				{"trials": %d, "users": %d, "consent": true, "keepLogo": true, "submit": %s, "form": {
				"organization": "Clinique", "structureType": "Centre investigateur", "country": "France", "fullName": "Camille",
				"email": "camille@client.example.org", "instanceName": "CRC", "subdomain": "crc-demo", "language": "fr",
				"mandatoryCriteria": false, "visitAlerts": true, "preBilling": false, "color": "#116344", "dateFormat": "JJ/MM/AAAA"}}
				""".formatted(trials, users, submit);
	}
}
