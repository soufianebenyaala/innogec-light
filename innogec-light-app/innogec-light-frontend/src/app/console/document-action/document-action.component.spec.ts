import { TestBed } from '@angular/core/testing';

import { StoredDocument } from '../../core/models';
import { DocumentOpenerService } from '../document-opener.service';
import { PROOF, requestOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { DocumentActionComponent } from './document-action.component';

describe('DocumentActionComponent', () => {
  const rowOf = (action: string, file?: StoredDocument) => ({ id: '1', name: 'virement.pdf', action, file, request: requestOf() });

  it('ouvre un fichier envoyé', async () => {
    const page = await open(DocumentActionComponent, { inputs: { row: rowOf('open', PROOF) } });
    const openFile = vi.spyOn(TestBed.inject(DocumentOpenerService), 'open').mockResolvedValue();
    await page.click('button');
    expect(openFile).toHaveBeenCalledWith(PROOF);
  });

  it('mène aux instructions de la bonne demande', async () => {
    const page = await open(DocumentActionComponent, { inputs: { row: rowOf('instructions') } });
    expect(page.find('a').getAttribute('href')).toBe('/espace/paiements?ref=IL-2027-0001');
  });

  it('propose de télécharger le récapitulatif', async () => {
    const page = await open(DocumentActionComponent, { inputs: { row: rowOf('download') } });
    expect(page.find('button').getAttribute('aria-label')).toBe('Télécharger virement.pdf');
  });
});
