export type WorkflowId =
  | 'phishing-email'
  | 'suspicious-url'
  | 'source-code'
  | 'security-log'
  | 'file-metadata'
  | 'vulnerability-report'
  | 'config-checklist'
  | 'incident-response';

export interface WorkflowField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  placeholder?: string;
  hint?: string;
  required?: boolean;
  rows?: number;
  options?: { label: string; value: string }[];
}

export interface WorkflowSpec {
  id: WorkflowId;
  title: string;
  shortTitle: string;
  description: string;
  icon: 'mail' | 'link' | 'code' | 'file-text' | 'file-search' | 'clipboard-list' | 'shield-check' | 'siren';
  color: string;
  fields: WorkflowField[];
  sample: Record<string, string | boolean>;
  submitLabel: string;
  note: string;
}

export const WORKFLOWS: WorkflowSpec[] = [
  {
    id: 'phishing-email',
    title: 'Phishing Email Analysis',
    shortTitle: 'Phishing email',
    description: 'Check sender details, header mismatches, link clues, pressure language and risky attachments. The local analyzer gives a reason for every indicator.',
    icon: 'mail',
    color: '#34d399',
    fields: [
      { name: 'from', label: 'From (sender address)', type: 'text', placeholder: 'Security Team <alerts@example.com>', required: true },
      { name: 'replyTo', label: 'Reply-To (optional)', type: 'text', placeholder: 'support@another-domain.example' },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Your account requires immediate action' },
      { name: 'body', label: 'Email body or raw headers', type: 'textarea', rows: 9, required: true, placeholder: 'Paste the email text. Do not click any links.' }
    ],
    sample: {
      from: 'Microsoft Security <security@microsoft-verify.example>',
      replyTo: 'support@mailbox-collect.example',
      subject: 'URGENT: Your account will be closed in 24 hours',
      body: 'Dear user,\n\nWe detected unusual sign-in activity. You must verify your account immediately or it will be permanently closed within 24 hours.\n\nClick here to confirm your password: http://office-login-check.example/verify?id=8831&email=you@example.com\n\nThe link text says https://portal.office.com but the real destination is different.\n\nMicrosoft Account Team'
    },
    submitLabel: 'Analyze email',
    note: 'Local rules run on your device’s request. No link is opened and no email is sent.'
  },
  {
    id: 'suspicious-url',
    title: 'Suspicious URL Analysis',
    shortTitle: 'Suspicious URL',
    description: 'Inspect a URL’s structure for misleading hosts, IP literals, URL shorteners, suspicious endings and credential-related words. The URL is never fetched.',
    icon: 'link',
    color: '#a3e635',
    fields: [
      { name: 'url', label: 'URL to inspect', type: 'text', required: true, placeholder: 'https://example.com/path?query=1', hint: 'Paste the link as text. It is parsed only, never visited.' }
    ],
    sample: {
      url: 'http://microsoft-account.verify-login.example@secure-check.top/login?session=88213'
    },
    submitLabel: 'Inspect URL',
    note: 'The URL is parsed locally and never requested by the server.'
  },
  {
    id: 'source-code',
    title: 'Source-Code Security Analysis',
    shortTitle: 'Source code',
    description: 'Find common risky patterns such as dynamic execution, command injection, hardcoded secrets, weak hashing and disabled TLS checks. The code is never run.',
    icon: 'code',
    color: '#22d3ee',
    fields: [
      { name: 'fileName', label: 'File name (optional)', type: 'text', placeholder: 'app.py' },
      { name: 'code', label: 'Source code', type: 'textarea', rows: 12, required: true, placeholder: 'Paste a small code sample or attach a file in AI Chat.', hint: 'Maximum 200,000 characters. Uploaded code is treated as text only.' }
    ],
    sample: {
      fileName: 'sample_app.py',
      code: 'import os, hashlib\nfrom flask import Flask, request\n\napp = Flask(__name__)\nAPI_KEY = "sk_live_demo_secret_123456"\n\n@app.route("/run")\ndef run():\n    host = request.args.get("host", "127.0.0.1")\n    os.system("ping -c 1 " + host)   # command injection risk\n    return "done"\n\n@app.route("/hash")\ndef weak():\n    return hashlib.md5(b"password").hexdigest()\n\nif __name__ == "__main__":\n    app.run(debug=True)'
    },
    submitLabel: 'Review code',
    note: 'Static local rules only. No code is executed. Connect a live AI provider for a deeper review.'
  },
  {
    id: 'security-log',
    title: 'Security Log Analysis',
    shortTitle: 'Security logs',
    description: 'Triage authentication and web logs for brute-force patterns, a success after failures, web attack signatures, scanning and encoded PowerShell.',
    icon: 'file-text',
    color: '#60a5fa',
    fields: [
      { name: 'logs', label: 'Log excerpt', type: 'textarea', rows: 12, required: true, placeholder: 'Paste auth.log, syslog or web access log lines.', hint: 'Up to 300,000 characters and 4,000 lines are analysed.' }
    ],
    sample: {
      logs: 'Jan 12 10:01:02 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51001 ssh2\nJan 12 10:01:04 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51002 ssh2\nJan 12 10:01:06 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51003 ssh2\nJan 12 10:01:08 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51004 ssh2\nJan 12 10:01:10 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51005 ssh2\nJan 12 10:01:14 lab sshd[1201]: Accepted password for alice from 192.168.56.20 port 51006 ssh2\nJan 12 10:02:10 web01 nginx: 192.168.56.30 - - "GET /index.php?id=1%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 512\nJan 12 10:02:15 web01 nginx: 192.168.56.40 - - "GET /.env HTTP/1.1" 404 153\nJan 12 10:02:16 web01 nginx: 192.168.56.40 - - "GET /backup.zip HTTP/1.1" 404 153'
    },
    submitLabel: 'Triage logs',
    note: 'Local rules only. The log is treated as text and never executed.'
  },
  {
    id: 'file-metadata',
    title: 'Suspicious File Metadata Analysis',
    shortTitle: 'File metadata',
    description: 'Review file name, type, size, SHA-256 fingerprint and metadata text for mismatches, double extensions, macro hints and suspicious locations. The file is not uploaded or run.',
    icon: 'file-search',
    color: '#c084fc',
    fields: [
      { name: 'fileName', label: 'File name', type: 'text', required: true, placeholder: 'Invoice_2026.pdf.exe' },
      { name: 'mimeType', label: 'Reported type (optional)', type: 'text', placeholder: 'application/pdf' },
      { name: 'sizeBytes', label: 'Size in bytes (optional)', type: 'text', placeholder: '245760' },
      { name: 'sha256', label: 'SHA-256 (optional)', type: 'text', placeholder: '64 hex characters' },
      { name: 'metadataText', label: 'Metadata or notes', type: 'textarea', rows: 7, placeholder: 'Paste exiftool output, magic bytes, macro flags or other metadata. Never run the file.', hint: 'You can also select a file below to fill name, type, size and SHA-256 in your browser. The file content stays on your device.' }
    ],
    sample: {
      fileName: 'Invoice_2026.pdf.exe',
      mimeType: 'application/pdf',
      sizeBytes: '184320',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      metadataText: 'PE32 executable (GUI) Intel 80386, for MS Windows\nCompiled: 2026-01-04\nSections: .text, .rdata, .data, .rsrc\nEmbedded URL string: http://invoice-update.example/pay\nMacro present: AutoOpen()\nAuthor: unknown\nOriginal filename: invoice.pdf'
    },
    submitLabel: 'Analyze metadata',
    note: 'File content is never uploaded or executed. Only the metadata fields are analysed on the server.'
  },
  {
    id: 'vulnerability-report',
    title: 'Vulnerability Report Generator',
    shortTitle: 'Vulnerability report',
    description: 'Turn validated lab findings into a structured Markdown report with severity counts, impact, remediation and a re-test checklist.',
    icon: 'clipboard-list',
    color: '#fbbf24',
    fields: [
      { name: 'engagement', label: 'Engagement / lab name', type: 'text', required: true, placeholder: 'CYBER MOD Home Lab — DVWA Assessment' },
      { name: 'scope', label: 'Authorized scope', type: 'text', required: true, placeholder: '192.168.56.10 DVWA VM only' },
      { name: 'findings', label: 'Validated findings', type: 'textarea', rows: 10, required: true, placeholder: 'One finding per line, for example:\n[High] Reflected XSS in search | Payload rendered unencoded in response | Encode output on the server and add CSP\n[Medium] Missing rate limit on login | 50 attempts accepted without delay | Add rate limiting and MFA', hint: 'Format: [Severity] Title | Evidence | Recommended fix. Lines without this format are kept as general notes.' },
      { name: 'authorized', label: 'I confirm this data comes from an authorized lab or engagement.', type: 'checkbox', required: true }
    ],
    sample: {
      engagement: 'CYBER MOD Home Lab — DVWA Assessment',
      scope: '192.168.56.10 — DVWA VM on an isolated host-only network, Low security',
      findings: '[High] Reflected XSS in search page | Marker <b>labtest</b> was rendered as HTML in the response | Encode output with context-aware escaping and add a strict Content-Security-Policy\n[High] SQL injection in user lookup | Single quote changed the query result and produced a database error | Use parameterized queries and validate input\n[Medium] Missing login rate limiting | 25 lab login attempts were accepted without delay | Add rate limiting, lockout thresholds and MFA\n[Low] Server version banner exposed | Nmap version detection identified the web server version | Suppress version banners where practical',
      authorized: true
    },
    submitLabel: 'Generate report',
    note: 'Only use findings from a system you own or are authorized to test. The report is generated locally.'
  },
  {
    id: 'config-checklist',
    title: 'Security Configuration Checklist',
    shortTitle: 'Config checklist',
    description: 'Get a prioritized hardening checklist for Linux, Windows, web apps or cloud, plus flags for weak settings you paste in.',
    icon: 'shield-check',
    color: '#4ade80',
    fields: [
      { name: 'platform', label: 'Platform', type: 'select', required: true, options: [
        { label: 'Linux server', value: 'linux' },
        { label: 'Windows workstation or server', value: 'windows' },
        { label: 'Web application', value: 'web' },
        { label: 'Cloud / containers', value: 'cloud' }
      ] },
      { name: 'currentConfig', label: 'Current configuration notes (optional)', type: 'textarea', rows: 7, placeholder: 'Paste selected settings, never real passwords or keys. Example: SSH PasswordAuthentication yes; debug=True; S3 bucket public.' }
    ],
    sample: {
      platform: 'linux',
      currentConfig: 'SSH PasswordAuthentication yes\nPermitRootLogin yes\nFirewall disabled\nAutomatic updates disabled\nAudit logging not configured\nWorld-writable directory /opt/app/uploads (777)'
    },
    submitLabel: 'Build checklist',
    note: 'Do not paste real secrets. This tool checks a few common weak settings and gives general guidance.'
  },
  {
    id: 'incident-response',
    title: 'Incident Response Guidance',
    shortTitle: 'Incident guidance',
    description: 'Get a structured first-hour response plan based on what you observed, with containment, evidence preservation and recovery guidance.',
    icon: 'siren',
    color: '#fb7185',
    fields: [
      { name: 'stage', label: 'Current stage', type: 'select', required: true, options: [
        { label: 'Suspected (not yet confirmed)', value: 'suspected' },
        { label: 'Confirmed, still spreading', value: 'active' },
        { label: 'Contained, investigating', value: 'contained' },
        { label: 'Recovering and reviewing', value: 'recovery' }
      ] },
      { name: 'summary', label: 'What happened?', type: 'textarea', rows: 6, required: true, placeholder: 'Describe the observations in plain language. Do not include passwords or personal data.' },
      { name: 'systems', label: 'Affected systems or accounts (optional)', type: 'text', placeholder: 'finance-laptop-04, shared drive, one email account' }
    ],
    sample: {
      stage: 'active',
      summary: 'A finance user reports a ransomware note on their laptop and files renamed with .locked. A shared drive is slow and some files cannot be opened. The user says they opened an invoice attachment from an email this morning.',
      systems: 'finance-laptop-04, finance shared drive, user email account'
    },
    submitLabel: 'Get response guidance',
    note: 'General guidance for training and tabletop exercises. For a real incident, follow your organization’s plan and legal advice.'
  }
];

export function getWorkflow(id: string): WorkflowSpec | undefined {
  return WORKFLOWS.find((workflow) => workflow.id === id);
}
