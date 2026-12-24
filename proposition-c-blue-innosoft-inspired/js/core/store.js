/*
 * Stockage de démonstration, isolé par proposition.
 * - localStorage : demandes, notifications, profil et métadonnées des documents.
 * - IndexedDB : le fichier déposé, gardé au plus 24 h. Jamais de Base64 dans localStorage.
 * - sessionStorage : connexion et configuration en cours, propres à l’onglet.
 * Rien de tout cela n’est sécurisé. En production, ces fonctions appellent l’API.
 */
const Store = (() => {
  const KEY = PROPOSITION.storageNamespace;
  const VERSION = 1;

  function read() {
    try {
      const state = JSON.parse(localStorage.getItem(KEY));
      if (state?.version === VERSION) return state;
    } catch {
      // Données absentes ou illisibles : on repart des données initiales.
    }
    const initial = Seed.build();
    localStorage.setItem(KEY, JSON.stringify(initial));
    return initial;
  }

  /* Relit toujours l’état avant de le modifier : un autre onglet a pu l’écrire. */
  function update(change) {
    const state = read();
    const result = change(state);
    localStorage.setItem(KEY, JSON.stringify(state));
    return result;
  }

  function reset() {
    localStorage.setItem(KEY, JSON.stringify(Seed.build()));
  }

  /* Prévient quand un autre onglet modifie les données. */
  function onExternalChange(callback) {
    window.addEventListener('storage', ({ key }) => {
      if (key === KEY || key === null) callback();
    });
  }

  const session = {
    get(name) {
      try {
        return JSON.parse(sessionStorage.getItem(`${KEY}:${name}`));
      } catch {
        return null;
      }
    },
    set(name, value) { sessionStorage.setItem(`${KEY}:${name}`, JSON.stringify(value)); },
    remove(name) { sessionStorage.removeItem(`${KEY}:${name}`); },
  };

  return { read, update, reset, onExternalChange, session };
})();

const Files = (() => {
  const DATABASE = `${PROPOSITION.storageNamespace}-files`;
  const STORE = 'files';

  function open() {
    return new Promise((resolve, reject) => {
      const opening = indexedDB.open(DATABASE, 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
  }

  async function withStore(mode, action) {
    const database = await open();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode);
        const operation = action(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(operation.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  /* Le parcours continue même si le navigateur refuse de garder le fichier. */
  async function put(id, blob) {
    try {
      await withStore('readwrite', (store) => store.put({ blob, at: Date.now() }, id));
      return true;
    } catch {
      return false;
    }
  }

  /* Renvoie le fichier, ou null s’il est absent ou expiré. */
  async function get(id) {
    try {
      const entry = await withStore('readonly', (store) => store.get(id));
      if (!entry) return null;
      if (Date.now() - entry.at <= WORKFLOW_CONFIG.fileLifetimeMs) return entry.blob;
      await remove(id);
      return null;
    } catch {
      return null;
    }
  }

  const remove = (id) => withStore('readwrite', (store) => store.delete(id));

  async function clear() {
    try {
      await withStore('readwrite', (store) => store.clear());
    } catch {
      // Aucun fichier accessible : rien à effacer.
    }
  }

  return { put, get, clear };
})();
