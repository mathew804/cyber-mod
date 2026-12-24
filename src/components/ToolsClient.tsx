'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, ExternalLink, Search, ShieldAlert, ShieldCheck, Wrench, X } from 'lucide-react';
import { CodeBlock } from '@/components/CodeBlock';
import { Badge, EmptyState, InfoBanner, PageHeader, buttonClass } from '@/components/ui';
import { TOOLS, TOOL_CATEGORIES, getTool, type SecurityTool } from '@/lib/tools';
import { cn } from '@/lib/utils';

export function ToolsClient() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get('tool');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug && getTool(initialSlug) ? initialSlug : null);

  const selectedTool = selectedSlug ? getTool(selectedSlug) ?? null : null;

  useEffect(() => {
    if (!selectedTool) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeTool();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
    // closeTool is intentionally not a dependency here; it only calls state and history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTool]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCategory = category === 'All' || tool.category === category;
      const matchesQuery = !q || tool.name.toLowerCase().includes(q) || tool.category.toLowerCase().includes(q) || tool.purpose.toLowerCase().includes(q) || tool.commands.some((command) => command.command.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [query, category]);

  function openTool(tool: SecurityTool) {
    setSelectedSlug(tool.slug);
    window.history.replaceState({}, '', `/tools?tool=${tool.slug}`);
  }

  function closeTool() {
    setSelectedSlug(null);
    window.history.replaceState({}, '', '/tools');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Cybersecurity Tool Explorer"
        title="Understand the tool before you run it."
        description="Fifteen essential security tools with purpose, install steps, basic usage, explained commands, official documentation and authorized practice exercises."
      />

      <InfoBanner className="mb-5 flex items-start gap-2.5 text-[12.5px]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
        <span>
          Every example is for <span className="font-semibold text-white">your own lab or a system with written permission</span>. Tools such as Metasploit, SQLmap, Hydra, Hashcat, John and Aircrack-ng are limited here to isolated, intentionally vulnerable practice targets.
        </span>
      </InfoBanner>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <label htmlFor="tool-search" className="sr-only">Search tools</label>
          <input
            id="tool-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools, categories or commands…"
            className="field pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {['All', ...TOOL_CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition',
                category === item
                  ? 'border-emerald-400/35 bg-emerald-400/[0.12] text-emerald-100'
                  : 'border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/[0.16] hover:text-slate-200'
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500" aria-live="polite">
        Showing {filtered.length} of {TOOLS.length} tools
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No tools match your filters"
            description="Try a different search term or show all categories."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className={buttonClass('secondary', 'sm')}
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tool) => (
            <button
              key={tool.slug}
              type="button"
              onClick={() => openTool(tool)}
              className="glass-card glass-card-hover group flex h-full w-full flex-col p-5 text-left"
              aria-label={`Open ${tool.name} guide`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border" style={{ borderColor: `${tool.color}33`, backgroundColor: `${tool.color}14`, color: tool.color }}>
                    <Wrench className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-[17px] font-semibold tracking-tight text-white">{tool.name}</h2>
                    <p className="mt-0.5 text-[11px] text-slate-500">{tool.category}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
              </div>
              <p className="mt-4 flex-1 text-[13px] leading-relaxed text-slate-400">{tool.purpose}</p>
              <div className="mt-4 overflow-hidden rounded-lg border border-white/[0.06] bg-black/30 px-3 py-2">
                <code className="block truncate font-mono text-[11px] text-emerald-200/80">$ {tool.commands[0]?.command}</code>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <span className="text-[11px] text-slate-500">{tool.commands.length} example commands · 1 lab</span>
                <span className="text-xs font-semibold text-emerald-300 transition group-hover:text-emerald-200">Open guide</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selectedTool ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="tool-dialog-title">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/75 backdrop-blur-sm" onClick={closeTool} aria-label="Close tool guide" />
          <div className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-ink-900 shadow-2xl sm:rounded-3xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.07] bg-white/[0.02] p-5 sm:p-6">
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border" style={{ borderColor: `${selectedTool.color}38`, backgroundColor: `${selectedTool.color}16`, color: selectedTool.color }}>
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em]" style={{ color: selectedTool.color }}>{selectedTool.category}</p>
                  <h2 id="tool-dialog-title" className="mt-1 font-display text-2xl font-semibold tracking-tight text-white">{selectedTool.name}</h2>
                </div>
              </div>
              <button type="button" onClick={closeTool} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.07] hover:text-white" aria-label="Close tool guide">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="terminal-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              <section>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Purpose</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{selectedTool.purpose}</p>
              </section>

              <section>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Installation</h3>
                <div className="mt-2.5 space-y-2.5">
                  {selectedTool.install.map((step, index) => (
                    <CodeBlock key={step} code={step} language="bash" label={`install step ${index + 1}`} />
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Basic usage</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{selectedTool.usage}</p>
              </section>

              <section>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Example commands and options</h3>
                <div className="mt-2.5 space-y-3.5">
                  {selectedTool.commands.map((command) => (
                    <div key={command.command} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <CodeBlock code={command.command} language="bash" label="example" />
                      <p className="mt-2.5 text-[13px] leading-relaxed text-slate-400">{command.explanation}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Authorized practice exercise</h3>
                <div className="mt-2.5 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] p-4">
                  <p className="font-display text-[15px] font-semibold text-white">{selectedTool.lab.title}</p>
                  <ol className="mt-3 space-y-2.5">
                    {selectedTool.lab.steps.map((step, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-300">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/10 font-mono text-[10px] font-semibold text-emerald-300">{index + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-amber-100/90">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span><span className="font-semibold text-amber-200">Authorization reminder:</span> {selectedTool.safety}</span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-ink-950/60 px-5 py-4 sm:px-6">
              <a href={selectedTool.docsUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'md')}>
                Official documentation
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <div className="flex items-center gap-2">
                <Badge tone="emerald">Authorized labs only</Badge>
                <button type="button" onClick={closeTool} className={buttonClass('ghost', 'md')}>Close</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
