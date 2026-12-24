export interface ToolCommand {
  command: string;
  explanation: string;
}

export interface SecurityTool {
  slug: string;
  name: string;
  category: string;
  purpose: string;
  install: string[];
  usage: string;
  commands: ToolCommand[];
  docsUrl: string;
  lab: { title: string; steps: string[] };
  safety: string;
  color: string;
}

export const TOOLS: SecurityTool[] = [
  {
    slug: 'nmap',
    name: 'Nmap',
    category: 'Reconnaissance & Scanning',
    purpose: 'Discovers hosts and open ports, identifies services and versions, and runs safe NSE scripts for enumeration on authorized targets.',
    install: ['sudo apt update && sudo apt install -y nmap', 'macOS: brew install nmap', 'Windows: download the official installer from nmap.org'],
    usage: 'Start with host discovery, then scan a small port range with version detection. Always define the scope before you type a target.',
    commands: [
      { command: 'nmap -sn 192.168.56.0/24', explanation: 'Host discovery only. -sn skips port scanning and just lists live hosts in your lab range.' },
      { command: 'nmap -sV -Pn -p 1-1000 192.168.56.10', explanation: '-sV detects service versions; -Pn treats the host as online; -p chooses the port range.' },
      { command: 'nmap -sT -p 22,80,443 192.168.56.10', explanation: '-sT is a full TCP connect scan that works without root privileges.' },
      { command: 'nmap -sV --script=banner -oN lab-scan.txt 192.168.56.10', explanation: 'Runs the banner script on discovered services and saves normal output to a file.' }
    ],
    docsUrl: 'https://nmap.org/book/man.html',
    lab: {
      title: 'Scan one lab VM',
      steps: ['Find your own VM’s address on a host-only network.', 'Run `nmap -sV -Pn -p 1-1000 <lab-ip> -oN lab-scan.txt`.', 'Explain each open port in one sentence and name the service version.']
    },
    safety: 'Only scan hosts you own or have written permission to test. Never scan public IPs or your ISP.',
    color: '#a3e635'
  },
  {
    slug: 'wireshark',
    name: 'Wireshark',
    category: 'Network Analysis',
    purpose: 'Captures and analyses packets so you can see DNS lookups, TCP handshakes, TLS metadata and protocol errors on your own network.',
    install: ['sudo apt update && sudo apt install -y wireshark', 'Add your user to the wireshark group, then log out and back in: sudo usermod -aG wireshark $USER', 'macOS / Windows: use the official installer from wireshark.org'],
    usage: 'Pick an interface, start a capture, then use display filters to isolate traffic. Capture filters decide what is saved; display filters only change what is shown.',
    commands: [
      { command: 'sudo tcpdump -i eth0 -nn -w ~/lab.pcap port 53', explanation: 'Saves only DNS traffic from eth0 to a file for opening in Wireshark.' },
      { command: 'tshark -r ~/lab.pcap -Y "dns"', explanation: '-r reads a capture; -Y applies a Wireshark display filter.' },
      { command: 'tshark -D', explanation: 'Lists available capture interfaces.' }
    ],
    docsUrl: 'https://www.wireshark.org/docs/',
    lab: {
      title: 'Catch your own DNS lookup',
      steps: ['Capture DNS on your own lab interface while running `dig example.com`.', 'Open the pcap, find the query and response, and note the resolved IP.', 'Use the display filter `dns` and then `tcp.flags.syn == 1 && tcp.flags.ack == 0` on a capture that includes a TCP connection.']
    },
    safety: 'Capture only networks you own or are authorized to monitor. Delete captures that contain personal or login data when finished.',
    color: '#38bdf8'
  },
  {
    slug: 'burp-suite',
    name: 'Burp Suite',
    category: 'Web Application Testing',
    purpose: 'An intercepting proxy and web testing workbench. Inspect and modify HTTP requests from your browser to your own lab applications.',
    install: ['Download the Community or Professional edition from portswigger.net/burp', 'Install Java 21 if the installer requires it', 'Import Burp’s CA certificate into a separate lab browser profile for HTTPS interception of your own apps'],
    usage: 'Set your lab browser to proxy through 127.0.0.1:8080, open Proxy → Intercept, then browse your own lab app. Use Repeater to send a controlled request again and compare responses.',
    commands: [
      { command: 'curl -x http://127.0.0.1:8080 -i http://192.168.56.10/dvwa/', explanation: 'Sends a request through a local proxy on port 8080 and shows response headers.' },
      { command: 'curl -i -X POST http://192.168.56.10/dvwa/login.php -d "username=admin&password=password&Login=Login"', explanation: 'Reproduces a lab login request from the terminal so you can compare it with Burp Repeater.' }
    ],
    docsUrl: 'https://portswigger.net/burp/documentation',
    lab: {
      title: 'Intercept and replay a DVWA request',
      steps: ['Configure Burp as the proxy for a dedicated lab browser.', 'Submit the DVWA login form with Intercept on and read the request headers and body.', 'Send the request to Repeater, change only a harmless parameter such as a search term, and compare responses.']
    },
    safety: 'Use Burp only against your own lab apps or systems with written authorization. Never intercept other people’s sessions or third-party sites.',
    color: '#fb923c'
  },
  {
    slug: 'metasploit',
    name: 'Metasploit Framework',
    category: 'Exploitation (Authorized Labs)',
    purpose: 'A framework of modules for authorized penetration tests: scanners, payloads, and post-exploitation modules. In this course you use it only against your own isolated lab targets.',
    install: ['Kali Linux / Parrot OS: preinstalled; update with sudo apt update && sudo apt install -y metasploit-framework', 'Other systems: use the official Rapid7 nightly installer from docs.metasploit.com'],
    usage: 'Start msfconsole, search for a module, set the required options, and use `check` before any exploit module. Read every option and keep the target inside your lab.',
    commands: [
      { command: 'msfconsole -q', explanation: 'Starts the console in quiet mode.' },
      { command: 'search type:auxiliary name:ssh_version', explanation: 'Searches for an auxiliary scanner module by type and name.' },
      { command: 'use auxiliary/scanner/ssh/ssh_version', explanation: 'Selects a read-only version scanner module.' },
      { command: 'set RHOSTS 192.168.56.10 && run', explanation: 'Sets the lab target and runs the module. No exploitation is performed by this scanner.' }
    ],
    docsUrl: 'https://docs.metasploit.com/',
    lab: {
      title: 'Enumerate a lab service',
      steps: ['Boot Metasploitable or another intentionally vulnerable VM on a host-only network.', 'Use an auxiliary scanner module with RHOSTS set to that VM only.', 'Record the module, options, timestamp and output. Restore the VM snapshot afterwards.']
    },
    safety: 'Exploit modules only against intentionally vulnerable VMs you own. Never use Metasploit against production or third-party systems.',
    color: '#f87171'
  },
  {
    slug: 'gobuster',
    name: 'Gobuster',
    category: 'Web Content Discovery',
    purpose: 'Finds hidden directories, files and virtual hosts on a web server by trying words from a list. Noisy, so use it only on your own lab app.',
    install: ['sudo apt update && sudo apt install -y gobuster', 'Or build from source: go install github.com/OJ/gobuster/v3@latest'],
    usage: 'Run dir mode against your lab URL with a small wordlist. Limit threads to avoid overloading the VM.',
    commands: [
      { command: 'gobuster dir -u http://192.168.56.10/dvwa/ -w /usr/share/wordlists/dirb/common.txt -t 10', explanation: 'dir mode finds paths; -u is the target; -w is the wordlist; -t sets 10 worker threads.' },
      { command: 'gobuster dir -u http://192.168.56.10/ -w /usr/share/wordlists/dirb/common.txt -x php,txt -s 200,204,301,302', explanation: '-x appends extensions; -s shows only listed status codes.' },
      { command: 'gobuster vhost -u http://192.168.56.10/ -w hostnames.txt --append-domain', explanation: 'vhost mode tests virtual host names against a lab web server.' }
    ],
    docsUrl: 'https://github.com/OJ/gobuster',
    lab: {
      title: 'Find DVWA paths',
      steps: ['Point Gobuster at your own DVWA URL with a small wordlist.', 'Lower threads to 10 and save the output to a file.', 'Open two discovered paths in the lab browser and note the HTTP status and page title.']
    },
    safety: 'Content discovery generates many requests. Use it only on your lab server or with explicit permission.',
    color: '#facc15'
  },
  {
    slug: 'nikto',
    name: 'Nikto',
    category: 'Web Server Scanning',
    purpose: 'Checks a web server for dangerous files, outdated components, misconfigurations and missing security headers. Results are leads that need verification.',
    install: ['sudo apt update && sudo apt install -y nikto', 'Or clone from github.com/sullo/nikto and run perl nikto.pl'],
    usage: 'Scan only a lab web server. Read the output line by line and confirm each item manually instead of copying it into a report.',
    commands: [
      { command: 'nikto -h http://192.168.56.10', explanation: '-h sets the target host URL. The scan is noisy and should only hit your lab VM.' },
      { command: 'nikto -h http://192.168.56.10 -Tuning 123 -o nikto-lab.txt', explanation: '-Tuning selects test categories; -o writes the output to a file.' },
      { command: 'nikto -h https://192.168.56.10 -ssl -Format txt -output nikto.txt', explanation: 'Tests an HTTPS lab server and saves a text report.' }
    ],
    docsUrl: 'https://github.com/sullo/nikto/wiki',
    lab: {
      title: 'Verify one Nikto finding',
      steps: ['Run Nikto against your own DVWA or Metasploitable web server.', 'Pick one reported item and check it manually with curl or a browser.', 'Decide whether it is a true or false positive and write one sentence of evidence.']
    },
    safety: 'Nikto sends many probes. Never point it at a website you do not own or have written permission to test.',
    color: '#fb7185'
  },
  {
    slug: 'sqlmap',
    name: 'SQLmap',
    category: 'Database Testing',
    purpose: 'Automates detection and controlled exploitation of SQL injection in authorized web applications. Learn the concept, then use it only on intentionally vulnerable lab pages.',
    install: ['sudo apt update && sudo apt install -y sqlmap', 'Or pip install sqlmap in an isolated environment'],
    usage: 'Use it on a lab page that you already confirmed is intentionally vulnerable, such as DVWA. Start with a low level and risk, and keep the authenticated session inside the lab.',
    commands: [
      { command: 'sqlmap -u "http://192.168.56.10/dvwa/vulnerabilities/sqli/?id=1&Submit=Submit" --cookie="PHPSESSID=your_lab_session; security=low" --batch --dbs', explanation: 'Tests the id parameter of your DVWA lab page and lists databases. Use the cookie from your own lab session.' },
      { command: 'sqlmap -u "<lab-url>" --cookie="<lab-cookie>" --batch -D dvwa --tables', explanation: 'Lists tables in the named lab database only.' },
      { command: 'sqlmap -u "<lab-url>" --cookie="<lab-cookie>" --batch --level=1 --risk=1 --threads=1', explanation: 'Conservative test settings: low level, low risk, one thread.' }
    ],
    docsUrl: 'https://github.com/sqlmapproject/sqlmap/wiki',
    lab: {
      title: 'Confirm SQLi in DVWA',
      steps: ['Set DVWA security to Low in your own lab VM and log in.', 'Copy your lab session cookie and run only the detection command with `--batch --level=1 --risk=1`.', 'Read the DVWA source to find the unsafe query and write the parameterized fix.']
    },
    safety: 'SQLmap can extract or damage data. Use it only on your own intentionally vulnerable lab pages. Never test live sites.',
    color: '#22d3ee'
  },
  {
    slug: 'hydra',
    name: 'Hydra',
    category: 'Authentication Testing',
    purpose: 'A network login cracker used in authorized penetration tests to check password strength and rate limiting. In this course it is limited to your own lab accounts.',
    install: ['sudo apt update && sudo apt install -y hydra', 'Check available services with hydra -h'],
    usage: 'Test one lab service with a small known list and low task count. Record whether the lab app has rate limiting or lockout. Never use it against real accounts.',
    commands: [
      { command: 'hydra -l admin -P lab-passwords.txt -t 4 192.168.56.10 ssh', explanation: '-l is one username; -P is a small wordlist; -t 4 limits parallel tasks; the target is your lab VM.' },
      { command: 'hydra -l admin -P lab-passwords.txt 192.168.56.10 http-post-form "/dvwa/login.php:username=^USER^&password=^PASS^&Login=Login:Login failed"', explanation: 'Tests the login form on your own DVWA lab VM. ^USER^ and ^PASS^ are Hydra placeholders; the last field is the failure text.' }
    ],
    docsUrl: 'https://github.com/vanhauser-thc/thc-hydra',
    lab: {
      title: 'Test your lab’s password policy',
      steps: ['Create a three-word lab-only list containing the known DVWA demo password and two wrong guesses.', 'Run Hydra against your own DVWA VM only, with low tasks.', 'Inspect DVWA or web server logs and write down what evidence a defender would see.']
    },
    safety: 'Credential attacks against accounts you do not own are illegal and harmful. Use only disposable lab accounts on your own VM.',
    color: '#f97316'
  },
  {
    slug: 'john-the-ripper',
    name: 'John the Ripper',
    category: 'Password Auditing',
    purpose: 'An offline password cracker that tests password strength against hashes you are authorized to audit, such as hashes from your own lab or a course sample.',
    install: ['sudo apt update && sudo apt install -y john', 'Use `john --list=formats` to see supported formats'],
    usage: 'Use only hashes from your own lab or training data. Compare fast hashes with slow password hashes to understand why bcrypt/Argon2 matter.',
    commands: [
      { command: 'john --list=formats | head', explanation: 'Lists supported hash formats; head limits the output.' },
      { command: 'unshadow /etc/passwd /etc/shadow > lab-hashes.txt', explanation: 'Combines passwd and shadow data on a lab VM you own. Requires root on that VM.' },
      { command: 'john --wordlist=lab-words.txt lab-hashes.txt', explanation: 'Tries words from a small lab list against the hash file.' },
      { command: 'john --show lab-hashes.txt', explanation: 'Shows any recovered lab passwords.' }
    ],
    docsUrl: 'https://www.openwall.com/john/doc/',
    lab: {
      title: 'Hash strength comparison',
      steps: ['Hash two lab passwords: one with MD5 and one with bcrypt (using a local tool or Python).', 'Try a small lab wordlist against each with the appropriate John mode or a course exercise.', 'Write two sentences explaining why the slow hash is better for stored passwords.']
    },
    safety: 'Only crack hashes from your own accounts or explicitly provided training samples. Never use leaked credential dumps.',
    color: '#e879f9'
  },
  {
    slug: 'hashcat',
    name: 'Hashcat',
    category: 'Password Recovery',
    purpose: 'A fast GPU/CPU hash recovery tool used for authorized password auditing, digital forensics and CTF challenges. Learn to choose modes and explain results.',
    install: ['sudo apt update && sudo apt install -y hashcat', 'Check GPU/OpenCL support with hashcat -I'],
    usage: 'Identify the hash type first, then choose the matching mode (-m) and attack mode (-a). Only use sample or lab hashes.',
    commands: [
      { command: 'hashcat -I', explanation: 'Lists detected compute devices and OpenCL backends.' },
      { command: 'hashcat -m 0 -a 0 sample-md5.txt lab-words.txt --show', explanation: '-m 0 is an MD5 example; -a 0 is a straight wordlist attack; --show prints cracked results from the potfile.' },
      { command: 'hashcat -m 0 -a 0 sample-md5.txt lab-words.txt -o cracked.txt', explanation: 'Runs the lab wordlist attack and saves recovered plaintext to cracked.txt.' }
    ],
    docsUrl: 'https://hashcat.net/wiki/',
    lab: {
      title: 'Recover a sample lab hash',
      steps: ['Create an MD5 hash of a known word in your own lab (for example with `printf "labword" | md5sum`).', 'Put that hash in sample-md5.txt and run Hashcat with a short lab wordlist.', 'Use `--show` and explain why MD5 is unsuitable for storing real passwords.']
    },
    safety: 'Only run Hashcat against hashes you created or are explicitly authorized to audit. Never use leaked or third-party credential data.',
    color: '#f43f5e'
  },
  {
    slug: 'aircrack-ng',
    name: 'Aircrack-ng',
    category: 'Wireless Security',
    purpose: 'A suite for auditing Wi-Fi security on networks you own: monitor mode, capture, and checking WPA/WPA2 passphrase strength from an authorized capture.',
    install: ['sudo apt update && sudo apt install -y aircrack-ng', 'Check supported adapters with `airmon-ng` and use one that supports monitor mode'],
    usage: 'Use a dedicated USB Wi-Fi adapter and your own access point in a lab. Start monitor mode, capture your own handshake, then test a lab wordlist. Never capture other people’s traffic.',
    commands: [
      { command: 'sudo airmon-ng start wlan0', explanation: 'Enables monitor mode on the named wireless interface. Check the new interface name it prints.' },
      { command: 'sudo airodump-ng wlan0mon', explanation: 'Lists nearby networks and clients. Only proceed with your own lab access point.' },
      { command: 'sudo airodump-ng -c 6 --bssid AA:BB:CC:DD:EE:FF -w ~/lab-wifi wlan0mon', explanation: 'Captures on your own access point’s channel and BSSID; -w sets the capture file prefix.' },
      { command: 'aircrack-ng -w lab-words.txt ~/lab-wifi-01.cap', explanation: 'Tests a wordlist against the handshake captured from your own network.' }
    ],
    docsUrl: 'https://www.aircrack-ng.org/documentation.html',
    lab: {
      title: 'Audit your own test router',
      steps: ['Use a router or access point you own, with a temporary lab SSID and password.', 'Capture your own handshake with a monitor-mode adapter and a connected lab client.', 'Test a small wordlist and write a note on using WPA3 and a long passphrase.']
    },
    safety: 'Wireless monitoring and deauthentication of networks you do not own is illegal in most places. Limit all activity to your own equipment.',
    color: '#60a5fa'
  },
  {
    slug: 'autopsy',
    name: 'Autopsy',
    category: 'Digital Forensics',
    purpose: 'A graphical forensics platform for examining disk images: file systems, deleted content, browser history, timelines and keyword searches.',
    install: ['Download the installer for your OS from autopsy.com', 'On Kali: sudo apt update && sudo apt install -y autopsy', 'Start it and open http://localhost:9999 in a browser when using the local service'],
    usage: 'Always work from a verified image or a write-blocked copy. Create a case, add the image, ingest modules, then explore the tree, timeline and keyword search results.',
    commands: [
      { command: 'autopsy', explanation: 'Starts the Autopsy service when installed from packages; follow the printed local URL.' },
      { command: 'sha256sum evidence.img', explanation: 'Hash the image before adding it to a case so you can prove integrity later.' },
      { command: 'sudo mount -o ro,loop,noload working-copy.img /mnt/evidence', explanation: 'Mount a copy read-only for command-line inspection.' }
    ],
    docsUrl: 'https://www.autopsy.com/support/',
    lab: {
      title: 'Explore a lab disk image',
      steps: ['Use a small disk image from your own VM or a course exercise. Verify its hash first.', 'Create a case in Autopsy and add the image as a data source.', 'Find one deleted file, one browser history entry and their timestamps. Record them in a timeline note.']
    },
    safety: 'Examine only images you created or are authorized to investigate. Never analyse a seized device without proper authority and chain of custody.',
    color: '#34d399'
  },
  {
    slug: 'tcpdump',
    name: 'tcpdump',
    category: 'Traffic Capture',
    purpose: 'A command-line packet capture tool. Save traffic from your own interfaces for analysis in Wireshark, or inspect it live with filters.',
    install: ['sudo apt update && sudo apt install -y tcpdump', 'Grant capture rights to a non-root user only on dedicated lab systems if needed'],
    usage: 'Choose the interface with -i, disable name resolution with -nn, and limit what is saved with a BPF filter. Write to a pcap file for later analysis.',
    commands: [
      { command: 'sudo tcpdump -D', explanation: 'Lists interfaces available for capture.' },
      { command: 'sudo tcpdump -i eth0 -nn -c 20', explanation: 'Captures 20 packets on eth0 without resolving names or ports.' },
      { command: 'sudo tcpdump -i eth0 -nn -w lab.pcap port 53', explanation: 'Saves only DNS traffic to lab.pcap.' },
      { command: 'sudo tcpdump -r lab.pcap -nn', explanation: 'Reads and prints a saved capture file.' }
    ],
    docsUrl: 'https://www.tcpdump.org/manpages/tcpdump.1.html',
    lab: {
      title: 'Save and read a DNS capture',
      steps: ['Capture only port 53 on your own lab interface while running `dig example.com`.', 'Stop the capture with Ctrl+C and read it with `tcpdump -r`.', 'Open the same file in Wireshark and compare the query ID.']
    },
    safety: 'Capture only on networks you own or are authorized to monitor. Captures may contain private data; store and delete them responsibly.',
    color: '#818cf8'
  },
  {
    slug: 'theharvester',
    name: 'theHarvester',
    category: 'OSINT / Reconnaissance',
    purpose: 'Collects publicly available information — subdomains, hostnames and email patterns — from search engines and certificate transparency sources for an authorized domain.',
    install: ['sudo apt update && sudo apt install -y theharvester', 'Or pipx install theHarvester'],
    usage: 'Use passive sources only and keep the result count small. Prefer your own domain or example.com. Respect privacy and laws in your region.',
    commands: [
      { command: 'theHarvester -d example.com -b crtsh -l 50', explanation: '-d is the domain; -b selects the source (crtsh = certificate transparency); -l limits results.' },
      { command: 'theHarvester -d example.com -b duckduckgo -l 50', explanation: 'Uses a search engine source to find indexed hosts for the domain.' },
      { command: 'theHarvester -h', explanation: 'Shows all options and available sources.' }
    ],
    docsUrl: 'https://github.com/laramies/theHarvester',
    lab: {
      title: 'Passive subdomain card for example.com',
      steps: ['Run theHarvester against example.com with the crtsh source and a limit of 50.', 'List any hostnames found and note the source and time.', 'Write one sentence on how an organization could reduce unnecessary public exposure.']
    },
    safety: 'Collect only publicly available data for a lawful purpose. Do not compile personal information about individuals or use it for spam.',
    color: '#4ade80'
  },
  {
    slug: 'owasp-zap',
    name: 'OWASP ZAP',
    category: 'Web Application Security',
    purpose: 'An open-source web app scanner and intercepting proxy. Use automated scanning for a quick baseline, then manual testing for context and false positives.',
    install: ['Download from zaproxy.org/download', 'Or on Kali: sudo apt update && sudo apt install -y zaproxy', 'Docker option: docker pull zaproxy/zap-stable'],
    usage: 'Point the automated scan at your own lab app, then review each alert, its evidence and the suggested fix. Use the manual request editor to confirm findings.',
    commands: [
      { command: 'zaproxy', explanation: 'Starts the ZAP desktop application on Kali.' },
      { command: 'docker run -t zaproxy/zap-stable zap-baseline.py -t http://host.docker.internal:8080 -r zap-report.html', explanation: 'Runs a baseline scan from Docker against a lab app on your own host and writes an HTML report.' },
      { command: 'docker run -t zaproxy/zap-stable zap-full-scan.py -t http://host.docker.internal:8080 -r full-report.html', explanation: 'Runs the more active full scan. Use only on an isolated lab app you own.' }
    ],
    docsUrl: 'https://www.zaproxy.org/docs/',
    lab: {
      title: 'Baseline scan of DVWA',
      steps: ['Run a baseline scan against your own DVWA instance only.', 'Pick two alerts and verify them manually in the lab browser.', 'For one alert, write a one-line fix and explain how you would test it after patching.']
    },
    safety: 'Automated scans send attack-like requests. Use them only on your own lab apps or with written permission.',
    color: '#2dd4bf'
  }
];

export function getTool(slug: string): SecurityTool | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export const TOOL_CATEGORIES = Array.from(new Set(TOOLS.map((tool) => tool.category))).sort();
