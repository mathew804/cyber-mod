import type { Level } from './types';

export const BEGINNER_LEVEL: Level = {
  id: 1,
  label: 'Level 1',
  name: 'Beginner',
  description: 'Build the foundation: how computers talk, how operating systems work, and how to stay legal and safe.',
  lessons: [
    {
      slug: 'computer-networking',
      level: 1,
      title: 'Computer Networking',
      summary: 'IP addresses, ports, DNS, TCP and UDP — the map behind every network connection.',
      minutes: 25,
      objectives: [
        'Explain how IP addresses, ports and protocols fit together',
        'Describe the TCP handshake and when UDP is used',
        'Use basic commands to inspect your own network'
      ],
      explanation: [
        'A network connects hosts. Each host needs an IP address, and each service on that host listens on a port. For example, a web server might be 192.168.56.10 on port 443. DNS maps human names such as example.com to IP addresses, so you do not need to remember numbers.',
        'TCP is connection-oriented: both sides complete a three-way handshake (SYN, SYN-ACK, ACK) before data flows. TCP also retransmits lost data, which is why web, SSH and email use it. UDP is connectionless and has less overhead, so DNS, voice and many games use it. Knowing which protocol and port a service uses helps you read scans, logs and packet captures.'
      ],
      example: {
        title: 'Inspect your own network',
        description: 'Run these on your own computer or lab VM. They are read-only and safe.',
        language: 'bash',
        code: `ip addr show            # list your interfaces and IP addresses\nip route                # show your default gateway\nss -tulpn               # list listening TCP/UDP ports\ndig example.com A       # resolve a domain name to IPv4 addresses`
      },
      commands: [
        { command: 'ip addr show', description: 'Shows interfaces, MAC addresses and IP addresses.' },
        { command: 'ip route', description: 'Shows the routing table and the default gateway.' },
        { command: 'ss -tulpn', description: 'Lists listening sockets with protocol and process.' },
        { command: 'dig example.com A', description: 'Asks a DNS resolver for the A records of a domain.' }
      ],
      lab: {
        title: 'Map your own device',
        steps: [
          'Run `ip addr` and `ip route`. Write down your loopback address, private IP and default gateway.',
          'Run `ss -tulpn`. Pick three listening ports and name the likely service for each.',
          'Run `dig example.com A` and find the IP address in the ANSWER SECTION.'
        ],
        safety: 'Only inspect your own device or lab VMs. Do not probe networks you do not own or have permission to test.'
      },
      mistakes: [
        'Confusing an IP address with a port: the IP finds the host, the port finds the service.',
        'Thinking UDP is “broken TCP”. UDP is a deliberate trade-off between reliability and speed.',
        'Memorising OSI layers without connecting them to real tools like ssh, dig and Wireshark.'
      ],
      quiz: [
        { question: 'Which protocol uses a three-way handshake to start a connection?', options: ['UDP', 'TCP', 'ICMP', 'ARP'], answer: 1, explanation: 'TCP uses SYN, SYN-ACK, ACK. UDP sends datagrams without a handshake.' },
        { question: 'What is the main job of DNS?', options: ['Encrypt network traffic', 'Map domain names to IP addresses', 'Assign MAC addresses', 'Block malicious packets'], answer: 1, explanation: 'DNS resolves names such as example.com to addresses such as 93.184.215.14.' },
        { question: 'Which port does HTTPS use by default?', options: ['21', '22', '80', '443'], answer: 3, explanation: 'HTTPS uses TCP port 443. Port 80 is HTTP, 22 is SSH and 21 is FTP.' }
      ]
    },
    {
      slug: 'linux-fundamentals',
      level: 1,
      title: 'Linux Fundamentals',
      summary: 'The filesystem, users, permissions, packages and services you meet in every security lab.',
      minutes: 30,
      objectives: [
        'Navigate the Linux filesystem and read file permissions',
        'Use users, groups and sudo with least privilege',
        'Install tools and inspect services safely'
      ],
      explanation: [
        'Linux puts everything in one tree that starts at `/`. System configuration lives in `/etc`, logs in `/var/log`, user home folders in `/home`, and temporary files in `/tmp`. Your prompt usually shows your user, host and current folder. The `~` symbol is a shortcut for your home folder.',
        'Permissions have three groups — user, group and others — and three actions — read (4), write (2) and execute (1). So `640` means the owner can read and write, the group can read, and others get nothing. `sudo` runs one command with elevated rights. Use it for specific tasks, never as a habit. Kali Linux and Parrot OS are Linux distributions with security tools preinstalled, but the basics are the same as any other distribution.'
      ],
      example: {
        title: 'A safe permissions sandbox',
        description: 'Create a folder in your home directory, make a file private, and inspect a service.',
        language: 'bash',
        code: `mkdir -p ~/cybermod-lab && cd ~/cybermod-lab\necho "my lab notes" > notes.txt\nls -l notes.txt        # default is often -rw-r--r-- (644)\nchmod 600 notes.txt    # now only you can read or write it\nls -l notes.txt\nsystemctl list-units --type=service --state=running`
      },
      commands: [
        { command: 'pwd', description: 'Prints the current working directory.' },
        { command: 'ls -la', description: 'Lists all files, including hidden ones, with permissions and owners.' },
        { command: 'chmod 600 file', description: 'Sets read/write for the owner only.' },
        { command: 'sudo apt update', description: 'Refreshes the package index on Debian-based systems such as Kali.' }
      ],
      lab: {
        title: 'Private notes file',
        steps: [
          'Create `~/cybermod-lab` and a file called `notes.txt` inside it.',
          'Record the permission string from `ls -l`. Change it with `chmod 600` and compare.',
          'Try appending a line as your normal user, then read the file with `cat`.'
        ],
        safety: 'Work only in your home directory or lab VM. Do not change permissions on system files.'
      },
      mistakes: [
        'Running every command with `sudo`, which hides permission errors and increases the damage of mistakes.',
        'Using `chmod 777` as a quick fix. It makes a file world-writable and is almost never correct.',
        'Deleting files without checking the path; `rm -rf` does not use the trash.'
      ],
      quiz: [
        { question: 'Where do system-wide configuration files usually live on Linux?', options: ['/home', '/etc', '/tmp', '/var/log'], answer: 1, explanation: '/etc holds configuration. /home holds user folders, /tmp holds temporary files, and /var/log holds logs.' },
        { question: 'What does permission mode 640 allow?', options: ['Everyone can read, write and execute', 'Owner reads and writes; group reads; others have no access', 'Owner reads only; everyone else writes', 'Owner executes; group reads and writes'], answer: 1, explanation: '6 = read + write for the owner, 4 = read for the group, 0 = no access for others.' },
        { question: 'Which command shows your user name and group memberships?', options: ['whoami', 'id', 'pwd', 'uname -a'], answer: 1, explanation: '`id` prints your UID, GID and groups. `whoami` only prints the user name.' }
      ]
    },
    {
      slug: 'windows-fundamentals',
      level: 1,
      title: 'Windows Fundamentals',
      summary: 'Accounts, UAC, services, PowerShell, Event Viewer and the registry — what defenders look at first.',
      minutes: 25,
      objectives: [
        'Describe Windows users, groups and UAC',
        'Use PowerShell to inspect accounts, ports and events',
        'Find basic security events in Event Viewer'
      ],
      explanation: [
        'Windows separates standard users from administrators. User Account Control (UAC) asks for approval before a process gets administrator rights, which limits accidental and malicious changes. The NTFS file system adds permissions on top of share permissions, so effective access is the most restrictive result of both.',
        'Defenders rely on built-in telemetry. Event Viewer stores logs such as Security, System and PowerShell. Two event IDs worth knowing are 4625 (failed logon) and 4624 (successful logon). Services run in the background, often as SYSTEM, so a new or changed service is an important investigation lead. The registry is a configuration database; treat unknown autorun entries with suspicion.'
      ],
      example: {
        title: 'Read-only PowerShell checks on your own PC',
        description: 'Open PowerShell as your normal user. Some event log access may need an elevated prompt.',
        language: 'powershell',
        code: `Get-LocalUser | Select-Object Name, Enabled, LastLogon\nGet-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess\nGet-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 5 |\n  Select-Object TimeCreated, Id, Message`
      },
      commands: [
        { command: 'Get-LocalUser', description: 'Lists local accounts and whether each is enabled.' },
        { command: 'Get-NetTCPConnection -State Listen', description: 'Shows listening TCP ports and the owning process ID.' },
        { command: 'Get-WinEvent -FilterHashtable @{LogName="Security"; Id=4625} -MaxEvents 5', description: 'Shows the five most recent failed logon events.' }
      ],
      lab: {
        title: 'Your Windows baseline',
        steps: [
          'List local users. Note any account you did not expect.',
          'List listening TCP ports. Pick two and find the process name with `Get-Process -Id <pid>`.',
          'Open Event Viewer → Windows Logs → Security and filter for event ID 4625. If none exist, try 4624.'
        ],
        safety: 'Inspect only your own computer. Do not disable UAC, Defender or auditing to “see what happens”.'
      },
      mistakes: [
        'Using an administrator account for daily work instead of a standard account.',
        'Disabling security features to make a lab tool work, then forgetting to re-enable them.',
        'Ignoring Event Viewer because it looks noisy. Filtering by event ID makes it manageable.'
      ],
      quiz: [
        { question: 'Which Windows Security event ID means a failed logon?', options: ['4624', '4625', '4688', '7045'], answer: 1, explanation: '4625 is failed logon, 4624 is successful logon, 4688 is process creation and 7045 is a new service.' },
        { question: 'What is the main purpose of User Account Control (UAC)?', options: ['Encrypt the hard drive', 'Ask for approval before elevation to administrator rights', 'Block all network traffic', 'Back up the registry automatically'], answer: 1, explanation: 'UAC prompts before a process runs with administrator privileges.' },
        { question: 'Which PowerShell command lists listening TCP connections?', options: ['Get-Process', 'Get-LocalUser', 'Get-NetTCPConnection -State Listen', 'Get-EventLog -List'], answer: 2, explanation: 'Get-NetTCPConnection with -State Listen shows listening TCP sockets.' }
      ]
    },
    {
      slug: 'command-line-basics',
      level: 1,
      title: 'Command Line Basics',
      summary: 'Navigation, pipes, redirection, quoting and built-in help that make the terminal feel natural.',
      minutes: 25,
      objectives: [
        'Move around and edit files from the terminal',
        'Combine commands with pipes and redirection',
        'Use help, man pages and safe experimentation habits'
      ],
      explanation: [
        'The command line is a conversation: you type a program name, optional flags and arguments. Flags change behaviour (`-l` for long output, `-n` for line numbers). Most tools explain themselves through `--help` or `man`. Before running a command you found online, identify what each part does and whether it writes or deletes anything.',
        'Pipes connect programs. `command1 | command2` sends the standard output of the first into the input of the second. Redirection writes output to a file: `>` replaces the file and `>>` appends. Text processing tools — `grep`, `wc`, `sort`, `uniq`, `cut`, `head` — become powerful when combined with pipes, and they are the building blocks of log triage.'
      ],
      example: {
        title: 'Build a tiny log summary',
        description: 'Create a sample file, then count and sort repeated lines with pipes.',
        language: 'bash',
        code: `printf "alice login\\nbob login\\nalice logout\\nalice login\\n" > ~/practice.log\ncat ~/practice.log\ncut -d' ' -f1 ~/practice.log | sort | uniq -c | sort -nr\ngrep -n "login" ~/practice.log\nwc -l ~/practice.log`
      },
      commands: [
        { command: 'command --help', description: 'Quick usage summary for most programs.' },
        { command: 'man ls', description: 'Opens the manual page for ls. Press q to quit.' },
        { command: 'grep -n "text" file', description: 'Shows matching lines with line numbers.' },
        { command: 'history', description: 'Shows commands you ran in the current shell.' }
      ],
      lab: {
        title: 'Log summary with pipes',
        steps: [
          'Create `~/cybermod-lab/practice.log` with the four lines from the example.',
          'Count how many times each user appears using `cut`, `sort`, `uniq -c` and `sort -nr`.',
          'Save the summary to `summary.txt` with `>` and add a timestamp with `>> date` redirected into the file.'
        ],
        safety: 'Use redirection only on files you created. `>` overwrites a file without asking.'
      },
      mistakes: [
        'Running a copied command without understanding its flags, especially with sudo, rm, dd or chmod.',
        'Using `>` when you meant `>>`, which erases the old content.',
        'Forgetting quotes around values that contain spaces or shell characters.'
      ],
      quiz: [
        { question: 'What does the pipe symbol `|` do?', options: ['Runs two commands at the same time', 'Sends the output of one command to the input of the next', 'Saves output to a file', 'Repeats the last command'], answer: 1, explanation: 'A pipe connects stdout of the left command to stdin of the right command.' },
        { question: 'Which redirection appends to a file without erasing it?', options: ['>', '>>', '<', '2>'], answer: 1, explanation: '`>>` appends. `>` replaces the file contents.' },
        { question: 'Which command opens the manual page for grep?', options: ['grep --version', 'help grep', 'man grep', 'info --grep'], answer: 2, explanation: '`man grep` opens the manual. Press q to exit.' }
      ]
    },
    {
      slug: 'cybersecurity-fundamentals',
      level: 1,
      title: 'Cybersecurity Fundamentals',
      summary: 'The CIA triad, risk, defence in depth, and the ethics and authorization rules of security work.',
      minutes: 20,
      objectives: [
        'Explain confidentiality, integrity and availability with examples',
        'Describe risk as a mix of likelihood and impact',
        'Apply authorization and scope rules to every lab activity'
      ],
      explanation: [
        'Security protects three core properties: confidentiality (only the right people can read data), integrity (data and systems are accurate and unchanged) and availability (systems work when needed). A ransomware attack hits all three: it encrypts data, may alter it, and stops services. Every control you learn supports one or more of these goals.',
        'Risk is the chance and impact of a threat using a vulnerability. You reduce risk by removing vulnerabilities, limiting exposure, adding detection and planning response. Defence in depth means layered controls, so one failure is not a total breach. Ethical security work also needs authorization: written scope, a named contact, agreed testing windows, and a promise to protect client data.'
      ],
      example: {
        title: 'A simple risk statement',
        description: 'A useful finding explains cause, impact and priority — not just a tool output.',
        language: 'text',
        code: `Asset:     Public lab login page (owned by our training team)\nWeakness:  No rate limit on password attempts\nThreat:    Automated password guessing\nImpact:    Medium — lab accounts only, no real customer data\nLikelihood: Medium — the page is reachable from the internet\nRisk:      Medium → add rate limiting, MFA for instructors, and alerting\n\nTest scope: only 10.10.10.10 (lab), weekdays 09:00–17:00\nOut of scope: anything outside 10.10.10.0/24`
      },
      lab: {
        title: 'Write a scope card',
        steps: [
          'Pick an imaginary client: a small training company with a public website and a lab network.',
          'Write a one-page scope card: assets in scope, dates, allowed test types, emergency contact and data-handling rules.',
          'Add three items that are explicitly out of scope, such as the CEO’s laptop or a third-party payment provider.'
        ],
        safety: 'This is a paper exercise. Authorization must always come from the system owner before any real testing.'
      },
      mistakes: [
        'Thinking “hacking” and “security testing” are the same. Testing without permission is a crime in many places and always unethical.',
        'Believing a tool makes you an expert. Tools find signals; people confirm, explain and fix risk.',
        'Treating security as only an IT problem. Secure design, user behaviour and management decisions matter too.'
      ],
      quiz: [
        { question: 'Which trio makes up the CIA triad?', options: ['Confidentiality, Integrity, Availability', 'Control, Inspection, Auditing', 'Cryptography, Identity, Access', 'Compliance, Isolation, Authentication'], answer: 0, explanation: 'The CIA triad is Confidentiality, Integrity and Availability.' },
        { question: 'What do you need before testing any system?', options: ['A fast internet connection', 'Written authorization and a defined scope', 'The newest exploit tool', 'A public IP address'], answer: 1, explanation: 'Authorization and scope are required. Without them, testing is unauthorized access.' },
        { question: 'What does “defence in depth” mean?', options: ['Using only one strong firewall', 'Layered controls so one failure does not cause a full breach', 'Hiding the server IP address', 'Replacing all passwords with longer passwords'], answer: 1, explanation: 'Defence in depth layers people, process and technology controls.' }
      ]
    }
  ]
};

export const INTERMEDIATE_LEVEL: Level = {
  id: 2,
  label: 'Level 2',
  name: 'Intermediate',
  description: 'Learn to gather information, scan safely, test web apps in a lab, and automate with Python.',
  lessons: [
    {
      slug: 'information-gathering',
      level: 2,
      title: 'Information Gathering',
      summary: 'Passive and active reconnaissance, DNS records, OSINT sources and scope discipline.',
      minutes: 30,
      objectives: [
        'Separate passive from active reconnaissance',
        'Query DNS records and interpret common record types',
        'Collect OSINT from public sources within an agreed scope'
      ],
      explanation: [
        'Reconnaissance reduces uncertainty about a target. Passive methods use information that already exists publicly — DNS records, certificate transparency logs, WHOIS, job posts, documentation — and touch the target little or not at all. Active methods send traffic directly to systems, such as pinging or scanning, and always need explicit authorization.',
        'DNS is a rich, mostly public data source. An A record maps a name to IPv4; AAAA maps to IPv6; MX lists mail servers; TXT often holds SPF and verification values; CNAME points one name to another. Subdomains found through certificate transparency (crt.sh) widen the picture without sending packets to the target. Record every source and time: a finding you cannot trace is hard to defend in a report.'
      ],
      example: {
        title: 'Passive DNS and OSINT for a domain you are allowed to assess',
        description: 'Using example.com keeps the exercise on a documented, non-sensitive domain.',
        language: 'bash',
        code: `dig +short example.com A\ndig +short example.com AAAA\ndig +short example.com MX\ndig +short example.com TXT\n\n# Passive subdomain discovery via certificate transparency\ntheHarvester -d example.com -b crtsh -l 50`
      },
      commands: [
        { command: 'dig +short example.com A', description: 'Returns only the IPv4 answer records.' },
        { command: 'dig +short example.com MX', description: 'Lists mail exchanger records.' },
        { command: 'dig +short example.com TXT', description: 'Shows TXT records, often including SPF or verification tokens.' },
        { command: 'theHarvester -d example.com -b crtsh -l 50', description: 'Collects names from the crt.sh certificate transparency source.' }
      ],
      lab: {
        title: 'Domain information card',
        steps: [
          'For `example.com` (or a domain you own), collect A, AAAA, MX and TXT records with `dig`.',
          'Run theHarvester against `example.com` with the crtsh source and list any subdomains found.',
          'Write a short card: domain, records, sources, timestamps, and what you still do not know.'
        ],
        safety: 'Use `example.com` or a domain you own. Passive collection still needs a lawful purpose; do not compile personal data about people.'
      },
      mistakes: [
        'Calling port scanning “OSINT”. Active scanning sends traffic and needs permission.',
        'Trusting every interesting TXT record as a secret. Most are public by design.',
        'Forgetting to note sources and timestamps, which makes findings hard to reproduce.'
      ],
      quiz: [
        { question: 'Which activity is passive reconnaissance?', options: ['Running Nmap against a server', 'Reading public DNS and certificate transparency records', 'Sending login attempts to a portal', 'Crawling a target’s admin panel'], answer: 1, explanation: 'Passive recon uses already-public data and sends no probing traffic to the target.' },
        { question: 'Which DNS record maps a domain name to an IPv4 address?', options: ['MX', 'TXT', 'A', 'AAAA'], answer: 2, explanation: 'A maps a name to IPv4. AAAA maps to IPv6, MX is mail and TXT holds text values.' },
        { question: 'What does crt.sh help you find?', options: ['Password hashes', 'Certificates logged in certificate transparency, often revealing subdomains', 'Open ports on a host', 'Default router passwords'], answer: 1, explanation: 'Certificate transparency logs list issued certificates, which can reveal hostnames.' }
      ]
    },
    {
      slug: 'network-scanning',
      level: 2,
      title: 'Network Scanning',
      summary: 'Host discovery, TCP and UDP scans, service detection and reading Nmap output correctly.',
      minutes: 35,
      objectives: [
        'Choose the right Nmap scan for a lab question',
        'Explain what open, closed and filtered ports mean',
        'Document scan scope and results professionally'
      ],
      explanation: [
        'A port scan asks which services are listening on a host. A TCP connect scan (`-sT`) completes the full three-way handshake and works without special privileges. A SYN scan (`-sS`, the default for privileged users) stops before the final ACK and is often called a half-open scan. UDP scans (`-sU`) are slow because UDP has no handshake, so many services simply do not reply.',
        'Host discovery (`-sn`) finds live hosts without scanning ports. Service version detection (`-sV`) sends extra probes to identify the software and version. Results need interpretation: “open” means something accepted the connection; “closed” means the host replied that nothing is listening; “filtered” usually means a firewall or filter dropped the probe, so you cannot tell. Always set a scope and timing you can justify.'
      ],
      example: {
        title: 'A small, polite scan of one lab VM',
        description: 'Replace 192.168.56.10 with your own lab target. Check it is your VM before running.',
        language: 'bash',
        code: `# 1. Confirm the host is up on your lab network\nnmap -sn 192.168.56.10\n\n# 2. Scan a limited port range with version detection\nnmap -sV -Pn -p 1-1000 192.168.56.10\n\n# 3. Save the output for your report\nnmap -sV -Pn -p 1-1000 192.168.56.10 -oN lab-scan.txt\n\n# 4. Service scripts on the open ports only (still your lab)\nnmap -sV --script=banner 192.168.56.10 -p 22,80`
      },
      commands: [
        { command: 'nmap -sn 192.168.56.0/24', description: 'Host discovery only; does not scan ports.' },
        { command: 'nmap -sT -p 22,80,443 <lab-ip>', description: 'TCP connect scan against chosen ports.' },
        { command: 'nmap -sV -p 1-1000 <lab-ip>', description: 'Adds service and version detection.' },
        { command: 'nmap -oN scan.txt <lab-ip>', description: 'Saves normal-format output to a file.' }
      ],
      lab: {
        title: 'Scan your own VM and explain it',
        steps: [
          'Start a DVWA or Metasploitable VM on a host-only network and find its IP.',
          'Run `nmap -sV -Pn -p 1-1000 <lab-ip> -oN lab-scan.txt`.',
          'For each open port, write one sentence: service, version if shown, and how you would check it safely.'
        ],
        safety: 'Only scan your own lab VM or a target you have written permission to test. Never scan public IPs, your school network, or your ISP.'
      },
      mistakes: [
        'Scanning a public website or someone else’s server “just to test”. That is unauthorized.',
        'Using `-T5` and wide port ranges on networks you do not control, which can disrupt services.',
        'Reading “filtered” as “closed”. Filtered means no useful reply, often because of a firewall.'
      ],
      quiz: [
        { question: 'What is a SYN scan often called?', options: ['Full connect scan', 'Half-open scan', 'UDP scan', 'Ping sweep'], answer: 1, explanation: 'A SYN scan completes only the first part of the handshake, so it is called half-open.' },
        { question: 'Which Nmap option enables service version detection?', options: ['-sn', '-sV', '-Pn', '-oN'], answer: 1, explanation: '-sV probes open ports for service and version information.' },
        { question: 'What does a “filtered” port usually mean?', options: ['A service is definitely running', 'The host is offline', 'A firewall or filter dropped the probe, so the state is unknown', 'The port is closed and the host replied'], answer: 2, explanation: 'Filtered means Nmap got no response that proves open or closed, commonly because of filtering.' }
      ]
    },
    {
      slug: 'web-security',
      level: 2,
      title: 'Web Security',
      summary: 'HTTP requests, cookies, sessions, same-origin rules and how to inspect traffic in a lab proxy.',
      minutes: 35,
      objectives: [
        'Trace an HTTP request and response',
        'Explain cookies, sessions and the same-origin policy',
        'Use a proxy such as Burp Suite against your own lab app'
      ],
      explanation: [
        'A web application is a conversation over HTTP. The browser sends a request (method, path, headers, optional body); the server sends a response (status code, headers, body). Cookies let a stateless protocol carry a session. The `HttpOnly` flag hides a cookie from JavaScript, `Secure` sends it only over HTTPS, and `SameSite` limits cross-site sending.',
        'Clients cannot be trusted. Validation and authorization must happen on the server for every request. The same-origin policy stops one site’s JavaScript from reading another site’s responses, which is why CORS exists as a controlled exception. Tools like Burp Suite act as an intercepting proxy: they sit between browser and server so you can view and change requests. That power is only for your own lab apps or authorized targets.'
      ],
      example: {
        title: 'Inspect a local lab login request',
        description: 'Start DVWA on your own VM or local Docker, then send a request with curl.',
        language: 'bash',
        code: `# Basic request: show status, headers and body\ncurl -i http://127.0.0.1:8080/login.php\n\n# Send a form-like request to YOUR lab app\ncurl -i -X POST http://127.0.0.1:8080/login.php \\\n  -d "username=admin&password=password&Login=Login"\n\n# Burp Suite proxy flow for a browser in your lab:\n#   browser proxy -> 127.0.0.1:8080 (Burp)\n#   Burp Proxy -> Intercept is on -> submit form -> inspect request`
      },
      commands: [
        { command: 'curl -i http://127.0.0.1:8080/', description: 'Shows response headers and body for a local lab URL.' },
        { command: 'curl -s -o /dev/null -w "%{http_code}" <url>', description: 'Prints only the HTTP status code.' },
        { command: 'python3 -m http.server 8000 --bind 127.0.0.1', description: 'Serves the current folder on localhost for testing your own files.' }
      ],
      lab: {
        title: 'Intercept a DVWA login',
        steps: [
          'Run DVWA in your own VM or container and configure Burp Suite as the browser proxy.',
          'Turn Intercept on, submit the login form, and read the request line, headers and body.',
          'Forward the request and inspect the response. Find the Set-Cookie header and note HttpOnly and SameSite.'
        ],
        safety: 'Use only a lab application you control. Do not intercept other people’s sessions or test third-party websites.'
      },
      mistakes: [
        'Thinking HTTPS makes an application secure. HTTPS protects the connection; the app can still have bugs.',
        'Relying on JavaScript validation. An attacker can bypass the browser and send any request directly.',
        'Testing a public website with a proxy “just to see”. That is unauthorized testing.'
      ],
      quiz: [
        { question: 'Which cookie flag helps reduce cross-site request forgery by limiting when the browser sends the cookie?', options: ['HttpOnly', 'Secure', 'SameSite', 'Path'], answer: 2, explanation: 'SameSite controls whether cookies are sent on cross-site requests. HttpOnly blocks JavaScript access.' },
        { question: 'What is Burp Suite commonly used for?', options: ['Cracking passwords', 'Intercepting and modifying HTTP(S) traffic between a browser and a target', 'Scanning Wi-Fi channels', 'Editing disk images'], answer: 1, explanation: 'Burp is an intercepting proxy for web traffic, used in authorized testing.' },
        { question: 'Where must input validation and authorization be enforced?', options: ['In the browser only', 'On the server for every request', 'In the CSS', 'In the DNS record'], answer: 1, explanation: 'The client is under the user’s control. The server must validate and authorize every request.' }
      ]
    },
    {
      slug: 'owasp-top-10',
      level: 2,
      title: 'OWASP Top 10',
      summary: 'The ten web risk categories, what each one looks like, and the controls that actually reduce it.',
      minutes: 35,
      objectives: [
        'Name the OWASP Top 10 (2021) categories',
        'Recognise injection, broken access control and misconfiguration in a lab',
        'Match each risk to a concrete defensive control'
      ],
      explanation: [
        'The OWASP Top 10 (2021) is: A01 Broken Access Control, A02 Cryptographic Failures, A03 Injection, A04 Insecure Design, A05 Security Misconfiguration, A06 Vulnerable and Outdated Components, A07 Identification and Authentication Failures, A08 Software and Data Integrity Failures, A09 Security Logging and Monitoring Failures, and A10 Server-Side Request Forgery (SSRF). It is an awareness list of risk categories, not a complete testing standard.',
        'Broken access control means a user can do or read something they should not, such as opening another user’s invoice by changing an ID. Injection happens when untrusted data becomes part of a command or query. Misconfiguration includes default passwords, verbose errors and open cloud buckets. SSRF tricks the server into making requests to internal systems. Each category maps to controls: server-side authorization checks, parameterized queries, secure defaults, dependency patching, MFA, signed artefacts, logging and allowlisted outbound requests.'
      ],
      example: {
        title: 'Fix injection with a parameterized query',
        description: 'The query text and the data travel separately, so input cannot change the SQL structure.',
        language: 'python',
        code: `# Vulnerable: user input is concatenated into SQL\ncur.execute("SELECT * FROM users WHERE email = '" + email + "'")\n\n# Safer: parameterized query (driver sends data separately)\ncur.execute("SELECT * FROM users WHERE email = %s", (email,))\n\n# Broken access control fix: check ownership on the server\nrow = get_invoice(invoice_id)\nif row is None or row.owner_id != current_user.id:\n    return "Not found", 404   # do not reveal that it exists`
      },
      commands: [
        { command: 'grep -rn --include=*.py "execute(" app/', description: 'Find database calls in a Python codebase for manual review.' },
        { command: 'pip-audit', description: 'Check installed Python packages for known vulnerabilities (optional lab tool).' },
        { command: 'npm audit', description: 'Check Node.js dependencies for known vulnerabilities.' }
      ],
      lab: {
        title: 'Map three DVWA modules to OWASP',
        steps: [
          'In your own DVWA lab, open SQL Injection, Reflected XSS and File Inclusion at Low security.',
          'For each module, name the OWASP category and the missing control.',
          'Write the code-level fix for one of them and explain how you would test that the fix works.'
        ],
        safety: 'Use only the DVWA instance on your own VM or network. Do not test these payloads on live websites.'
      },
      mistakes: [
        'Thinking the Top 10 covers every vulnerability. It is a starting point.',
        'Treating all injection types as identical. SQL, command, LDAP and template injection need different fixes.',
        'Believing authentication equals authorization. Logging in does not prove you may access a specific object.'
      ],
      quiz: [
        { question: 'Which category is number one in the OWASP Top 10 (2021)?', options: ['Injection', 'Broken Access Control', 'Security Misconfiguration', 'SSRF'], answer: 1, explanation: 'A01 is Broken Access Control, followed by Cryptographic Failures and Injection.' },
        { question: 'What is the best code-level fix for SQL injection?', options: ['Hide error messages', 'Use parameterized queries', 'Rename the database table', 'Add a CAPTCHA'], answer: 1, explanation: 'Parameterized queries keep data separate from SQL structure.' },
        { question: 'What does SSRF trick a server into doing?', options: ['Sending requests to unintended destinations, often internal systems', 'Storing passwords in plain text', 'Dropping all incoming packets', 'Encrypting the database twice'], answer: 0, explanation: 'Server-Side Request Forgery makes the server fetch a URL chosen or influenced by an attacker.' }
      ]
    },
    {
      slug: 'python-for-cybersecurity',
      level: 2,
      title: 'Python for Cybersecurity',
      summary: 'Virtual environments, sockets, HTTP clients, parsing and writing small defensive tools safely.',
      minutes: 35,
      objectives: [
        'Create an isolated Python environment and install packages',
        'Use sockets and HTTP libraries for safe lab tasks',
        'Write a small defensive log-parsing script'
      ],
      explanation: [
        'Python is popular in security because it is readable and has strong standard libraries. Use a virtual environment for each project (`python3 -m venv .venv`) so packages do not collide. For network work, `socket` gives low-level TCP/UDP access, while `requests` or `httpx` makes HTTP calls. For log parsing, start with `pathlib`, `re`, `collections` and `json`; only reach for a heavy framework when you need it.',
        'Write tools defensively. Read targets and credentials from configuration, not hardcoded strings. Validate input. Handle exceptions and timeouts. Prefer explicit allowlists and argument arrays over shell commands. A scanner you write is still a scanner: run it only against your own lab, and never add stealth or evasion features for use on third-party systems.'
      ],
      example: {
        title: 'Count failed logins by IP in a local log file',
        description: 'Create a tiny sample log, then parse it without executing anything from the log.',
        language: 'python',
        code: `from collections import Counter\nimport re\nfrom pathlib import Path\n\nip_re = re.compile(r"\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b")\nlog = Path.home() / "cybermod-lab" / "auth.log"\nlog.parent.mkdir(exist_ok=True)\nlog.write_text(\n    "Jan 1 host sshd[1]: Failed password for alice from 192.168.56.20 port 50000 ssh2\\n"\n    "Jan 1 host sshd[1]: Failed password for bob from 192.168.56.20 port 50001 ssh2\\n"\n    "Jan 1 host sshd[1]: Failed password for alice from 192.168.56.30 port 50002 ssh2\\n"\n)\n\ncounts = Counter()\nfor line in log.read_text().splitlines():\n    if "Failed password" in line:\n        match = ip_re.search(line)\n        if match:\n            counts[match.group()] += 1\n\nfor ip, count in counts.most_common():\n    print(f"{ip}: {count} failed logins")`
      },
      commands: [
        { command: 'python3 -m venv .venv && source .venv/bin/activate', description: 'Creates and activates a virtual environment.' },
        { command: 'pip install requests', description: 'Installs an HTTP client library into the active environment.' },
        { command: 'python3 -m py_compile script.py', description: 'Checks a script for syntax errors.' }
      ],
      lab: {
        title: 'Failed-login counter',
        steps: [
          'Save the example script as `count_failures.py` and run it with `python3`.',
          'Change the sample to include a successful login from the same IP. Extend the script to print a warning when failures are at least three.',
          'Add a `try/except` around file reading so the script prints a friendly message if the file is missing.'
        ],
        safety: 'Run your scripts only against files and systems you own. Do not build credential attacks or scanners for third-party targets.'
      },
      mistakes: [
        'Hardcoding API keys or passwords in source files instead of environment variables.',
        'Building a script with `shell=True` or string-built commands that can be injected.',
        'Writing network scripts without permission or rate limits and accidentally flooding a lab service.'
      ],
      quiz: [
        { question: 'Which Python library is commonly used for simple HTTP requests?', options: ['requests', 'sqlite3', 'pathlib', 'pickle'], answer: 0, explanation: '`requests` is a widely used HTTP client. httpx and urllib are alternatives.' },
        { question: 'Why use a virtual environment?', options: ['It makes Python run faster', 'It isolates project packages from other projects and the system', 'It encrypts your source code', 'It blocks network access automatically'], answer: 1, explanation: 'A virtual environment keeps dependencies separate per project.' },
        { question: 'What is a safe pattern for running a command with a user-provided host?', options: ['Concatenate the host into a shell string', 'Use subprocess.run(["ping", "-c", "1", host]) after validating the host', 'Call os.system with sudo', 'Use eval on the argument'], answer: 1, explanation: 'Passing an argument list without a shell avoids shell injection; validating the host adds defence in depth.' }
      ]
    },
    {
      slug: 'wireshark',
      level: 2,
      title: 'Wireshark',
      summary: 'Capture and display filters, TCP and DNS analysis, and what encryption hides from you.',
      minutes: 35,
      objectives: [
        'Choose interfaces and use capture filters correctly',
        'Apply display filters to isolate traffic',
        'Explain what packet captures can and cannot reveal'
      ],
      explanation: [
        'Wireshark is a graphical packet analyser that uses libpcap/Npcap to capture traffic. Capture filters decide what is saved; display filters decide what you see after capture. Mixing them up is a classic beginner error: a capture filter `http` drops non-HTTP packets forever, while display filter `http` simply hides rows. On switched networks you only see traffic that reaches your interface unless you are authorised to use a mirror port or similar.',
        'Useful analysis starts with a question: is DNS resolving the right name? Is a TCP handshake completing? Which host is retransmitting? TLS hides the application content, but metadata such as server name, IP pairs, timing and certificate details still helps. Packet capture can contain sensitive data, so store captures securely and delete them when the lab is done.'
      ],
      example: {
        title: 'Capture your own DNS query and inspect it',
        description: 'Use your own lab interface name (check with `ip addr`). Capturing needs root or capture capabilities.',
        language: 'bash',
        code: `# Save only DNS traffic on your own interface\nsudo tcpdump -i eth0 -nn -s0 -w ~/cybermod-lab/dns.pcap port 53\n\n# In another terminal, generate a lookup, then press Ctrl+C\ndig example.com A\n\n# Open the capture in Wireshark and try display filters:\n#   dns\n#   dns.qry.name contains "example"\n#   tcp.flags.syn == 1 && tcp.flags.ack == 0`
      },
      commands: [
        { command: 'sudo tcpdump -D', description: 'Lists capture interfaces.' },
        { command: 'sudo tcpdump -i eth0 -nn -w capture.pcap', description: 'Captures all traffic on eth0 in pcap format until stopped.' },
        { command: 'tshark -r capture.pcap -Y "dns"', description: 'Reads a capture and applies a display filter from the terminal.' }
      ],
      lab: {
        title: 'DNS and TCP handshake in your lab',
        steps: [
          'Capture DNS on your own interface while running `dig example.com A`.',
          'Open the pcap in Wireshark. Find the query and response and note the resolved IP.',
          'For an HTTP request to your own local lab web server, find the SYN, SYN-ACK and ACK packets.'
        ],
        safety: 'Capture only on networks and interfaces you own or are authorized to monitor. Delete captures that contain personal or login data when finished.'
      },
      mistakes: [
        'Confusing capture filters with display filters.',
        'Expecting to read HTTPS content in Wireshark. TLS encryption hides it unless you have explicit keys for your own lab.',
        'Capturing on the wrong interface and concluding “there is no traffic”.'
      ],
      quiz: [
        { question: 'What is the difference between a capture filter and a display filter?', options: ['There is no difference', 'A capture filter decides what is saved; a display filter hides rows after capture', 'A display filter is applied by the router', 'A capture filter only works for UDP'], answer: 1, explanation: 'Capture filters limit data written to the file. Display filters only change what is shown.' },
        { question: 'Which sequence shows a successful TCP connection setup?', options: ['SYN, SYN-ACK, ACK', 'ACK, SYN, FIN', 'FIN, ACK, RST', 'PSH, SYN, ACK'], answer: 0, explanation: 'The client sends SYN, the server replies SYN-ACK, and the client sends ACK.' },
        { question: 'Which Wireshark display filter shows only DNS traffic?', options: ['tcp.port == 443', 'dns', 'ip.addr == 8.8.8.8', 'http'], answer: 1, explanation: 'The display filter `dns` shows DNS queries and responses.' }
      ]
    }
  ]
};
