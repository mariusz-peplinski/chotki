import {describe, expect, it} from 'vitest';
import {extractJson} from '../src/beads/bd.js';

describe('extractJson', () => {
  it('parses clean JSON arrays', () => {
    expect(extractJson<number[]>('[1,2]')).toEqual([1, 2]);
  });

  it('skips warning lines bd prints before the payload', () => {
    const raw =
      'warning: beads.role not configured (GH#2950).\n' +
      '  Fix: git config beads.role maintainer\n' +
      '[{"id":"x-1"}]';
    expect(extractJson<Array<{id: string}>>(raw)).toEqual([{id: 'x-1'}]);
  });

  it('handles objects and picks the earliest bracket', () => {
    expect(extractJson<{a: number[]}>('note\n{"a":[1]}')).toEqual({a: [1]});
  });

  it('throws a helpful error when there is no JSON', () => {
    expect(() => extractJson('nope')).toThrow(/no JSON/);
  });
});
