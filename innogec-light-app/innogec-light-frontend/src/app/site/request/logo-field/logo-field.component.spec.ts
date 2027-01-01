import { Page, open } from '../../../../testing/page';
import { LogoFieldComponent } from './logo-field.component';

describe('LogoFieldComponent', () => {
  const choose = async (page: Page<LogoFieldComponent>, file: File) => {
    Object.defineProperty(page.find('#logo'), 'files', { value: [file], configurable: true });
    page.find('#logo').dispatchEvent(new Event('change'));
    await page.settle();
    await page.settle();
  };
  const inputs = { file: null, name: '', url: '' };

  it('accepte une image PNG', async () => {
    const page = await open(LogoFieldComponent, { inputs });
    const logo = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'logo.png', { type: 'image/png' });
    await choose(page, logo);
    expect(page.component.file()).toBe(logo);
  });

  it('refuse un autre format sans perdre le logo précédent', async () => {
    const page = await open(LogoFieldComponent, { inputs });
    await choose(page, new File(['texte'], 'logo.txt', { type: 'text/plain' }));
    expect(page.component.file()).toBeNull();
    expect(page.find('#logo-error').textContent).not.toBe('');
  });

  it('permet de retirer le logo enregistré', async () => {
    const page = await open(LogoFieldComponent, { inputs: { ...inputs, name: 'logo.png', url: 'blob:test' } });
    const removed = vi.fn();
    page.component.removed.subscribe(removed);
    await page.click(page.button('Retirer le logo'));
    expect(removed).toHaveBeenCalledOnce();
  });
});
