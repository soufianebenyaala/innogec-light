/* Connexion simulée. Elle sépare les rôles à l’écran, elle ne protège aucune donnée. */
const Auth = (() => {
  const { accounts } = WORKFLOW_CONFIG;

  const current = () => {
    const session = Store.session.get('session');
    return accounts.find(({ id }) => id === session?.accountId) || null;
  };

  function login(email, password) {
    const account = accounts.find((item) => item.email === email.trim().toLowerCase() && item.password === password);
    if (account) Store.session.set('session', { accountId: account.id });
    return account || null;
  }

  const logout = () => Store.session.remove('session');

  /* Page d’accueil de chaque rôle, relative au dossier console/. */
  const homeFor = (account) => (account.role === 'admin' ? 'admin/dashboard.html' : 'dashboard.html');

  return { accounts, current, login, logout, homeFor };
})();
