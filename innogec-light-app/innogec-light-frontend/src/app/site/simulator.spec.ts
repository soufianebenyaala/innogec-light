import { readableTextColor } from './instance-preview';
import { positionOf } from './simulator';

describe('site', () => {
  it('place un volume dans la zone de son plan', () => {
    const limits = [10, 50, null];
    expect(positionOf(1, limits)).toBeLessThan(100 / 3);
    expect(positionOf(50, limits)).toBeLessThan(200 / 3);
    expect(positionOf(51, limits)).toBeGreaterThan(200 / 3);
    expect(positionOf(9999, limits)).toBeLessThan(100);
  });

  it('choisit un texte lisible sur la couleur de l’instance', () => {
    expect(readableTextColor('#116344')).toBe('#FFFFFF');
    expect(readableTextColor('#ffe066')).toBe('#1F1F29');
  });
});
