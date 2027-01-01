import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';

import { open } from '../../../testing/page';
import { LoadStateComponent } from './load-state.component';

@Component({
  imports: [LoadStateComponent],
  template: `<app-load-state [resource]="resource" missingTitle="Demande introuvable" missingText="Vérifiez la référence." />`,
})
class Host {
  protected readonly resource = httpResource<string[]>(() => '/api/test');
}

describe('LoadStateComponent', () => {
  const load = (status: number) =>
    open(Host).then(async (page) => {
      await page.reply('GET', '/api/test', status === 200 ? ['donnée'] : null, status);
      return page;
    });

  it('annonce le chargement, puis disparaît', async () => {
    const page = await open(Host);
    expect(page.text).toBe('Chargement…');
    await page.reply('GET', '/api/test', ['donnée']);
    expect(page.text).toBe('');
  });

  it('distingue une page introuvable d’une panne', async () => {
    expect((await load(404)).text).toContain('Demande introuvable');
  });

  it('propose de réessayer après une panne', async () => {
    const page = await load(500);
    expect(page.text).toContain('Chargement impossible');
    await page.click(page.button('Réessayer'));
    await page.reply('GET', '/api/test', ['donnée']);
    expect(page.text).toBe('');
  });
});
