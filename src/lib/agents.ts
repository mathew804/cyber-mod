export type AgentId =
  | 'cyber-mentor'
  | 'recon'
  | 'vuln-analyst'
  | 'code-security'
  | 'blue-team'
  | 'doubt-solver'
  | 'lab-assistant';

export type AgentSelection = AgentId | 'auto';

export interface Agent {
  id: AgentId;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  capabilities: string[];
  quickPrompts: string[];
  color: string;
}

export const AGENTS: Agent[] = [
  {
    id: 'cyber-mentor',
    code: 'AGENT 01',
    name: 'CYBER MENTOR AI',
    shortName: 'Mentor',
    tagline: 'From first command to advanced tradecraft.',
    description:
      'A patient teacher for ethical hacking. It explains concepts in simple language, builds step-by-step study plans, and turns every topic into a safe lab exercise.',
    capabilities: [
      'Ethical hacking from beginner to advanced',
      'Plain-language explanations of technical concepts',
      'Step-by-step lessons and lab exercises',
      'Linux command coaching',
      'Quizzes and assignments'
    ],
    quickPrompts: [
      'Teach me Linux basics with a safe lab exercise',
      'Explain how TCP/IP works in simple language',
      'Give me a beginner quiz on cybersecurity fundamentals'
    ],
    color: '#34d399'
  },
  {
    id: 'recon',
    code: 'AGENT 02',
    name: 'RECON AI',
    shortName: 'Recon',
    tagline: 'Map the attack surface — only where you are authorized.',
    description:
      'Teaches information gathering the professional way: scope first, permission first. Learn DNS, addressing, network discovery, and how to read Nmap results from your own lab.',
    capabilities: [
      'Information gathering methodology',
      'DNS, IP addresses and network discovery',
      'Nmap and other reconnaissance tools',
      'Reading scan results without guessing',
      'Authorized, lab-based recon only'
    ],
    quickPrompts: [
      'How do I plan an authorized Nmap scan in my lab?',
      'Explain DNS records with a safe example',
      'Help me read this Nmap output from my own VM'
    ],
    color: '#a3e635'
  },
  {
    id: 'vuln-analyst',
    code: 'AGENT 03',
    name: 'VULNERABILITY ANALYST AI',
    shortName: 'Vuln Analyst',
    tagline: 'Turn findings into clear, fixable risk.',
    description:
      'Explains common vulnerabilities and the OWASP Top 10, interprets authorized lab results, teaches CVE and CVSS, and helps you write reports that developers can act on.',
    capabilities: [
      'Common vulnerabilities and OWASP Top 10',
      'Analysis of authorized lab results',
      'CVE and CVSS explanations',
      'Prioritized remediation advice',
      'Vulnerability report drafting'
    ],
    quickPrompts: [
      'Explain the OWASP Top 10 with examples',
      'How do I calculate and explain a CVSS score?',
      'Help me write a remediation section for a lab finding'
    ],
    color: '#fbbf24'
  },
  {
    id: 'code-security',
    code: 'AGENT 04',
    name: 'CODE SECURITY AI',
    shortName: 'Code Security',
    tagline: 'Read code like an attacker, fix it like a defender.',
    description:
      'Reviews uploaded source code and logs for risky patterns, explains insecure configurations, and suggests safer code. It documents malware indicators at a safe distance and never executes uploaded files.',
    capabilities: [
      'Static review of uploaded source code',
      'Suspicious pattern and vulnerability detection',
      'Insecure configuration review',
      'Secure coding improvements',
      'Malware indicators without execution'
    ],
    quickPrompts: [
      'Review this Python script for security issues',
      'Explain SQL injection and how to fix it',
      'What indicators should I document during static malware analysis?'
    ],
    color: '#22d3ee'
  },
  {
    id: 'blue-team',
    code: 'AGENT 05',
    name: 'BLUE TEAM AI',
    shortName: 'Blue Team',
    tagline: 'Detect, contain, recover, improve.',
    description:
      'Your defensive operations coach. Learn SOC workflows, SIEM thinking, log triage, phishing indicators, and incident response steps that hold up under pressure.',
    capabilities: [
      'Defensive security and SOC operations',
      'Security log analysis',
      'SIEM concepts and detection ideas',
      'Phishing indicator review',
      'Incident response guidance'
    ],
    quickPrompts: [
      'Explain how a SOC investigates a failed-login alert',
      'What phishing indicators should I check in an email?',
      'Walk me through the first hour of an incident response'
    ],
    color: '#60a5fa'
  },
  {
    id: 'doubt-solver',
    code: 'AGENT 06',
    name: 'DOUBT SOLVER AI',
    shortName: 'Doubt Solver',
    tagline: 'Stuck on an error? Let us untangle it.',
    description:
      'Answers day-to-day learning questions, explains Kali Linux and Parrot OS errors, and helps debug Python and Bash scripts with clear examples and context-aware follow-ups.',
    capabilities: [
      'Any cybersecurity learning question',
      'Kali Linux and Parrot OS error explanations',
      'Python and Bash debugging help',
      'Terminal command explanations',
      'Beginner-friendly examples'
    ],
    quickPrompts: [
      'Why does my Bash script say permission denied?',
      'Explain this Kali Linux error in simple words',
      'Help me debug this Python traceback'
    ],
    color: '#c084fc'
  },
  {
    id: 'lab-assistant',
    code: 'AGENT 07',
    name: 'LAB ASSISTANT AI',
    shortName: 'Lab Assistant',
    tagline: 'Build a safe range. Practice with confidence.',
    description:
      'Guides your hands-on practice in VirtualBox, VMware, Kali Linux, Parrot OS, TryHackMe, Hack The Box and DVWA. It diagnoses common lab errors and keeps your work inside authorized systems.',
    capabilities: [
      'Authorized lab walkthroughs',
      'VirtualBox and VMware setup',
      'Kali Linux and Parrot OS help',
      'Guided exercises and lab error fixes',
      'TryHackMe, Hack The Box and DVWA support'
    ],
    quickPrompts: [
      'Set up my first VirtualBox lab safely',
      'How do I start a TryHackMe room step by step?',
      'My VPN will not connect to Hack The Box — help me debug'
    ],
    color: '#2dd4bf'
  }
];

export const AGENT_IDS = AGENTS.map((a) => a.id);

export function isAgentId(value: unknown): value is AgentId {
  return typeof value === 'string' && (AGENT_IDS as string[]).includes(value);
}

export function isAgentSelection(value: unknown): value is AgentSelection {
  return value === 'auto' || isAgentId(value);
}

export function getAgent(id: AgentId): Agent {
  return AGENTS.find((a) => a.id === id) ?? AGENTS[0];
}

export function sanitizeAgentSelection(value: unknown): AgentSelection {
  return isAgentSelection(value) ? value : 'auto';
}
