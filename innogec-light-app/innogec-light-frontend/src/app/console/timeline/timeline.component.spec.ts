import { requestOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { TimelineComponent } from './timeline.component';

describe('TimelineComponent', () => {
  it('montre l’historique du plus récent au plus ancien', async () => {
    const request = requestOf({
      timeline: [
        { label: 'Demande envoyée', at: '2027-01-01T10:00:00Z', by: 'CUSTOMER', message: '', status: 'SUBMITTED' },
        { label: 'Paiement demandé', at: '2027-01-02T10:00:00Z', by: 'ADMIN', message: '', status: 'AWAITING_PAYMENT' },
      ],
    });
    const page = await open(TimelineComponent, { inputs: { request } });
    expect(page.all('strong').map(({ textContent }) => textContent)).toEqual(['Paiement demandé', 'Demande envoyée']);
    expect(page.find('li').textContent).toContain('Équipe Innogec Light');
  });
});
