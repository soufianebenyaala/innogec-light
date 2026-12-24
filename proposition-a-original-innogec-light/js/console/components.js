/* Composants d’affichage communs aux pages de la console. */
const Components = (() => {
  const { createElement, byId } = Dom;

  function badge({ label, tone, icon }) {
    return createElement('span', { className: `badge badge--${tone}` }, Icons.create(icon), createElement('span', { text: label }));
  }
  const statusBadge = (request) => badge(WORKFLOW_CONFIG.statuses[request.status]);
  const paymentBadge = (request) => badge(WORKFLOW_CONFIG.paymentStatuses[request.paymentStatus]);
  const documentBadge = (document) => badge(WORKFLOW_CONFIG.documentStatuses[document.status]);

  /* columns : [{ label, cell(row) }]. Sur mobile, chaque ligne devient une carte. */
  function table(caption, columns, rows) {
    const cellOf = (column, row) => {
      const content = column.cell(row);
      return createElement('td', { attributes: { 'data-label': column.label } }, content || '–');
    };
    return createElement('div', { className: 'table-wrap' },
      createElement('table', { className: 'table' },
        createElement('caption', { className: 'visually-hidden', text: caption }),
        createElement('thead', {}, createElement('tr', {}, ...columns.map(({ label }) => createElement('th', { text: label, attributes: { scope: 'col' } })))),
        createElement('tbody', {}, ...rows.map((row) => createElement('tr', {}, ...columns.map((column) => cellOf(column, row)))))));
  }

  function emptyState(icon, title, text, action) {
    return createElement('div', { className: 'empty' },
      createElement('span', { className: 'empty__icon' }, Icons.create(icon)),
      createElement('h3', { text: title }),
      createElement('p', { text }),
      action && createElement('a', { className: 'button button--outline', text: action.label, attributes: { href: action.href } }));
  }

  /* Étapes franchies et étapes à venir, clairement distinguées. */
  function tracker(request) {
    const NOTES = { done: 'Étape franchie', current: 'Étape en cours', todo: 'À venir', stopped: 'Non atteinte' };
    return createElement('ol', { className: 'tracker', attributes: { 'aria-label': 'Avancement de la demande' } },
      ...Workflow.progress(request).map(({ label, state, at }) => createElement('li', { className: `tracker__step is-${state}` },
        createElement('span', { className: 'tracker__mark', attributes: { 'aria-hidden': 'true' } }),
        createElement('strong', { text: label }),
        createElement('small', { text: at ? Format.date(at) : NOTES[state] }),
        at && createElement('span', { className: 'visually-hidden', text: NOTES[state] }))));
  }

  /* Historique : uniquement ce qui a réellement eu lieu, du plus récent au plus ancien. */
  function timeline(request) {
    const authors = { customer: 'Client', admin: 'Équipe Innogec Light' };
    return createElement('ol', { className: 'timeline' }, ...[...request.timeline].reverse().map((event) => (
      createElement('li', { className: `timeline__item tone-${WORKFLOW_CONFIG.statuses[event.status].tone}` },
        createElement('strong', { text: event.label }),
        createElement('span', { text: `${Format.dateTime(event.at)}, ${authors[event.by]}` })))));
  }

  /* viewer : rôle de la personne qui lit, pour distinguer ses propres messages. */
  function conversation(request, viewer) {
    const messages = Workflow.conversation(request);
    if (!messages.length) return createElement('p', { className: 'muted', text: 'Aucun message pour le moment.' });
    const names = { customer: request.form.fullName, admin: 'Équipe Innogec Light' };
    return createElement('ol', { className: 'conversation' }, ...messages.map(({ by, text, at, context }) => (
      createElement('li', { className: `message${by === viewer ? ' message--mine' : ''}` },
        createElement('p', { className: 'message__meta' },
          createElement('strong', { text: by === viewer ? 'Vous' : names[by] }),
          createElement('span', { text: Format.dateTime(at) })),
        context && createElement('p', { className: 'message__context', text: context }),
        createElement('p', { className: 'message__text', text })))));
  }

  /* Rubriques d’une demande sous forme de cartes. */
  function detailCards(request, names) {
    const sections = Describe.sections(request);
    return names.map((name) => sections[name]).filter(({ rows }) => rows.some(([, value]) => value)).map(({ title, rows }) => {
      const list = createElement('dl', { className: 'summary' });
      Dom.fillSummary(list, rows);
      return createElement('section', { className: 'panel' }, createElement('h2', { text: title }), list);
    });
  }

  /* ---------- Messages éphémères ---------- */

  function toast(text, tone = 'success') {
    let region = byId('toasts');
    if (!region) {
      region = createElement('div', { className: 'toasts', attributes: { id: 'toasts', role: 'status' } });
      document.body.append(region);
    }
    const node = createElement('p', { className: `toast toast--${tone}` }, Icons.create(tone === 'success' ? 'check' : 'alert'), createElement('span', { text }));
    region.append(node);
    setTimeout(() => node.remove(), 5000);
  }

  /* ---------- Fenêtre de confirmation ---------- */

  /*
   * fields : [{ id, label, type: 'textarea' | 'select' | 'text', options, required, help, value, validate(value) }]
   * onConfirm(values) peut renvoyer une promesse ; une erreur garde la fenêtre ouverte.
   */
  function dialog({ title, text, fields = [], confirmLabel, danger = false, onConfirm }) {
    const inputs = new Map();
    const rows = fields.map((field) => {
      const id = `dialog-${field.id}`;
      const tag = field.type === 'text' ? 'input' : field.type;
      const input = createElement(tag, { attributes: { id, name: field.id, 'aria-describedby': `${id}-error${field.help ? ` ${id}-help` : ''}` } });
      if (field.type === 'select') Dom.fillSelect(input, field.options);
      if (field.type === 'textarea') input.rows = 4;
      if (field.required) input.required = true;
      if (field.value) input.value = field.value;
      input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) check(field); });
      inputs.set(field.id, input);
      const label = createElement('label', { text: `${field.label} `, attributes: { for: id } },
        field.required && createElement('span', { className: 'required', text: '*', attributes: { 'aria-hidden': 'true' } }));
      return createElement('div', { className: 'field' }, label, input,
        field.help && createElement('p', { className: 'help', text: field.help, attributes: { id: `${id}-help` } }),
        createElement('p', { className: 'error', attributes: { id: `${id}-error` } }));
    });

    function check(field) {
      const input = inputs.get(field.id);
      const value = input.value.trim();
      const message = field.required && !value ? 'Ce champ est nécessaire.' : field.validate?.(value) || '';
      Dom.setFieldError(input, message);
      return !message;
    }

    const status = createElement('p', { className: 'form-status', attributes: { role: 'alert' } });
    const confirm = createElement('button', { className: `button ${danger ? 'button--danger' : 'button--primary'}`, text: confirmLabel, attributes: { type: 'submit' } });
    const cancel = createElement('button', { className: 'button button--outline', text: 'Annuler', attributes: { type: 'button' } });
    const form = createElement('form', { attributes: { novalidate: '' } }, ...rows, status, createElement('div', { className: 'actions' }, confirm, cancel));
    const node = createElement('dialog', { className: 'dialog', attributes: { 'aria-labelledby': 'dialog-title' } },
      createElement('h2', { text: title, attributes: { id: 'dialog-title' } }), text && createElement('p', { text }), form);

    cancel.addEventListener('click', () => node.close());
    node.addEventListener('close', () => node.remove());
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const invalid = fields.filter((field) => !check(field));
      if (invalid.length) {
        inputs.get(invalid[0].id).focus();
        return;
      }
      confirm.disabled = true;
      try {
        await onConfirm(Object.fromEntries([...inputs].map(([id, input]) => [id, input.value.trim()])));
        node.close();
      } catch (error) {
        status.textContent = error.message;
        confirm.disabled = false;
      }
    });
    document.body.append(node);
    node.showModal();
  }

  /* ---------- Copie ---------- */

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Presse-papiers indisponible (page servie sans HTTPS) : ancienne méthode.
      const area = createElement('textarea', { className: 'visually-hidden' });
      area.value = text;
      document.body.append(area);
      area.select();
      const isCopied = document.execCommand('copy');
      area.remove();
      return isCopied;
    }
  }

  function copyButton(label, text) {
    const caption = createElement('span', { text: 'Copier' });
    const button = createElement('button', { className: 'copy-button', attributes: { type: 'button', 'aria-label': `Copier : ${label}` } }, Icons.create('copy'), caption);
    button.addEventListener('click', async () => {
      const isCopied = await copyText(text);
      button.focus();
      toast(isCopied ? `${label} : copié` : `${label} : copie impossible`, isCopied ? 'success' : 'danger');
    });
    return button;
  }

  /* ---------- Documents ---------- */

  async function openFile(document) {
    // L’onglet est ouvert tout de suite : après une attente, le navigateur le bloquerait.
    const tab = window.open('', '_blank');
    const blob = await Files.get(document.id);
    if (!blob) {
      tab?.close();
      toast(document.isSample ? 'Document fictif : aucun fichier à ouvrir.' : 'Ce fichier n’est plus disponible dans ce navigateur. Il doit être envoyé à nouveau.', 'danger');
      return;
    }
    const url = URL.createObjectURL(blob);
    if (tab) tab.location = url;
    else Dom.downloadBlob(blob, document.name);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function documentAction(document, request) {
    if (document.type === 'instructions') {
      return createElement('a', { className: 'text-link', text: 'Consulter', attributes: { href: `payments.html?ref=${request.reference}` } });
    }
    const isSummary = document.type === 'summary';
    const button = createElement('button', { className: 'link-button', text: isSummary ? 'Télécharger' : 'Ouvrir', attributes: { type: 'button', 'aria-label': `${isSummary ? 'Télécharger' : 'Ouvrir'} ${document.name}` } });
    button.addEventListener('click', () => (isSummary
      ? Dom.downloadBlob(Describe.summaryFile(request), `recapitulatif-${request.reference}.html`)
      : openFile(document)));
    return button;
  }

  function documentList(documents, request) {
    if (!documents.length) return createElement('p', { className: 'muted', text: 'Aucun document pour le moment.' });
    return createElement('ul', { className: 'document-list' }, ...documents.map((document) => createElement('li', {},
      Icons.create('file'),
      createElement('div', {},
        createElement('strong', { text: document.name }),
        createElement('span', { text: `${WORKFLOW_CONFIG.documentTypes[document.type]}, ${Format.date(document.at)}` })),
      documentBadge(document),
      documentAction(document, request))));
  }

  const link = (text, href, className = 'text-link') => createElement('a', { className, text, attributes: { href } });

  return {
    badge, statusBadge, paymentBadge, documentBadge, table, emptyState, tracker, timeline, conversation, detailCards,
    toast, dialog, copyButton, documentAction, documentList, link,
  };
})();
