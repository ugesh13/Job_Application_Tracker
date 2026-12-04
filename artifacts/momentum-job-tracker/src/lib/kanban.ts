import type { Job } from '@workspace/api-client-react';
import { stages, type Stage } from './constants';

const VALID_STAGE_IDS = new Set<string>(stages.map((s) => s.id));

export function isValidStage(value: unknown): value is Stage {
  return typeof value === 'string' && VALID_STAGE_IDS.has(value);
}

/**
 * Returns a new jobs array with the matching job's stage updated.
 * Returns the original array reference if the job is missing or already in `stage`.
 */
export function moveJobToStage(jobs: Job[], jobId: number, stage: Stage): Job[] {
  const index = jobs.findIndex((job) => job.id === jobId);
  if (index === -1) return jobs;
  if (jobs[index].stage === stage) return jobs;

  return jobs.map((job) => (job.id === jobId ? { ...job, stage } : job));
}
