import { TestBed } from '@angular/core/testing';

import { ToastService } from '../toast.service';
import { open } from '../../../testing/page';
import { ToastListComponent } from './toast-list.component';

describe('ToastListComponent', () => {
  it('affiche les messages, puis les retire', async () => {
    const page = await open(ToastListComponent);
    vi.useFakeTimers();
    const toasts = TestBed.inject(ToastService);
    toasts.show('Enregistré');
    toasts.show('Refusé', 'danger');
    TestBed.tick();
    expect(page.all('.toast').map((toast) => toast.textContent.trim())).toEqual(['Enregistré', 'Refusé']);
    expect(page.has('.toast--danger')).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(toasts.list()).toEqual([]);
    vi.useRealTimers();
  });
});
