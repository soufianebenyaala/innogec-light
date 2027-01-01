import { open } from '../../../testing/page';
import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
  it('porte son nom quand il sert de lien', async () => {
    const page = await open(LogoComponent, { inputs: { label: 'Innogec Light' } });
    const logo = page.element.querySelector('svg');
    expect(logo?.getAttribute('role')).toBe('img');
    expect(logo?.getAttribute('aria-label')).toBe('Innogec Light');
    expect(page.element.querySelectorAll('.logo__word')).toHaveLength(2);
  });

  it('montre seulement les arches, en clair, sur un fond foncé', async () => {
    const page = await open(LogoComponent, { inputs: { markOnly: true } });
    expect(page.element.querySelectorAll('.logo__word')).toHaveLength(0);
    expect(page.element.querySelector('.logo__part')?.getAttribute('fill')).toBe('#FFFFFF');
    expect(page.element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
