import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type { Job } from '@workspace/api-client-react';
import { stages, type Stage } from '../lib/constants';
import { isValidStage } from '../lib/kanban';

export interface KanbanBoardProps {
  jobs: Job[];
  onOpenJob: (jobId: number) => void;
  onMoveJob: (jobId: number, stage: Stage) => void;
}

const STAGE_LABELS = new Map<string, string>(stages.map((s) => [s.id, s.label]));

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function KanbanCardContent({ job }: { job: Job }) {
  return (
    <>
      <div className="font-bold text-white truncate">{job.title}</div>
      <div className="text-[11px] text-slate-400 truncate">{job.company}</div>
    </>
  );
}

function DraggableJobCard({
  job,
  stageLabel,
  onOpenJob,
}: {
  job: Job;
  stageLabel: string;
  onOpenJob: (jobId: number) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: job.id,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => {
        if (!isDragging) onOpenJob(job.id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !isDragging) {
          e.preventDefault();
          onOpenJob(job.id);
        }
        listeners?.onKeyDown?.(e);
      }}
      aria-label={`${job.title} at ${job.company}, stage ${stageLabel}`}
      className={`cursor-pointer touch-manipulation rounded-xl border border-white/[0.06] bg-[#070E18] p-3 text-[12px] transition hover:border-cyan-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      <KanbanCardContent job={job} />
    </div>
  );
}

function DroppableColumn({
  stageId,
  label,
  colJobs,
  onOpenJob,
}: {
  stageId: Stage;
  label: string;
  colJobs: Job[];
  onOpenJob: (jobId: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stageId });

  return (
    <div
      ref={setNodeRef}
      data-stage={stageId}
      className={`rounded-2xl border p-4 transition-colors ${
        isOver
          ? 'border-cyan-400/50 bg-cyan-500/[0.08]'
          : 'border-white/[0.06] bg-black/30'
      }`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <span className="font-bold text-[13px] text-white">{label}</span>
        <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-mono-ui text-slate-400">
          {colJobs.length}
        </span>
      </div>

      <div className="mt-3 min-h-[48px] space-y-2.5">
        {colJobs.map((job) => (
          <DraggableJobCard
            key={job.id}
            job={job}
            stageLabel={label}
            onOpenJob={onOpenJob}
          />
        ))}
      </div>
    </div>
  );
}

export function KanbanBoard({ jobs, onOpenJob, onMoveJob }: KanbanBoardProps) {
  const [activeJobId, setActiveJobId] = useState<number | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor)
  );

  const jobsById = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]);
  const activeJob = activeJobId !== null ? jobsById.get(activeJobId) ?? null : null;

  function handleDragStart(event: DragStartEvent) {
    const id = Number(event.active.id);
    if (!Number.isNaN(id)) setActiveJobId(id);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveJobId(null);
    if (!event.over) return;

    const targetStage = event.over.id;
    if (!isValidStage(targetStage)) return;

    const jobId = Number(event.active.id);
    const job = jobsById.get(jobId);
    if (!job || job.stage === targetStage) return;

    onMoveJob(job.id, targetStage);
  }

  function handleDragCancel() {
    setActiveJobId(null);
  }

  const getJobLabel = (id: string | number) => {
    const job = jobsById.get(Number(id));
    return job ? `${job.title} at ${job.company}` : 'job';
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      accessibility={{
        announcements: {
          onDragStart({ active }) {
            const job = jobsById.get(Number(active.id));
            const stageLabel = job ? STAGE_LABELS.get(job.stage) ?? job.stage : 'column';
            return `Picked up ${getJobLabel(active.id)} from ${stageLabel}. Use arrow keys to move between stages, Space to drop, or Escape to cancel.`;
          },
          onDragOver({ active, over }) {
            if (!over) return `${getJobLabel(active.id)} is no longer over a stage.`;
            const stageLabel = STAGE_LABELS.get(String(over.id)) ?? String(over.id);
            return `${getJobLabel(active.id)} is over ${stageLabel}.`;
          },
          onDragEnd({ active, over }) {
            if (!over) return `${getJobLabel(active.id)} was dropped outside a stage.`;
            const stageLabel = STAGE_LABELS.get(String(over.id)) ?? String(over.id);
            return `Moved ${getJobLabel(active.id)} to ${stageLabel}.`;
          },
          onDragCancel({ active }) {
            return `Dragging ${getJobLabel(active.id)} cancelled.`;
          },
        },
      }}
    >
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stages.map((stage) => {
          const colJobs = jobs.filter((j) => j.stage === stage.id);
          return (
            <DroppableColumn
              key={stage.id}
              stageId={stage.id}
              label={stage.label}
              colJobs={colJobs}
              onOpenJob={onOpenJob}
            />
          );
        })}
      </div>

      <DragOverlay dropAnimation={prefersReducedMotion ? null : undefined}>
        {activeJob ? (
          <div className="cursor-grabbing rounded-xl border border-cyan-400/50 bg-[#070E18] p-3 text-[12px] shadow-2xl">
            <KanbanCardContent job={activeJob} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
