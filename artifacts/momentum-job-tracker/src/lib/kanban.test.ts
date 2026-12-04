import { describe, expect, it } from 'vitest';
import type { Job } from '@workspace/api-client-react';
import { isValidStage, moveJobToStage } from './kanban';

function makeJob(overrides: Partial<Job> & { id: number; stage: string }): Job {
  return {
    title: 'Software Engineer',
    company: 'Acme',
    location: 'Remote',
    appliedDate: '2026-01-01',
    url: '',
    notes: '',
    salary: '',
    ...overrides,
  } as Job;
}

describe('isValidStage', () => {
  it('accepts known stages and rejects unknown values', () => {
    expect(isValidStage('wishlist')).toBe(true);
    expect(isValidStage('applied')).toBe(true);
    expect(isValidStage('interview')).toBe(true);
    expect(isValidStage('offer')).toBe(true);
    expect(isValidStage('rejected')).toBe(true);

    expect(isValidStage('archived')).toBe(false);
    expect(isValidStage('')).toBe(false);
    expect(isValidStage(null)).toBe(false);
    expect(isValidStage(42)).toBe(false);
  });
});

describe('moveJobToStage', () => {
  it('moves a job to another stage without mutating input', () => {
    const original = [
      makeJob({ id: 1, stage: 'wishlist' }),
      makeJob({ id: 2, stage: 'applied' }),
    ];
    const snapshot = original.map((j) => ({ ...j }));

    const next = moveJobToStage(original, 1, 'applied');

    expect(next).not.toBe(original);
    expect(next[0].stage).toBe('applied');
    expect(next[1]).toBe(original[1]);
    expect(original).toEqual(snapshot);
  });

  it('returns the same array reference when already in the target stage', () => {
    const original = [makeJob({ id: 1, stage: 'applied' })];
    const next = moveJobToStage(original, 1, 'applied');
    expect(next).toBe(original);
  });

  it('returns the same array reference for an unknown job id', () => {
    const original = [makeJob({ id: 1, stage: 'wishlist' })];
    const next = moveJobToStage(original, 999, 'applied');
    expect(next).toBe(original);
  });
});
