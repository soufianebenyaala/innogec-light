/*
 * Fichier choisi dans une zone de dépôt : lecture locale avec avancement, puis aperçu dans une fenêtre.
 * Rien n’est transmis. Le contrôle et l’envoi du fichier restent dans upload.js.
 */
(() => {
  'use strict';

  const { createElement } = Dom;
  const MIN_DURATION = 700; // Un petit fichier se lit instantanément : l’avancement reste visible.

  /* Lit le fichier par morceaux et signale la part déjà lue, de 0 à 1. */
  async function read(url, onProgress) {
    const response = await fetch(url);
    const total = Number(response.headers.get('Content-Length'));
    const reader = response.body.getReader();
    let loaded = 0;
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      loaded += chunk.value.length;
      if (total) onProgress(loaded / total);
    }
  }

  function openPreview(url, name, isImage) {
    const close = createElement('button', { className: 'icon-button', attributes: { type: 'button', 'aria-label': 'Fermer l’aperçu' } }, Icons.create('close'));
    const view = isImage
      ? createElement('img', { attributes: { src: url, alt: `Aperçu de ${name}` } })
      : createElement('iframe', { attributes: { src: url, title: `Aperçu de ${name}` } });
    const dialog = createElement('dialog', { className: 'dialog preview', attributes: { 'aria-labelledby': 'preview-title' } },
      createElement('div', { className: 'preview__head' }, createElement('h2', { text: name, attributes: { id: 'preview-title' } }), close),
      createElement('div', { className: 'preview__view' }, view),
      createElement('p', { className: 'help' }, 'Aperçu local, le fichier n’a pas quitté cet appareil. ',
        createElement('a', { text: 'Ouvrir dans un nouvel onglet', attributes: { href: url, target: '_blank', rel: 'noopener' } })));
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  function enhance(link) {
    const card = link.closest('.dropzone__file');
    const url = link.href;
    let button = card.querySelector('.file-preview');
    if (!button) {
      button = createElement('button', { className: 'link-button file-preview', text: 'Aperçu', attributes: { type: 'button' } });
      link.before(button);
      card.append(createElement('div', { className: 'file-progress', attributes: { 'aria-hidden': 'true' } },
        createElement('span', { className: 'file-progress__bar' }), createElement('span', { className: 'file-progress__text' })));
    }
    button.onclick = () => openPreview(link.href, card.querySelector('strong').textContent, !card.querySelector('img').hidden);

    const progress = card.querySelector('.file-progress');
    const text = progress.querySelector('.file-progress__text');
    if (!Motion.canMove) {
      progress.hidden = true;
      return;
    }
    let ratio = 0;
    let start = null;
    read(url, (value) => { ratio = value; }).catch(() => {}).finally(() => { ratio = 1; });
    progress.classList.remove('is-done');
    function step(time) {
      if (link.href !== url) return; // Le fichier a été remplacé ou retiré.
      start ??= time;
      const shown = Math.min(ratio, (time - start) / MIN_DURATION);
      progress.style.setProperty('--ratio', shown);
      progress.classList.toggle('is-done', shown === 1);
      text.textContent = shown === 1 ? 'Fichier lu sur votre appareil' : `Lecture du fichier, ${Math.round(shown * 100)} %`;
      if (shown < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* upload.js change l’adresse de « Ouvrir le fichier » à chaque nouveau fichier. */
  new MutationObserver((records) => records.forEach(({ target }) => {
    if (target.matches('.dropzone__text a')) enhance(target);
  })).observe(document.body, { subtree: true, attributeFilter: ['href'] });
})();
