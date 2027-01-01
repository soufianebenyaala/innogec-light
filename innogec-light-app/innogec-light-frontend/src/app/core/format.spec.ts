import { formatAmount, formatDay, formatSize, isSameAmount, parseAmount, plural } from './format';

describe('format', () => {
  it.each([
    ['1 200,50', 1200.5],
    ['1200.5 €', 1200.5],
    ['', null],
    ['0', NaN],
    ['-5', NaN],
    ['12,345', NaN],
    ['douze', NaN],
  ])('lit le montant « %s »', (text, expected) => {
    expect(parseAmount(text)).toEqual(expected);
  });

  it('compare les montants au centime', () => {
    expect(isSameAmount(0.1 + 0.2, 0.3)).toBe(true);
    expect(isSameAmount(10, 10.01)).toBe(false);
  });

  it('met en forme les valeurs', () => {
    expect(formatAmount(null)).toBe('À confirmer');
    expect(formatDay('2026-12-24')).toBe('24/12/2026');
    expect(formatSize(1536)).toBe('1,5 Ko');
    expect(plural(1, 'essai')).toBe('1 essai');
    expect(plural(2, 'essai')).toBe('2 essais');
  });
});
