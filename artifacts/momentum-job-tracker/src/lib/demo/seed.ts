import type { Alert, Profile, Project, Skill } from '@workspace/api-client-react';

/** A job as the demo keeps it in browser storage (dates are real ISO values). */
export interface DemoJob {
  id: number;
  title: string;
  company: string;
  location: string;
  stage: 'wishlist' | 'applied' | 'interview' | 'offer' | 'rejected';
  nextAction: string;
  nextActionDate: string; // yyyy-mm-dd
  postedAt: string; // yyyy-mm-dd
  appliedAt: string | null; // yyyy-mm-dd
  stageUpdatedAt: string; // ISO timestamp
  salary: string;
  experienceLevel: string;
  jobType: string;
  industry: string;
  saved: boolean;
  companyColor: string;
  description: string | null;
  url: string | null;
  notes: string | null;
  contact: string | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
  interviewDate: string | null;
  followUpDate: string | null;
  resumeVersion: string | null;
  skillsRequired: string[];
}

export interface DemoState {
  version: number;
  nextId: number;
  jobs: DemoJob[];
  profile: Profile;
  skills: Skill[];
  projects: Project[];
  alerts: Alert[];
}

export const DEMO_STATE_VERSION = 1;

const DAY = 86_400_000;
const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

type Row = [
  title: string,
  company: string,
  location: string,
  stage: DemoJob['stage'],
  daysAgoApplied: number | null, // null = not applied yet
  daysInStage: number,
  nextAction: string,
  nextActionInDays: number,
  salary: string,
  level: string,
  industry: string,
  color: string,
  skills: string[],
];

const ROWS: Row[] = [
  ['Senior Frontend Engineer', 'Linear', 'Remote', 'interview', 18, 3, 'Prepare the system design round', 2, '$150–180k', 'Senior', 'Technology', '#5B62B7', ['React', 'TypeScript', 'Performance']],
  ['Full Stack Engineer', 'Razorpay', 'Bengaluru, India', 'interview', 24, 6, 'Send thank-you note to the panel', 0, '₹30–40 LPA', 'Mid-level', 'Fintech', '#176B87', ['Node.js', 'React', 'PostgreSQL']],
  ['Product Engineer', 'Notion', 'Remote', 'offer', 41, 2, 'Review compensation and reply', 1, '$140–165k', 'Mid-level', 'Technology', '#222222', ['TypeScript', 'React', 'Product sense']],
  ['Backend Engineer', 'Stripe', 'Remote', 'applied', 9, 9, 'Follow up with the recruiter', -1, '$160–190k', 'Senior', 'Fintech', '#635BFF', ['Node.js', 'REST API', 'PostgreSQL']],
  ['Software Engineer', 'Atlassian', 'Bengaluru, India', 'applied', 12, 12, 'Find a referral', 3, '₹28–36 LPA', 'Mid-level', 'Technology', '#1859A8', ['Java', 'React', 'Testing']],
  ['Frontend Developer', 'Swiggy', 'Hyderabad, India', 'applied', 5, 5, 'Send a follow-up in 4 days', 4, '₹22–30 LPA', 'Mid-level', 'Consumer', '#FC8019', ['React', 'TypeScript', 'CSS']],
  ['Platform Engineer', 'Vercel', 'Remote', 'applied', 7, 7, 'Tailor the cover note', 2, '$150–175k', 'Senior', 'Technology', '#111111', ['Docker', 'Node.js', 'CI/CD']],
  ['Design Systems Engineer', 'Figma', 'Remote', 'wishlist', null, 4, 'Review the role and portfolio fit', 3, '$145–170k', 'Mid-level', 'Technology', '#A66F52', ['React', 'CSS', 'Design Systems']],
  ['Developer Advocate', 'Supabase', 'Remote', 'wishlist', null, 2, 'Draft a tailored resume', 5, '$120–150k', 'Mid-level', 'Technology', '#3ECF8E', ['TypeScript', 'PostgreSQL', 'Communication']],
  ['Software Engineer II', 'Zomato', 'Gurugram, India', 'wishlist', null, 8, 'Find a connection on LinkedIn', 6, '₹24–32 LPA', 'Mid-level', 'Consumer', '#E23744', ['Python', 'React', 'SQL']],
  ['Frontend Engineer', 'Miro', 'Remote', 'rejected', 30, 14, 'Write a quick reflection', -3, '$110–130k', 'Mid-level', 'Technology', '#FFD02F', ['React', 'TypeScript', 'Canvas']],
  ['Software Engineer', 'HubSpot', 'Remote', 'rejected', 36, 20, 'Ask for feedback', -8, '$130–150k', 'Mid-level', 'SaaS', '#FF7A59', ['Java', 'React', 'Testing']],
];

/** Builds the starting data. Dates are relative to `now`, so the board always looks current. */
export function buildSeedState(now: number = Date.now()): DemoState {
  const jobs: DemoJob[] = ROWS.map((r, i) => {
    const [title, company, location, stage, applied, inStage, nextAction, nextIn, salary, level, industry, color, skills] = r;
    return {
      id: i + 1,
      title,
      company,
      location,
      stage,
      nextAction,
      nextActionDate: ymd(now + nextIn * DAY),
      postedAt: ymd(now - ((applied ?? inStage) + 5) * DAY),
      appliedAt: applied === null ? null : ymd(now - applied * DAY),
      stageUpdatedAt: new Date(now - inStage * DAY).toISOString(),
      salary,
      experienceLevel: level,
      jobType: 'Full-time',
      industry,
      saved: stage === 'wishlist',
      companyColor: color,
      description: `Sample role at ${company}. This is demo data, not a real listing.`,
      url: null,
      notes: stage === 'interview' ? 'Sample note: practise the walkthrough of a past project.' : null,
      contact: null,
      recruiterName: null,
      recruiterEmail: null,
      interviewDate: stage === 'interview' ? ymd(now + 2 * DAY) : null,
      followUpDate: null,
      resumeVersion: stage === 'wishlist' ? null : 'v3 (frontend)',
      skillsRequired: skills,
    };
  });

  return {
    version: DEMO_STATE_VERSION,
    nextId: jobs.length + 1,
    jobs,
    profile: {
      id: 1,
      name: 'Demo Visitor',
      email: 'demo@example.com',
      role: 'Software Engineer',
      targetRole: 'Full Stack Engineer',
      location: 'Remote',
      avatarColor: '#47766c',
      initials: 'DV',
      education: 'B.Tech, Computer Science',
      experienceYears: 3,
      careerGoal: 'Land a product engineering role at a growth-stage company.',
      bio: 'Sample profile used in the demo.',
    },
    skills: [
      { id: 1, name: 'React', proficiency: 'advanced', yearsExperience: 3 },
      { id: 2, name: 'TypeScript', proficiency: 'advanced', yearsExperience: 3 },
      { id: 3, name: 'Node.js', proficiency: 'intermediate', yearsExperience: 2 },
      { id: 4, name: 'PostgreSQL', proficiency: 'intermediate', yearsExperience: 2 },
      { id: 5, name: 'Git', proficiency: 'advanced', yearsExperience: 4 },
    ],
    projects: [
      {
        id: 1,
        name: 'Habit tracker',
        description: 'A small full-stack side project.',
        url: null,
        skills: ['React', 'TypeScript', 'PostgreSQL'],
        startDate: null,
        endDate: null,
        createdAt: new Date(now - 60 * DAY).toISOString(),
      },
    ],
    alerts: [{ id: 1, query: 'Frontend Engineer', location: 'Remote', frequency: 'daily', active: true, matchCount: 4 }],
  };
}
