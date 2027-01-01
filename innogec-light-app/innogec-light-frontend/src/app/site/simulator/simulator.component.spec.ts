import { open } from '../../../testing/page';
import { SimulatorComponent, positionOf } from './simulator.component';

describe('SimulatorComponent', () => {
  it('conseille le plan qui couvre les volumes saisis', async () => {
    const page = await open(SimulatorComponent);
    await page.type('#trials-number', '5');
    await page.type('#users-number', '60');
    expect(page.find('#result-plan').textContent).toBe('Entreprise');
    expect(page.find('#result-volumes').textContent).toBe('5 essais · 60 utilisateurs');
    expect(page.find('#result-price').textContent).toBe('Sur devis');
  });

  it('place un volume dans la zone de son plan', () => {
    const limits = [10, 50, null];
    expect(positionOf(1, limits)).toBeLessThan(100 / 3);
    expect(positionOf(50, limits)).toBeLessThan(200 / 3);
    expect(positionOf(51, limits)).toBeGreaterThan(200 / 3);
    expect(positionOf(9999, limits)).toBeLessThan(100);
  });
});
