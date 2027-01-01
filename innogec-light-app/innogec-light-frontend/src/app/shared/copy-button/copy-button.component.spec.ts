import { TestBed } from '@angular/core/testing';

import { ToastService } from '../toast.service';
import { open } from '../../../testing/page';
import { CopyButtonComponent } from './copy-button.component';

describe('CopyButtonComponent', () => {
  const copyWith = async (writeText: () => Promise<void>) => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const page = await open(CopyButtonComponent, { inputs: { label: 'IBAN', text: 'FR76' } });
    await page.click('button');
    return TestBed.inject(ToastService).list().at(-1);
  };

  it('copie le texte et le confirme', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    expect(await copyWith(writeText)).toMatchObject({ text: 'IBAN : copié', tone: 'success' });
    expect(writeText).toHaveBeenCalledWith('FR76');
  });

  it('signale un refus du navigateur', async () => {
    expect(await copyWith(() => Promise.reject(new Error('refus')))).toMatchObject({ tone: 'danger' });
  });
});
