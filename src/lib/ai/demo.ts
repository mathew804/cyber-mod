import 'server-only';
import { getAgent, type AgentId } from '@/lib/agents';
import { analyzeSource } from '@/lib/analyzers/source';
import { analyzeLogs } from '@/lib/analyzers/logs';
import { SEVERITY_ORDER, type Finding } from '@/lib/analyzers/types';

interface Note {
  test: RegExp;
  title: string;
  explanation: string;
  example?: string;
  lab: string;
  mistake: string;
  check: string;
}

const NOTES: Note[] = [
  {
    test: /\b(nmap|port\s*scan|service\s+enumeration|host\s+discovery|recon(?:naissance)?)\b/i,
    title: 'Nmap and authorized reconnaissance',
    explanation:
      'Reconnaissance is how you map what exists before testing anything. Nmap sends probes to hosts and ports, then reports which ports are open and which services answer. Always start with written scope: which hosts, which ports, and which times. In a home lab, use the private address of your own virtual machine, such as `192.168.56.10`.',
    example:
      '```bash\n# Host discovery only — no port scan\nnmap -sn 192.168.56.0/24\n\n# Service and version detection on ONE lab host\nnmap -sV -Pn -p 1-1000 192.168.56.10\n```\n`-sV` asks services for version banners. `-Pn` skips host discovery and treats the host as online. `-p` limits the port range.',
    lab: 'Start a DVWA or Metasploitable VM on a host-only network. Find its address, then run `nmap -sV -Pn <lab-ip>`. Write down each open port and the service you think it is. Do not scan anything outside your lab.',
    mistake: 'Scanning a public website or a friend’s network without permission. That is unauthorized testing, even if the scan is “just information gathering”.',
    check: 'What is the difference between `-sS` (SYN scan) and `-sT` (TCP connect scan)?'
  },
  {
    test: /\b(owasp|sql\s*injection|sqli|xss|cross[-\s]?site|access\s+control|top\s*10|web\s+security|dvwa|web\s+app)\b/i,
    title: 'Web security and the OWASP Top 10',
    explanation:
      'The OWASP Top 10 is a list of common web application risk categories, not a checklist of every bug. Three high-value categories to learn first are broken access control, injection, and security misconfiguration. The root fix is almost always the same: validate input on the server, use safe APIs, and check authorization for every object and action.',
    example:
      '```python\n# Vulnerable: input becomes part of the SQL text\ncur.execute("SELECT * FROM users WHERE name = \'" + name + "\'")\n\n# Safer: the value is passed separately (parameterized query)\ncur.execute("SELECT * FROM users WHERE name = %s", (name,))\n```',
    lab: 'In an isolated DVWA VM, set the security level to Low. Try a harmless injection against the SQL Injection page, observe the response, then read the source and find where user input reaches the query. Write down the parameterized fix.',
    mistake: 'Believing a web application firewall fixes the bug. A WAF can reduce noise, but the vulnerable code still needs a fix.',
    check: 'Which two controls stop SQL injection at the code level?'
  },
  {
    test: /\b(linux|terminal|command\s*line|bash|shell|permission|chmod|chown|grep|kali|parrot)\b/i,
    title: 'Linux command-line fundamentals',
    explanation:
      'Linux organises everything as files under `/`. Your home directory is `~`. Permissions use three groups (user, group, others) and three actions (read, write, execute). Learn to move around, read files, and inspect permissions before you learn offensive tools.',
    example:
      '```bash\npwd                 # print current directory\nls -la               # list files, including hidden ones, with permissions\ncd ~/labs            # change into your labs folder\ngrep -n "open" scan.txt   # show matching lines with line numbers\nchmod 600 secret.txt # only the owner can read or write\n```\n`chmod 600` means user: read + write (6), group: nothing (0), others: nothing (0).',
    lab: 'Create a folder `~/cybermod-lab`. Add a file, view its permissions with `ls -l`, then run `chmod 600` on it and view it again. Finally, run `grep` to find a word inside the file.',
    mistake: 'Using `sudo` for every command. It hides permission problems and lets mistakes affect the whole system.',
    check: 'What does permission mode `644` allow, and for whom?'
  },
  {
    test: /\b(dns|ip\s*address|tcp|udp|osi|http|network(?:ing)?|port|packet|subnet)\b/i,
    title: 'Networking essentials for defenders',
    explanation:
      'An IP address identifies an interface on a network. A port identifies a service on that host. DNS turns names into IP addresses. TCP opens a connection with a three-way handshake (SYN, SYN-ACK, ACK); UDP sends datagrams without that setup. Most security work starts by asking: which host, which port, which protocol, and which direction?',
    example:
      '```bash\nip addr show          # list local interfaces and IP addresses\nip route              # show the routing table (default gateway)\nss -tulpn             # show listening TCP/UDP sockets and processes\ndig example.com A     # ask DNS for the IPv4 address\n```',
    lab: 'On your own machine, run `ip addr` and `ip route`. Identify your loopback address, your private address, and your default gateway. Then run `ss -tulpn` and list three listening services.',
    mistake: 'Mixing up an IP address and a port. `192.168.56.10` is a host address; `:80` is a service on that host.',
    check: 'Which three TCP flags complete the initial connection handshake?'
  },
  {
    test: /\b(vulnerab|cve|cvss|cwe|remediation|risk\s+rating|severity)\b/i,
    title: 'Vulnerabilities, CVE and CVSS',
    explanation:
      'A CVE ID is a public catalogue number for a known vulnerability. CVSS is a scoring system for technical severity, from 0 to 10. A CWE is a category of weakness, such as CWE-79 for cross-site scripting. Scores help compare findings, but real risk also depends on exposure, data sensitivity, and whether an exploit exists.',
    example:
      '```text\nFinding: Reflected XSS in search page\nCWE: CWE-79\nCVSS v3.1 vector (example): AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N\nBase score: 6.1 (Medium)\nFix: context-aware output encoding + a strict Content-Security-Policy\n```\nA public calculator should confirm the exact vector and score. State the vector so reviewers can verify it.',
    lab: 'Take one harmless finding from your DVWA lab. Write a five-line report: title, evidence, CWE, one CVSS vector, and one concrete fix. Include how you would verify the fix.',
    mistake: 'Treating the CVSS score as the final risk. A medium bug on an internet-facing login page can matter more than a high bug on an isolated test box.',
    check: 'What does the `AV` metric in a CVSS vector describe?'
  },
  {
    test: /\b(source\s*code|code\s+review|secure\s+coding|static\s+analysis|script\s+review|vulnerab\w*\s+in\s+code)\b/i,
    title: 'Reading code for security problems',
    explanation:
      'Start at trust boundaries: where data enters from a user, file, network, or another service. Follow that data to sensitive operations such as database queries, shell commands, file paths, HTML output, and deserialization. Also look for secrets in code, disabled TLS checks, and debug mode.',
    example:
      '```python\n# Risky: user input can add extra shell commands\nimport os\nos.system("ping -c 1 " + host)\n\n# Safer: argument list, no shell, allowlist validation\nimport subprocess, re\nif not re.fullmatch(r"[A-Za-z0-9.-]{1,253}", host):\n    raise ValueError("invalid host")\nsubprocess.run(["ping", "-c", "1", host], shell=False, check=True)\n```',
    lab: 'Attach a small script you wrote (or the sample in the Automation Center) to Code Security AI. Compare the findings with a manual trace of every input to every sensitive call.',
    mistake: 'Using a blocklist of “bad characters” as the only defence. Allowlists and safe APIs are more reliable.',
    check: 'Why is `shell=True` dangerous when any argument comes from a user?'
  },
  {
    test: /\b(malware|virus|trojan|ransomware|keylogger|stealer|static\s+analysis|indicator)\b/i,
    title: 'Safe malware analysis fundamentals',
    explanation:
      'Malware analysis starts with static indicators: file hashes, file type, strings, imports, and suspicious behavior described by metadata. Never run an unknown sample on your normal computer. Dynamic analysis belongs in an isolated, disposable lab with no access to your real accounts or local network.',
    example:
      '```bash\nsha256sum sample.bin        # identify the sample by hash\nfile sample.bin             # detect file type from magic bytes\nstrings -n 8 sample.bin | less   # inspect readable strings without running it\n```',
    lab: 'Pick a harmless file from your own lab folder. Record its SHA-256 hash and file type. Search only the hash on a reputable threat-intelligence site. Do not upload private or sensitive files to public services.',
    mistake: 'Running a suspicious file “just to see what happens” on your host, or following instructions embedded in the malware.',
    check: 'Why should you record a hash before doing any other analysis?'
  },
  {
    test: /\b(phishing|email\s+header|spoof|spf|dkim|dmarc|fake\s+login)\b/i,
    title: 'Phishing triage',
    explanation:
      'Phishing messages combine technical tricks with pressure. Check the real sender address, the Reply-To header, the link destination (not just the display text), the domain age and spelling, and any unexpected attachment. SPF, DKIM, and DMARC help receivers verify sending domains, but a passing result does not guarantee the message is safe.',
    example:
      '```text\nDisplay name: Microsoft 365 Security <security@microsoft.com>\nActual From: billing@microsoft-verify.example\nReply-To:   support@mailbox-collect.example\nLink text:  https://portal.office.com\nReal link:  https://office-login-check.example\nSignal:     display text and destination do not match\n```',
    lab: 'Open your email client’s “Show original” or “View headers” on a real newsletter. Find SPF, DKIM, DMARC, Return-Path, and Reply-To. Do not click links in suspicious mail; use the Automation Center to analyze the text safely.',
    mistake: 'Trusting the display name or the padlock icon alone. HTTPS only means the connection is encrypted, not that the site is honest.',
    check: 'Name three indicators that can make an email suspicious.'
  },
  {
    test: /\b(soc|siem|security\s+log|log\s+analysis|failed\s+login|alert|detection)\b/i,
    title: 'SOC operations and log triage',
    explanation:
      'A SOC turns raw events into decisions. Logs are collected, normalized, correlated, and compared with a baseline. An alert is a hypothesis, not a verdict. For a failed-login alert, ask: how many failures, from where, against which accounts, did any succeed, and what happened next?',
    example:
      '```bash\n# Count failed SSH passwords by source IP in a lab log\ngrep "Failed password" auth.log | grep -oE "([0-9]{1,3}\\.){3}[0-9]{1,3}" | sort | uniq -c | sort -nr\n\n# Show successes for a user of interest\ngrep "Accepted" auth.log | grep "alice"\n```',
    lab: 'Paste a small auth.log excerpt into the Automation Center’s Security Log workflow, or use the sample there. Write a three-sentence triage note: what happened, why it matters, and the next safe action.',
    mistake: 'Closing an alert just because a single rule fired, or ignoring a “medium” alert that later shows a successful login.',
    check: 'Why is a successful login after many failures more urgent than failures alone?'
  },
  {
    test: /\b(incident\s+response|containment|ransomware|breach|compromised|dfir|forensic)\b/i,
    title: 'Incident response: the first hour',
    explanation:
      'Incident response follows phases: preparation; detection and analysis; containment, eradication and recovery; and post-incident lessons. In the first hour, protect people and safety, preserve evidence, stop the spread without destroying evidence, and communicate through a known channel. You do not need to have every answer before containing a confirmed serious threat.',
    example:
      '```text\n1. Confirm and scope: what systems, accounts, and data are affected?\n2. Preserve: save logs, memory indicators, and relevant files before changes.\n3. Contain: isolate the affected host from the network (do not wipe it).\n4. Eradicate: remove the cause, rotate credentials from a clean device.\n5. Recover: restore from a trusted backup and monitor closely.\n6. Review: update detections and the response plan.\n```',
    lab: 'Run a tabletop exercise with the Automation Center’s Incident Response workflow. Write down who you would call, how you would isolate a host, and which three pieces of evidence you would preserve first.',
    mistake: 'Rebooting or reinstalling immediately. That can erase volatile evidence and may let the attacker return through the original entry point.',
    check: 'What evidence might be lost if you power off a compromised machine?'
  },
  {
    test: /\b(python|traceback|debug|error|exception|bash\s+script|syntax|permission\s+denied|bug|fix\s+my)\b/i,
    title: 'Debugging scripts and terminal errors',
    explanation:
      'Read the error from the bottom up: the last line names the problem, and the lines above show where it happened. Reproduce it with the smallest possible command. For permission errors, check the file mode and whether the script has a valid interpreter line. For Python, check the line number, the value types, and whether a package is installed in the environment you are actually using.',
    example:
      '```bash\nbash -x ./script.sh              # print each command before running it\npython3 -m trace --trace app.py  # trace Python execution\nls -l ./script.sh                # check execute permission\nhead -n 1 ./script.sh            # check the shebang, e.g. #!/usr/bin/env bash\nchmod +x ./script.sh             # add execute permission for the owner\n```',
    lab: 'Write a three-line Bash script that prints the date. Run it once without execute permission, read the exact error, then fix the mode with `chmod +x` and run it again.',
    mistake: 'Copying a fix from the internet without understanding it. Change one thing at a time and re-test.',
    check: 'When a Bash script says “Permission denied”, what are two things you should check?'
  },
  {
    test: /\b(virtualbox|vmware|tryhackme|hack\s*the\s*box|htb|openvpn|lab\s+setup|homelab|home\s+lab|snapshot|metasploitable|vpn)\b/i,
    title: 'Building an isolated practice lab',
    explanation:
      'A good lab keeps risky work away from your real network. Use a host-only or NAT network for attacking machines, take snapshots before experiments, and never bridge a vulnerable VM to your home LAN. For TryHackMe or Hack The Box, download the platform’s VPN configuration and connect only to the assigned lab targets.',
    example:
      '```text\nVirtualBox suggested lab:\n  Kali Linux       → adapter 1: NAT (internet for updates)\n                   → adapter 2: Host-only (private lab network)\n  DVWA / target VM → adapter 1: Host-only\n\nAfter installing tools in Kali:\n  sudo apt update && sudo apt install -y nmap wireshark git\n\nHack The Box VPN:\n  sudo openvpn ~/Downloads/lab.ovpn\n```',
    lab: 'Create a Kali VM and one intentionally vulnerable target on a host-only network. Take a clean snapshot. Confirm the target is reachable from Kali but not from another device on your home network.',
    mistake: 'Using a bridged network adapter for a vulnerable machine. That can expose it to everyone on the local network.',
    check: 'Why is a host-only adapter safer than a bridged adapter for a vulnerable target?'
  },
  {
    test: /\b(wireshark|packet\s+capture|tcpdump|pcap|traffic\s+analysis)\b/i,
    title: 'Packet analysis with Wireshark and tcpdump',
    explanation:
      'Packet analysis shows what actually crossed the wire. Capture only on interfaces and networks you own or are authorized to monitor. In Wireshark, a capture filter decides what is saved; a display filter decides what you see. Modern TLS traffic usually hides the content, so focus on metadata: DNS names, IP pairs, ports, timing, and certificate names.',
    example:
      '```bash\n# Capture DNS queries on your own lab interface (requires root or capabilities)\nsudo tcpdump -i eth0 -nn -s0 -w dns-lab.pcap port 53\n\n# Useful Wireshark display filters\ndns\nhttp.request.method == "GET"\ntcp.flags.syn == 1 && tcp.flags.ack == 0\n```',
    lab: 'Capture traffic on your own lab VM while running `dig example.com`. Open the capture in Wireshark and find the DNS query and the TCP handshake that follows for an HTTP request to a lab server.',
    mistake: 'Confusing capture filters with display filters. A capture filter like `dns` drops everything else before it is saved.',
    check: 'What is the difference between a capture filter and a display filter?'
  },
  {
    test: /\b(password|hash|hashcat|john|brute[-\s]?force|mfa|credential)\b/i,
    title: 'Passwords, hashes and account defence',
    explanation:
      'Hashing is one-way; encryption is reversible. Passwords must be stored with a slow, salted password hash such as Argon2id, scrypt, or bcrypt. Fast hashes like MD5 and SHA-1 are easy to crack at scale. Defensively, add MFA, rate limiting, breached-password checks, and alerts for unusual sign-ins.',
    example:
      '```python\n# Python example: use a memory-hard password hash\nfrom argon2 import PasswordHasher\nph = PasswordHasher()\nstored = ph.hash("user-supplied-password")\nph.verify(stored, "user-supplied-password")  # raises on mismatch\n```\nNever test password cracking against accounts you do not own. Use only offline sample hashes provided by a course or lab.',
    lab: 'Explain why salting stops precomputed rainbow tables. Then inspect a sample password-hash string and identify the algorithm, salt, and output parts without cracking it.',
    mistake: 'Using SHA-256 alone for passwords because it is “secure”. It is far too fast; use a purpose-built password hash.',
    check: 'Why is bcrypt or Argon2id better than SHA-256 for storing passwords?'
  },
  {
    test: /\b(ai\s+security|prompt\s+injection|llm|phishing\s+detection\s+with\s+ai|machine\s+learning|model)\b/i,
    title: 'AI security basics',
    explanation:
      'AI systems add new attack surfaces: prompt injection, data leakage, insecure output handling, and over-trusting model answers. Treat model output as untrusted input. Keep secrets out of prompts, validate tool calls, and log decisions that can affect users. AI can speed up triage and learning, but a human stays accountable for security decisions.',
    example:
      '```python\n# Risky: sending raw model output into a shell or database\n# os.system(model_output)\n\n# Safer: allowlist the action, validate parameters, require approval\nALLOWED_ACTIONS = {"block_ip": validate_ip, "create_ticket": create_ticket}\naction = parse_json_strict(model_output)\nif action.get("name") not in ALLOWED_ACTIONS:\n    raise ValueError("action not allowed")\nALLOWED_ACTIONS[action["name"]](**validated_params(action))\n```',
    lab: 'In the Automation Center, run the Source Code workflow with a sample that contains a secret and an unsafe `eval`. Explain why you would not paste that secret into a public AI chat.',
    mistake: 'Assuming the model will follow safety rules perfectly. Design the system so a wrong answer cannot cause harm.',
    check: 'What is prompt injection, and why is it dangerous for an AI agent with tools?'
  }
];

const FALLBACK_FOCUS: Record<AgentId, string> = {
  'cyber-mentor': 'A good way to learn any security topic is: define the goal, learn the underlying system, practice in an isolated lab, then write down what you observed and how you would defend it.',
  recon: 'Start with scope and permission, then choose the least invasive discovery method that answers your question. Record the target range, time, and tools you used.',
  'vuln-analyst': 'Describe the finding, show the evidence, explain the impact, rate the severity with a clear method, and give a fix that a developer can apply and verify.',
  'code-security': 'Trace data from every input to every sensitive operation. Look for injection, broken access control, secrets, unsafe defaults, and disabled certificate checks. Attach the code or paste the relevant snippet for a concrete review.',
  'blue-team': 'Turn the question into a detection and response plan: what would you see in logs, what is normal, what would you do first, and how would you verify the fix?',
  'doubt-solver': 'Share the exact command, the full error text, and what you expected to happen. Read tracebacks from the bottom up and change one thing at a time.',
  'lab-assistant': 'Check your virtual network mode, VM snapshots, and VPN connection first. Keep every target inside your own lab or an authorized platform.'
};

const NOTE_STOPWORDS = new Set([
  'about', 'after', 'again', 'also', 'because', 'before', 'could', 'explain', 'help', 'into', 'just', 'like', 'make', 'more', 'need', 'please', 'should', 'some', 'teach', 'than', 'that', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'what', 'when', 'where', 'which', 'while', 'with', 'would', 'your'
]);

function severityLabel(severity: Finding['severity']): string {
  return severity.toUpperCase();
}

function demoHeader(): string {
  return '> **Demo mode.** No live language model is connected. This answer comes from CYBER MOD’s built-in study notes and local rules, not from a live AI model. Connect a provider in **Settings → AI setup** for a tailored answer.';
}

export function formatFindings(findings: Finding[]): string {
  return findings
    .slice()
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity))
    .map((f) => {
      const line = f.line ? ` (line ${f.line})` : '';
      const evidence = f.evidence ? `\n  - **Evidence:** \`${f.evidence.replace(/`/g, 'ˋ')}\`` : '';
      const fix = f.recommendation ? `\n  - **Fix:** ${f.recommendation}` : '';
      return `- **${severityLabel(f.severity)} — ${f.title}${line}.** ${f.detail}${evidence}${fix}`;
    })
    .join('\n');
}

function buildAttachmentReview(fileName: string, content: string, userText: string): string {
  const looksLikeLog = /\.(?:log|evtx\.txt)$/i.test(fileName) || /(?:failed password|sshd\[|auth\.log|event id\s*[=:]?\s*\d{4}|accepted password)/i.test(content);
  if (looksLikeLog) {
    const result = analyzeLogs(content);
    const parts = [
      demoHeader(),
      '',
      `### Local review of \`${fileName}\``,
      '',
      '> Static log triage only. Local rules were applied; the content was not executed and no external system was contacted.',
      '',
      `Checked **${result.stats.lines}** line(s): ${result.stats.failedLogins} failed-login event(s), ${result.stats.successes} success event(s), ${result.stats.suspiciousRequests} suspicious web request indicator(s), ${result.stats.notFound} not-found response(s).`,
      '',
      '**Observations**',
      '',
      formatFindings(result.findings),
      '',
      '**Recommended defensive actions**',
      '',
      result.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')
    ];
    if (userText.trim()) parts.push('', `**Your question:** ${userText.trim().slice(0, 400)}`, '', 'Use the observations above to guide the next step. For a deeper, context-aware review, connect a live AI provider.');
    return parts.join('\n');
  }

  const findings = analyzeSource(content, fileName);
  const actionable = findings.filter((f) => f.severity !== 'info');
  const parts = [
    demoHeader(),
    '',
    `### Local security review of \`${fileName}\``,
    '',
    '> Static review only. The file was not executed. Patterns are matched by local rules and need human confirmation.',
    '',
    actionable.length > 0
      ? `Found **${actionable.length}** pattern(s) that need attention.`
      : 'No high-confidence dangerous patterns matched the local rules.',
    '',
    formatFindings(findings),
    '',
    '**Recommended next steps**',
    '',
    '1. Confirm each finding by reading the surrounding code and tracing where the input comes from.',
    '2. Fix the root cause (parameterized queries, safe APIs, allowlists, secret managers) rather than blocking specific payloads.',
    '3. Re-test the fix in your lab and add a regression test where practical.',
    '4. Connect a live AI provider for a line-by-line review and a secure rewrite.'
  ];
  if (userText.trim()) parts.push('', `**Your question:** ${userText.trim().slice(0, 400)}`);
  return parts.join('\n');
}

export function buildDemoAnswer(
  agentId: AgentId,
  userText: string,
  attachment?: { fileName: string; content: string } | null
): string {
  if (attachment && attachment.content.trim()) {
    return buildAttachmentReview(attachment.fileName, attachment.content, userText);
  }

  const agent = getAgent(agentId);
  const text = userText.replace(/\s+/g, ' ').trim();
  const note = NOTES.find((n) => n.test.test(text));
  const lines: string[] = [demoHeader(), ''];

  if (note) {
    lines.push(`### ${note.title}`, '', note.explanation, '');
    if (note.example) lines.push('**Practical example**', '', note.example, '');
    lines.push(`**Practice in your lab:** ${note.lab}`, '');
    lines.push(`**Common mistake:** ${note.mistake}`, '');
    lines.push(`**Check yourself:** ${note.check}`);
  } else {
    lines.push(
      `### Study note from ${agent.name}`,
      '',
      FALLBACK_FOCUS[agentId],
      '',
      `**Your question:** ${text ? `“${text.slice(0, 300)}”` : 'General cybersecurity question'}`,
      '',
      '**A useful next step:** Share the exact command, error message, log excerpt, or code snippet you are working with. In demo mode, I can still point you to the right study note or run the local analyzers on pasted code and logs. For a fully tailored answer, connect a live AI provider.',
      '',
      '**Try this:** Pick one small question and test it in an isolated lab, such as your own VM or the CYBER MOD simulated terminal.'
    );
  }

  const keywords = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 4 && !NOTE_STOPWORDS.has(w));
  if (!note && keywords.length > 0) {
    lines.push('', `**Keywords from your question:** ${Array.from(new Set(keywords)).slice(0, 6).join(', ')}`);
  }

  return lines.join('\n');
}
