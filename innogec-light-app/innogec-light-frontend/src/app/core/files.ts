import { formatSize } from './format';

/** Contrôle d'un fichier avant l'envoi, pour répondre tout de suite. Le serveur refait ce contrôle. */
export interface FileRules {
  formats: FileFormat[];
  maxBytes: number;
}
interface FileFormat {
  label: string;
  mime: string;
  extensions: string[];
  /** Premiers octets attendus, pour écarter un fichier simplement renommé. */
  signature: number[];
}

const PDF: FileFormat = { label: 'PDF', mime: 'application/pdf', extensions: ['pdf'], signature: [0x25, 0x50, 0x44, 0x46] };
const JPG: FileFormat = { label: 'JPG', mime: 'image/jpeg', extensions: ['jpg', 'jpeg'], signature: [0xff, 0xd8, 0xff] };
const PNG: FileFormat = { label: 'PNG', mime: 'image/png', extensions: ['png'], signature: [0x89, 0x50, 0x4e, 0x47] };

export const DOCUMENT_RULES: FileRules = { formats: [PDF, JPG, PNG], maxBytes: 10 * 1024 * 1024 };
export const LOGO_RULES: FileRules = { formats: [PNG, JPG], maxBytes: 2 * 1024 * 1024 };

export const acceptOf = ({ formats }: FileRules) => formats.flatMap(({ mime, extensions }) => [mime, ...extensions.map((extension) => `.${extension}`)]).join(',');

export const fileTypeLabel = (mime: string) => DOCUMENT_RULES.formats.find((format) => format.mime === mime)?.label ?? mime;

/** Renvoie un message d'erreur, ou '' si le fichier est accepté. */
export async function checkFile(file: File, { formats, maxBytes }: FileRules): Promise<string> {
  const names = formats.map(({ label }) => label).join(', ').replace(/, (\w+)$/, ' ou $1');
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const format = formats.find(({ extensions }) => extensions.includes(extension));
  if (!format) return `Ce format n’est pas accepté. Choisissez un fichier ${names}.`;
  if (file.size === 0) return 'Ce fichier est vide. Choisissez un autre fichier.';
  if (file.size > maxBytes) return `Ce fichier pèse ${formatSize(file.size)}. La limite est de ${formatSize(maxBytes)}.`;
  try {
    const bytes = new Uint8Array(await file.slice(0, format.signature.length).arrayBuffer());
    if (format.signature.every((byte, index) => bytes[index] === byte)) return '';
  } catch {
    return 'Ce fichier n’a pas pu être lu. Réessayez ou choisissez-en un autre.';
  }
  return `Ce fichier est endommagé ou n’est pas un vrai ${format.label}. Choisissez un autre fichier.`;
}
