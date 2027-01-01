/** Corps d'une requête qui mêle des données JSON et des fichiers. */
export function withJson(name: string, value: unknown): FormData {
  const body = new FormData();
  body.append(name, new Blob([JSON.stringify(value)], { type: 'application/json' }));
  return body;
}
