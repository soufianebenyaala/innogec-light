import { open } from '../../../testing/page';
import { GaugeComponent } from './gauge.component';

describe('GaugeComponent', () => {
  it('affiche la valeur et remplit l’arche', async () => {
    const page = await open(GaugeComponent, { inputs: { ratio: 0.5, value: '3/6', label: 'étapes' } });
    expect(page.find('strong').textContent).toBe('3/6');
    expect(page.find('small').textContent).toBe('étapes');
    expect(page.element.style.getPropertyValue('--ratio')).toBe('0.5');
  });
});
