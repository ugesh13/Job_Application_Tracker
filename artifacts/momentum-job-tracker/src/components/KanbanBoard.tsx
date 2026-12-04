import type { Job } from '@workspace/api-client-react';
import { stages, type Stage } from '../lib/constants';

export interface KanbanBoardProps {
  jobs: Job[];
  onOpenJob: (jobId: number) => void;
  onMoveJob: (jobId: number, stage: Stage) => void;
}

export function KanbanBoard({ jobs, onOpenJob }: KanbanBoardProps) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {stages.map((stage) => {
        const colJobs = jobs.filter((j) => j.stage === stage.id);
        return (
          <div key={stage.id} className="rounded-2xl border border-white/[0.06] bg-black/30 p-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <span className="font-bold text-[13px] text-white">{stage.label}</span>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-mono-ui text-slate-400">
                {colJobs.length}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {colJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => onOpenJob(job.id)}
                  className="cursor-pointer rounded-xl border border-white/[0.06] bg-[#070E18] p-3 text-[12px] transition hover:border-cyan-500/30"
                >
                  <div className="font-bold text-white truncate">{job.title}</div>
                  <div className="text-[11px] text-slate-400 truncate">{job.company}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
