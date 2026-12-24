'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  Menu,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  X
} from 'lucide-react';
import { AgentIcon } from '@/components/AgentIcon';
import { Markdown } from '@/components/Markdown';
import { Badge, Button, ErrorBanner, InfoBanner, Skeleton, buttonClass } from '@/components/ui';
import { AGENTS, getAgent, isAgentId, isAgentSelection, type AgentId, type AgentSelection } from '@/lib/agents';
import type { PublicAiStatus } from '@/lib/ai/config';
import { cn, copyToClipboard, formatRelativeTime } from '@/lib/utils';

const ALLOWED_EXTENSIONS = new Set([
  '.txt', '.log', '.md', '.py', '.js', '.jsx', '.ts', '.tsx', '.sh', '.bash', '.zsh', '.php', '.java', '.go', '.rb', '.c', '.h', '.cpp', '.cs', '.rs', '.html', '.htm', '.css', '.json', '.yaml', '.yml', '.xml', '.sql', '.ini', '.conf', '.cfg', '.toml', '.csv', '.ps1', '.bat', '.env.example'
]);
const ACCEPT_ATTR = Array.from(ALLOWED_EXTENSIONS).join(',');
const MAX_FILE_BYTES = 256 * 1024;
const DEFAULT_FILE_QUESTION = 'Please review the attached file for security issues.';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AttachmentState {
  fileName: string;
  content: string;
  size: number;
}

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentId?: AgentId | null;
  mode?: string | null;
  provider?: string | null;
  fileName?: string | null;
  pending?: boolean;
}

interface ServerMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentId: string | null;
  metadata?: { fileName?: string; mode?: string; provider?: string; model?: string };
}

interface ConversationSummary {
  id: string;
  agentId: string;
  title: string;
  updatedAt: string;
  preview: string;
  messageCount?: number;
}

const DEFAULT_PROMPTS: { agentId: AgentId; prompt: string }[] = [
  { agentId: 'cyber-mentor', prompt: 'Teach me Linux basics with a safe lab exercise' },
  { agentId: 'recon', prompt: 'How do I plan an authorized Nmap scan in my lab?' },
  { agentId: 'blue-team', prompt: 'What phishing indicators should I check in an email?' },
  { agentId: 'code-security', prompt: 'Explain SQL injection and how to fix it' },
  { agentId: 'lab-assistant', prompt: 'Set up my first VirtualBox lab safely' },
  { agentId: 'vuln-analyst', prompt: 'Explain the OWASP Top 10 with examples' }
];

function lastAssistantIndex(list: UiMessage[]): number {
  for (let i = list.length - 1; i >= 0; i--) if (list[i].role === 'assistant') return i;
  return -1;
}

function modeBadge(mode?: string | null) {
  if (mode === 'live') return { label: 'Live AI', tone: 'emerald' as const };
  if (mode === 'demo') return { label: 'Demo notes', tone: 'amber' as const };
  if (mode === 'policy') return { label: 'Safety policy', tone: 'rose' as const };
  return null;
}

export function AssistantClient({ defaultAgent }: { defaultAgent: AgentSelection }) {
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [agentSelection, setAgentSelection] = useState<AgentSelection>(defaultAgent);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<AttachmentState | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<PublicAiStatus | null>(null);
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialisedRef = useRef(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentAgent = isAgentId(agentSelection) ? getAgent(agentSelection) : null;
  const headerMode = activeMode ?? [...messages].reverse().find((m) => m.role === 'assistant' && m.mode)?.mode ?? aiStatus?.mode ?? null;
  const headerModeBadge = modeBadge(headerMode);
  const streaming = isStreaming;

  async function fetchConversations() {
    try {
      const response = await fetch('/api/conversations', { cache: 'no-store' });
      if (!response.ok) throw new Error('list failed');
      const data = (await response.json()) as { conversations: ConversationSummary[] };
      setConversations(data.conversations);
    } catch {
      // Keep the current list if a refresh fails.
    } finally {
      setIsLoadingList(false);
    }
  }

  function focusComposer() {
    setTimeout(() => textareaRef.current?.focus(), 40);
  }

  function resetLocalChat() {
    setConversationId(null);
    setMessages([]);
    setInput('');
    setAttachment(null);
    setFileError(null);
    setError(null);
    setActiveMode(null);
    setIsLoadingConversation(false);
    setHistoryOpen(false);
    window.history.replaceState({}, '', '/assistant');
    focusComposer();
  }

  async function loadConversation(id: string) {
    if (isStreaming) return;
    setIsLoadingConversation(true);
    setError(null);
    setHistoryOpen(false);
    try {
      const response = await fetch(`/api/conversations/${id}`, { cache: 'no-store' });
      let data: { error?: string; conversation?: { id: string; agentId: string }; messages?: ServerMessage[] } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        // ignore
      }
      if (!response.ok || !data.conversation || !data.messages) {
        if (response.status === 404) setConversations((prev) => prev.filter((item) => item.id !== id));
        throw new Error(data.error || 'Could not load this conversation.');
      }
      const loaded = data.messages;
      setConversationId(data.conversation.id);
      setMessages(
        loaded.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          agentId: isAgentId(message.agentId) ? message.agentId : null,
          mode: message.metadata?.mode ?? null,
          provider: message.metadata?.provider ?? null,
          fileName: message.metadata?.fileName ?? null
        }))
      );
      setAgentSelection(isAgentSelection(data.conversation.agentId) ? data.conversation.agentId : 'auto');
      const lastAssistant = [...loaded].reverse().find((message) => message.role === 'assistant');
      setActiveMode(lastAssistant?.metadata?.mode ?? null);
      setAttachment(null);
      setFileError(null);
      window.history.replaceState({}, '', `/assistant?c=${id}`);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load this conversation.');
    } finally {
      setIsLoadingConversation(false);
    }
  }

  async function sendMessage(options?: { text?: string; attachment?: AttachmentState | null; regenerate?: boolean; agent?: AgentSelection }) {
    if (isStreaming) return;
    const regenerate = options?.regenerate ?? false;
    const agent = options?.agent ?? agentSelection;
    const att = regenerate ? null : options && 'attachment' in options ? (options.attachment ?? null) : attachment;
    const text = regenerate ? '' : (options?.text ?? input).trim();

    if (regenerate) {
      if (!conversationId) return;
      const idx = lastAssistantIndex(messages);
      if (idx < 0 || idx !== messages.length - 1) return;
    } else if (!text && !att) {
      return;
    }

    const previousMessages = messages;
    const baseMessages = regenerate ? previousMessages.slice(0, lastAssistantIndex(previousMessages)) : previousMessages;
    const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const userTempId = `local-user-${stamp}`;
    const assistantTempId = `local-assistant-${stamp}`;
    const previewAgent: AgentId | null = isAgentId(agent) ? agent : null;

    const assistantPlaceholder: UiMessage = {
      id: assistantTempId,
      role: 'assistant',
      content: '',
      pending: true,
      agentId: previewAgent
    };
    const optimistic: UiMessage[] = regenerate
      ? [...baseMessages, assistantPlaceholder]
      : [...previousMessages, { id: userTempId, role: 'user', content: text || DEFAULT_FILE_QUESTION, fileName: att?.fileName ?? null }, assistantPlaceholder];

    setMessages(optimistic);
    if (!regenerate) {
      setInput('');
      setAttachment(null);
      setFileError(null);
    }
    setError(null);
    setActiveMode(null);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let streamedConversationId = conversationId;

    try {
      const payload = regenerate
        ? { conversationId, agentId: agent, regenerate: true }
        : { conversationId, agentId: agent, message: text, attachment: att ? { fileName: att.fileName, content: att.content } : null };

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!response.ok) {
        let message = `The request failed (HTTP ${response.status}).`;
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          // keep default
        }
        throw new Error(message);
      }

      streamedConversationId = response.headers.get('X-Conversation-Id') || streamedConversationId;
      const servedAgent = response.headers.get('X-Agent-Id');
      const servedMode = response.headers.get('X-AI-Mode') || 'demo';
      const servedProvider = response.headers.get('X-Provider');
      const resolvedAgent = isAgentId(servedAgent) ? servedAgent : previewAgent;

      if (streamedConversationId && streamedConversationId !== conversationId) {
        setConversationId(streamedConversationId);
        window.history.replaceState({}, '', `/assistant?c=${streamedConversationId}`);
      }
      setActiveMode(servedMode);
      setMessages((prev) => prev.map((message) => (message.id === assistantTempId ? { ...message, agentId: resolvedAgent, mode: servedMode, provider: servedProvider } : message)));

      const reader = response.body?.getReader();
      if (!reader) throw new Error('The assistant returned an empty response stream.');
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages((prev) => prev.map((message) => (message.id === assistantTempId ? { ...message, content: accumulated, pending: true } : message)));
      }
      accumulated += decoder.decode();
      setMessages((prev) =>
        prev.map((message) => (message.id === assistantTempId ? { ...message, content: accumulated, pending: false, agentId: resolvedAgent, mode: servedMode, provider: servedProvider } : message))
      );
    } catch (sendError) {
      const aborted = controller.signal.aborted || (sendError instanceof Error && sendError.name === 'AbortError');
      if (aborted) {
        setMessages((prev) =>
          prev.map((message) => (message.id === assistantTempId ? { ...message, pending: false, content: message.content || '_(Generation stopped.)_' } : message))
        );
      } else {
        setMessages(previousMessages);
        setError(sendError instanceof Error ? sendError.message : 'Something went wrong. Please try again.');
        if (!regenerate) {
          setInput(text);
          if (att) setAttachment(att);
        }
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      void fetchConversations();
      focusComposer();
    }
  }

  async function handleNewChat() {
    if (isStreaming) return;
    resetLocalChat();
  }

  async function handleClearChat() {
    if (isStreaming) return;
    if (!conversationId) {
      resetLocalChat();
      return;
    }
    if (!window.confirm('Delete this conversation and clear the chat? This cannot be undone.')) return;
    const id = conversationId;
    try {
      const response = await fetch(`/api/conversations/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok && response.status !== 404) throw new Error('Could not delete the conversation.');
      setConversations((prev) => prev.filter((item) => item.id !== id));
      resetLocalChat();
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : 'Could not delete the conversation.');
    }
  }

  async function handleDeleteConversation(id: string) {
    if (isStreaming || deletingId) return;
    if (!window.confirm('Delete this conversation? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      const response = await fetch(`/api/conversations/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok && response.status !== 404) throw new Error('Could not delete the conversation.');
      setConversations((prev) => prev.filter((item) => item.id !== id));
      if (id === conversationId) resetLocalChat();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete the conversation.');
    } finally {
      setDeletingId(null);
    }
  }

  function handleSelectConversation(id: string) {
    if (isStreaming || id === conversationId) {
      setHistoryOpen(false);
      return;
    }
    void loadConversation(id);
  }

  function stopGeneration() {
    abortRef.current?.abort();
  }

  async function handleCopy(message: UiMessage) {
    const ok = await copyToClipboard(message.content);
    if (!ok) return;
    setCopiedId(message.id);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setCopiedId(null), 1600);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileError(null);
    const dot = file.name.lastIndexOf('.');
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setFileError('This file type is not accepted. Attach a plain-text source file or log (.py, .js, .ts, .php, .java, .sh, .txt, .log, .json, .yaml, .xml, .html, .sql and similar).');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('The file is too large. The limit is 256 KB.');
      return;
    }
    try {
      const content = await file.text();
      if (!content.trim()) {
        setFileError('The attached file is empty.');
        return;
      }
      if (content.includes('\u0000')) {
        setFileError('Binary files are not accepted. Attach only plain-text source code or logs.');
        return;
      }
      setAttachment({ fileName: file.name.slice(0, 120), content, size: file.size });
      focusComposer();
    } catch {
      setFileError('The file could not be read in this browser.');
    }
  }

  function handleComposerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isStreaming) return;
    void sendMessage();
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!isStreaming) void sendMessage();
    }
  }

  // Initial load: conversations, AI mode, and URL parameters (c, agent, prompt).
  useEffect(() => {
    if (initialisedRef.current) return;
    initialisedRef.current = true;

    void fetchConversations();
    fetch('/api/ai/status', { cache: 'no-store' })
      .then(async (response) => (response.ok ? ((await response.json()) as PublicAiStatus) : null))
      .then((data) => setAiStatus(data))
      .catch(() => setAiStatus(null));

    const cParam = searchParams.get('c');
    const agentParam = searchParams.get('agent');
    const promptParam = searchParams.get('prompt');
    const initialAgent: AgentSelection = isAgentSelection(agentParam) ? agentParam : defaultAgent;

    if (isAgentSelection(agentParam)) setAgentSelection(agentParam);

    if (cParam && UUID_RE.test(cParam)) {
      void loadConversation(cParam);
    } else if (promptParam && promptParam.trim()) {
      window.history.replaceState({}, '', '/assistant');
      void sendMessage({ text: promptParam.trim().slice(0, 1000), agent: initialAgent, attachment: null });
    } else {
      window.history.replaceState({}, '', '/assistant');
    }
    // This effect runs once on mount. The functions use the state from this first render on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-resize the composer.
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [input]);

  // Keep the newest message in view.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const lastMessage = messages[messages.length - 1];
  const showFollowUps = !isStreaming && !isLoadingConversation && messages.length > 0 && lastMessage?.role === 'assistant' && !lastMessage.pending;
  const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
  const followUpAgent = currentAgent ?? (lastAssistant?.agentId ? getAgent(lastAssistant.agentId) : getAgent('cyber-mentor'));
  const emptyPrompts: { agentId: AgentId; prompt: string }[] = currentAgent
    ? currentAgent.quickPrompts.map((prompt) => ({ agentId: currentAgent.id, prompt }))
    : DEFAULT_PROMPTS;

  function renderHistory() {
    return (
      <div className="flex h-full min-h-0 w-full min-w-0 flex-col">
        <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] p-3">
          <button type="button" onClick={() => void handleNewChat()} disabled={isStreaming} className={buttonClass('primary', 'sm', 'flex-1')}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New chat
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Close chat history"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-2">
          <p className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Conversation history</p>
          {isLoadingList ? (
            <div className="space-y-2 p-1">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs leading-relaxed text-slate-500">No conversations yet. Ask your first question and it will be saved here.</p>
          ) : (
            <ul className="min-w-0 space-y-1">
              {conversations.map((conversation) => {
                const agent = isAgentId(conversation.agentId) ? getAgent(conversation.agentId) : null;
                const active = conversation.id === conversationId;
                return (
                  <li key={conversation.id} className="group relative min-w-0">
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(conversation.id)}
                      disabled={isStreaming || deletingId === conversation.id}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'w-full min-w-0 overflow-hidden rounded-xl border px-3 py-2.5 pr-9 text-left transition disabled:cursor-not-allowed disabled:opacity-60',
                        active
                          ? 'border-emerald-400/20 bg-emerald-400/[0.08]'
                          : 'border-transparent hover:border-white/[0.07] hover:bg-white/[0.035]'
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {agent ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: agent.color }} aria-hidden="true" />
                        ) : null}
                        <span className={cn('truncate text-[12.5px] font-medium', active ? 'text-emerald-100' : 'text-slate-200')}>{conversation.title}</span>
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-slate-500">
                        {agent?.shortName ?? 'Assistant'} · {formatRelativeTime(conversation.updatedAt)}
                      </span>
                      {conversation.preview ? <span className="mt-0.5 block truncate text-[11px] leading-relaxed text-slate-600">{conversation.preview}</span> : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteConversation(conversation.id)}
                      disabled={isStreaming || deletingId === conversation.id}
                      className="absolute right-2 top-2 rounded-md p-1.5 text-slate-500 opacity-70 transition hover:bg-rose-500/10 hover:text-rose-300 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Delete conversation: ${conversation.title}`}
                      title="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="shrink-0 border-t border-white/[0.06] px-4 py-3 text-[11px] leading-relaxed text-slate-600">
          History is saved to your account. Delete a conversation at any time.
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[calc(100dvh-4rem)] min-h-[520px] overflow-hidden">
      {/* Desktop history */}
      <aside className="hidden w-[264px] min-w-0 shrink-0 overflow-hidden border-r border-white/[0.06] bg-ink-900/35 lg:flex xl:w-[282px]">{renderHistory()}</aside>

      {/* Mobile history drawer */}
      {historyOpen ? (
        <div className="absolute inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Conversation history">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm" onClick={() => setHistoryOpen(false)} aria-label="Close chat history" />
          <div className="absolute inset-y-0 left-0 w-[300px] min-w-0 max-w-[86vw] overflow-hidden border-r border-white/[0.08] bg-ink-900 shadow-2xl">{renderHistory()}</div>
        </div>
      ) : null}

      {/* Chat pane */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.06] bg-ink-950/40 px-3 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Open conversation history"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative min-w-0">
            <label htmlFor="agent-select" className="sr-only">Select AI agent</label>
            <select
              id="agent-select"
              value={agentSelection}
              onChange={(event) => setAgentSelection(event.target.value as AgentSelection)}
              className="h-9 w-[168px] appearance-none truncate rounded-xl border border-white/10 bg-white/[0.04] pl-3 pr-8 text-[12.5px] font-medium text-slate-100 outline-none transition hover:border-emerald-400/30 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/15 sm:w-[220px]"
            >
              <option value="auto">Auto route · best agent</option>
              {AGENTS.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          </div>

          {headerModeBadge ? (
            <Badge tone={headerModeBadge.tone} className="hidden sm:inline-flex">{headerModeBadge.label}</Badge>
          ) : null}

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleNewChat()}
              disabled={isStreaming}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 lg:hidden"
              aria-label="Start a new chat"
              title="New chat"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void handleClearChat()}
              disabled={isStreaming || (messages.length === 0 && !conversationId)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Clear chat and delete conversation"
              title="Delete conversation and clear chat"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Clear chat</span>
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="terminal-scroll min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <div className="sr-only" role="status" aria-live="polite">
              {isStreaming ? 'The assistant is responding.' : ''}
            </div>

            {isLoadingConversation ? (
              <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-slate-400">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" aria-hidden="true" />
                Loading conversation…
              </div>
            ) : messages.length === 0 ? (
              <div className="flex min-h-[calc(100dvh-16rem)] flex-col justify-center py-6">
                <div className="mx-auto max-w-2xl text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {currentAgent ? `Ask ${currentAgent.name}` : 'What do you want to learn or defend today?'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
                    {currentAgent
                      ? currentAgent.description
                      : 'Choose an agent above, or stay on Auto route and let CYBER MOD pick the best specialist for your question.'}
                  </p>
                  {aiStatus ? (
                    aiStatus.mode === 'demo' ? (
                      <InfoBanner tone="amber" className="mx-auto mt-5 max-w-xl text-left text-[12.5px]">
                        <span className="font-semibold">Demo mode.</span> No live LLM is connected. Answers come from built-in study notes, and file checks use local rules. Connect a provider in Settings for tailored AI responses.
                      </InfoBanner>
                    ) : (
                      <p className="mt-3 text-xs text-emerald-300/90">Live AI connected · {aiStatus.provider} · {aiStatus.model}</p>
                    )
                  ) : null}
                </div>

                <div className="mx-auto mt-7 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
                  {emptyPrompts.map((item) => {
                    const promptAgent = getAgent(item.agentId);
                    return (
                      <button
                        key={`${item.agentId}-${item.prompt}`}
                        type="button"
                        onClick={() => void sendMessage({ text: item.prompt, agent: currentAgent ? item.agentId : 'auto' })}
                        className="group flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/25 hover:bg-emerald-400/[0.045]"
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                          style={{ borderColor: `${promptAgent.color}33`, backgroundColor: `${promptAgent.color}14`, color: promptAgent.color }}
                        >
                          <AgentIcon agentId={promptAgent.id} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: promptAgent.color }}>{promptAgent.shortName}</span>
                          <span className="mt-1 block text-[13px] leading-relaxed text-slate-200 group-hover:text-white">{item.prompt}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-600">
                  Authorized learning and defence only. Uploaded files are read as text and never executed.
                </p>
              </div>
            ) : (
              <div className="space-y-7" role="log" aria-label="Conversation messages">
                {messages.map((message) => {
                  if (message.role === 'user') {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[90%] rounded-2xl rounded-tr-md border border-emerald-400/20 bg-emerald-400/[0.085] px-4 py-3 sm:max-w-[82%]">
                          {message.fileName ? (
                            <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-black/20 px-2.5 py-1 text-[11px] font-medium text-emerald-100">
                              <Paperclip className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{message.fileName}</span>
                            </div>
                          ) : null}
                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-emerald-50">{message.content}</p>
                        </div>
                      </div>
                    );
                  }

                  const agent = message.agentId && isAgentId(message.agentId) ? getAgent(message.agentId) : null;
                  const badge = modeBadge(message.mode);
                  const showCopy = Boolean(message.content) && !message.pending;
                  const providerNote = message.mode === 'live' && message.provider ? message.provider : message.mode === 'demo' ? 'built-in study notes' : message.mode === 'policy' ? 'deterministic refusal' : '';
                  return (
                    <div key={message.id} className="flex gap-3 sm:gap-3.5">
                      <span
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                        style={agent ? { borderColor: `${agent.color}38`, backgroundColor: `${agent.color}16`, color: agent.color } : { borderColor: 'rgba(52,211,153,0.2)', backgroundColor: 'rgba(52,211,153,0.08)', color: '#6ee7b7' }}
                      >
                        {agent ? <AgentIcon agentId={agent.id} className="h-4 w-4" /> : <Bot className="h-4 w-4" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: agent?.color ?? '#6ee7b7' }}>
                            {agent ? agent.name : message.pending ? 'Routing to the best agent…' : 'CYBER MOD AI'}
                          </span>
                          {badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : null}
                          {providerNote ? <span className="hidden text-[10.5px] text-slate-600 xl:inline">{providerNote}</span> : null}
                          {showCopy ? (
                            <button
                              type="button"
                              onClick={() => void handleCopy(message)}
                              className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-slate-500 transition hover:bg-white/[0.06] hover:text-emerald-200"
                              aria-label="Copy response"
                            >
                              {copiedId === message.id ? <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                              {copiedId === message.id ? 'Copied' : 'Copy'}
                            </button>
                          ) : null}
                        </div>

                        <div className="mt-2">
                          {message.pending && !message.content ? (
                            <div className="flex items-center gap-1.5 py-2" aria-label="Assistant is typing">
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.3s]" />
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.15s]" />
                              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400" />
                              <span className="ml-2 text-xs text-slate-500">{message.mode === 'policy' ? 'Applying safety policy…' : aiStatus?.mode === 'demo' || message.mode === 'demo' ? 'Writing study note…' : 'Thinking…'}</span>
                            </div>
                          ) : (
                            <>
                              <Markdown content={message.content} />
                              {message.pending ? <span className="mt-1 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-emerald-400 align-middle" aria-hidden="true" /> : null}
                            </>
                          )}
                        </div>

                        {message.mode === 'policy' && !message.pending ? (
                          <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-500">
                            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300/80" aria-hidden="true" />
                            This refusal is produced by the safety policy before any AI model is called. It is saved to the conversation and audit log.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                {showFollowUps ? (
                  <div className="pl-0 sm:pl-[46px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void sendMessage({ regenerate: true })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[11.5px] font-medium text-slate-300 transition hover:border-emerald-400/30 hover:text-emerald-100 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Regenerate
                      </button>
                      <span className="text-[11px] uppercase tracking-[0.16em] text-slate-600">Follow-ups</span>
                      {followUpAgent.quickPrompts.slice(0, 2).map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage({ text: prompt })}
                          className="rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-left text-[11.5px] text-slate-300 transition hover:border-emerald-400/30 hover:bg-emerald-400/[0.06] hover:text-emerald-100"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-600">
                      AI can make mistakes. Verify commands and findings in your own lab before acting on them.
                    </p>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-white/[0.06] bg-ink-950/55 px-3 py-3 sm:px-6 sm:py-4">
          <div className="mx-auto w-full max-w-3xl">
            {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} className="mb-3" /> : null}

            <form
              onSubmit={handleComposerSubmit}
              className="rounded-2xl border border-white/[0.09] bg-white/[0.03] p-2 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.9)] transition focus-within:border-emerald-400/35 focus-within:ring-2 focus-within:ring-emerald-400/10"
            >
              <label htmlFor="chat-composer" className="sr-only">Message the AI assistant</label>
              <textarea
                id="chat-composer"
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={1}
                maxLength={12000}
                placeholder={currentAgent ? `Message ${currentAgent.name}…` : 'Ask CYBER MOD anything about cybersecurity…'}
                className="max-h-[180px] min-h-[44px] w-full resize-none bg-transparent px-2.5 py-2 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
              />

              {attachment ? (
                <div className="mb-1 flex items-center gap-2 px-1">
                  <span className="inline-flex max-w-full items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1.5 text-[11.5px] text-emerald-100">
                    <Paperclip className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{attachment.fileName}</span>
                    <span className="shrink-0 text-emerald-200/60">{Math.max(1, Math.round(attachment.size / 1024))} KB</span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      disabled={isStreaming}
                      className="ml-1 rounded p-0.5 text-emerald-200/70 transition hover:bg-black/20 hover:text-white disabled:opacity-40"
                      aria-label={`Remove attachment ${attachment.fileName}`}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              ) : null}

              <div className="flex items-center gap-2 px-1 pb-0.5">
                <input ref={fileInputRef} type="file" accept={ACCEPT_ATTR} onChange={(event) => void handleFileChange(event)} className="hidden" aria-hidden="true" tabIndex={-1} />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isStreaming}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Attach a source file or log"
                  title="Attach a source file or log (text only, max 256 KB)"
                >
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="hidden truncate text-[10.5px] text-slate-600 md:inline">
                  {currentAgent ? `${currentAgent.shortName} selected` : 'Auto route'} · Enter to send · Shift+Enter for a new line
                </span>
                <div className="ml-auto flex items-center gap-2">
                  {isStreaming ? (
                    <Button type="button" variant="danger" size="sm" onClick={stopGeneration} aria-label="Stop generating response">
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      Stop
                    </Button>
                  ) : (
                    <Button type="submit" size="sm" disabled={!input.trim() && !attachment} aria-label="Send message">
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send
                    </Button>
                  )}
                </div>
              </div>
            </form>

            {fileError ? <p className="mt-2 px-1 text-xs leading-relaxed text-rose-300">{fileError}</p> : null}
            <p className="mt-2 px-1 text-center text-[10.5px] leading-relaxed text-slate-600 sm:text-left">
              Files are validated as plain text (256 KB max) and never executed. Output can be wrong — verify before you act.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
