import { Code2, FlaskConical, GraduationCap, LifeBuoy, Radar, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { AgentId } from '@/lib/agents';

const ICONS: Record<AgentId, LucideIcon> = {
  'cyber-mentor': GraduationCap,
  recon: Radar,
  'vuln-analyst': ShieldAlert,
  'code-security': Code2,
  'blue-team': ShieldCheck,
  'doubt-solver': LifeBuoy,
  'lab-assistant': FlaskConical
};

export function AgentIcon({ agentId, className, strokeWidth = 1.8 }: { agentId: AgentId; className?: string; strokeWidth?: number }) {
  const Icon = ICONS[agentId] ?? GraduationCap;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export { ICONS as AGENT_ICONS };
