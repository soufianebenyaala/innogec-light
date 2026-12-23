/* Zone de dépôt du justificatif : contrôle, aperçu, remplacement et retrait du fichier. */
const ProofUpload = (() => {
  const { byId } = Dom;
  const { types, maxBytes } = PAYMENT_CONFIG.proof;
  const formats = 'PDF, JPG, JPEG ou PNG';

  let selected = null; // { name, blob }
  let previewUrl = null;
  let checkId = 0;
  let notifyChange = () => {};

  const findType = (name) => {
    const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    return types.find(({ extensions }) => extensions.includes(extension));
  };

  async function hasSignature(file, signature) {
    const bytes = new Uint8Array(await file.slice(0, signature.length).arrayBuffer());
    return signature.every((byte, index) => bytes[index] === byte);
  }

  /* Renvoie un message d’erreur, ou '' si le fichier est accepté. */
  async function check(file) {
    const type = findType(file.name);
    if (!type) return `Ce format n’est pas accepté. Choisissez un fichier ${formats}.`;
    if (file.type !== type.mime) return `Le contenu de ce fichier ne correspond pas à son extension. Choisissez un fichier ${formats}.`;
    if (file.size === 0) return 'Ce fichier est vide. Choisissez un autre fichier.';
    if (file.size > maxBytes) {
      return `Ce fichier pèse ${PaymentRequests.formatSize(file.size)}. La limite est de ${PaymentRequests.formatSize(maxBytes)}.`;
    }
    try {
      if (await hasSignature(file, type.signature)) return '';
    } catch {
      return 'Ce fichier n’a pas pu être lu. Réessayez ou choisissez-en un autre.';
    }
    return `Ce fichier est endommagé ou n’est pas un vrai ${type.label}. Choisissez un autre fichier.`;
  }

  function render() {
    byId('proof-empty').hidden = Boolean(selected);
    byId('proof-file').hidden = !selected;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = selected ? URL.createObjectURL(selected.blob) : null;

    const image = byId('proof-image');
    const isImage = Boolean(selected) && selected.blob.type.startsWith('image/');
    image.hidden = !isImage;
    byId('proof-document').toggleAttribute('hidden', isImage); // Un <svg> n’a pas de propriété `hidden`.
    if (isImage) image.src = previewUrl;
    else image.removeAttribute('src');
    if (!selected) return;

    byId('proof-name').textContent = selected.name;
    byId('proof-meta').textContent = `${PaymentRequests.typeLabel(selected.blob.type)} · ${PaymentRequests.formatSize(selected.blob.size)}`;
    byId('proof-open').href = previewUrl;
  }

  const setError = (message) => Dom.setFieldError(byId('proof-input'), message);

  /* Un fichier refusé ne remplace pas celui qui était déjà accepté. */
  async function choose(file) {
    checkId += 1;
    const currentCheck = checkId;
    const error = await check(file);
    if (currentCheck !== checkId) return; // Un autre fichier a été choisi entre-temps.
    setError(error);
    if (error) return;
    selected = { name: file.name, blob: file };
    render();
    notifyChange();
  }

  function clear() {
    checkId += 1;
    selected = null;
    setError('');
    render();
    notifyChange();
  }

  function validate() {
    if (!selected && !byId('proof-input-error').textContent) {
      setError('Ajoutez votre justificatif de paiement pour continuer.');
    }
    return Boolean(selected);
  }

  function init(onChange) {
    notifyChange = onChange;
    const input = byId('proof-input');
    const zone = byId('proof-zone');
    input.accept = types.flatMap(({ mime, extensions }) => [mime, ...extensions.map((extension) => `.${extension}`)]).join(',');
    byId('proof-help').textContent = `${formats}, ${PaymentRequests.formatSize(maxBytes)} maximum.`;

    input.addEventListener('change', () => {
      const [file] = input.files;
      input.value = ''; // Permet de choisir à nouveau le même fichier.
      if (file) choose(file);
    });
    byId('proof-replace').addEventListener('click', () => input.click());
    byId('proof-remove').addEventListener('click', () => {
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
  }

  return { init, clear, validate, get file() { return selected; } };
})();
