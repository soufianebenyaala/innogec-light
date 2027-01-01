import { HttpErrorResponse } from '@angular/common/http';

import { DialogOptions } from '../dialog.service';
import { open } from '../../../testing/page';
import { DialogComponent } from './dialog.component';

describe('DialogComponent', () => {
  const refusal = new HttpErrorResponse({ status: 409, error: { detail: 'Cette demande a déjà changé.' } });
  const openWith = (onConfirm: DialogOptions['onConfirm']) =>
    open(DialogComponent, {
      inputs: {
        options: { title: 'Refuser ?', text: 'Le client verra le motif.', confirmLabel: 'Refuser', fields: [{ id: 'message', label: 'Motif', type: 'textarea', required: true }], onConfirm },
      },
    });

  it('demande les champs nécessaires avant de confirmer', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    const page = await openWith(onConfirm);
    expect(page.find<HTMLDialogElement>('dialog').open).toBe(true);
    await page.click(page.button('Refuser'));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(page.text).toContain('Ce champ est nécessaire.');

    await page.type('#dialog-message', '  Montant incorrect ');
    await page.click(page.button('Refuser'));
    expect(onConfirm).toHaveBeenCalledWith({ message: 'Montant incorrect' });
    expect(page.find<HTMLDialogElement>('dialog').open).toBe(false);
  });

  it('reste ouverte et explique une erreur du serveur', async () => {
    const page = await openWith(() => Promise.reject(refusal as unknown as Error));
    await page.type('#dialog-message', 'Motif');
    await page.click(page.button('Refuser'));
    expect(page.find('.form-status').textContent).toBe('Cette demande a déjà changé.');
    expect(page.find<HTMLDialogElement>('dialog').open).toBe(true);
  });
});
