import {describe, expect, it} from 'vitest';
import {timeAgo, wrapText} from '../src/util/text.js';

describe('wrapText', () => {
  it('wraps on word boundaries', () => {
    expect(wrapText('ala ma kota i psa', 8)).toEqual(['ala ma', 'kota i', 'psa']);
  });

  it('preserves blank lines and paragraphs', () => {
    expect(wrapText('a\n\nb', 10)).toEqual(['a', '', 'b']);
  });

  it('hard-breaks words longer than the width', () => {
    expect(wrapText('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('returns input untouched for non-positive width', () => {
    expect(wrapText('abc', 0)).toEqual(['abc']);
  });
});

describe('timeAgo', () => {
  const now = Date.parse('2026-07-06T12:00:00Z');
  it('formats seconds/minutes/hours/days', () => {
    expect(timeAgo('2026-07-06T11:59:30Z', now)).toBe('30s');
    expect(timeAgo('2026-07-06T11:30:00Z', now)).toBe('30m');
    expect(timeAgo('2026-07-06T02:00:00Z', now)).toBe('10h');
    expect(timeAgo('2026-07-01T12:00:00Z', now)).toBe('5d');
  });
  it('returns empty string for garbage', () => {
    expect(timeAgo('not-a-date', now)).toBe('');
  });
});
