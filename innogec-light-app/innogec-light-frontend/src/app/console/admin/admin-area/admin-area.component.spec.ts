import { ADMIN } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AdminAreaComponent } from './admin-area.component';

describe('AdminAreaComponent', () => {
  it('ouvre l’administration avec ses trois pages', async () => {
    const page = await open(AdminAreaComponent, { account: ADMIN });
    expect(page.all('.sidebar nav a').map(({ textContent }) => textContent.trim())).toEqual(['Tableau de bord', 'Demandes', 'Messages']);
    expect(page.has('.topbar__bell')).toBe(false);
  });
});
