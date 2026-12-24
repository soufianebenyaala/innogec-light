/*
 * Zone de dépôt d’un fichier : contrôle, aperçu, remplacement et retrait.
 * Le HTML de la zone est créé ici, pour servir au justificatif comme aux autres documents.
 */
const Upload = (() => {
  const { createElement } = Dom;
  const { types, maxBytes } = PAYMENT_CONFIG.proof;
  const FORMATS = 'PDF, JPG, JPEG ou PNG';

  const findType = (name) => {
    const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    return types.find(({ extensions }) => extensions.includes(extension));
  };
  const typeLabel = (mime) => types.find((type) => type.mime === mime)?.label || mime;

  async function hasSignature(file, signature) {
    const bytes = new Uint8Array(await file.slice(0, signature.length).arrayBuffer());
    return signature.every((byte, index) => bytes[index] === byte);
  }

  /* Renvoie un message d’erreur, ou '' si le fichier est accepté. */
  async function check(file) {
    const type = findType(file.name);
    if (!type) return `Ce format n’est pas accepté. Choisissez un fichier ${FORMATS}.`;
    if (file.type !== type.mime) return `Le contenu de ce fichier ne correspond pas à son extension. Choisissez un fichier ${FORMATS}.`;
    if (file.size === 0) return 'Ce fichier est vide. Choisissez un autre fichier.';
    if (file.size > maxBytes) return `Ce fichier pèse ${Format.size(file.size)}. La limite est de ${Format.size(maxBytes)}.`;
    try {
      if (await hasSignature(file, type.signature)) return '';
    } catch {
      return 'Ce fichier n’a pas pu être lu. Réessayez ou choisissez-en un autre.';
    }
    return `Ce fichier est endommagé ou n’est pas un vrai ${type.label}. Choisissez un autre fichier.`;
  }

  /* isDuplicate(file) : renvoie true si ce fichier a déjà été envoyé. */
  function create(container, { id, label, missingMessage, isDuplicate = () => false }) {
    let selected = null; // { name, blob }
    let previewUrl = null;
    let checkId = 0;

    const input = createElement('input', {
      className: 'visually-hidden',
      attributes: { type: 'file', id, 'aria-label': label, 'aria-describedby': `${id}-help ${id}-error` },
    });
    input.accept = types.flatMap(({ mime, extensions }) => [mime, ...extensions.map((extension) => `.${extension}`)]).join(',');
    const error = createElement('p', { className: 'error', attributes: { id: `${id}-error`, role: 'alert' } });

    const empty = createElement('div', { className: 'dropzone__empty' },
      Icons.create('upload'),
      createElement('p', {}, createElement('strong', { text: 'Déposez votre fichier ici' }), ' ou'),
      createElement('label', { className: 'button button--outline', text: 'Parcourir mes fichiers', attributes: { for: id } }));

    const image = createElement('img', { attributes: { alt: 'Aperçu du fichier choisi' } });
    const icon = createElement('span', { className: 'dropzone__file-icon' }, Icons.create('file'));
    const name = createElement('strong');
    const meta = createElement('span');
    const openLink = createElement('a', { text: 'Ouvrir le fichier', attributes: { target: '_blank', rel: 'noopener' } });
    const replace = createElement('button', { className: 'link-button', text: 'Remplacer', attributes: { type: 'button' } });
    const remove = createElement('button', { className: 'link-button', text: 'Retirer', attributes: { type: 'button' } });
    const filled = createElement('div', { className: 'dropzone__file' },
      image, icon,
      createElement('div', { className: 'dropzone__text' }, name, meta, openLink),
      createElement('div', { className: 'dropzone__actions' }, replace, remove));

    const zone = createElement('div', { className: 'dropzone' }, input, empty, filled);
    container.replaceChildren(zone,
      createElement('p', { className: 'help', text: `${FORMATS}, ${Format.size(maxBytes)} maximum.`, attributes: { id: `${id}-help` } }), error);

    function setError(message) {
      error.textContent = message;
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }

    function render() {
      empty.hidden = Boolean(selected);
      filled.hidden = !selected;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = selected ? URL.createObjectURL(selected.blob) : null;
      if (!selected) return;
      const isImage = selected.blob.type.startsWith('image/');
      image.hidden = !isImage;
      icon.hidden = isImage;
      if (isImage) image.src = previewUrl;
      name.textContent = selected.name;
      meta.textContent = `${typeLabel(selected.blob.type)}, ${Format.size(selected.blob.size)}. Prêt à être envoyé.`;
      openLink.href = previewUrl;
    }

    /* Un fichier refusé ne remplace pas celui qui était déjà accepté. */
    async function choose(file) {
      checkId += 1;
      const currentCheck = checkId;
      const message = await check(file) || (isDuplicate(file) ? 'Vous avez déjà envoyé ce fichier. Choisissez un autre justificatif.' : '');
      if (currentCheck !== checkId) return; // Un autre fichier a été choisi entre-temps.
      setError(message);
      if (message) return;
      selected = { name: file.name, blob: file };
      render();
    }

    function clear() {
      checkId += 1;
      selected = null;
      setError('');
      render();
    }

    function validate() {
      if (!selected && !error.textContent) setError(missingMessage);
      if (!selected) input.focus();
      return Boolean(selected);
    }

    input.addEventListener('change', () => {
      const [file] = input.files;
      input.value = ''; // Permet de choisir à nouveau le même fichier.
      if (file) choose(file);
    });
    replace.addEventListener('click', () => input.click());
    remove.addEventListener('click', () => {
      clear();
      input.focus();
    });

    let depth = 0; // dragenter et dragleave se déclenchent aussi sur les enfants.
    const setActive = (active) => zone.classList.toggle('is-dragging', active);
    zone.addEventListener('dragenter', (event) => {
      event.preventDefault();
      depth += 1;
      setActive(true);
    });
    zone.addEventListener('dragover', (event) => event.preventDefault());
    zone.addEventListener('dragleave', () => {
      depth -= 1;
      if (depth <= 0) setActive(false);
    });
    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      depth = 0;
      setActive(false);
      const { files } = event.dataTransfer;
      if (files.length > 1) setError('Déposez un seul fichier à la fois.');
      else if (files.length === 1) choose(files[0]);
    });
    render();

    return { clear, validate, get file() { return selected; } };
  }

  return { create, typeLabel };
})();
