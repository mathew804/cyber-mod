export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Finding {
  title: string;
  severity: Severity;
  detail: string;
  evidence?: string;
  recommendation?: string;
  line?: number;
}

export interface AiNarrative {
  mode: 'live' | 'unavailable' | 'error';
  provider?: string;
  model?: string;
  summary?: string;
  error?: string;
}

export interface AutomationResult {
  workflow: string;
  title: string;
  summary: string;
  risk: { level: Severity; score: number };
  findings: Finding[];
  recommendations: string[];
  ai?: AiNarrative;
  report?: string;
  meta?: Record<string, string | number | boolean>;
}

export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

const WEIGHTS: Record<Severity, number> = {
  critical: 40,
  high: 22,
  medium: 10,
  low: 4,
  info: 0
};

export function riskFromFindings(findings: Finding[]): { level: Severity; score: number } {
  const actionable = findings.filter((f) => f.severity !== 'info');
  const score = Math.min(100, actionable.reduce((sum, f) => sum + WEIGHTS[f.severity], 0));
  let level: Severity = 'low';
  if (score >= 70) level = 'critical';
  else if (score >= 40) level = 'high';
  else if (score >= 14) level = 'medium';
  return { level, score };
}

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
}
