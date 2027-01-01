import { DOCUMENT_RULES, LOGO_RULES, checkFile } from './files';

const fileOf = (name: string, ...bytes: number[]) => new File([new Uint8Array(bytes)], name);
const PNG = [0x89, 0x50, 0x4e, 0x47];

describe('contrôle des fichiers', () => {
  it('accepte un vrai fichier', async () => {
    expect(await checkFile(fileOf('recu.PNG', ...PNG, 1), DOCUMENT_RULES)).toBe('');
  });

  it('refuse un fichier simplement renommé', async () => {
    expect(await checkFile(fileOf('recu.pdf', ...PNG), DOCUMENT_RULES)).toContain('n’est pas un vrai PDF');
  });

  it('refuse un format, une taille ou un contenu inattendu', async () => {
    expect(await checkFile(fileOf('virus.exe', 1), DOCUMENT_RULES)).toContain('PDF, JPG ou PNG');
    expect(await checkFile(fileOf('logo.pdf', 1), LOGO_RULES)).toContain('PNG ou JPG');
    expect(await checkFile(fileOf('recu.png'), DOCUMENT_RULES)).toContain('vide');
    expect(await checkFile(fileOf('recu.png', ...PNG), { ...DOCUMENT_RULES, maxBytes: 3 })).toContain('La limite est de');
  });
});
