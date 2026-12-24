import type { Finding } from './types';

const IP_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const MAX_LINES = 4000;

function getIp(line: string): string {
  return line.match(IP_RE)?.[0] ?? 'unknown source';
}

function isFailure(line: string): boolean {
  return /(?:failed password|authentication failure|login failed|failed login|invalid user|event\s*id\s*[=:]?\s*4625|status=failure|access denied)/i.test(line);
}

function isSuccess(line: string): boolean {
  return /(?:accepted password|accepted publickey|session opened|login successful|event\s*id\s*[=:]?\s*4624|status=success)/i.test(line);
}

function isWebAttack(line: string): boolean {
  return /(?:union(?:\s+all)?\s+select|or\s+1=1|sleep\(\d+\)|benchmark\(|<script\b|javascript:|\.\.\/\.\.\/|\/etc\/passwd|cmd\.exe|powershell|sqlmap|nikto|wpscan|acunetix)/i.test(line);
}

function is404(line: string): boolean {
  return /(?:\s404\s|"\s404\s|status[=:]\s*404\b|404 not found)/i.test(line);
}

export interface LogAnalysis {
  findings: Finding[];
  recommendations: string[];
  stats: { lines: number; failedLogins: number; successes: number; suspiciousRequests: number; notFound: number };
}

/** Defensive, line-based log triage. It never executes or fetches anything from the log. */
export function analyzeLogs(text: string): LogAnalysis {
  const allLines = text.slice(0, 300_000).split(/\r?\n/);
  const lines = allLines.slice(0, MAX_LINES);
  const findings: Finding[] = [];
  const recommendations = new Set<string>();
  const failuresBySource = new Map<string, number[]>();
  const successesBySource = new Map<string, number[]>();
  const notFoundBySource = new Map<string, number[]>();
  const suspiciousLines: Array<{ lineNumber: number; text: string }> = [];
  let failedLogins = 0;
  let successes = 0;
  let notFound = 0;

  lines.forEach((line, index) => {
    if (!line.trim()) return;
    const source = getIp(line);
    if (isFailure(line)) {
      failedLogins++;
      const list = failuresBySource.get(source) ?? [];
      if (list.length < 100) list.push(index + 1);
      failuresBySource.set(source, list);
    }
    if (isSuccess(line)) {
      successes++;
      const list = successesBySource.get(source) ?? [];
      if (list.length < 100) list.push(index + 1);
      successesBySource.set(source, list);
    }
    if (isWebAttack(line)) suspiciousLines.push({ lineNumber: index + 1, text: line.trim().slice(0, 200) });
    if (is404(line)) {
      notFound++;
      const list = notFoundBySource.get(source) ?? [];
      if (list.length < 200) list.push(index + 1);
      notFoundBySource.set(source, list);
    }
  });

  // 1. Repeated failed logins (possible brute force or password spraying).
  for (const [source, indices] of failuresBySource) {
    const count = indices.length;
    if (count >= 3) {
      const severity = count >= 10 ? 'high' : count >= 5 ? 'medium' : 'low';
      findings.push({
        title: `Repeated failed logins from ${source}`,
        severity,
        detail: `${count} failed authentication events were seen from this source. This can be a brute-force attempt, a misconfigured service, or password spraying.`,
        evidence: `Lines ${indices.slice(0, 6).join(', ')}${count > 6 ? ', …' : ''}`,
        recommendation: 'Confirm whether the source is authorized. Rate-limit or block it at the perimeter if it is not. Check whether any account later logged in successfully from the same source.'
      });
      recommendations.add('Add alerting for repeated failed logins per account and per source IP, with a baseline for normal admin activity.');
      recommendations.add('Enforce MFA and account lockout thresholds on internet-facing authentication.');
    }
  }

  // 2. Success after multiple failures (possible compromise).
  for (const [source, successIndices] of successesBySource) {
    const failIndices = failuresBySource.get(source) ?? [];
    if (failIndices.length >= 2) {
      const firstFail = failIndices[0];
      const laterSuccess = successIndices.find((i) => i > firstFail);
      if (laterSuccess) {
        findings.push({
          title: `Successful login after repeated failures from ${source}`,
          severity: 'critical',
          detail: 'The source failed authentication more than once and then succeeded. This is a high-priority signal for a guessed or stuffed password.',
          evidence: `Failures first at line ${firstFail}; success at line ${laterSuccess}.`,
          recommendation: 'Treat the account as potentially compromised. Review what the session did, reset the password, revoke active sessions and tokens, and check MFA enrollment.'
        });
        recommendations.add('Force a session review and credential reset for any account with a success after repeated failures.');
      }
    }
  }

  // 3. Web attack indicators.
  if (suspiciousLines.length > 0) {
    const sample = suspiciousLines[0];
    findings.push({
      title: 'Web attack indicators in requests',
      severity: suspiciousLines.length >= 3 ? 'high' : 'medium',
      detail: `${suspiciousLines.length} request line(s) contain common injection, traversal, or scanner signatures. These signatures alone do not prove success, but they need validation.`,
      evidence: `Line ${sample.lineNumber}: ${sample.text}`,
      recommendation: 'Inspect the full request and response for each hit. Confirm whether a WAF blocked it. Check application logs for unusual queries or file reads around the same time.'
    });
    recommendations.add('Review WAF and reverse-proxy rules for injection and traversal patterns, and test them in a lab.');
  }

  // 4. Directory enumeration / content discovery.
  for (const [source, indices] of notFoundBySource) {
    const count = indices.length;
    if (count >= 10) {
      findings.push({
        title: `Possible directory or content scanning from ${source}`,
        severity: count >= 25 ? 'medium' : 'low',
        detail: `${count} "not found" responses came from this source. A high number of 404s in a short window often means content discovery or scanner activity.`,
        evidence: `First lines: ${indices.slice(0, 6).join(', ')}${count > 6 ? ', …' : ''}`,
        recommendation: 'Check whether the source is an authorized scanner. If not, rate-limit it and review whether any request returned a successful status for a sensitive path.'
      });
      recommendations.add('Alert on sudden spikes of 404 responses from a single source, and mask server version details.');
      break;
    }
  }

  // 5. Encoded PowerShell (common living-off-the-land technique).
  const encodedPowerShell = lines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => /powershell(?:\.exe)?[^\n]*(?:-enc|-encodedcommand)\s+[A-Za-z0-9+/=]{20,}/i.test(line));
  if (encodedPowerShell.length > 0) {
    findings.push({
      title: 'Encoded PowerShell command observed',
      severity: 'high',
      detail: 'An encoded PowerShell command can hide malicious behavior. This is a strong signal when it is unexpected on a host.',
      evidence: `Line ${encodedPowerShell[0].index + 1}: ${encodedPowerShell[0].line.trim().slice(0, 180)}`,
      recommendation: 'Do not run the encoded command on a production host. Collect the full command line, process tree, and parent process through your EDR or incident process, then isolate the host if the activity is confirmed as malicious.'
    });
    recommendations.add('Enable PowerShell script-block logging and alert on encoded commands from Office or browser processes.');
  }

  if (findings.length === 0) {
    findings.push({
      title: 'No common indicators found in this excerpt',
      severity: 'info',
      detail: `The local rules checked ${lines.length} log line(s) for brute-force, post-failure success, web attack signatures, bulk 404s, and encoded PowerShell. None matched. This does not prove the logs are clean.`,
      recommendation: 'Confirm the log source and time window. Correlate with endpoint, network, and authentication logs. Ask Blue Team AI in live mode for a deeper hypothesis-driven review.'
    });
  }

  recommendations.add('Keep audit logs in a central system with restricted access, time synchronization, and a defined retention period.');

  return {
    findings,
    recommendations: Array.from(recommendations),
    stats: { lines: lines.length, failedLogins, successes, suspiciousRequests: suspiciousLines.length, notFound }
  };
}
