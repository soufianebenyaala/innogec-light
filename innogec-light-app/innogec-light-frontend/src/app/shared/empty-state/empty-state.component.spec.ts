import { open } from '../../../testing/page';
import { EmptyStateComponent } from './empty-state.component';

describe('EmptyStateComponent', () => {
  it('explique pourquoi la liste est vide', async () => {
    const page = await open(EmptyStateComponent, { inputs: { icon: 'file', title: 'Aucun document', text: 'Vos fichiers apparaîtront ici.' } });
    expect(page.find('h3').textContent).toBe('Aucun document');
    expect(page.find('p').textContent).toBe('Vos fichiers apparaîtront ici.');
  });
});
