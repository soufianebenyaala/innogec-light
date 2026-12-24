/* Détail d’une demande, côté client. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { account } = Shell;
  const reference = new URLSearchParams(window.location.search).get('ref');
  let upload = null;

  /* Le motif ou la question de l’équipe reste visible tant que le client doit agir. */
  function renderStatus(request) {
    const status = Workflow.describeStatus(request);
    const needsAttention = request.status === 'info_requested' || request.status === 'rejected' || request.paymentStatus === 'rejected';
    const lastMessage = request.timeline.findLast(({ by, message }) => by === 'admin' && message);
    byId('status-card').replaceChildren(
      Components.statusBadge(request),
      createElement('p', { className: 'status-card__text', text: status.text }),
      needsAttention && lastMessage ? createElement('div', { className: 'callout callout--warning' },
        createElement('strong', { text: 'Message de notre équipe' }), createElement('p', { text: lastMessage.message })) : '',
      createElement('p', { className: 'status-card__next' }, createElement('strong', { text: 'Et maintenant ? ' }), status.next),
      createElement('div', { className: 'actions' }, ...actionsFor(request)));
  }

  function actionsFor(request) {
    if (request.status === 'draft') {
      const send = createElement('button', { className: 'button button--primary', text: 'Envoyer la demande', attributes: { type: 'button' } });
      send.addEventListener('click', () => Components.dialog({
        title: 'Envoyer cette demande ?',
        text: 'Notre équipe pourra alors l’examiner. Démonstration : rien ne quitte ce navigateur.',
        confirmLabel: 'Envoyer',
        onConfirm: () => Shell.run(() => Requests.perform(reference, 'submit'), 'Votre demande est envoyée.'),
      }));
      const remove = createElement('button', { className: 'link-button', text: 'Supprimer le brouillon', attributes: { type: 'button' } });
      remove.addEventListener('click', () => Components.dialog({
        title: 'Supprimer ce brouillon ?',
        text: 'Cette suppression est définitive.',
        confirmLabel: 'Supprimer',
        danger: true,
        onConfirm() {
          Requests.deleteDraft(reference);
          window.location.href = 'requests.html';
        },
      }));
      return [send, Components.link('Modifier', `../index.html?brouillon=${reference}#demande`, 'button button--outline'), remove];
    }
    if (request.status === 'awaiting_payment') return [Components.link('Voir les instructions de paiement', `payments.html?ref=${reference}`, 'button button--primary')];
    if (request.status === 'info_requested') return [Components.link('Répondre', '#echanges', 'button button--primary')];
    return [];
  }

  function renderPayment(request) {
    const { payment } = request;
    const list = byId('payment-summary');
    Dom.fillSummary(list, [
      ['Référence', payment.requestedAt && payment.reference],
      ['Montant', payment.requestedAt && Format.amount(payment.amount)],
      ['Justificatifs envoyés', payment.submissions.length && String(payment.submissions.length)],
    ]);
    byId('payment-badge').replaceChildren(Components.paymentBadge(request));
    byId('payment-link').hidden = !payment.requestedAt;
    byId('payment-link').href = `payments.html?ref=${reference}`;
  }

  function renderReply(request) {
    const isAnswer = request.status === 'info_requested';
    byId('reply-form').hidden = request.status === 'draft';
    byId('reply-label').textContent = isAnswer ? 'Votre réponse' : 'Ajouter un commentaire';
    byId('reply-file').hidden = !isAnswer;
    byId('reply-submit').textContent = isAnswer ? 'Envoyer ma réponse' : 'Envoyer le commentaire';
  }

  function render() {
    const request = Requests.find(account, reference);
    byId('request-missing').hidden = Boolean(request);
    byId('request-content').hidden = !request;
    if (!request) {
      byId('request-missing').replaceChildren(Components.emptyState('search', 'Demande introuvable', 'Cette référence n’existe pas dans votre espace.', { label: 'Voir mes demandes', href: 'requests.html' }));
      return;
    }
    document.title = `Demande ${request.reference}, Innogec Light`;
    byId('request-title').textContent = `Demande ${request.reference}`;
    byId('request-subtitle').textContent = `${request.organizationName}, créée le ${Format.date(request.createdAt)}`;
    renderStatus(request);
    byId('request-tracker').replaceChildren(Components.tracker(request));
    byId('request-timeline').replaceChildren(Components.timeline(request));
    byId('request-conversation').replaceChildren(Components.conversation(request, 'customer'));
    byId('request-cards').replaceChildren(...Components.detailCards(request, ['subscription', 'organization', 'contact', 'configuration', 'message']));
    byId('request-documents').replaceChildren(Components.documentList(Requests.documentsOf(request), request));
    renderPayment(request);
    renderReply(request);
  }

  byId('reply-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const field = byId('reply');
    const text = field.value.trim();
    const isAnswer = Requests.find(account, reference).status === 'info_requested';
    const file = isAnswer ? upload.file : null;
    Dom.setFieldError(field, text || file ? '' : 'Écrivez votre message avant de l’envoyer.');
    if (!text && !file) {
      field.focus();
      return;
    }
    const button = byId('reply-submit');
    button.disabled = true;
    try {
      await Shell.run(
        () => (isAnswer ? Requests.perform(reference, 'answerInfo', { message: text, upload: file }) : Requests.addComment(reference, { by: 'customer', text })),
        isAnswer ? 'Votre réponse est enregistrée.' : 'Votre commentaire est ajouté.',
      );
      field.value = '';
      upload.clear();
    } catch (error) {
      Components.toast(error.message, 'danger');
    } finally {
      button.disabled = false;
    }
  });

  upload = Upload.create(byId('reply-upload'), { id: 'reply-document', label: 'Document à joindre, facultatif', missingMessage: '' });
  Shell.start({ render });
})();
