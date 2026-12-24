import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Code2,
  FlaskConical,
  GraduationCap,
  LockKeyhole,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  Wrench,
  Workflow
} from 'lucide-react';
import { Logo, LogoMark } from '@/components/Logo';
import { Badge, buttonClass } from '@/components/ui';
import { AGENTS } from '@/lib/agents';
import { AgentIcon } from '@/components/AgentIcon';
import { LEVELS, TOTAL_LESSONS } from '@/lib/academy';
import { TOOLS } from '@/lib/tools';
import { WORKFLOWS } from '@/lib/workflows';

const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'Seven specialist agents',
    description: 'Mentor, Recon, Vulnerability Analyst, Code Security, Blue Team, Doubt Solver and Lab Assistant. Each has its own instructions, safety rules and teaching style.'
  },
  {
    icon: GraduationCap,
    title: 'A real learning academy',
    description: 'Four levels, 23 lessons, hands-on labs and scored quizzes. Every lesson includes examples, commands, common mistakes and completion tracking.'
  },
  {
    icon: Workflow,
    title: 'Defensive automation center',
    description: 'Eight defensive workflows for phishing emails, URLs, code, logs, file metadata, vulnerability reports, hardening checklists and incident guidance.'
  },
  {
    icon: SquareTerminal,
    title: 'Safe simulated terminal',
    description: 'Practice Linux navigation, log triage and Nmap reading in a guided simulator. No arbitrary commands ever run on the server.'
  },
  {
    icon: Wrench,
    title: 'Interactive tool explorer',
    description: 'Deep guides for 15 security tools, with install steps, explained commands, official docs and authorized lab exercises.'
  },
  {
    icon: Activity,
    title: 'Progress that follows you',
    description: 'Your dashboard tracks completed lessons, quiz scores, daily goals, bookmarks, lab steps and recent AI conversations.'
  }
];

const SAFE_ITEMS = [
  'Hands-on practice only in systems you own or are authorized to test',
  'Offensive topics taught with scope, permission and defensive detection',
  'Uploaded files are treated as untrusted text and never executed',
  'API keys stay server-side; they are never sent to the browser',
  'Rate limits, audit logs and safety refusals on sensitive actions'
];

const REFUSED_ITEMS = [
  'Unauthorized access to accounts, devices or networks',
  'Credential theft, phishing deployment or malware creation',
  'Doxxing, blackmail, revenge attacks or evasion for a target',
  'Weaponized payloads or instructions for real-world harm'
];

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.05] bg-ink-950/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-slate-400 md:flex" aria-label="Landing page navigation">
            <a href="#platform" className="transition hover:text-white">Platform</a>
            <a href="#agents" className="transition hover:text-white">AI agents</a>
            <a href="#academy" className="transition hover:text-white">Academy</a>
            <a href="#safety" className="transition hover:text-white">Safety</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/api/auth/guest" className={buttonClass('ghost', 'sm', 'h-9 px-3 text-[13px]')}>Open app</Link>
            <Link href="/api/auth/guest" className={buttonClass('primary', 'sm', 'h-9 px-3.5 text-[13px]')}>
              Start free
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10 grid-bg" aria-hidden="true" />
        <div className="pointer-events-none absolute left-1/2 top-[-10rem] -z-10 h-[32rem] w-[52rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-emerald-500/[0.13] blur-[110px]" aria-hidden="true" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-lime-300" aria-hidden="true" />
              Your AI Cybersecurity Command Center
            </p>
            <h1 className="mt-6 font-display text-[2.5rem] font-semibold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4.05rem]">
              Learn cybersecurity.
              <span className="mt-1 block text-gradient">Automate intelligence.</span>
              <span className="mt-1 block">Defend the digital world.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-slate-400 sm:text-base">
              CYBER MOD is an AI-powered ethical hacking learning and cybersecurity assistant platform. Understand vulnerabilities, practice in safe labs, analyze code and logs, and build defensive workflows — with seven specialist agents at your side.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/api/auth/guest" className={buttonClass('primary', 'lg', 'group w-full sm:w-auto')}>
                Start learning free
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link href="/api/auth/guest" className={buttonClass('secondary', 'lg', 'w-full sm:w-auto')}>
                <Sparkles className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Open the command center
              </Link>
            </div>
            <dl className="mt-9 grid max-w-lg grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {[
                { value: '7', label: 'AI agents' },
                { value: String(TOTAL_LESSONS), label: 'Guided lessons' },
                { value: String(TOOLS.length), label: 'Security tools' },
                { value: String(WORKFLOWS.length), label: 'Defensive workflows' }
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-2xl font-semibold text-white">{stat.value}</dd>
                  <dd className="mt-0.5 text-xs text-slate-500">{stat.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Product preview */}
          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-emerald-500/10 blur-3xl" aria-hidden="true" />
            <div className="glass-card overflow-hidden border-emerald-400/15 shadow-glow">
              <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300/70" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
                <span className="ml-2 truncate font-mono text-[11px] text-slate-500">cybermod · interface preview</span>
                <Badge tone="emerald" className="ml-auto">7 agents</Badge>
              </div>
              <div className="space-y-3.5 p-4 sm:p-5">
                <div className="ml-6 rounded-2xl rounded-tr-md border border-emerald-400/20 bg-emerald-400/[0.08] px-4 py-3 text-sm leading-relaxed text-emerald-50">
                  How do I plan an authorized Nmap scan in my lab?
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border" style={{ borderColor: '#a3e63533', backgroundColor: '#a3e63514', color: '#a3e635' }}>
                      <Radar className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-lime-300">Recon AI</p>
                      <p className="text-xs text-slate-500">Authorized lab plan</p>
                    </div>
                    <span className="ml-auto rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-500">preview</span>
                  </div>
                  <ol className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-slate-300">
                    <li className="flex gap-2.5"><span className="font-mono text-[11px] text-emerald-400">01</span> Write the scope: one lab VM only, with the time window.</li>
                    <li className="flex gap-2.5"><span className="font-mono text-[11px] text-emerald-400">02</span> Confirm the target IP on your host-only network.</li>
                    <li className="flex gap-2.5"><span className="font-mono text-[11px] text-emerald-400">03</span> Scan a limited port range and save the output.</li>
                  </ol>
                  <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.07] bg-[#040806] px-3.5 py-3 font-mono text-[12px] leading-relaxed">
                    <span className="text-emerald-400">$</span> <span className="text-slate-200">nmap -sV -Pn -p 1-1000 192.168.56.10</span>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                    Scope first. Permission first. Recon AI refuses scans outside your authorized lab.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { icon: GraduationCap, label: 'Academy', value: '23 lessons' },
                    { icon: ShieldCheck, label: 'Blue Team', value: 'Log triage' },
                    { icon: Workflow, label: 'Automation', value: '8 workflows' }
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
                      <item.icon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      <p className="mt-2 text-[11px] text-slate-500">{item.label}</p>
                      <p className="text-[11.5px] font-medium text-slate-200">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -right-3 top-16 hidden animate-float items-center gap-2 rounded-xl border border-emerald-400/20 bg-ink-900/95 px-3 py-2 text-[11px] font-medium text-emerald-100 shadow-glow-sm sm:flex">
              <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Safety policy active
            </div>
            <div className="absolute -left-4 bottom-14 hidden animate-float items-center gap-2 rounded-xl border border-amber-400/20 bg-ink-900/95 px-3 py-2 text-[11px] font-medium text-amber-100 shadow-glow-sm [animation-delay:1.2s] sm:flex">
              <FlaskConical className="h-4 w-4 text-amber-300" aria-hidden="true" />
              Honest demo mode without a key
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-y border-white/[0.05] bg-white/[0.015]">
        <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-4 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            'No login needed. Open the app and start.',
            'Works in honest demo mode without an AI key.',
            'Bring OpenAI, OpenRouter, Groq, Ollama or Anthropic.',
            'Responsive on mobile, tablet and desktop.'
          ].map((item) => (
            <div key={item} className="flex items-start gap-2 text-[13px] leading-relaxed text-slate-400">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* Platform features */}
      <section id="platform" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">One command center</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Everything you need to learn, analyze and defend.</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
            Not a static demo. CYBER MOD connects a real multi-agent AI backend, a structured academy, defensive analyzers and progress tracking in one focused workspace.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="glass-card glass-card-hover p-5 sm:p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300">
                <feature.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-[17px] font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Agents */}
      <section id="agents" className="relative scroll-mt-20 border-y border-white/[0.05] bg-white/[0.015] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">Multi-agent AI</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Seven specialists. One shared safety policy.</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
                Pick an agent directly, or choose Auto route and let the orchestrator match your question to the right specialist. Every agent refuses harmful requests and redirects to the safe, authorized version.
              </p>
            </div>
            <Link href="/api/auth/guest" className={buttonClass('outline', 'md', 'shrink-0')}>
              Try the agents
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AGENTS.map((agent) => (
              <div key={agent.id} className="glass-card glass-card-hover flex flex-col p-5" style={{ borderColor: `${agent.color}22` }}>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                    style={{ borderColor: `${agent.color}33`, backgroundColor: `${agent.color}14`, color: agent.color }}
                  >
                    <AgentIcon agentId={agent.id} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{agent.code}</span>
                </div>
                <h3 className="mt-4 font-display text-[16px] font-semibold tracking-tight text-white">{agent.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{agent.tagline}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {agent.capabilities.slice(0, 3).map((capability) => (
                    <span key={capability} className="rounded-md border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[10.5px] leading-tight text-slate-400">
                      {capability}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <div className="glass-card flex flex-col justify-between border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.1] via-transparent to-lime-300/[0.05] p-5">
              <div>
                <Bot className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                <h3 className="mt-4 font-display text-[17px] font-semibold text-white">How routing works</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Auto route reads your question and sends it to a specialist. Or open any agent directly to keep its teaching style. The active mode is always shown, so you know if answers come from a live model or built-in study notes.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-slate-400">
                <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1">Streaming answers</span>
                <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1">File review</span>
                <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1">Conversation history</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academy */}
      <section id="academy" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <p className="eyebrow">Cyber Academy</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">A path from first command to AI-assisted defence.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
              Every lesson gives you the idea, a practical example, commands where they fit, a safe lab exercise, common mistakes and a scored quiz. Pass the quiz to mark the lesson complete and track your progress toward your daily goal.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['Explanation', 'Example', 'Commands', 'Lab', 'Mistakes', 'Quiz'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
            <Link href="/api/auth/guest" className={buttonClass('primary', 'md', 'mt-7')}>
              Start the first lesson
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {LEVELS.map((level) => {
              const icons = [BookOpen, Radar, ShieldAlert, BrainCircuit];
              const Icon = icons[level.id - 1] ?? BookOpen;
              return (
                <div key={level.id} className="glass-card glass-card-hover p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <Badge tone="emerald">{level.label}</Badge>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-white">{level.name}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">{level.description}</p>
                  <ul className="mt-4 space-y-1.5">
                    {level.lessons.slice(0, 4).map((lesson) => (
                      <li key={lesson.slug} className="flex items-center gap-2 text-[12.5px] text-slate-300">
                        <span className="h-1 w-1 rounded-full bg-emerald-400" aria-hidden="true" />
                        {lesson.title}
                      </li>
                    ))}
                    {level.lessons.length > 4 ? <li className="pl-3 text-[11.5px] text-slate-500">+ {level.lessons.length - 4} more lessons</li> : null}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="relative scroll-mt-20 border-y border-white/[0.05] bg-white/[0.015] py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="eyebrow">Safety by design</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Built to teach. Engineered to refuse harm.</h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-400">
              Cybersecurity education must not become a weapon. CYBER MOD teaches how attacks work so you can prevent, detect and fix them — only in systems you own or are explicitly authorized to test.
            </p>
            <ul className="mt-6 space-y-3">
              {SAFE_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.05] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                We help with
              </div>
              <ul className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-slate-300">
                {['Concepts and how attacks work', 'Labs you own, CTFs and training ranges', 'Code, log and metadata analysis for defence', 'Hardening, detection and incident response', 'Reports and remediation for authorized work'].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.04] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-200">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                We refuse
              </div>
              <ul className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-slate-300">
                {REFUSED_ITEMS.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-rose-400" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-5 sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <div className="flex items-start gap-3">
                <Bot className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-white">Honest about AI mode</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                    With no LLM key configured, the app says <span className="font-medium text-amber-200">Demo mode</span> everywhere. Chat answers come from built-in study notes, and code or log analysis uses clearly labelled local rules. Connect a server-side key to turn on live AI — never fake it.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="glass-card relative overflow-hidden border-emerald-400/20 px-6 py-12 text-center sm:px-10 sm:py-16">
          <div className="pointer-events-none absolute inset-0 dot-grid opacity-40" aria-hidden="true" />
          <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[36rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/15 blur-[90px]" aria-hidden="true" />
          <div className="relative">
            <LogoMark className="mx-auto h-11 w-11" />
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Your AI cybersecurity command center is ready.</h2>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-400">
              Open the app, set your daily goal, and start with the first lesson or ask an agent a question. Practice safely. Learn deeply. Defend better.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/api/auth/guest" className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
                Open the app
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/api/auth/guest" className={buttonClass('secondary', 'lg', 'w-full sm:w-auto')}>
                Start learning
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate-500">Use only for authorized learning and defensive security work.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] bg-black/20">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-slate-500">
              CYBER MOD — Your AI Cybersecurity Command Center. Learn Cybersecurity. Automate Intelligence. Defend the Digital World.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-slate-400">
            <a href="#platform" className="hover:text-white">Platform</a>
            <a href="#agents" className="hover:text-white">Agents</a>
            <a href="#academy" className="hover:text-white">Academy</a>
            <a href="#safety" className="hover:text-white">Safety</a>
            <Link href="/api/auth/guest" className="text-emerald-300 hover:text-emerald-200">Open app</Link>
          </div>
        </div>
        <div className="border-t border-white/[0.04] px-4 py-5 text-center text-[11px] text-slate-600">
          © {new Date().getFullYear()} CYBER MOD. Built for ethical, authorized cybersecurity learning.
        </div>
      </footer>
    </div>
  );
}
