import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { getDemoApi, isDemoMode } from '../lib/demo/mode';

/** Shown only in demo mode. Tells the visitor their data stays in the browser and lets them reset it. */
export function DemoBanner() {
  const qc = useQueryClient();
  if (!isDemoMode()) return null;

  const reset = () => {
    getDemoApi()?.reset();
    qc.invalidateQueries();
  };

  return (
    <div
      role="status"
      data-testid="demo-banner"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-[12px] text-cyan-100"
    >
      <span>
        <strong className="font-semibold">Demo mode.</strong> Data stays in your browser.{' '}
        <a href="/" className="font-semibold underline underline-offset-2 hover:text-white">
          Sign in to save
        </a>
        .
      </span>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 px-3 py-1 font-semibold transition hover:bg-cyan-400/20"
      >
        <RotateCcw size={12} />
        Reset demo
      </button>
    </div>
  );
}
