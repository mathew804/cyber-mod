'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, Circle, ListChecks, RotateCcw, ShieldCheck, SquareTerminal, TerminalSquare } from 'lucide-react';
import { Badge, Button, Card, InfoBanner, PageHeader, ProgressBar } from '@/components/ui';
import { TERMINAL_EXERCISES, simulateCommand } from '@/lib/terminal-sim';
import { cn } from '@/lib/utils';

type LineKind = 'system' | 'command' | 'output' | 'note';

interface TerminalLine {
  id: number;
  kind: LineKind;
  text: string;
}

const HOME = '/home/student';
let welcomeSeed = 0;

function welcomeLines(): TerminalLine[] {
  welcomeSeed += 1;
  return [
    { id: ++welcomeSeed, kind: 'system', text: 'CYBER MOD Safe Terminal v1.0 — simulated environment' },
    { id: ++welcomeSeed, kind: 'system', text: 'No real commands run on any server or network. External targets are blocked.' },
    { id: ++welcomeSeed, kind: 'system', text: 'Type "help" to list supported commands. Try the exercises on the right.' }
  ];
}

function promptPath(cwd: string): string {
  if (cwd === HOME) return '~';
  if (cwd.startsWith(`${HOME}/`)) return `~${cwd.slice(HOME.length)}`;
  return cwd;
}

export function TerminalClient() {
  const [lines, setLines] = useState<TerminalLine[]>(() => welcomeLines());
  const [cwd, setCwd] = useState(HOME);
  const [history, setHistory] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  const lineIdRef = useRef(1000);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const completedExercises = TERMINAL_EXERCISES.filter((exercise) => exercise.check(history));
  const completedIds = new Set(completedExercises.map((exercise) => exercise.id));

  function nextId(): number {
    lineIdRef.current += 1;
    return lineIdRef.current;
  }

  function pushLines(entries: Array<{ kind: LineKind; text: string }>) {
    setLines((prev) => [...prev, ...entries.map((entry) => ({ id: nextId(), ...entry }))].slice(-500));
  }

  function runCommand() {
    const raw = input;
    if (!raw.trim()) return;
    const command = raw.trim();
    const beforeHistory = history;
    const result = simulateCommand(command, { cwd, history: beforeHistory });
    const nextHistory = [...beforeHistory, command];
    setHistory(nextHistory);
    setInput('');
    setHistoryIndex(null);
    setDraft('');

    if (result.clear) {
      setLines(welcomeLines());
    } else {
      const entries: Array<{ kind: LineKind; text: string }> = [{ kind: 'command', text: `student@cybermod-lab:${promptPath(cwd)}$ ${command}` }];
      const outputLines = (result.output ?? '').split('\n');
      if (outputLines.length === 1 && outputLines[0] === '') {
        // no output (for example a successful cd)
      } else {
        for (const line of outputLines) entries.push({ kind: 'output', text: line });
      }
      if (result.explanation) entries.push({ kind: 'note', text: result.explanation });
      pushLines(entries);
      if (result.cwd) setCwd(result.cwd);
    }
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function resetTerminal() {
    setLines(welcomeLines());
    setCwd(HOME);
    setHistory([]);
    setInput('');
    setHistoryIndex(null);
    setDraft('');
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      runCommand();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      if (historyIndex === null) {
        setDraft(input);
        const nextIndex = history.length - 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
      } else if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex === null) return;
      if (historyIndex < history.length - 1) {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
      } else {
        setHistoryIndex(null);
        setInput(draft);
      }
      return;
    }
    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      setLines(welcomeLines());
    }
  }

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) inputRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Interactive Terminal Learning"
        title="Practice Linux commands without touching a real system."
        description="A guided simulator for navigation, file reading, log triage and reading Nmap output. Every command is explained, history works with the arrow keys, and the exercises check your progress."
        actions={
          <Button type="button" variant="secondary" onClick={resetTerminal}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset lab
          </Button>
        }
      />

      <InfoBanner className="mb-5 flex items-start gap-2.5 text-[12.5px]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
        <span>
          This terminal is a <span className="font-semibold text-white">simulation</span>. It never executes commands on the server, never installs software and never scans a network. Simulated Nmap targets are limited to <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">127.0.0.1</code> and the lab VM <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">192.168.56.10</code>.
        </span>
      </InfoBanner>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
        {/* Terminal */}
        <section className="overflow-hidden rounded-2xl border border-emerald-400/15 bg-[#030705] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]" aria-label="Simulated terminal">
          <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.025] px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/70" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
            <span className="ml-2 flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-slate-500">
              <SquareTerminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              student@cybermod-lab: {promptPath(cwd)}
            </span>
            <Badge tone="emerald" className="ml-auto shrink-0">Safe simulation</Badge>
          </div>

          <div
            ref={scrollRef}
            className="terminal-scroll h-[480px] cursor-text overflow-y-auto px-4 py-4 font-mono text-[12.5px] leading-[1.7] sm:px-5 xl:h-[600px]"
            onClick={() => {
              if (!window.getSelection()?.toString()) inputRef.current?.focus();
            }}
          >
            <div className="space-y-0.5" aria-live="polite" aria-atomic="false">
              {lines.map((line) => (
                <TerminalLineView key={line.id} line={line} />
              ))}
            </div>

            <div className="mt-2 flex items-start">
              <label htmlFor="terminal-input" className="sr-only">Terminal command input</label>
              <span className="shrink-0 select-none whitespace-nowrap text-emerald-400">student@cybermod-lab<span className="text-slate-600">:</span><span className="text-lime-300">{promptPath(cwd)}</span><span className="text-slate-500">$&nbsp;</span></span>
              <input
                id="terminal-input"
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                className="min-w-[40px] flex-1 border-0 bg-transparent p-0 font-mono text-[12.5px] text-emerald-100 caret-emerald-400 outline-none placeholder:text-slate-700"
                placeholder="type a command…"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby="terminal-help"
              />
            </div>
          </div>

          <div id="terminal-help" className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.02] px-4 py-2.5 text-[11px] text-slate-500 sm:px-5">
            <span>Enter runs a command · ↑ / ↓ browses history · Ctrl+L clears the screen</span>
            <span className="font-mono text-slate-600">{history.length} command{history.length === 1 ? '' : 's'} this session</span>
          </div>
        </section>

        {/* Exercises */}
        <aside className="space-y-4" aria-label="Practice exercises">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                  <ListChecks className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Practice exercises
                </h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">Run the commands in the simulator. Each task ticks off automatically.</p>
              </div>
              <Badge tone={completedExercises.length === TERMINAL_EXERCISES.length ? 'emerald' : 'slate'}>
                {completedExercises.length}/{TERMINAL_EXERCISES.length}
              </Badge>
            </div>
            <ProgressBar value={(completedExercises.length / TERMINAL_EXERCISES.length) * 100} className="mt-4" />
            <ul className="mt-4 space-y-2.5">
              {TERMINAL_EXERCISES.map((exercise) => {
                const done = completedIds.has(exercise.id);
                return (
                  <li
                    key={exercise.id}
                    className={cn(
                      'rounded-xl border px-3.5 py-3 transition',
                      done ? 'border-emerald-400/20 bg-emerald-400/[0.055]' : 'border-white/[0.06] bg-white/[0.02]'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-label="Exercise complete" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className={cn('text-[13px] font-medium', done ? 'text-emerald-100' : 'text-slate-200')}>{exercise.title}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-slate-400">{exercise.task}</p>
                        {!done ? (
                          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                            <span className="font-semibold text-emerald-400/80">Hint:</span> <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[10.5px] text-slate-300">{exercise.hint}</code>
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {completedExercises.length === TERMINAL_EXERCISES.length ? (
              <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3.5 py-3 text-[12.5px] leading-relaxed text-emerald-100">
                All exercises complete. Reset the lab to practice again, or move on to the Academy’s Linux Fundamentals lesson.
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <TerminalSquare className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Quick command guide
            </h2>
            <dl className="mt-3 space-y-2 text-[12px] leading-relaxed">
              {[
                ['ls -la', 'list files with permissions and hidden files'],
                ['cd lab', 'move into your lab folder'],
                ['cat README.md', 'read a file'],
                ['tail -n 3 auth.log', 'last three log lines'],
                ['grep Failed auth.log', 'find matching lines'],
                ['nmap -sV 192.168.56.10', 'simulated lab scan'],
                ['man grep', 'show a short manual page']
              ].map(([command, description]) => (
                <div key={command} className="flex flex-col gap-0.5 border-b border-white/[0.05] pb-2 last:border-0 last:pb-0">
                  <dt><code className="font-mono text-[11.5px] text-emerald-300">{command}</code></dt>
                  <dd className="text-slate-500">{description}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-600">Type <code className="font-mono text-slate-400">help</code> in the terminal for the full command list.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function TerminalLineView({ line }: { line: TerminalLine }) {
  if (line.kind === 'command') {
    return <p className="break-words whitespace-pre-wrap text-emerald-300">{line.text}</p>;
  }
  if (line.kind === 'note') {
    return (
      <p className="my-1.5 break-words border-l-2 border-sky-400/40 bg-sky-400/[0.045] py-1.5 pl-3 pr-2 text-[12px] italic leading-relaxed text-sky-200/80">
        <span className="mr-1.5 not-italic font-semibold text-sky-300/90">Mentor:</span>
        {line.text}
      </p>
    );
  }
  if (line.kind === 'system') {
    return <p className="break-words whitespace-pre-wrap text-slate-500">{line.text}</p>;
  }
  return <p className="break-words whitespace-pre-wrap text-slate-200">{line.text}</p>;
}

