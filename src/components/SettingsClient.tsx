'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Laptop,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound
} from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, InfoBanner, PageHeader } from '@/components/ui';
import { AGENTS, type AgentSelection } from '@/lib/agents';
import type { PublicAiStatus } from '@/lib/ai/config';
import { cn } from '@/lib/utils';

interface SettingsUser {
  name: string;
  email: string;
  preferences: {
    daily_goal_lessons: number;
    default_agent: AgentSelection;
  };
}

const GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ENV_VARS: Array<{ name: string; description: string }> = [
  { name: 'AI_PROVIDER', description: 'openai (default), openrouter, groq, gemini, ollama, anthropic or custom.' },
  { name: 'AI_API_KEY', description: 'Your provider API key. Optional only for Ollama and local custom endpoints.' },
  { name: 'AI_MODEL', description: 'Model name. Leave empty to use the provider default.' },
  { name: 'AI_BASE_URL', description: 'API base URL for custom or OpenAI-compatible endpoints. Leave empty for provider defaults.' },
  { name: 'AI_TIMEOUT_SECONDS', description: 'Request timeout from 10 to 180 seconds. Default 60.' }
];

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  } catch {
    // ignore
  }
  return fallback;
}

function passwordProblem(current: string, next: string, confirm: string): string | null {
  if (!current) return 'Enter your current password.';
  if (next.length < 8) return 'New password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(next)) return 'New password must include at least one letter.';
  if (!/\d/.test(next)) return 'New password must include at least one number.';
  if (next === current) return 'Choose a new password that is different from the current one.';
  if (next !== confirm) return 'The new password and confirmation do not match.';
  return null;
}

export function SettingsClient({ user }: { user: SettingsUser }) {
  const router = useRouter();

  // Learning preferences
  const [goal, setGoal] = useState(String(user.preferences.daily_goal_lessons));
  const [defaultAgent, setDefaultAgent] = useState<AgentSelection>(user.preferences.default_agent);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  // AI status
  const [aiStatus, setAiStatus] = useState<PublicAiStatus | null>(null);
  const [aiStatusFailed, setAiStatusFailed] = useState(false);
  const [aiLoading, setAiLoading] = useState(true);

  async function loadAiStatus() {
    setAiLoading(true);
    setAiStatusFailed(false);
    try {
      const response = await fetch('/api/ai/status', { cache: 'no-store' });
      if (!response.ok) throw new Error('AI status request failed');
      setAiStatus((await response.json()) as PublicAiStatus);
    } catch {
      setAiStatusFailed(true);
    } finally {
      setAiLoading(false);
    }
  }

  useEffect(() => {
    void loadAiStatus();
  }, []);

  const prefsDirty = Number(goal) !== user.preferences.daily_goal_lessons || defaultAgent !== user.preferences.default_agent;

  async function handlePrefsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPrefs) return;
    setPrefsError(null);
    setPrefsNotice(null);
    const goalNumber = Number(goal);
    if (!Number.isInteger(goalNumber) || goalNumber < 1 || goalNumber > 10) {
      setPrefsError('Daily goal must be a whole number from 1 to 10 lessons.');
      return;
    }
    setSavingPrefs(true);
    try {
      const response = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: { daily_goal_lessons: goalNumber, default_agent: defaultAgent } })
      });
      if (!response.ok) throw new Error(await readError(response, 'Could not save your preferences.'));
      setPrefsNotice('Learning preferences saved.');
      router.refresh();
    } catch (error) {
      setPrefsError(error instanceof Error ? error.message : 'Could not save your preferences.');
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordError(null);
    setPasswordNotice(null);
    const problem = passwordProblem(currentPassword, newPassword, confirmPassword);
    if (problem) {
      setPasswordError(problem);
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      if (!response.ok) throw new Error(await readError(response, 'Could not change your password.'));
      const data = (await response.json()) as { message?: string };
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice(data.message || 'Password changed. Other sessions have been signed out.');
      router.refresh();
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Settings"
        title="Tune your learning and secure your account."
        description="Set your daily goal and default agent, change your password, and check whether a live AI provider is connected."
      />

      <div className="space-y-5">
        {/* Account */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-white">Account</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">Your sign-in details. To change your display name, open your profile.</p>
            </div>
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">Display name</dt>
              <dd className="mt-1 truncate text-sm text-slate-100">{user.name}</dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">Email</dt>
              <dd className="mt-1 truncate text-sm text-slate-100">{user.email}</dd>
            </div>
          </dl>
          <Link href="/profile" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200">
            Edit display name on your profile
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Card>

        {/* Learning preferences */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-white">Learning preferences</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">Your daily goal is shown on the dashboard. Your default agent is pre-selected in the AI Assistant.</p>
            </div>
          </div>

          <form onSubmit={handlePrefsSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="daily-goal" className="label">Daily goal (lessons)</label>
                <select id="daily-goal" value={goal} onChange={(event) => { setGoal(event.target.value); setPrefsNotice(null); }} className="field">
                  {GOAL_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value} lesson{value === 1 ? '' : 's'} per day
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">Choose 1 to 10. A realistic goal is easier to keep.</p>
              </div>
              <div>
                <label htmlFor="default-agent" className="label">Default AI agent</label>
                <select id="default-agent" value={defaultAgent} onChange={(event) => { setDefaultAgent(event.target.value as AgentSelection); setPrefsNotice(null); }} className="field">
                  <option value="auto">Auto — route to the best agent</option>
                  {AGENTS.map((agent) => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">Auto reads your question and picks the best-fit specialist.</p>
              </div>
            </div>

            {prefsError ? <ErrorBanner message={prefsError} onDismiss={() => setPrefsError(null)} className="!py-2.5 !text-[12.5px]" /> : null}
            {prefsNotice ? (
              <p className="flex items-center gap-1.5 text-[12.5px] text-emerald-300" role="status">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {prefsNotice}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" loading={savingPrefs} disabled={savingPrefs || !prefsDirty}>
                <Save className="h-4 w-4" aria-hidden="true" />
                {savingPrefs ? 'Saving…' : 'Save preferences'}
              </Button>
              {prefsDirty ? <span className="text-[11.5px] text-amber-300/90">You have unsaved changes.</span> : <span className="text-[11.5px] text-slate-500">Preferences match your saved settings.</span>}
            </div>
          </form>
        </Card>

        {/* Password */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-white">Change password</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">Use at least 8 characters with a letter and a number. Changing your password signs out other sessions.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="current-password" className="label">Current password</label>
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(event) => { setCurrentPassword(event.target.value); setPasswordNotice(null); }}
                autoComplete="current-password"
                maxLength={128}
                className="field"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="new-password" className="label">New password</label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => { setNewPassword(event.target.value); setPasswordNotice(null); }}
                  autoComplete="new-password"
                  maxLength={128}
                  className="field"
                  aria-describedby="new-password-hint"
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="label">Confirm new password</label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => { setConfirmPassword(event.target.value); setPasswordNotice(null); }}
                  autoComplete="new-password"
                  maxLength={128}
                  className="field"
                />
              </div>
            </div>
            <p id="new-password-hint" className="text-[11.5px] leading-relaxed text-slate-500">At least 8 characters. Must include at least one letter and one number. Must differ from your current password.</p>

            {passwordError ? <ErrorBanner message={passwordError} onDismiss={() => setPasswordError(null)} className="!py-2.5 !text-[12.5px]" /> : null}
            {passwordNotice ? (
              <p className="flex items-start gap-1.5 text-[12.5px] leading-relaxed text-emerald-300" role="status">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {passwordNotice}
              </p>
            ) : null}

            <Button type="submit" variant="secondary" loading={savingPassword} disabled={savingPassword}>
              {savingPassword ? 'Updating password…' : 'Update password'}
            </Button>
          </form>
        </Card>

        {/* AI provider */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-white">AI provider</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-400">Checked live from the server. Provider keys stay on the server and are never sent to your browser.</p>
              </div>
            </div>
            <Badge tone={aiStatus?.mode === 'live' ? 'emerald' : aiLoading ? 'slate' : 'amber'}>
              {aiLoading ? 'Checking…' : aiStatus?.mode === 'live' ? 'Live AI' : 'Demo mode'}
            </Badge>
          </div>

          <div className="mt-5">
            {aiLoading ? (
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-4 text-[13px] text-slate-400">Checking the server-side AI configuration…</div>
            ) : aiStatusFailed || !aiStatus ? (
              <ErrorBanner message="Could not check the AI provider status." onRetry={() => void loadAiStatus()} className="!py-2.5 !text-[12.5px]" />
            ) : aiStatus.mode === 'live' ? (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Connected</Badge>
                  <span className="text-sm font-semibold text-white">{aiStatus.provider}</span>
                  <span className="font-mono text-[11.5px] text-emerald-200/80">{aiStatus.model}</span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-300">{aiStatus.detail}</p>
                <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
                  Chat streams answers from this model. Automation workflows and uploaded code reviews still run the local rules first, then optionally add an AI narrative.
                </p>
              </div>
            ) : (
              <InfoBanner tone="amber" className="!p-4">
                <p className="flex items-center gap-2 font-semibold text-amber-100">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  Demo mode is active — no live language model is connected.
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-amber-100/85">
                  Chat answers come from built-in study notes, and every message is labelled. Uploaded code and logs are checked by local rules. Automation workflows run their deterministic analyzers. Nothing here pretends to be a live AI answer.
                </p>
              </InfoBanner>
            )}
          </div>

          <div className="mt-6 border-t border-white/[0.06] pt-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Laptop className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Connect a live provider
            </h3>
            <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-slate-300">
              <li className="flex gap-2.5"><span className="font-mono text-[11px] font-semibold text-emerald-300">1</span><span>Get an API key from a supported provider: OpenAI, OpenRouter, Groq, Anthropic, or a local Ollama server.</span></li>
              <li className="flex gap-2.5"><span className="font-mono text-[11px] font-semibold text-emerald-300">2</span><span>Add the server environment variables below. For local development use <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11.5px] text-emerald-200">.env.local</code>. In production, set them in your hosting dashboard (Vercel or Render).</span></li>
              <li className="flex gap-2.5"><span className="font-mono text-[11px] font-semibold text-emerald-300">3</span><span>Restart the server and reload this page. The status badge in the sidebar and header should change from <span className="font-medium text-amber-200">Demo mode</span> to <span className="font-medium text-emerald-300">AI live</span>.</span></li>
              <li className="flex gap-2.5"><span className="font-mono text-[11px] font-semibold text-emerald-300">4</span><span>Never put a real key in a <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11.5px] text-emerald-200">NEXT_PUBLIC_</code> variable or commit it to git. Use <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11.5px] text-emerald-200">.env.example</code> as a template only.</span></li>
            </ol>

            <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.07]">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="bg-white/[0.035] text-[10.5px] uppercase tracking-[0.14em] text-slate-500">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">Variable</th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {ENV_VARS.map((item) => (
                    <tr key={item.name} className="border-t border-white/[0.05] align-top">
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11.5px] text-emerald-200">{item.name}</td>
                      <td className="px-3.5 py-2.5 leading-relaxed text-slate-400">{item.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={cn('mt-4 rounded-xl border border-white/[0.07] bg-[#050907] p-4 font-mono text-[11.5px] leading-relaxed text-slate-300')}>
              <p className="text-slate-600"># .env.local (server only — never commit)</p>
              <p>AI_PROVIDER=openai</p>
              <p>AI_API_KEY=your_api_key_here</p>
              <p>AI_MODEL=gpt-4o-mini</p>
            </div>
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
              The browser never sees these values. To use Ollama locally, set <code className="font-mono text-slate-300">AI_PROVIDER=ollama</code> and optionally <code className="font-mono text-slate-300">AI_BASE_URL=http://localhost:11434/v1</code>; no API key is required for local URLs.
            </p>
          </div>
        </Card>

        {/* Privacy & safety */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-white">Privacy, safety and data</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">How CYBER MOD protects your account and keeps practice ethical.</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {[
              'Passwords are stored as bcrypt hashes, never as plain text.',
              'Your session uses an HttpOnly cookie that scripts on the page cannot read.',
              'Uploaded files are read as text for static review. They are never executed or run.',
              'Security actions such as sign-in, password changes and workflow runs are written to an audit log.',
              'AI answers refuse requests for unauthorized access, credential theft, malware creation and phishing deployment.',
              'Practice only in your own lab or systems you have written permission to test.'
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/80" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
