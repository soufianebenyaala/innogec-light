import { REQUEST_STATUSES } from '../../core/workflow';
import { open } from '../../../testing/page';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  it('affiche le libellé, l’icône et la couleur du statut', async () => {
    const page = await open(BadgeComponent, { inputs: { status: REQUEST_STATUSES.APPROVED } });
    expect(page.text).toBe('Demande approuvée');
    expect(page.find('.badge').classList).toContain('badge--success');
    expect(page.has('app-icon svg')).toBe(true);
  });
});
