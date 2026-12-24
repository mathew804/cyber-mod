export interface Lab {
  id: string;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  minutes: number;
  tools: string[];
  objective: string;
  scope: string;
  steps: { id: string; title: string; detail: string }[];
  deliverable: string;
}

export const LABS: Lab[] = [
  {
    id: 'home-lab-setup',
    title: 'Build Your First Isolated Cyber Lab',
    description: 'Create a safe VirtualBox range with Kali Linux and one intentionally vulnerable target on a host-only network.',
    difficulty: 'Beginner',
    minutes: 60,
    tools: ['VirtualBox', 'Kali Linux', 'DVWA'],
    objective: 'Run Kali and DVWA so they can reach each other privately, while your home network cannot reach the target.',
    scope: 'Your own computer only. Use host-only or NAT networking for the target. Do not bridge a vulnerable VM to your LAN.',
    steps: [
      { id: 'import-kali', title: 'Import the Kali VM', detail: 'Download the official Kali VirtualBox image, import it, and give it 4 GB RAM and 2 CPUs.' },
      { id: 'add-adapter', title: 'Set two network adapters', detail: 'Adapter 1: NAT (for updates). Adapter 2: Host-only (for your private lab range).' },
      { id: 'start-dvwa', title: 'Start a DVWA target', detail: 'Use a DVWA VM or a Docker container bound only to the host-only interface or 127.0.0.1 with port forwarding from the lab range.' },
      { id: 'snapshot', title: 'Take a clean snapshot', detail: 'Name it “clean-base”. You will restore this snapshot after each experiment.' },
      { id: 'verify', title: 'Verify isolation', detail: 'From Kali, ping the target and load DVWA in a browser. From your host or phone, confirm the target is not reachable.' }
    ],
    deliverable: 'A short note with: VM names, network modes, lab IP addresses, and proof that the target is isolated.',
    }
  ,
  {
    id: 'nmap-local-lab',
    title: 'Nmap Discovery in Your Lab',
    description: 'Find your lab host, identify open ports and services, and write a clear explanation of each result.',
    difficulty: 'Beginner',
    minutes: 45,
    tools: ['Nmap', 'Kali Linux'],
    objective: 'Produce a small inventory of your own target VM using a limited scan and version detection.',
    scope: 'Only the IP of your own target VM on the host-only network.',
    steps: [
      { id: 'find-ip', title: 'Find the target IP', detail: 'Run `ip addr` in the target VM or use `nmap -sn 192.168.56.0/24` from Kali to locate it.' },
      { id: 'scan', title: 'Run a limited scan', detail: 'Run `nmap -sV -Pn -p 1-1000 <lab-ip> -oN lab-scan.txt`. Do not use aggressive timing.' },
      { id: 'analyse', title: 'Explain each open port', detail: 'For each open port, write the service, version if shown, and one safe way to learn more about it.' },
      { id: 'filtered', title: 'Look for filtered ports', detail: 'Find one filtered port and explain what “filtered” means compared with “closed”.' }
    ],
    deliverable: 'A table of open ports and services, plus one paragraph on scope and authorization.',
  },
  {
    id: 'dvwa-web-audit',
    title: 'DVWA Web Audit with Burp Suite',
    description: 'Intercept requests, confirm two classic web weaknesses in an intentionally vulnerable lab app, and write a fix for each.',
    difficulty: 'Intermediate',
    minutes: 60,
    tools: ['Burp Suite', 'DVWA', 'Browser with proxy profile'],
    objective: 'Find and validate two OWASP-class weaknesses in your own DVWA instance and write developer-ready remediation.',
    scope: 'Your own DVWA VM only, at Low security. Do not test any other site.',
    steps: [
      { id: 'proxy', title: 'Configure the lab browser proxy', detail: 'Point a dedicated browser profile at 127.0.0.1:8080 (Burp). Do not use your main daily browser profile.' },
      { id: 'login', title: 'Capture the login request', detail: 'With Intercept on, log in to DVWA and inspect the request line, headers and body. Note any CSRF token.' },
      { id: 'xss', title: 'Confirm reflected XSS', detail: 'On the XSS (Reflected) page, submit a harmless marker like `<b>labtest</b>` and observe how it is rendered.' },
      { id: 'sqli', title: 'Confirm SQL injection', detail: 'On the SQL Injection page, try a simple quote and observe the error or result change. Keep it non-destructive.' },
      { id: 'report', title: 'Write two findings', detail: 'For each issue, write title, evidence, impact, remediation and a re-test step.' }
    ],
    deliverable: 'Two short findings with request/response evidence and code-level fixes.',
  },
  {
    id: 'wireshark-traffic-detective',
    title: 'Wireshark Traffic Detective',
    description: 'Capture your own lab traffic, read a DNS lookup and a TCP handshake, and explain what encryption hides.',
    difficulty: 'Intermediate',
    minutes: 50,
    tools: ['Wireshark', 'tcpdump', 'Kali Linux'],
    objective: 'Use capture and display filters correctly and reconstruct a simple network story from packets.',
    scope: 'Your own lab VM and its traffic to the internet for DNS/HTTP examples. Do not capture other users’ traffic.',
    steps: [
      { id: 'capture', title: 'Capture DNS and TCP', detail: 'Run `sudo tcpdump -i eth0 -nn -s0 -w ~/lab.pcap` while you run `dig example.com` and open an HTTP page served by your lab.' },
      { id: 'dns', title: 'Read the DNS exchange', detail: 'Apply the display filter `dns`. Note query ID, queried name, response IP and timing.' },
      { id: 'tcp', title: 'Find the TCP handshake', detail: 'Apply `tcp.flags.syn == 1 && tcp.flags.ack == 0` for the client SYN, then follow the stream.' },
      { id: 'limits', title: 'Explain what you cannot see', detail: 'Open an HTTPS connection. Write two sentences on what TLS hides and what metadata remains visible.' }
    ],
    deliverable: 'A timeline of one DNS lookup and one TCP connection, with the filters you used.',
  },
  {
    id: 'phishing-triage-desk',
    title: 'Phishing Triage Desk',
    description: 'Work as a Tier-1 SOC analyst: analyse three training emails, separate facts from judgement, and write a response.',
    difficulty: 'Intermediate',
    minutes: 40,
    tools: ['CYBER MOD Automation Center', 'Blue Team AI (optional live mode)'],
    objective: 'Classify three emails correctly, document the indicators, and state one safe verification step for each.',
    scope: 'Use the samples in the Automation Center or training emails provided by your organization. Never click live links.',
    steps: [
      { id: 'sample-one', title: 'Analyse the benign sample', detail: 'Run the benign sample through Phishing Email analysis and list why it is low risk.' },
      { id: 'sample-two', title: 'Analyse the suspicious sample', detail: 'Run the suspicious sample. Record sender, Reply-To mismatch, urgent language and link mismatches.' },
      { id: 'sample-three', title: 'Analyse the credential-phish sample', detail: 'Run the credential-phish sample. Identify the strongest technical signal and the safest verification step.' },
      { id: 'decision', title: 'Write your triage notes', detail: 'Use three short sections per email: Facts, Assessment, Next action. Then add one detection idea for your SOC.' }
    ],
    deliverable: 'Three triage notes, each with facts, verdict, next safe action and one detection idea.',
  },
  {
    id: 'incident-response-tabletop',
    title: 'Ransomware Tabletop Exercise',
    description: 'Walk through the first hour of a suspected ransomware incident, with no real systems involved.',
    difficulty: 'Advanced',
    minutes: 45,
    tools: ['Incident Response workflow', 'NIST SP 800-61 phases'],
    objective: 'Produce a clear first-hour action plan that protects people, contains spread, preserves evidence and escalates correctly.',
    scope: 'Tabletop only. Use the sample scenario in the Automation Center or a fictional company.',
    steps: [
      { id: 'scenario', title: 'Read the scenario', detail: 'Use the Automation Center’s Incident Response sample: a finance laptop shows a ransom note and a shared drive is slow.' },
      { id: 'first-hour', title: 'Write the first five actions', detail: 'Assign an owner and a time target to each action. Start with safety, isolation and evidence preservation.' },
      { id: 'decisions', title: 'List three hard decisions', detail: 'For example: isolate vs shut down, restore vs rebuild, when to notify leadership and regulators.' },
      { id: 'review', title: 'Add the lessons-learned step', detail: 'After recovery, name two detection or backup improvements and one tabletop follow-up.' }
    ],
    deliverable: 'A one-page first-hour playbook with owners, evidence steps and escalation paths.',
  }
];

export interface CapstoneProject {
  id: string;
  title: string;
  description: string;
  level: string;
  skills: string[];
  deliverable: string;
}

export const PROJECTS: CapstoneProject[] = [
  {
    id: 'home-soc-dashboard',
    title: 'Home SOC Mini Dashboard',
    description: 'Collect logs from two lab VMs, run them through the Security Log workflow, and build a simple weekly report template for alerts and false positives.',
    level: 'Intermediate',
    skills: ['Log analysis', 'Detection rules', 'Reporting'],
    deliverable: 'A sample report with two detections, precision/recall notes and tuning ideas.'
  },
  {
    id: 'vulnerability-report',
    title: 'Lab Vulnerability Report',
    description: 'Assess one intentionally vulnerable VM, validate three findings and write a professional report with CVSS vectors, evidence and remediation.',
    level: 'Intermediate',
    skills: ['Vulnerability assessment', 'CVSS', 'Technical writing'],
    deliverable: 'A 3–5 page report plus a re-test checklist.'
  },
  {
    id: 'phishing-defence-kit',
    title: 'Phishing Defence Kit',
    description: 'Create a training handout and a triage checklist that explains five phishing indicators and a safe reporting process.',
    level: 'Beginner',
    skills: ['Phishing triage', 'Security awareness', 'Communication'],
    deliverable: 'A one-page user handout and a Tier-1 triage checklist.'
  },
  {
    id: 'guarded-ai-triage',
    title: 'Guarded AI Triage Design',
    description: 'Design a defensive automation workflow where an LLM summarises alerts but cannot act without policy checks and human approval.',
    level: 'Advanced',
    skills: ['AI security', 'SOAR', 'Threat modelling'],
    deliverable: 'A data-flow diagram, action allowlist, approval rules and audit log fields.'
  }
];

export function getLab(id: string): Lab | undefined {
  return LABS.find((lab) => lab.id === id);
}
