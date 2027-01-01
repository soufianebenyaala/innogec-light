import { ICONS } from '../../core/icons';
import { open } from '../../../testing/page';
import { IconComponent } from './icon.component';

describe('IconComponent', () => {
  it('dessine l’icône demandée sans la faire lire', async () => {
    const page = await open(IconComponent, { inputs: { name: 'check' } });
    expect(page.element.querySelector('path')?.getAttribute('d')).toBe(ICONS.check);
    expect(page.element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
