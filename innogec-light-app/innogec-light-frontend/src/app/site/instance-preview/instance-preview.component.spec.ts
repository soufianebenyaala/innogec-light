import { open } from '../../../testing/page';
import { InstancePreviewComponent, readableTextColor } from './instance-preview.component';

describe('InstancePreviewComponent', () => {
  const settings = { name: '', language: 'fr', trialLabel: '', patientLabel: '', visitLabel: '', color: '#116344', dateFormat: 'JJ/MM/AAAA' };

  it('garde les termes d’origine quand rien n’est saisi', async () => {
    const page = await open(InstancePreviewComponent, { inputs: { settings } });
    expect(page.find('.instance__name').textContent).toBe('Votre instance');
    expect(page.all('.instance__tabs span').map(({ textContent }) => textContent)).toEqual(['Essai', 'Patient', 'Visite']);
  });

  it('suit la langue, les termes et les options', async () => {
    const page = await open(InstancePreviewComponent, { inputs: { settings: { ...settings, language: 'en', patientLabel: 'Subject', preBilling: true, mandatoryCriteria: true } } });
    expect(page.all('.instance__tabs span').map(({ textContent }) => textContent)).toEqual(['Trial', 'Subject', 'Visit', 'Pre-billing']);
    expect(page.has('.instance__criteria')).toBe(true);
  });

  it('choisit un texte lisible sur la couleur de l’instance', () => {
    expect(readableTextColor('#116344')).toBe('#FFFFFF');
    expect(readableTextColor('#ffe066')).toBe('#1F1F29');
  });
});
