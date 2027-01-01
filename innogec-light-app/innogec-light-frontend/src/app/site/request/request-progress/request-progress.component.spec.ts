import { open } from '../../../../testing/page';
import { RequestProgressComponent } from './request-progress.component';

describe('RequestProgressComponent', () => {
  it('rouvre une étape atteinte, pas une étape suivante', async () => {
    const page = await open(RequestProgressComponent, { inputs: { labels: ['Organisation', 'Abonnement', 'Envoi'], position: 1, furthest: 1 } });
    const opened = vi.fn();
    page.component.opened.subscribe(opened);
    expect(page.find('[aria-current=step]').textContent).toContain('Abonnement');
    expect(page.all('button').map((button) => (button as HTMLButtonElement).disabled)).toEqual([false, false, true]);
    await page.click('button');
    expect(opened).toHaveBeenCalledWith(0);
  });
});
