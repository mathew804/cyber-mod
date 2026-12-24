import type { Finding } from './types';

interface Rule {
  id: string;
  severity: Finding['severity'];
  title: string;
  detail: string;
  recommendation: string;
  test: (line: string, full?: string) => boolean;
}

const PLACEHOLDER_SECRET =
  /^(?:example|sample|changeme|change_me|your[_-]?|placeholder|dummy|test|fake|none|null|undefined|<|\*+|x{4,})/i;

const RULES: Rule[] = [
  {
    id: 'eval-exec',
    severity: 'high',
    title: 'Dynamic code execution (eval/exec)',
    detail: 'Code passed to eval() or exec() runs with the full trust of the application. If any part of it comes from a user, request, or file, an attacker can run their own code.',
    recommendation: 'Remove eval/exec. Use a parser, a lookup map of allowed functions, or a safe library for the specific task (for example, ast.literal_eval for Python literals).',
    test: (line) => /(?<![.\w])eval\s*\(/.test(line) || /(?<![.\w])exec\s*\(/.test(line)
  },
  {
    id: 'command-injection',
    severity: 'high',
    title: 'OS command execution risk',
    detail: 'Building shell commands or calling the shell directly can turn untrusted input into operating-system commands.',
    recommendation: 'Call the program directly with an argument array and avoid shell=True. Validate input against an allowlist. Use subprocess.run(["program", arg]) without a shell.',
    test: (line) =>
      /\bsubprocess\.(?:run|call|Popen|check_output)\([^\n]*shell\s*=\s*True/.test(line) ||
      /\bos\.system\s*\(/.test(line) ||
      /\bos\.popen\s*\(/.test(line) ||
      /\bchild_process\.(?:exec|execSync)\s*\(/.test(line) ||
      /\b(?:shell_exec|passthru|popen)\s*\(/.test(line) ||
      /Runtime\.getRuntime\(\)\.exec\s*\(/.test(line)
  },
  {
    id: 'sql-injection',
    severity: 'high',
    title: 'Possible SQL injection',
    detail: 'A SQL statement appears to be assembled with string concatenation, interpolation, or formatting. Untrusted values can change the query structure.',
    recommendation: 'Use parameterized queries or prepared statements. Pass values separately from the SQL text; never concatenate user input into a query.',
    test: (line) =>
      /(?:SELECT|INSERT|UPDATE|DELETE)[^\n]*(?:\+\s*(?:req|request|user|input|params|id|name)|\$\{|%s|%\(|\.format\s*\()/i.test(line) ||
      /(?:execute|query)\s*\(\s*f["'][^"']*(?:SELECT|INSERT|UPDATE|DELETE)/i.test(line) ||
      /(?:execute|query)\s*\(\s*[`"'][^`"']*(?:SELECT|INSERT|UPDATE|DELETE)[^`"']*[`"']\s*\+/i.test(line)
  },
  {
    id: 'unsafe-deserialization',
    severity: 'high',
    title: 'Unsafe deserialization',
    detail: 'Loading attacker-controlled serialized data with pickle, marshal, unsafe YAML, or unserialize can lead to code execution.',
    recommendation: 'Use JSON for simple data. If you need YAML, use yaml.safe_load. Never unpickle data that could be modified by a user or external system.',
    test: (line) =>
      /\b(?:pickle|dill|marshal)\.loads?\s*\(/.test(line) ||
      /\byaml\.load\s*\(/.test(line) && !/SafeLoader|safe_load/.test(line) ||
      /\bunserialize\s*\(/.test(line)
  },
  {
    id: 'hardcoded-secret',
    severity: 'high',
    title: 'Hardcoded secret or credential',
    detail: 'A password, API key, or token appears directly in source code. Anyone with repository access or a leaked build can read it.',
    recommendation: 'Move secrets to environment variables or a secret manager. Revoke the exposed credential and rotate it. Do not commit .env files.',
    test: (line) => {
      const match = line.match(
        /(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key)\s*[:=]\s*["']([^"']{6,})["']/i
      );
      if (!match) return false;
      const value = match[1].trim();
      return !PLACEHOLDER_SECRET.test(value) && !/\$\{|\{\{|process\.env|os\.environ|getenv/.test(value);
    }
  },
  {
    id: 'tls-verification-disabled',
    severity: 'high',
    title: 'TLS certificate verification disabled',
    detail: 'Turning off certificate checks lets anyone on the network path impersonate the server and read or change traffic.',
    recommendation: 'Enable certificate verification. If a private CA is needed, configure its certificate bundle instead of disabling verification.',
    test: (line) => /verify\s*=\s*False|rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0|InsecureSkipVerify\s*:\s*true/.test(line)
  },
  {
    id: 'weak-hash',
    severity: 'medium',
    title: 'Weak hash algorithm (MD5/SHA-1)',
    detail: 'MD5 and SHA-1 are fast and broken for security use. They are unsuitable for passwords, signatures, or integrity checks against active attackers.',
    recommendation: 'Use bcrypt, scrypt, or Argon2id for passwords. Use SHA-256 or better for non-password integrity checks.',
    test: (line) => /\b(?:hashlib\.)?(?:md5|sha1)\s*\(/i.test(line) || /\bcreateHash\s*\(\s*["'](?:md5|sha1)["']/i.test(line)
  },
  {
    id: 'xss-sink',
    severity: 'medium',
    title: 'Unsafe HTML sink',
    detail: 'Writing values into innerHTML, document.write, or raw HTML attributes can lead to cross-site scripting (XSS) when data is not trusted.',
    recommendation: 'Use textContent or safe framework rendering. If HTML is required, sanitize it with a maintained allowlist library such as DOMPurify.',
    test: (line) => /\.innerHTML\s*=|dangerouslySetInnerHTML|document\.write\s*\(/.test(line)
  },
  {
    id: 'debug-mode',
    severity: 'medium',
    title: 'Debug mode enabled in code',
    detail: 'Debug mode can expose stack traces, source fragments, and interactive debuggers to attackers.',
    recommendation: 'Disable debug mode by default. Control it with an environment variable that is false in production.',
    test: (line) => /\bdebug\s*=\s*True/.test(line) || /DEBUG\s*=\s*True/.test(line)
  },
  {
    id: 'permissive-file-mode',
    severity: 'medium',
    title: 'World-writable file permissions (777)',
    detail: 'Mode 777 lets any local user modify or replace the file, which can lead to privilege escalation or code tampering.',
    recommendation: 'Use the least privilege needed: 600 for private files, 644 for public read-only files, 755 for executables.',
    test: (line) => /chmod\s+(?:-R\s+)?777\b|0o777\b|chmodSync\([^,]+,\s*0o?777/.test(line)
  },
  {
    id: 'cors-wildcard',
    severity: 'medium',
    title: 'Permissive CORS policy',
    detail: 'Allowing every origin lets any website call this API from a visitor’s browser. This is risky for authenticated endpoints.',
    recommendation: 'Allow only the specific origins you control. Do not combine a wildcard with credentials.',
    test: (line) => /Access-Control-Allow-Origin["']?\s*[:=,]\s*["']\*["']/.test(line)
  },
  {
    id: 'csrf-exempt',
    severity: 'medium',
    title: 'CSRF protection disabled',
    detail: 'Disabling cross-site request forgery protection on state-changing endpoints lets other sites trigger actions for a signed-in user.',
    recommendation: 'Keep CSRF protection on for cookie-authenticated state-changing requests. Use SameSite cookies and anti-CSRF tokens.',
    test: (line) => /@csrf_exempt|csrf_exempt\s*=\s*True/.test(line)
  },
  {
    id: 'insecure-random',
    severity: 'low',
    title: 'Non-cryptographic randomness for a security value',
    detail: 'Math.random() is predictable and must not create tokens, OTPs, passwords, or session identifiers.',
    recommendation: 'Use crypto.randomBytes / crypto.randomUUID in Node.js, or the secrets module in Python.',
    test: (line) =>
      /Math\.random\(\)[^\n]*(?:token|secret|otp|session)/i.test(line) ||
      /(?:token|secret|otp|session)[^\n]*Math\.random\(\)/i.test(line)
  },
  {
    id: 'dynamic-function',
    severity: 'high',
    title: 'Dynamic function or string timer execution',
    detail: 'new Function() and string arguments to setTimeout/setInterval compile and run strings as code, which is dangerous with untrusted input.',
    recommendation: 'Pass a real function to timers and avoid new Function(). Parse and validate data explicitly.',
    test: (line) => /new\s+Function\s*\(/.test(line) || /set(?:Timeout|Interval)\s*\(\s*["'`]/.test(line)
  }
];

function isCommentLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*');
}

/** Static, non-executing source review. Returns rule-based findings with line numbers. */
export function analyzeSource(code: string, fileName = 'uploaded file'): Finding[] {
  const source = code.slice(0, 200_000);
  const lines = source.split(/\r?\n/);
  const findings: Finding[] = [];
  const perRule: Record<string, number> = {};
  const maxFindings = 25;

  for (let i = 0; i < lines.length && findings.length < maxFindings; i++) {
    const raw = lines[i];
    if (!raw || raw.length > 3000) continue;
    if (isCommentLine(raw)) continue;

    for (const rule of RULES) {
      if ((perRule[rule.id] ?? 0) >= 4) continue;
      if (!rule.test(raw)) continue;
      perRule[rule.id] = (perRule[rule.id] ?? 0) + 1;
      findings.push({
        title: rule.title,
        severity: rule.severity,
        detail: rule.detail,
        recommendation: rule.recommendation,
        evidence: raw.trim().slice(0, 180),
        line: i + 1
      });
      if (findings.length >= maxFindings) break;
    }
  }

  if (findings.length === 0) {
    findings.push({
      title: 'No high-confidence patterns matched',
      severity: 'info',
      detail: `The local rule set did not find common dangerous patterns in ${fileName}. This is not a full security review: business logic, access control, and dependency issues need separate checks.`,
      recommendation: 'Use a SAST tool and a manual review for authorization logic. In live AI mode, ask Code Security AI for a deeper review.'
    });
  }

  return findings;
}
