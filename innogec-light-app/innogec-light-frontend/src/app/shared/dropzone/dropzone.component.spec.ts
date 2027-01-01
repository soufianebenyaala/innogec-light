import { Page, open } from '../../../testing/page';
import { DropzoneComponent } from './dropzone.component';

describe('DropzoneComponent', () => {
  const choose = async (page: Page<DropzoneComponent>, file: File) => {
    const input = page.find<HTMLInputElement>('input[type=file]');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await page.settle();
    await page.settle();
  };
  const PDF = new File(['%PDF-1.4'], 'virement.pdf', { type: 'application/pdf' });
  const inputs = { fieldId: 'proof', label: 'Justificatif', missingMessage: 'Ajoutez votre justificatif.' };

  it('réclame le fichier manquant', async () => {
    const page = await open(DropzoneComponent, { inputs });
    expect(page.component.validate()).toBe(false);
    await page.settle();
    expect(page.find('.error').textContent).toBe('Ajoutez votre justificatif.');
  });

  it('accepte un PDF, puis permet de le retirer', async () => {
    const page = await open(DropzoneComponent, { inputs });
    await choose(page, PDF);
    expect(page.component.validate()).toBe(true);
    expect(page.text).toContain('virement.pdf');
    await page.click(page.button('Retirer'));
    expect(page.component.file()).toBeNull();
  });

  it('refuse un faux PDF et un fichier refusé par la page', async () => {
    const page = await open(DropzoneComponent, { inputs: { ...inputs, refuse: () => 'Ce fichier a déjà été envoyé.' } });
    await choose(page, new File(['texte'], 'faux.pdf', { type: 'application/pdf' }));
    expect(page.component.file()).toBeNull();
    expect(page.find('.error').textContent).not.toBe('');
    await choose(page, PDF);
    expect(page.find('.error').textContent).toBe('Ce fichier a déjà été envoyé.');
  });
});
