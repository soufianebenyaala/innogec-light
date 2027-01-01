package com.innogec.light.request;

import static com.innogec.light.request.RequestStatus.APPROVED;
import static com.innogec.light.request.RequestStatus.AWAITING_PAYMENT;
import static com.innogec.light.request.RequestStatus.COMPLETED;
import static com.innogec.light.request.RequestStatus.DRAFT;
import static com.innogec.light.request.RequestStatus.INFO_REQUESTED;
import static com.innogec.light.request.RequestStatus.PAYMENT_APPROVED;
import static com.innogec.light.request.RequestStatus.PAYMENT_UNDER_VERIFICATION;
import static com.innogec.light.request.RequestStatus.PROOF_SUBMITTED;
import static com.innogec.light.request.RequestStatus.REJECTED;
import static com.innogec.light.request.RequestStatus.SUBMITTED;

import java.util.Set;

import com.innogec.light.account.Role;

/**
 * Parcours d'une demande. Chaque changement de statut vient d'une action du client ou de l'administration :
 * aucune décision n'est automatique, en particulier la validation d'un paiement.
 * Un statut d'arrivée null signifie « statut de paiement inchangé » ou, pour ANSWER_INFO, « retour au statut précédent ».
 */
public enum Action {

	SUBMIT(Role.CUSTOMER, Set.of(DRAFT), SUBMITTED, null, false, "Demande envoyée",
			"Votre demande est envoyée", "Notre équipe va l’examiner."),
	SUBMIT_PROOF(Role.CUSTOMER, Set.of(AWAITING_PAYMENT), PROOF_SUBMITTED, PaymentStatus.PROOF_SUBMITTED, false, "Justificatif de paiement envoyé",
			"Votre justificatif est enregistré", "Il attend d’être examiné par notre équipe."),
	ANSWER_INFO(Role.CUSTOMER, Set.of(INFO_REQUESTED), null, null, false, "Informations complémentaires envoyées", null, null),

	REQUEST_PAYMENT(Role.ADMIN, Set.of(SUBMITTED), AWAITING_PAYMENT, PaymentStatus.AWAITING_PAYMENT, false, "Paiement demandé",
			"Votre demande est en attente de paiement", "Les instructions de paiement sont disponibles."),
	CONFIRM_PROOF(Role.ADMIN, Set.of(PROOF_SUBMITTED), PAYMENT_UNDER_VERIFICATION, PaymentStatus.UNDER_VERIFICATION, false,
			"Justificatif reçu, vérification en cours",
			"Votre paiement est en vérification", "Notre équipe a bien reçu votre justificatif."),
	APPROVE_PAYMENT(Role.ADMIN, Set.of(PAYMENT_UNDER_VERIFICATION), PAYMENT_APPROVED, PaymentStatus.APPROVED, false, "Paiement validé",
			"Votre paiement est validé", "Votre demande attend maintenant son approbation finale."),
	REJECT_PAYMENT(Role.ADMIN, Set.of(PAYMENT_UNDER_VERIFICATION), AWAITING_PAYMENT, PaymentStatus.REJECTED, true, "Paiement refusé",
			"Votre paiement est refusé", "Consultez le motif et envoyez un nouveau justificatif."),
	REOPEN_PAYMENT(Role.ADMIN, Set.of(PAYMENT_APPROVED), PAYMENT_UNDER_VERIFICATION, PaymentStatus.UNDER_VERIFICATION, false,
			"Vérification du paiement rouverte",
			"Votre paiement est de nouveau en vérification", "Notre équipe effectue un contrôle supplémentaire."),
	APPROVE_REQUEST(Role.ADMIN, Set.of(PAYMENT_APPROVED), APPROVED, null, false, "Demande approuvée",
			"Votre demande est approuvée", "Notre équipe vous contacte pour la suite."),
	COMPLETE(Role.ADMIN, Set.of(APPROVED), COMPLETED, null, false, "Demande terminée",
			"Votre demande est terminée", "Vous pouvez consulter tout son historique."),
	REQUEST_INFO(Role.ADMIN, Set.of(SUBMITTED, AWAITING_PAYMENT, PROOF_SUBMITTED, PAYMENT_UNDER_VERIFICATION, PAYMENT_APPROVED),
			INFO_REQUESTED, null, true, "Informations complémentaires demandées",
			"Des informations sont nécessaires", "Notre équipe attend votre réponse pour continuer."),
	REJECT_REQUEST(Role.ADMIN,
			Set.of(SUBMITTED, INFO_REQUESTED, AWAITING_PAYMENT, PROOF_SUBMITTED, PAYMENT_UNDER_VERIFICATION, PAYMENT_APPROVED),
			REJECTED, null, true, "Demande refusée",
			"Votre demande est refusée", "Consultez le motif dans le détail de votre demande.");

	/** Première ligne de l'historique. Ce n'est pas une action : la demande n'existait pas encore. */
	static final String CREATED = "CREATE";

	private final Role by;
	private final Set<RequestStatus> from;
	private final RequestStatus to;
	private final PaymentStatus payment;
	private final boolean messageRequired;
	private final String event;
	private final String notificationTitle;
	private final String notificationText;

	Action(Role by, Set<RequestStatus> from, RequestStatus to, PaymentStatus payment, boolean messageRequired, String event,
			String notificationTitle, String notificationText) {
		this.by = by;
		this.from = from;
		this.to = to;
		this.payment = payment;
		this.messageRequired = messageRequired;
		this.event = event;
		this.notificationTitle = notificationTitle;
		this.notificationText = notificationText;
	}

	Role by() {
		return by;
	}

	boolean isPossibleFrom(RequestStatus status) {
		return from.contains(status);
	}

	RequestStatus to() {
		return to;
	}

	PaymentStatus payment() {
		return payment;
	}

	boolean isMessageRequired() {
		return messageRequired;
	}

	String notificationTitle() {
		return notificationTitle;
	}

	String notificationText() {
		return notificationText;
	}

	static String eventLabel(String action) {
		return CREATED.equals(action) ? "Demande créée" : valueOf(action).event;
	}
}
