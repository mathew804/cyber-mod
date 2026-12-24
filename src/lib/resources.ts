export interface LearningResource {
  title: string;
  provider: string;
  url: string;
  description: string;
  tag: string;
}

export const LEARNING_RESOURCES: LearningResource[] = [
  {
    title: 'OWASP Top 10',
    provider: 'OWASP Foundation',
    url: 'https://owasp.org/www-project-top-ten/',
    description: 'The official awareness list of the ten most critical web application security risks.',
    tag: 'Web security'
  },
  {
    title: 'Web Security Academy',
    provider: 'PortSwigger',
    url: 'https://portswigger.net/web-security',
    description: 'Free, hands-on labs on SQL injection, XSS, access control and more.',
    tag: 'Practice labs'
  },
  {
    title: 'TryHackMe',
    provider: 'TryHackMe',
    url: 'https://tryhackme.com/',
    description: 'Guided, browser-based rooms for beginners and intermediate learners.',
    tag: 'Learning paths'
  },
  {
    title: 'Hack The Box Academy',
    provider: 'Hack The Box',
    url: 'https://academy.hackthebox.com/',
    description: 'Structured modules and authorized labs that build practical offensive and defensive skills.',
    tag: 'Learning paths'
  },
  {
    title: 'MITRE ATT&CK',
    provider: 'MITRE',
    url: 'https://attack.mitre.org/',
    description: 'A knowledge base of real-world adversary tactics and techniques for detection mapping.',
    tag: 'Blue team'
  },
  {
    title: 'NVD — National Vulnerability Database',
    provider: 'NIST',
    url: 'https://nvd.nist.gov/',
    description: 'Official CVE records, CVSS scores and vulnerability references.',
    tag: 'Vulnerability data'
  },
  {
    title: 'CISA Cybersecurity Advisories',
    provider: 'CISA',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
    description: 'Authoritative alerts, known exploited vulnerabilities and practical hardening guidance.',
    tag: 'Advisories'
  },
  {
    title: 'Kali Linux Documentation',
    provider: 'Offensive Security',
    url: 'https://www.kali.org/docs/',
    description: 'Official guides for installing and using Kali Linux in a lab.',
    tag: 'Tools & labs'
  }
];
