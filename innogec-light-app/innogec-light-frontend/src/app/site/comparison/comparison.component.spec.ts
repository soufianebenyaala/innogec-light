import { open } from '../../../testing/page';
import { ComparisonComponent } from './comparison.component';

describe('ComparisonComponent', () => {
  it('présente Innogec Light comme la même solution', async () => {
    const page = await open(ComparisonComponent);
    expect(page.find('h2').textContent).toContain('La même solution Innogec');
    expect(page.all('tbody tr')).toHaveLength(4);
  });
});
