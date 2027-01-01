import { open } from '../../../testing/page';
import { SkipLinkComponent } from './skip-link.component';

describe('SkipLinkComponent', () => {
  it('place le lecteur d’écran sur le contenu sans changer de page', async () => {
    const content = document.createElement('main');
    content.id = 'contenu';
    content.tabIndex = -1;
    document.body.append(content);
    const page = await open(SkipLinkComponent);
    await page.click('a');
    expect(document.activeElement).toBe(content);
    content.remove();
  });
});
