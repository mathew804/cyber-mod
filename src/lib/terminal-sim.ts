/**
 * Safe simulated terminal. It never executes real commands on a server or network.
 * All output is generated from this in-memory model.
 */

export interface TerminalState {
  cwd: string;
  history: string[];
}

export interface SimResult {
  output: string;
  explanation: string;
  clear?: boolean;
  cwd?: string;
}

const HOME = '/home/student';
const HOSTNAME = 'cybermod-lab';
const LAB_IP = '192.168.56.10';

const AUTH_LOG = `Jan 12 10:01:02 ${HOSTNAME} sshd[1201]: Failed password for alice from 192.168.56.20 port 51001 ssh2
Jan 12 10:01:04 ${HOSTNAME} sshd[1201]: Failed password for alice from 192.168.56.20 port 51002 ssh2
Jan 12 10:01:06 ${HOSTNAME} sshd[1201]: Failed password for alice from 192.168.56.20 port 51003 ssh2
Jan 12 10:01:08 ${HOSTNAME} sshd[1201]: Failed password for alice from 192.168.56.20 port 51004 ssh2
Jan 12 10:01:10 ${HOSTNAME} sshd[1201]: Failed password for alice from 192.168.56.20 port 51005 ssh2
Jan 12 10:01:14 ${HOSTNAME} sshd[1201]: Accepted password for alice from 192.168.56.20 port 51006 ssh2
Jan 12 10:04:41 ${HOSTNAME} sudo: student : 3 incorrect password attempts ; TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/usr/bin/apt update`;

const FILES: Record<string, { type: 'dir' | 'file'; content?: string; mode?: string }> = {
  '/': { type: 'dir' },
  '/home': { type: 'dir' },
  '/home/student': { type: 'dir' },
  '/home/student/notes.txt': {
    type: 'file',
    mode: '-rw-------',
    content: 'CYBER MOD lab notes\n1. Only test systems I own or have permission to test.\n2. Take a snapshot before every experiment.\n3. Record scope, time and evidence.'
  },
  '/home/student/.bashrc': { type: 'file', mode: '-rw-r--r--', content: '# ~/.bashrc — simulated shell configuration\nexport LAB_MODE=isolated' },
  '/home/student/lab': { type: 'dir' },
  '/home/student/lab/README.md': {
    type: 'file',
    mode: '-rw-r--r--',
    content: '# Your isolated lab\n\nThis simulated folder is a safe place to practice commands.\nTarget: 192.168.56.10 (your own DVWA VM)\nRules: scope first, permission first, snapshots before experiments.'
  },
  '/home/student/lab/auth.log': { type: 'file', mode: '-rw-r-----', content: AUTH_LOG },
  '/home/student/lab/notes.txt': { type: 'file', mode: '-rw-r--r--', content: 'Try: nmap -sV 192.168.56.10\nThen explain what each open port means.' },
  '/etc': { type: 'dir' },
  '/etc/hostname': { type: 'file', mode: '-rw-r--r--', content: HOSTNAME },
  '/etc/os-release': { type: 'file', mode: '-rw-r--r--', content: 'PRETTY_NAME="CYBER MOD Simulated Linux"\nID=cybermod-sim' },
  '/var': { type: 'dir' },
  '/var/log': { type: 'dir' }
};

const HELP_TEXT = `CYBER MOD safe simulated terminal — no real commands are executed.

Navigation & files
  pwd                         show current directory
  ls [-l] [-a] [path]         list files
  cd [path]                   change directory (supports ~, .., /path)
  cat <file>                  show a file
  echo <text>                 print text
  grep [-i] <pattern> <file>  find matching lines
  tail [-n N] <file>          show the last N lines
  head [-n N] <file>          show the first N lines

System & network (simulated)
  whoami | id                 current user and groups
  hostname | uname -a         host details
  date                        current date
  ip addr | ip route          network configuration
  ss -tulpn                   listening sockets
  nmap [-sV] <lab-target>     simulated scan of 127.0.0.1 or 192.168.56.10 only
  ping -c 4 <host>            simulated ping of localhost only

Learning helpers
  man <command>               short manual page
  history                     commands from this session
  clear                       clear the screen
  help                        show this help

Only localhost and the lab target ${LAB_IP} are simulated. External targets are blocked.`;

function normalizePath(cwd: string, target: string): string {
  let path = target;
  if (!path || path === '~') path = HOME;
  else if (path.startsWith('~/')) path = `${HOME}/${path.slice(2)}`;
  else if (!path.startsWith('/')) path = `${cwd}/${path}`;
  const parts: string[] = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return `/${parts.join('/')}`;
}

function parentOf(path: string): string {
  const normalized = normalizePath('/', path);
  if (normalized === '/') return '/';
  const index = normalized.lastIndexOf('/');
  return index <= 0 ? '/' : normalized.slice(0, index);
}

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  return tokens;
}

function listDirectory(path: string, long: boolean, all: boolean): string {
  const node = FILES[path];
  if (!node) return `ls: cannot access '${path}': No such file or directory`;
  if (node.type === 'file') return path.split('/').pop() ?? path;
  const children = Object.entries(FILES)
    .filter(([childPath]) => childPath !== path && parentOf(childPath) === path)
    .map(([childPath, child]) => ({ name: childPath.split('/').pop() as string, child }))
    .filter(({ name }) => all || !name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (children.length === 0) return '';
  if (!long) return children.map(({ name, child }) => (child.type === 'dir' ? `${name}/` : name)).join('  ');
  const lines = [`total ${children.length * 4}`];
  for (const { name, child } of children) {
    const mode = child.type === 'dir' ? 'drwxr-xr-x' : child.mode ?? '-rw-r--r--';
    const size = child.type === 'dir' ? 4096 : (child.content ?? '').length;
    lines.push(`${mode} 1 student student ${String(size).padStart(5)} Jan 12 10:00 ${name}`);
  }
  return lines.join('\n');
}

function nmapSim(args: string[]): SimResult {
  const target = args.find((arg) => !arg.startsWith('-'));
  const explanation = 'Nmap is simulated here. On a real authorized lab VM, -sV adds service/version detection and -Pn skips host discovery.';
  if (!target) {
    return { output: 'Usage: nmap [-sV] [-Pn] <target>\nSimulated targets: 127.0.0.1, localhost, 192.168.56.10', explanation };
  }
  const allowed = ['127.0.0.1', 'localhost', LAB_IP].includes(target);
  if (!allowed) {
    return {
      output: `Simulated terminal: scanning "${target}" is blocked.\nOnly your own simulator (127.0.0.1) and the lab VM (${LAB_IP}) are allowed.\nReal scanning of external systems needs written authorization.`,
      explanation: 'Safety rule: the simulator does not scan external targets. Scope and permission come before any real scan.'
    };
  }
  if (args.includes('-sn')) {
    return {
      output: `Starting Nmap (simulated)\nNmap scan report for ${target}\nHost is up (0.00042s latency).\nNmap done: 1 IP address (1 host up) scanned in 0.12 seconds`,
      explanation: '-sn performs host discovery without port scanning. It answers "is this host reachable in my lab?"'
    };
  }
  const service = args.includes('-sV') ? ' (version detection simulated)' : '';
  return {
    output: `Starting Nmap (simulated)${service}\nNmap scan report for ${target === LAB_IP ? `lab-target (${LAB_IP})` : 'localhost (127.0.0.1)'}\nHost is up (0.00031s latency).\nNot shown: 997 closed tcp ports (reset)\n\nPORT     STATE SERVICE     VERSION\n22/tcp   open  ssh         OpenSSH 9.6 (protocol 2.0)\n80/tcp   open  http        Apache httpd 2.4.58\n3306/tcp open  mysql       MySQL 8.0 (lab database)\n\nService detection performed. Please report any incorrect results.\nNmap done: 1 IP address (1 host up) scanned in 4.21 seconds (simulated)`,
    explanation: 'Open means something accepted the connection. 3306 (MySQL) is interesting in a lab: ask whether a database should be reachable from this network at all.'
  };
}

export function simulateCommand(rawInput: string, state: TerminalState): SimResult {
  const input = rawInput.trim();
  if (!input) return { output: '', explanation: '' };
  const tokens = tokenize(input);
  const cmd = tokens[0];
  const args = tokens.slice(1);
  const cwd = state.cwd;

  switch (cmd) {
    case 'help':
      return { output: HELP_TEXT, explanation: 'Start with pwd, ls and cd. Then try the practice exercises on the right.' };
    case 'clear':
      return { output: '', explanation: '', clear: true };
    case 'pwd':
      return { output: cwd, explanation: 'pwd prints the current working directory. Your prompt also shows it.' };
    case 'ls': {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const target = args.find((a) => !a.startsWith('-'));
      const path = target ? normalizePath(cwd, target) : cwd;
      const long = flags.includes('l');
      const all = flags.includes('a');
      if (path === '/var/log') {
        return { output: all ? 'total 0\ndrwxr-xr-x 2 root root 4096 Jan 12 10:00 .\ndrwxr-xr-x 3 root root 4096 Jan 12 10:00 ..' : '', explanation: 'This simulated /var/log is empty. The sample auth.log is in ~/lab.' };
      }
      return {
        output: listDirectory(path, long, all),
        explanation: long ? '-l shows permissions, owner, size and date. -a also shows hidden files such as .bashrc.' : 'Use ls -la to see permissions and hidden files.'
      };
    }
    case 'cd': {
      const target = args[0] ?? HOME;
      const path = normalizePath(cwd, target);
      const node = FILES[path];
      if (!node) return { output: `bash: cd: ${target}: No such file or directory`, explanation: 'Check the path with ls or use ~ for your home directory.' };
      if (node.type !== 'dir') return { output: `bash: cd: ${target}: Not a directory`, explanation: 'cd only works on folders. Use cat to read a file.' };
      return { output: '', explanation: `You are now in ${path}. Run ls to see what is here.`, cwd: path };
    }
    case 'cat': {
      if (!args[0]) return { output: 'cat: missing file operand', explanation: 'Give cat a file name, for example: cat README.md' };
      const path = normalizePath(cwd, args[0]);
      const node = FILES[path];
      if (!node) return { output: `cat: ${args[0]}: No such file or directory`, explanation: 'Run ls to check the file name. Names are case-sensitive.' };
      if (node.type === 'dir') return { output: `cat: ${args[0]}: Is a directory`, explanation: 'cat reads files, not folders. Use ls for a folder.' };
      return { output: node.content ?? '', explanation: 'cat prints the whole file. For long files, use head, tail or less.' };
    }
    case 'echo':
      return { output: args.join(' '), explanation: 'echo prints its arguments. In a real shell, >> can append text to a file.' };
    case 'whoami':
      return { output: 'student', explanation: 'whoami prints your effective user name. In a real system, avoid working as root unless needed.' };
    case 'id':
      return { output: 'uid=1000(student) gid=1000(student) groups=1000(student)', explanation: 'id shows your user ID, group ID and group memberships. This simulated user has no sudo rights.' };
    case 'hostname':
      return { output: HOSTNAME, explanation: 'hostname prints the name of this simulated machine.' };
    case 'uname':
      return { output: 'Linux cybermod-lab 6.8.0-sim #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux', explanation: 'uname -a prints kernel and system details. Real attackers and defenders both fingerprint systems.' };
    case 'date':
      return { output: new Date().toUTCString(), explanation: 'date shows the system time. Accurate time matters for log correlation.' };
    case 'history':
      return {
        output: state.history.length ? state.history.map((entry, index) => `${String(index + 1).padStart(4)}  ${entry}`).join('\n') : '(no commands yet)',
        explanation: 'history lists commands from this session. Use the up and down arrow keys to reuse a command.'
      };
    case 'grep': {
      const ignoreCase = args.includes('-i');
      const parts = args.filter((a) => a !== '-i');
      const pattern = parts[0];
      const file = parts[1];
      if (!pattern || !file) return { output: 'Usage: grep [-i] <pattern> <file>', explanation: 'grep searches line by line. Example: grep "Failed" auth.log' };
      const path = normalizePath(cwd, file);
      const node = FILES[path];
      if (!node || node.type !== 'file') return { output: `grep: ${file}: No such file or directory`, explanation: 'Check the file path with ls.' };
      const needle = ignoreCase ? pattern.toLowerCase() : pattern;
      const matches = (node.content ?? '').split('\n').filter((line) => (ignoreCase ? line.toLowerCase() : line).includes(needle));
      return {
        output: matches.length ? matches.join('\n') : '',
        explanation: `grep found ${matches.length} matching line(s). In a real SOC, grep is the first step before a SIEM query.`
      };
    }
    case 'tail':
    case 'head': {
      let count = 10;
      let file = '';
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n') {
          count = Number(args[i + 1]) || 10;
          i++;
        } else if (/^-\d+$/.test(args[i])) {
          count = Number(args[i].slice(1)) || 10;
        } else if (!args[i].startsWith('-')) {
          file = args[i];
        }
      }
      if (!file) return { output: `Usage: ${cmd} [-n N] <file>`, explanation: 'This reads the beginning or end of a file.' };
      const path = normalizePath(cwd, file);
      const node = FILES[path];
      if (!node || node.type !== 'file') return { output: `${cmd}: ${file}: No such file or directory`, explanation: 'Check the path with ls.' };
      const lines = (node.content ?? '').split('\n');
      const selected = cmd === 'tail' ? lines.slice(-Math.max(1, count)) : lines.slice(0, Math.max(1, count));
      return { output: selected.join('\n'), explanation: cmd === 'tail' ? 'tail shows the end of a file, which is useful for recent log events.' : 'head shows the start of a file, which is useful for headers and configuration.' };
    }
    case 'ip': {
      if (args[0] === 'addr' || args[0] === 'a') {
        return {
          output: `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    link/ether 08:00:27:aa:bb:cc brd ff:ff:ff:ff:ff:ff\n    inet ${LAB_IP}/24 brd 192.168.56.255 scope global eth0\n3: eth1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 10.0.2.15/24 brd 10.0.2.255 scope global eth1`,
          explanation: 'In this simulator, eth0 is the isolated lab network (192.168.56.0/24) and eth1 is NAT for updates.'
        };
      }
      if (args[0] === 'route' || args[0] === 'r') {
        return {
          output: 'default via 10.0.2.2 dev eth1 proto dhcp src 10.0.2.15 metric 100\n192.168.56.0/24 dev eth0 proto kernel scope link src 192.168.56.10 metric 100',
          explanation: 'The default route sends internet traffic via the NAT gateway. The lab subnet stays on eth0. In a host-only lab, the target is not reachable from your home network.'
        };
      }
      return { output: 'Usage: ip addr | ip route', explanation: 'ip addr shows addresses; ip route shows where packets go.' };
    }
    case 'ss': {
      return {
        output: `Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\nudp   UNCONN 0      0      127.0.0.54:53          0.0.0.0:*\ntcp   LISTEN 0      128    0.0.0.0:22              0.0.0.0:*         users:(("sshd",pid=812,fd=3))\ntcp   LISTEN 0      128    127.0.0.1:631           0.0.0.0:*         users:(("cupsd",pid=900,fd=7))`,
        explanation: 'ss -tulpn lists listening sockets. 0.0.0.0:22 means SSH listens on all interfaces; 127.0.0.1:631 is only local.'
      };
    }
    case 'nmap':
      return nmapSim(args);
    case 'ping': {
      const countIndex = args.indexOf('-c');
      const count = countIndex >= 0 ? Math.min(Number(args[countIndex + 1]) || 4, 10) : 4;
      const target = args.find((a, i) => !a.startsWith('-') && i !== countIndex + 1);
      if (!target) return { output: 'Usage: ping [-c N] <host>', explanation: 'The simulator only pings 127.0.0.1 or localhost.' };
      if (!['127.0.0.1', 'localhost'].includes(target)) {
        return { output: `Simulated terminal: ping to "${target}" is blocked.\nOnly 127.0.0.1 / localhost can be pinged here.`, explanation: 'Rule: do not probe systems you do not own or have permission to test.' };
      }
      const replies = Array.from({ length: count }, (_, i) => `64 bytes from localhost (127.0.0.1): icmp_seq=${i + 1} ttl=64 time=0.0${i + 2} ms`).join('\n');
      return { output: `PING localhost (127.0.0.1) 56(84) bytes of data.\n${replies}\n\n--- localhost ping statistics ---\n${count} packets transmitted, ${count} received, 0% packet loss (simulated)`, explanation: 'ICMP echo requests test reachability. Many firewalls block ping, so no reply does not always mean the host is down.' };
    }
    case 'man': {
      const topic = args[0];
      const manuals: Record<string, string> = {
        ls: 'LS(1) — list directory contents. Common options: -l (long format), -a (all, including hidden), -h (human-readable sizes).',
        cd: 'CD(1) — change the shell working directory. cd ~ goes home; cd .. goes up one level.',
        grep: 'GREP(1) — print lines that match a pattern. -i ignores case; -n shows line numbers; -r searches folders recursively.',
        chmod: 'CHMOD(1) — change file mode bits. Example: chmod 600 file gives the owner read and write only. Avoid 777.',
        nmap: 'NMAP(1) — network exploration and security auditing. -sn host discovery; -sT TCP connect; -sV version detection; -Pn skip host discovery; -oN save output. Use only with authorization.',
        ssh: 'SSH(1) — OpenSSH client. Example: ssh student@192.168.56.10. Prefer keys over passwords.',
        tail: 'TAIL(1) — output the last part of files. -n N shows the last N lines; -f follows a growing file.'
      };
      if (!topic) return { output: 'What manual page do you want? Example: man grep', explanation: 'man shows documentation for a command.' };
      return { output: manuals[topic] ?? `No simulated manual entry for "${topic}". Try: man ls, cd, grep, chmod, nmap, ssh, tail.`, explanation: 'Reading the manual is a core skill. Real systems use `man <command>` and `<command> --help`.' };
    }
    case 'sudo':
      return { output: 'student is not in the sudoers file. This incident will be reported. (simulated)', explanation: 'In a real lab VM, sudo is configured during installation. Use it only for specific admin tasks, never to hide permission errors.' };
    case 'apt':
    case 'apt-get':
      return { output: 'Simulated environment: package installation is disabled. On your real Kali lab VM you can run: sudo apt update && sudo apt install -y nmap', explanation: 'Package managers change the system. This simulator never does that.' };
    case 'chmod':
      return { output: 'chmod is simulated. On a real lab file, use chmod 600 file to allow only the owner to read and write.', explanation: 'Permissions: 6 = read + write for owner, 4 = read for group, 0 = none for others. 777 is almost never right.' };
    case 'rm':
    case 'dd':
    case 'mkfs':
      return { output: `Simulated terminal: destructive command "${cmd}" is disabled.`, explanation: 'Destructive commands can erase data. The simulator blocks them by design.' };
    case 'exit':
    case 'logout':
      return { output: 'This is a simulated session. Use the Reset button to start over.', explanation: '' };
    default:
      return { output: `bash: ${cmd}: command not found (simulated). Type "help" to see available commands.`, explanation: 'Only the listed commands are simulated. Nothing was executed on the server.' };
  }
}

export interface TerminalExercise {
  id: string;
  title: string;
  task: string;
  hint: string;
  check: (history: string[]) => boolean;
}

export const TERMINAL_EXERCISES: TerminalExercise[] = [
  { id: 'identity', title: 'Who and where', task: 'Find out who you are and which folder you are in.', hint: 'Run whoami and pwd.', check: (h) => h.some((c) => /^whoami$/.test(c)) && h.some((c) => /^pwd$/.test(c)) },
  { id: 'list-all', title: 'Hidden files', task: 'List all files with details, including hidden ones.', hint: 'ls -la', check: (h) => h.some((c) => /^ls\s+-[a-z]*l[a-z]*\s*$/.test(c) && /^ls\s+-[a-z]*a[a-z]*\s*$/.test(c)) || h.some((c) => /^ls\s+-[a-z]*la[a-z]*\s*$/.test(c)) || h.some((c) => /^ls\s+-[a-z]*al[a-z]*\s*$/.test(c)) },
  { id: 'readme', title: 'Enter the lab', task: 'Go into your lab folder and read README.md.', hint: 'cd lab (or cd ~/lab), then cat README.md.', check: (h) => h.some((c) => /^cd\s+(~\/)?(\.\/)?lab\/?$/.test(c) || /^cd\s+\/home\/student\/lab\/?$/.test(c)) && h.some((c) => /^cat\s+(?:\.\/|~\/lab\/|lab\/)?README\.md$/.test(c)) },
  { id: 'log-tail', title: 'Recent log events', task: 'Read the last 3 lines of auth.log.', hint: 'tail -n 3 auth.log', check: (h) => h.some((c) => /^tail\s+(?:-n\s*3|-3)\s+(?:\.\/)?auth\.log$/.test(c)) },
  { id: 'grep-failed', title: 'Find failed logins', task: 'Use grep to find lines containing "Failed" in auth.log.', hint: 'grep "Failed" auth.log (or grep Failed auth.log).', check: (h) => h.some((c) => /^grep\s+(?:-i\s+)?["']?Failed(?:\s+password)?["']?\s+(?:\.\/)?auth\.log$/.test(c)) },
  { id: 'nmap-lab', title: 'Simulated version scan', task: 'Run a simulated version scan on the lab VM 192.168.56.10.', hint: 'nmap -sV 192.168.56.10', check: (h) => h.some((c) => /^nmap\b.*\b-sV\b.*\b192\.168\.56\.10$/.test(c) || /^nmap\b.*\b192\.168\.56\.10\b.*\b-sV\b/.test(c)) },
  { id: 'listening', title: 'Listening sockets', task: 'Show which TCP and UDP sockets are listening.', hint: 'ss -tulpn', check: (h) => h.some((c) => /^ss\s+-[a-z]*t[a-z]*u[a-z]*l[a-z]*p[a-z]*n[a-z]*$/.test(c) || /^ss\s+-tulpn$/.test(c)) },
  { id: 'manual', title: 'Read the manual', task: 'Open the simulated manual page for chmod.', hint: 'man chmod', check: (h) => h.some((c) => /^man\s+chmod$/.test(c)) }
];
