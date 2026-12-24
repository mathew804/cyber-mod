'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  FolderKanban,
  ShieldAlert,
  Target,
  Wrench
} from 'lucide-react';
import { Badge, Card, ErrorBanner, InfoBanner, PageHeader, ProgressBar, Skeleton } from '@/components/ui';
import { LABS, PROJECTS, type Lab } from '@/lib/labs';
import { cn } from '@/lib/utils';

interface LabProgressRecord {
  labId: string;
  completedSteps: string[];
  updatedAt: string;
}

const DIFFICULTY_TONE: Record<Lab['difficulty'], 'emerald' | 'amber' | 'rose'> = {
  Beginner: 'emerald',
  Intermediate: 'amber',
  Advanced: 'rose'
};

export function LabsClient() {
  const [progress, setProgress] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingLab, setSavingLab] = useState<string | null>(null);
  const [openLabId, setOpenLabId] = useState<string | null>(LABS[0].id);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/labs/progress', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load your lab progress.');
      const data = (await response.json()) as { progress: LabProgressRecord[] };
      const mapped: Record<string, string[]> = {};
      for (const record of data.progress) mapped[record.labId] = record.completedSteps;
      setProgress(mapped);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your lab progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleStep(lab: Lab, stepId: string) {
    if (savingLab) return;
    const current = progress[lab.id] ?? [];
    const next = current.includes(stepId) ? current.filter((id) => id !== stepId) : [...current, stepId];
    const previous = progress;
    setProgress((prev) => ({ ...prev, [lab.id]: next }));
    setSavingLab(lab.id);
    setError(null);
    try {
      const response = await fetch('/api/labs/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId: lab.id, completedSteps: next })
      });
      let data: { completedSteps?: string[]; error?: string } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        // ignore
      }
      if (!response.ok || !Array.isArray(data.completedSteps)) throw new Error(data.error || 'Could not save your lab progress.');
      setProgress((prev) => ({ ...prev, [lab.id]: data.completedSteps as string[] }));
    } catch (saveError) {
      setProgress(previous);
      setError(saveError instanceof Error ? saveError.message : 'Could not save your lab progress.');
    } finally {
      setSavingLab(null);
    }
  }

  const completedLabs = LABS.filter((lab) => (progress[lab.id]?.length ?? 0) >= lab.steps.length).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Projects & Labs"
        title="Practice with a plan. Finish with a deliverable."
        description="Six guided authorized labs, from building an isolated range to a ransomware tabletop. Tick each step as you complete it; your progress is saved to your account."
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2">
            <BookOpenCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span className="text-xs text-slate-300"><span className="font-semibold text-white">{completedLabs}</span> of {LABS.length} labs complete</span>
          </div>
        }
      />

      <InfoBanner className="mb-5 flex items-start gap-2.5 text-[12.5px]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <span>
          Every lab is designed for an isolated VirtualBox or VMware environment, or a platform room you are authorized to use (TryHackMe, Hack The Box, DVWA). Never point lab tools at public systems, school networks or accounts you do not own.
        </span>
      </InfoBanner>

      {error ? <ErrorBanner message={error} onRetry={() => void load()} className="mb-5" /> : null}
      {savingLab ? <p className="mb-3 text-right text-[11px] text-slate-500" aria-live="polite">Saving progress…</p> : null}

      <div className="space-y-3.5">
        {LABS.map((lab, index) => {
          const completedSteps = progress[lab.id] ?? [];
          const doneCount = lab.steps.filter((step) => completedSteps.includes(step.id)).length;
          const total = lab.steps.length;
          const percent = Math.round((doneCount / total) * 100);
          const complete = doneCount >= total;
          const open = openLabId === lab.id;
          const panelId = `lab-panel-${lab.id}`;
          return (
            <Card key={lab.id} className={cn('overflow-hidden transition', open ? 'border-emerald-400/20' : '')}>
              <h2>
                <button
                  type="button"
                  onClick={() => setOpenLabId(open ? null : lab.id)}
                  aria-expanded={open}
                  aria-controls={panelId}
                  className="flex w-full items-start gap-3.5 p-5 text-left transition hover:bg-white/[0.02] sm:items-center sm:p-6"
                >
                  <span
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold',
                      complete ? 'border-emerald-400/30 bg-emerald-400/[0.13] text-emerald-300' : 'border-white/[0.08] bg-white/[0.03] text-slate-300'
                    )}
                  >
                    {complete ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[17px] font-semibold tracking-tight text-white">{lab.title}</span>
                      <Badge tone={DIFFICULTY_TONE[lab.difficulty]}>{lab.difficulty}</Badge>
                      {complete ? <Badge tone="emerald">Complete</Badge> : null}
                    </span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-slate-400">{lab.description}</span>
                    <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> {lab.minutes} min</span>
                      <span className="inline-flex items-center gap-1.5"><Target className="h-3.5 w-3.5" aria-hidden="true" /> {doneCount}/{total} steps</span>
                      <span className="inline-flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5" aria-hidden="true" /> {lab.tools.join(', ')}</span>
                    </span>
                    <span className="mt-2.5 flex items-center gap-3">
                      <ProgressBar value={percent} className="max-w-[220px]" />
                      <span className="text-[11px] text-slate-500">{percent}%</span>
                    </span>
                  </span>
                  <ChevronDown className={cn('mt-1 h-5 w-5 shrink-0 text-slate-500 transition-transform sm:mt-0', open ? 'rotate-180 text-emerald-300' : '')} aria-hidden="true" />
                </button>
              </h2>

              {open ? (
                <div id={panelId} className="border-t border-white/[0.06] px-5 pb-6 pt-5 sm:px-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] px-4 py-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald-300/80">Objective</p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">{lab.objective}</p>
                    </div>
                    <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] px-4 py-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-amber-300/80">Authorized scope</p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">{lab.scope}</p>
                    </div>
                  </div>

                  <h3 className="mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Lab steps — tick each one when done</h3>
                  <ul className="mt-3 space-y-2.5">
                    {lab.steps.map((step, stepIndex) => {
                      const checked = completedSteps.includes(step.id);
                      return (
                        <li key={step.id}>
                          <label
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition',
                              checked ? 'border-emerald-400/20 bg-emerald-400/[0.05]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12]'
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={savingLab === lab.id}
                              onChange={() => void toggleStep(lab, step.id)}
                              className="mt-1 h-4 w-4 shrink-0 accent-emerald-500 disabled:cursor-wait"
                            />
                            <span className="min-w-0">
                              <span className={cn('flex flex-wrap items-center gap-2 text-[13.5px] font-medium', checked ? 'text-emerald-100' : 'text-slate-100')}>
                                <span className="font-mono text-[11px] text-slate-500">{String(stepIndex + 1).padStart(2, '0')}</span>
                                {step.title}
                              </span>
                              <span className="mt-1 block text-[13px] leading-relaxed text-slate-400">{step.detail}</span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3.5">
                    <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Deliverable</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-slate-300">{lab.deliverable}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      {loading && Object.keys(progress).length === 0 ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-40" />
        </div>
      ) : null}

      {/* Capstone projects */}
      <section className="mt-10" aria-labelledby="projects-heading">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
            <FolderKanban className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="projects-heading" className="font-display text-xl font-semibold tracking-tight text-white">Capstone projects</h2>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-400">
              Turn lessons and labs into portfolio pieces. Each project has a clear deliverable you can write up, review with a mentor, and discuss in an interview.
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {PROJECTS.map((project) => (
            <Card key={project.id} className="glass-card-hover flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[17px] font-semibold tracking-tight text-white">{project.title}</h3>
                <Badge tone={project.level === 'Advanced' ? 'rose' : project.level === 'Intermediate' ? 'amber' : 'emerald'}>{project.level}</Badge>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-400">{project.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.skills.map((skill) => (
                  <span key={skill} className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2 py-1 text-[11px] text-slate-400">{skill}</span>
                ))}
              </div>
              <div className="mt-4 flex items-start gap-2.5 border-t border-white/[0.06] pt-3.5 text-[12.5px] leading-relaxed text-slate-300">
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span><span className="font-semibold text-emerald-300">Deliverable: </span>{project.deliverable}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
