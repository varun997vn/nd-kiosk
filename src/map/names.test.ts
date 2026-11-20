import { describe, expect, it } from 'vitest';
import content from '../content/content.en.json';
import { shownName } from './names.ts';

const atlanta = { name: 'Atlanta (USA)', country: 'USA' };

describe('shownName', () => {
  it('drops the country suffix where the screen already names that country', () => {
    expect(shownName(atlanta, 'USA')).toBe('Atlanta');
    expect(shownName({ name: 'Edmonton (Canada)', country: 'Canada' }, 'Canada')).toBe('Edmonton');
    expect(shownName({ name: 'Melbourne (Australia)', country: 'Australia' }, 'Australia')).toBe('Melbourne');
  });

  it('keeps the stored name without that context', () => {
    expect(shownName(atlanta, null)).toBe('Atlanta (USA)');
    expect(shownName(atlanta, undefined)).toBe('Atlanta (USA)');
    expect(shownName(atlanta, 'India')).toBe('Atlanta (USA)');
  });

  it('only drops a parenthesis that names the centre’s own country', () => {
    expect(shownName({ name: 'Sri Chaitanya Kuteeram', country: 'India' }, 'India')).toBe('Sri Chaitanya Kuteeram');
    expect(shownName({ name: 'Temple (Old)', country: 'India' }, 'India')).toBe('Temple (Old)');
    expect(shownName({ name: 'Fiji', country: 'Fiji' }, 'Fiji')).toBe('Fiji');
    expect(shownName({ name: 'Seattle (USA)', country: 'Canada' }, 'Canada')).toBe('Seattle (USA)');
  });

  it('never changes a stored name, and shortens every suffixed centre in its own country', () => {
    for (const c of content.centres) {
      const short = shownName(c, c.country);
      expect(c.name.startsWith(short)).toBe(true);
      expect(short.length).toBeGreaterThan(0);
      expect(short.endsWith(`(${c.country})`)).toBe(false);
    }
  });
});
