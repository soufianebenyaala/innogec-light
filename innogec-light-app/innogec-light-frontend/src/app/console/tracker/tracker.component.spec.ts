import { payableOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { TrackerComponent } from './tracker.component';

describe('TrackerComponent', () => {
  it('signale l’étape en cours', async () => {
    const page = await open(TrackerComponent, { inputs: { request: payableOf() } });
    expect(page.all('li')).toHaveLength(7);
    expect(page.find('[aria-current=step]').textContent).toContain('Paiement');
    expect(page.all('.is-todo')).toHaveLength(5);
  });
});
