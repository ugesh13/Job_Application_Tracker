import type {
  Alert, CareerAgentResponse, CareerTwin, Dashboard, FitScore, Job, JobTruthLayer,
  OpportunityGraph, Project, ReverseSearchResult, Skill, TimeMachineResult,
} from '@workspace/api-client-react';
import type { DemoJob, DemoState } from './seed';
import { loadDemoState, resetDemoState, saveDemoState, type KeyValueStorage } from './store';

const DAY = 86_400_000;
const STAGES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const noContent = () => new Response(null, { status: 204 });
const notFound = (what: string) => json({ error: `${what} not found` }, 404);
const bad = (msg: string) => json({ error: msg }, 400);

const initials = (s: string) => s.split(/\s+/).map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();

export function toJob(j: DemoJob, now: number = Date.now()): Job {
  return {
    id: j.id, title: j.title, company: j.company, location: j.location, stage: j.stage,
    nextAction: j.nextAction, nextActionDate: j.nextActionDate, postedAt: j.postedAt, appliedAt: j.appliedAt,
    daysInStage: Math.max(0, Math.floor((now - new Date(j.stageUpdatedAt).getTime()) / DAY)),
    salary: j.salary, experienceLevel: j.experienceLevel, jobType: j.jobType, industry: j.industry,
    saved: j.saved, companyColor: j.companyColor, companyInitials: initials(j.company),
    description: j.description, url: j.url, notes: j.notes, contact: j.contact,
    recruiterName: j.recruiterName, recruiterEmail: j.recruiterEmail, interviewDate: j.interviewDate,
    followUpDate: j.followUpDate, resumeVersion: j.resumeVersion, skillsRequired: j.skillsRequired,
  };
}

export function buildDashboard(jobs: DemoJob[], now: number = Date.now()): Dashboard {
  const today = new Date(now).toISOString().slice(0, 10);
  const applications = jobs.filter((j) => j.stage !== 'wishlist');
  const interviews = jobs.filter((j) => j.stage === 'interview' || j.stage === 'offer');
  const closed = jobs.filter((j) => j.stage === 'rejected');
  const needsAction = jobs.filter((j) => j.stage !== 'offer' && j.stage !== 'rejected' && j.nextActionDate <= today);

  const weekSeries = ['3 wks ago', '2 wks ago', 'Last week', 'This week'].map((label) => ({ label, applications: 0, interviews: 0 }));
  for (const j of jobs) {
    const t = new Date(j.appliedAt ?? j.stageUpdatedAt).getTime();
    const idx = 3 - Math.floor((now - t) / (7 * DAY));
    if (idx < 0 || idx > 3) continue;
    if (j.stage !== 'wishlist') weekSeries[idx].applications += 1;
    if (j.stage === 'interview' || j.stage === 'offer') weekSeries[idx].interviews += 1;
  }

  const activity: Dashboard['activity'] = [];
  const urgent = needsAction[0];
  if (urgent) activity.push({ id: urgent.id * 10 + 1, text: `Action due for ${urgent.company}: ${urgent.nextAction}`, time: 'Today', tone: 'amber' });
  const live = interviews[0];
  if (live) activity.push({ id: live.id * 10 + 2, text: `${live.stage === 'offer' ? 'Offer received from' : 'Interview round active at'} ${live.company}`, time: 'Recent', tone: 'green' });
  const applied = jobs.find((j) => j.stage === 'applied');
  if (applied) activity.push({ id: applied.id * 10 + 3, text: `Application submitted to ${applied.company} for ${applied.title}`, time: applied.appliedAt ?? 'Recent', tone: 'blue' });
  if (activity.length === 0) activity.push({ id: 999, text: 'Add a role to get started.', time: 'Just now', tone: 'green' });

  const avgDays = jobs.length
    ? Math.round(jobs.reduce((n, j) => n + Math.max(0, Math.floor((now - new Date(j.stageUpdatedAt).getTime()) / DAY)), 0) / jobs.length)
    : 0;

  return {
    applicationsSent: applications.length,
    responseRate: applications.length ? Math.round(((interviews.length + closed.length) / applications.length) * 100) : 0,
    interviews: interviews.length,
    averageDays: avgDays,
    needsAction: needsAction.length,
    weekSeries,
    activity: activity.slice(0, 5),
  };
}

function fitScore(job: DemoJob, state: DemoState): FitScore {
  const have = state.skills.map((s) => s.name.toLowerCase());
  const required = job.skillsRequired.length ? job.skillsRequired : ['Communication'];
  const matching = required.filter((r) => have.some((h) => h.includes(r.toLowerCase()) || r.toLowerCase().includes(h)));
  const missing = required.filter((r) => !matching.includes(r));
  const overall = Math.min(100, Math.max(15, Math.round((matching.length / required.length) * 70) + 20));
  const projects = state.projects
    .map((p) => {
      const m = required.filter((r) => p.skills.some((s) => s.toLowerCase().includes(r.toLowerCase())));
      return { id: p.id, name: p.name, matchScore: Math.round((m.length / required.length) * 100), matchingSkills: m };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
  return {
    jobId: job.id,
    overallScore: overall,
    recommendation: overall >= 80 ? 'Strong Match' : overall >= 60 ? 'Good Match' : overall >= 40 ? 'Stretch Role' : 'Not Recommended',
    matchingSkills: matching,
    missingSkills: missing,
    matchingProjects: projects,
    improvementTips: missing.length ? [`Add or upskill in ${missing.slice(0, 2).join(' & ')} to raise this match.`] : ['Your skills line up well with this role.'],
    readinessScore: job.resumeVersion ? 70 : 55,
  };
}

// Career Intelligence is a concept mock-up in the real app too. The demo returns fixed sample output.
function careerTwin(state: DemoState): CareerTwin {
  return {
    userId: 'demo',
    profile: state.profile,
    skillDNA: {
      categories: [
        { name: 'Frontend Development', score: 78, level: 'Strong', skills: ['React', 'TypeScript'] },
        { name: 'Backend Development', score: 52, level: 'Developing', skills: ['Node.js'] },
        { name: 'Databases & Storage', score: 40, level: 'Developing', skills: ['PostgreSQL'] },
        { name: 'Cloud Infrastructure', score: 10, level: 'Foundational', skills: [] },
        { name: 'AI Engineering', score: 5, level: 'Foundational', skills: [] },
        { name: 'DevOps & Quality', score: 30, level: 'Foundational', skills: ['Git'] },
      ],
      strongestCombination: 'Frontend Development + Backend Development',
      crossDomainInsight: 'Sample output: strong frontend work backed by growing backend skills suits product engineering roles.',
      developingAreas: ['Backend Development', 'Databases & Storage'],
    },
    evidence: state.skills.map((s) => ({
      skill: s.name,
      provenBy: state.projects.filter((p) => p.skills.includes(s.name)).map((p) => p.name),
      status: state.projects.some((p) => p.skills.includes(s.name)) ? 'verified' : 'claimed_only',
    })),
    emergingIdentity: { primary: 'Frontend & Backend Engineer', secondary: 'Application Developer', developing: 'Backend Practitioner', evidenceList: ['Sample data, not a real analysis.'] },
    provenance: { userProvidedCount: state.skills.length, verifiedCount: 3, inferredCount: 6 },
  };
}

function timeMachine(extra: string[]): TimeMachineResult {
  return {
    simulatedDNA: [
      { name: 'Frontend Development', currentScore: 78, simulatedScore: 80, delta: 2 },
      { name: 'Cloud Infrastructure', currentScore: 10, simulatedScore: extra.length ? 38 : 10, delta: extra.length ? 28 : 0 },
    ],
    newlyUnlockedCapabilities: extra.map((s) => `Specialized ${s} implementation and workflow integration`),
    potentialDirections: ['Full-Stack Cloud Architect', 'Production Platform Engineer'],
    suggestedLearningPath: ['Build one small project that proves the new skill.', 'Add it to your profile as evidence.'],
    disclaimer: 'Sample output from the demo. A concept mock-up, not a prediction of hiring outcome.',
  };
}

const reverseSearch = (): ReverseSearchResult => ({
  directions: [
    { title: 'Product Engineer', matchLevel: 'High Alignment', whyDiscovered: 'Sample output: end-to-end feature work matches growth-stage teams.', supportingEvidence: ['Habit tracker'], potentialRoles: ['Product Engineer', 'Full Stack Developer'] },
    { title: 'Developer Experience Specialist', matchLevel: 'Emerging Direction', whyDiscovered: 'Sample output: tooling and component work transfers to platform teams.', supportingEvidence: ['Component-driven development'], potentialRoles: ['Design Systems Engineer'] },
  ],
});

const opportunityGraph = (state: DemoState): OpportunityGraph => ({
  nodes: [
    { id: 'core_skills', label: 'Your Verified Skills', category: 'root', level: 'Primary' },
    ...state.skills.map((s) => ({ id: `skill_${s.id}`, label: s.name, category: 'skill', level: s.proficiency })),
    { id: 'dir_fullstack', label: 'Full Stack Engineer', category: 'direction', level: 'Career Direction' },
  ],
  edges: [
    ...state.skills.map((s) => ({ source: 'core_skills', target: `skill_${s.id}`, relationship: 'possesses' })),
    ...(state.skills[0] ? [{ source: `skill_${state.skills[0].id}`, target: 'dir_fullstack', relationship: 'unlocks' }] : []),
  ],
});

function truthLayer(job: DemoJob): JobTruthLayer {
  const req = job.skillsRequired.length ? job.skillsRequired : [job.title];
  const core = req.slice(0, Math.max(1, Math.ceil(req.length * 0.6)));
  return {
    jobId: job.id,
    coreRequirements: core,
    secondaryRequirements: req.slice(core.length),
    niceToHave: ['Experience shipping in short cycles', 'A portfolio project with a live link'],
    aiInferredCompetencies: [{ competency: 'Cross-functional communication', inferredFrom: 'Sample inference for the demo.', disclaimer: 'Sample output, not from a real job description.' }],
    strategies: [
      { id: 'apply_now', name: 'Strategy A: Apply now', alignmentScore: 78, readinessLevel: 'Ready', pros: 'Enter the pipeline early.', cons: 'Fewer proof points.', recommended: true },
      { id: 'build_evidence', name: 'Strategy B: Build project evidence first', alignmentScore: 90, readinessLevel: 'High Evidence', pros: 'Stronger proof.', cons: 'Takes a few days.', recommended: false },
    ],
    recruiterPerspective: { firstImpression: 'Sample output: relevant tools, proof of production use still to show.', perceivedEvidenceStrength: 'Solid Project Evidence', likelyQuestions: [`How have you used ${core[0]} in a real project?`], improvementAdvice: ['Feature one project that shows the core stack.'] },
    whatIfIDontApply: { marketAlternativesCount: 5, uniquenessAssessment: 'Sample output: comparable roles appear regularly.', skillOverlapInsight: 'Sample output: skills overlap with most roles in your pipeline.' },
  };
}

const agentReply = (msg: string, state: DemoState): CareerAgentResponse => ({
  reply: `Sample reply from the demo (no AI model is called). You asked: "${msg.slice(0, 80)}". With ${state.skills.length} skills and ${state.projects.length} project on file, the biggest lever is proving your skills with projects.`,
  groundedEvidence: [`Active skills (${state.skills.length}): ${state.skills.map((s) => s.name).join(', ')}.`],
  suggestedQuestions: ['Which of my projects best proves my ability?', 'What would happen if I learned Docker?'],
});

export interface DemoApi {
  handle(url: string, init: { method: string; body?: BodyInit | null }): Promise<Response>;
  reset(): void;
  getState(): DemoState;
}

/**
 * Answers the app's /api requests from browser storage instead of the server.
 * The state is cached in memory too, so the demo keeps working when storage is blocked.
 */
export function createDemoApi(storage: KeyValueStorage, clock: () => number = Date.now): DemoApi {
  let state: DemoState | null = null;
  const get = () => (state ??= loadDemoState(storage, clock()));
  const save = () => saveDemoState(storage, get());

  async function handle(url: string, init: { method: string; body?: BodyInit | null }): Promise<Response> {
    const u = new URL(url, 'http://demo.local');
    const path = u.pathname.replace(/^\/api/, '');
    const method = init.method.toUpperCase();
    let body: Record<string, any> = {};
    if (typeof init.body === 'string' && init.body) {
      try { body = JSON.parse(init.body); } catch { return bad('Invalid JSON'); }
    }
    const s = get();
    const now = clock();
    const idOf = (re: RegExp) => { const m = path.match(re); return m ? Number(m[1]) : NaN; };

    if (path === '/healthz') return json({ status: 'ok' });

    // ---- jobs ----
    if (path === '/jobs' && method === 'GET') {
      const q = u.searchParams;
      const search = q.get('search')?.toLowerCase();
      let list = s.jobs.filter((j) =>
        (!search || j.title.toLowerCase().includes(search) || j.company.toLowerCase().includes(search)) &&
        (!q.get('location') || j.location.toLowerCase().includes(q.get('location')!.toLowerCase())) &&
        (!q.get('industry') || j.industry === q.get('industry')) &&
        (!q.get('experienceLevel') || j.experienceLevel === q.get('experienceLevel')) &&
        (!q.get('jobType') || j.jobType === q.get('jobType')) &&
        (q.get('savedOnly') !== 'true' || j.saved));
      list = [...list].sort((a, b) => b.id - a.id);
      return json(list.map((j) => toJob(j, now)));
    }
    if (path === '/jobs' && method === 'POST') {
      if (!body.title || !body.company || !STAGES.includes(body.stage)) return bad('title, company and a valid stage are required');
      const day = new Date(now).toISOString().slice(0, 10);
      const job: DemoJob = {
        id: s.nextId++, title: body.title, company: body.company, location: body.location ?? 'Remote', stage: body.stage,
        nextAction: body.nextAction ?? 'Follow up in 7 days',
        nextActionDate: body.nextActionDate ?? new Date(now + 7 * DAY).toISOString().slice(0, 10),
        postedAt: day, appliedAt: body.stage === 'wishlist' ? null : day, stageUpdatedAt: new Date(now).toISOString(),
        salary: body.salary ?? 'Not listed', experienceLevel: body.experienceLevel ?? 'Mid-level', jobType: body.jobType ?? 'Full-time',
        industry: body.industry ?? 'Technology', saved: body.saved ?? false, companyColor: '#596B5C',
        description: body.description ?? null, url: body.url ?? null, notes: body.notes ?? null, contact: body.contact ?? null,
        recruiterName: body.recruiterName ?? null, recruiterEmail: body.recruiterEmail ?? null, interviewDate: body.interviewDate ?? null,
        followUpDate: body.followUpDate ?? null, resumeVersion: body.resumeVersion ?? null, skillsRequired: body.skillsRequired ?? [],
      };
      s.jobs.push(job); save();
      return json(toJob(job, now), 201);
    }
    let id = idOf(/^\/jobs\/(\d+)$/);
    if (!Number.isNaN(id)) {
      const job = s.jobs.find((j) => j.id === id);
      if (!job) return notFound('Job');
      if (method === 'GET') return json(toJob(job, now));
      if (method === 'PATCH') {
        if (body.stage !== undefined && !STAGES.includes(body.stage)) return bad('Invalid stage');
        const stageChanged = body.stage !== undefined && body.stage !== job.stage;
        const { id: _ignored, ...patch } = body;
        Object.assign(job, patch);
        if (stageChanged) {
          job.stageUpdatedAt = new Date(now).toISOString();
          if (job.stage === 'wishlist') job.appliedAt = null;
          else if (!job.appliedAt) job.appliedAt = new Date(now).toISOString().slice(0, 10);
        }
        save();
        return json(toJob(job, now));
      }
      if (method === 'DELETE') { s.jobs = s.jobs.filter((j) => j.id !== id); save(); return noContent(); }
    }
    id = idOf(/^\/jobs\/(\d+)\/fit-score$/);
    if (!Number.isNaN(id)) { const j = s.jobs.find((x) => x.id === id); return j ? json(fitScore(j, s)) : notFound('Job'); }
    id = idOf(/^\/jobs\/(\d+)\/truth-layer$/);
    if (!Number.isNaN(id)) { const j = s.jobs.find((x) => x.id === id); return j ? json(truthLayer(j)) : notFound('Job'); }

    if (path === '/dashboard' && method === 'GET') return json(buildDashboard(s.jobs, now));

    // ---- profile ----
    if (path === '/profile' && method === 'GET') return json(s.profile);
    if (path === '/profile' && method === 'PATCH') {
      s.profile = { ...s.profile, ...body, id: s.profile.id };
      if (typeof body.name === 'string') s.profile.initials = initials(body.name);
      save();
      return json(s.profile);
    }

    // ---- alerts ----
    if (path === '/alerts' && method === 'GET') return json(s.alerts);
    if (path === '/alerts' && method === 'POST') {
      if (!body.query) return bad('query is required');
      const a: Alert = { id: s.nextId++, query: body.query, location: body.location ?? 'Remote', frequency: body.frequency ?? 'daily', active: body.active ?? true, matchCount: 0 };
      s.alerts.push(a); save();
      return json(a, 201);
    }

    // ---- skills ----
    if (path === '/skills' && method === 'GET') return json(s.skills);
    if (path === '/skills' && method === 'POST') {
      if (!body.name) return bad('name is required');
      const k: Skill = { id: s.nextId++, name: body.name, proficiency: body.proficiency ?? 'intermediate', yearsExperience: body.yearsExperience ?? 1 };
      s.skills.push(k); save();
      return json(k, 201);
    }
    id = idOf(/^\/skills\/(\d+)$/);
    if (!Number.isNaN(id) && method === 'DELETE') {
      if (!s.skills.some((k) => k.id === id)) return notFound('Skill');
      s.skills = s.skills.filter((k) => k.id !== id); save();
      return noContent();
    }

    // ---- projects ----
    if (path === '/projects' && method === 'GET') return json(s.projects);
    if (path === '/projects' && method === 'POST') {
      if (!body.name) return bad('name is required');
      const p: Project = { id: s.nextId++, name: body.name, description: body.description ?? null, url: body.url ?? null, skills: body.skills ?? [], startDate: body.startDate ?? null, endDate: body.endDate ?? null, createdAt: new Date(now).toISOString() };
      s.projects.push(p); save();
      return json(p, 201);
    }
    id = idOf(/^\/projects\/(\d+)$/);
    if (!Number.isNaN(id)) {
      const p = s.projects.find((x) => x.id === id);
      if (!p) return notFound('Project');
      if (method === 'PATCH') { Object.assign(p, body, { id: p.id }); save(); return json(p); }
      if (method === 'DELETE') { s.projects = s.projects.filter((x) => x.id !== id); save(); return noContent(); }
    }

    // ---- career intelligence (sample output) ----
    if (path === '/career/twin') return json(careerTwin(s));
    if (path === '/career/time-machine' && method === 'POST') return json(timeMachine(Array.isArray(body.additionalSkills) ? body.additionalSkills : []));
    if (path === '/career/reverse-search') return json(reverseSearch());
    if (path === '/career/opportunity-graph') return json(opportunityGraph(s));
    if (path === '/career/agent/chat' && method === 'POST') return json(agentReply(String(body.message ?? ''), s));

    return json({ error: `Not available in the demo: ${method} ${path}` }, 404);
  }

  return {
    handle,
    reset: () => { state = resetDemoState(storage, clock()); },
    getState: get,
  };
}
