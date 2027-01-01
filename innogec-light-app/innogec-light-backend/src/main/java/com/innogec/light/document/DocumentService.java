package com.innogec.light.document;

import java.time.Instant;
import java.util.UUID;

import com.innogec.light.account.AccountPrincipal;
import com.innogec.light.config.BusinessException;
import com.innogec.light.request.SubscriptionRequest;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class DocumentService {

	record File(String name, String mime, byte[] content) {
	}

	private final EntityManager entities;

	DocumentService(EntityManager entities) {
		this.entities = entities;
	}

	/** Enregistre le fichier dans la même transaction que le changement de statut qui l'accompagne. */
	public Document store(SubscriptionRequest request, Document.Type type, Upload upload, Instant at) {
		Document document = new Document(request, type, upload, at);
		entities.persist(document);
		if (!upload.isSample()) {
			entities.persist(new DocumentContent(document.getId(), upload.content()));
		}
		return document;
	}

	/** Réservé au client propriétaire et à l'administration, qui ne voit pas les brouillons. */
	@Transactional(readOnly = true)
	File open(AccountPrincipal viewer, UUID id) {
		Document document = entities.find(Document.class, id);
		DocumentContent content = entities.find(DocumentContent.class, id);
		if (document == null || content == null || !canRead(viewer, document.getRequest())) {
			throw BusinessException.notFound("Document introuvable.");
		}
		return new File(document.getName(), document.getMime(), content.getContent());
	}

	private static boolean canRead(AccountPrincipal viewer, SubscriptionRequest request) {
		return viewer.isAdmin() ? !request.isDraft() : request.getCustomer().getId().equals(viewer.id());
	}
}
