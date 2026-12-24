import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Bot, CheckCircle2, Route, ShieldCheck } from 'lucide-react';
import { AgentIcon } from '@/components/AgentIcon';
import { Badge, Card, InfoBanner, PageHeader, buttonClass } from '@/components/ui';
import { AGENTS } from '@/lib/agents';

export const metadata: Metadata = { title: 'AI Agents' };

export default function AgentsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Multi-agent AI system"
        title="Seven specialists. One shared safety policy."
        description="Each agent has its own instructions, teaching style and quick prompts. Open one directly to keep its focus, or use Auto route in the assistant and let the orchestrator choose."
        actions={
          <Link href="/assistant" className={buttonClass('primary', 'md')}>
            <Bot className="h-4 w-4" aria-hidden="true" />
            Open the assistant
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300">
              <Route className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">How the orchestrator routes a request</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                If you pick an agent, your choice is honored. With <span className="font-medium text-slate-200">Auto route</span>, CYBER MOD checks your question for specialist signals (recon, vulnerabilities, code, blue team, labs, errors) and sends it to the best match. The resolved agent is saved on every answer, and you can switch agents mid-conversation for your next message.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[11.5px] text-slate-400">
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">Server-side system prompts</span>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">Streaming responses</span>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">Safety screen + policy prompt</span>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">Conversation context</span>
              </div>
            </div>
          </div>
        </Card>
        <Card className="border-amber-400/15 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/[0.08] text-amber-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-white">Live AI or honest demo?</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                The top bar always shows the current mode. If no LLM key is configured on the server, every agent answers from built-in study notes and says so. Connect a provider in Settings to enable live AI for all seven agents.
              </p>
              <Link href="/settings" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 hover:text-amber-100">
                AI setup guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {AGENTS.map((agent) => (
          <Card key={agent.id} className="glass-card-hover flex flex-col p-5 sm:p-6" style={{ borderColor: `${agent.color}22` }}>
            <div className="flex items-start justify-between gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: `${agent.color}38`, backgroundColor: `${agent.color}16`, color: agent.color }}
              >
                <AgentIcon agentId={agent.id} className="h-5 w-5" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">{agent.code}</span>
            </div>

            <h2 className="mt-4 font-display text-[19px] font-semibold tracking-tight text-white">{agent.name}</h2>
            <p className="mt-1 text-[13px] font-medium" style={{ color: agent.color }}>{agent.tagline}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-400">{agent.description}</p>

            <div className="mt-5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Responsibilities</p>
              <ul className="mt-2.5 space-y-1.5">
                {agent.capabilities.map((capability) => (
                  <li key={capability} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: agent.color }} aria-hidden="true" />
                    {capability}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Try asking</p>
              <div className="mt-2.5 flex flex-col gap-2">
                {agent.quickPrompts.map((prompt) => (
                  <Link
                    key={prompt}
                    href={`/assistant?agent=${agent.id}&prompt=${encodeURIComponent(prompt)}`}
                    className="group flex items-start justify-between gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 text-left text-[12.5px] leading-snug text-slate-300 transition hover:border-white/[0.14] hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>{prompt}</span>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
              <Badge tone="slate">Safety policy applied</Badge>
              <Link href={`/assistant?agent=${agent.id}`} className={buttonClass('outline', 'sm')}>
                Open agent
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <InfoBanner tone="slate" className="mt-6">
        All agents follow the same non-negotiable boundaries: authorized learning only, no help with unauthorized access, credential theft, malware creation or phishing deployment, and no execution of uploaded files. If a request crosses a line, the agent refuses the harmful part and offers the safe alternative.
      </InfoBanner>
    </div>
  );
}
