import { open } from '../../../../testing/page';
import { RequestPreviewComponent } from './request-preview.component';

describe('RequestPreviewComponent', () => {
  it('rappelle que l’aperçu ne crée pas d’instance', async () => {
    const settings = { name: 'Neuve', language: 'fr', trialLabel: '', patientLabel: '', visitLabel: '', color: '#116344', dateFormat: 'JJ/MM/AAAA' };
    const page = await open(RequestPreviewComponent, { inputs: { settings } });
    expect(page.find('.instance__name').textContent).toBe('Neuve');
    expect(page.find('.help').textContent).toContain('elles ne créent pas d’instance');
  });
});
