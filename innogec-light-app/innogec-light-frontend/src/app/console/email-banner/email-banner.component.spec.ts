import { TestBed } from '@angular/core/testing';

import { ToastService } from '../../shared/toast.service';
import { CUSTOMER } from '../../../testing/data';
import { open } from '../../../testing/page';
import { EmailBannerComponent } from './email-banner.component';

describe('EmailBannerComponent', () => {
  it('renvoie l’e-mail de confirmation', async () => {
    const page = await open(EmailBannerComponent, { account: { ...CUSTOMER, emailVerified: false } });
    expect(page.text).toContain('nour@clinique.fr');
    await page.click('button');
    expect(page.find<HTMLButtonElement>('button').disabled).toBe(true);
    await page.reply('POST', '/api/verification-email');
    expect(TestBed.inject(ToastService).list().at(-1)?.text).toBe('Un nouvel e-mail est envoyé.');
  });
});
