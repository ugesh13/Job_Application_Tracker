import { describe, expect, it } from 'vitest';
import { createDemoApi } from './api';
import { buildSeedState } from './seed';
import { createMemoryStorage, DEMO_STORAGE_KEY, loadDemoState, resetDemoState } from './store';
import { isDemoPath } from './mode';

const NOW = Date.parse('2026-12-06T12:00:00Z');
const make = (storage = createMemoryStorage()) => ({ storage, api: createDemoApi(storage, () => NOW) });
const call = async (api: ReturnType<typeof createDemoApi>, method: string, url: string, body?: unknown) => {
  const res = await api.handle(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
};

describe('seed data', () => {
  it('has 10-12 jobs covering every stage, with dates', () => {
    const s = buildSeedState(NOW);
    expect(s.jobs.length).toBeGreaterThanOrEqual(10);
    expect(s.jobs.length).toBeLessThanOrEqual(12);
    for (const stage of ['wishlist', 'applied', 'interview', 'offer', 'rejected']) {
      expect(s.jobs.some((j) => j.stage === stage)).toBe(true);
    }
    expect(s.jobs.every((j) => /^\d{4}-\d{2}-\d{2}$/.test(j.nextActionDate))).toBe(true);
    expect(new Set(s.jobs.map((j) => j.id)).size).toBe(s.jobs.length);
  });
});

describe('storage', () => {
  it('seeds on first load and keeps what was saved', () => {
    const storage = createMemoryStorage();
    const first = loadDemoState(storage, NOW);
    expect(storage.getItem(DEMO_STORAGE_KEY)).not.toBeNull();
    first.jobs[0].stage = 'offer';
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(first));
    expect(loadDemoState(storage, NOW).jobs[0].stage).toBe('offer');
  });

  it('reseeds when stored data is corrupt or from another version', () => {
    const storage = createMemoryStorage();
    storage.setItem(DEMO_STORAGE_KEY, '{not json');
    expect(loadDemoState(storage, NOW).jobs.length).toBeGreaterThan(0);
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ version: 999, jobs: [] }));
    expect(loadDemoState(storage, NOW).jobs.length).toBeGreaterThan(0);
  });

  it('keeps working when storage throws', async () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    const api = createDemoApi(broken, () => NOW);
    await call(api, 'PATCH', '/api/jobs/4', { stage: 'interview' });
    const { data } = await call(api, 'GET', '/api/jobs/4');
    expect(data.stage).toBe('interview'); // held in memory
  });

  it('reset restores the seed', async () => {
    const { api, storage } = make();
    await call(api, 'PATCH', '/api/jobs/4', { stage: 'offer' });
    await call(api, 'DELETE', '/api/jobs/5');
    api.reset();
    expect((await call(api, 'GET', '/api/jobs/4')).data.stage).toBe('applied');
    expect((await call(api, 'GET', '/api/jobs/5')).status).toBe(200);
    expect(loadDemoState(storage, NOW).jobs.find((j) => j.id === 4)?.stage).toBe('applied');
    expect(resetDemoState(storage, NOW).jobs.length).toBeGreaterThan(0);
  });
});

describe('demo API', () => {
  it('moves a job between stages and persists it across a "reload"', async () => {
    const { api, storage } = make();
    const patch = await call(api, 'PATCH', '/api/jobs/4', { stage: 'interview' });
    expect(patch.status).toBe(200);
    expect(patch.data.stage).toBe('interview');
    expect(patch.data.daysInStage).toBe(0);
    const reloaded = createDemoApi(storage, () => NOW); // new instance, same storage
    expect((await call(reloaded, 'GET', '/api/jobs/4')).data.stage).toBe('interview');
  });

  it('rejects an invalid stage and an unknown job', async () => {
    const { api } = make();
    expect((await call(api, 'PATCH', '/api/jobs/4', { stage: 'archived' })).status).toBe(400);
    expect((await call(api, 'PATCH', '/api/jobs/9999', { stage: 'offer' })).status).toBe(404);
  });

  it('creates and deletes jobs', async () => {
    const { api } = make();
    const created = await call(api, 'POST', '/api/jobs', { title: 'QA Engineer', company: 'Acme', location: 'Remote', stage: 'wishlist' });
    expect(created.status).toBe(201);
    expect(created.data.appliedAt).toBeNull();
    expect((await call(api, 'GET', '/api/jobs')).data).toHaveLength(13);
    expect((await call(api, 'DELETE', `/api/jobs/${created.data.id}`)).status).toBe(204);
    expect((await call(api, 'GET', '/api/jobs')).data).toHaveLength(12);
    expect((await call(api, 'POST', '/api/jobs', { title: 'x' })).status).toBe(400);
  });

  it('filters jobs by search text', async () => {
    const { api } = make();
    const { data } = await call(api, 'GET', '/api/jobs?search=linear');
    expect(data).toHaveLength(1);
    expect(data[0].company).toBe('Linear');
  });

  it('computes the dashboard from the current jobs', async () => {
    const { api } = make();
    const before = (await call(api, 'GET', '/api/dashboard')).data;
    expect(before.applicationsSent).toBe(9); // everything except the 3 wishlist roles
    await call(api, 'PATCH', '/api/jobs/8', { stage: 'applied' }); // wishlist -> applied
    expect((await call(api, 'GET', '/api/dashboard')).data.applicationsSent).toBe(10);
  });

  it('handles skills, projects, alerts and profile', async () => {
    const { api } = make();
    const skill = await call(api, 'POST', '/api/skills', { name: 'Docker' });
    expect(skill.status).toBe(201);
    expect((await call(api, 'DELETE', `/api/skills/${skill.data.id}`)).status).toBe(204);
    expect((await call(api, 'POST', '/api/alerts', { query: 'SRE', location: 'Remote' })).status).toBe(201);
    expect((await call(api, 'PATCH', '/api/profile', { name: 'Sam Lee' })).data.initials).toBe('SL');
    expect((await call(api, 'POST', '/api/projects', { name: 'Blog' })).status).toBe(201);
  });

  it('answers career screens with sample data and reports unknown routes', async () => {
    const { api } = make();
    expect((await call(api, 'GET', '/api/career/twin')).data.skillDNA.categories.length).toBeGreaterThan(0);
    expect((await call(api, 'GET', '/api/jobs/1/fit-score')).data.jobId).toBe(1);
    expect((await call(api, 'GET', '/api/nope')).status).toBe(404);
  });
});

describe('isDemoPath', () => {
  it('matches /demo and its sub-paths only', () => {
    expect(isDemoPath('/demo')).toBe(true);
    expect(isDemoPath('/demo/insights')).toBe(true);
    expect(isDemoPath('/demonstration')).toBe(false);
    expect(isDemoPath('/')).toBe(false);
  });
});
