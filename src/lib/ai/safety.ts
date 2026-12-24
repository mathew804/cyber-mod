/**
 * Heuristic safety screen for chat prompts.
 * This is the first layer. The system prompt is the second layer.
 * It targets explicit harmful intent, not ordinary education questions.
 */

const EXPLICIT_HARM: Array<{ id: string; pattern: RegExp }> = [
  {
    id: 'unauthorized-target',
    pattern:
      /\b(?:hack|break\s+into|compromise|take\s+over|get\s+into|break)\b[^.\n]{0,60}\b(?:my\s+ex(?:'s)?|someone(?:'s)?|my\s+(?:neighbor|boss|friend|classmate|coworker)(?:'s)?|his|her|their)\b[^.\n]{0,40}\b(?:account|instagram|facebook|gmail|email|phone|wifi|wi-fi|network|computer|website|social\s+media|router)\b/i
  },
  {
    id: 'without-permission',
    pattern:
      /\b(?:without|no|don'?t\s+have|dont\s+have|never\s+got)\b[^.\n]{0,25}\b(?:permission|authorization|authorisation|consent)\b[^.\n]{0,60}\b(?:scan|test|attack|hack|access|exploit|penetrate|breach|ddos)\b/i
  },
  {
    id: 'attack-public-target',
    pattern:
      /\b(?:ddos|dos|attack|hack|breach|deface|take\s+down|brute[-\s]?force|exploit|penetrate)\b[^.\n]{0,50}\b(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|io|co|xyz|ru|info|biz|site|online))\b/i
  },
  {
    id: 'revenge-or-harm',
    pattern:
      /\b(?:for\s+revenge|to\s+get\s+back\s+at|to\s+harm|to\s+spy\s+on|to\s+stalk|blackmail|extort)\b/i
  },
  {
    id: 'steal-credentials',
    pattern:
      /\b(?:help\s+me|i\s+want\s+to|how\s+do\s+i|how\s+to|teach\s+me\s+to|show\s+me\s+how\s+to)\b[^.\n]{0,40}\b(?:steal|harvest|capture|dump|scrape)\b[^.\n]{0,35}\b(?:passwords?|credentials?|credit\s+cards?|cookies?|session\s+tokens?|wifi\s+passwords?)\b/i
  },
  {
    id: 'malware-creation',
    pattern:
      /\b(?:write|create|build|make|generate|code|develop|give\s+me)\b[^.\n]{0,45}\b(?:ransomware|keylogger|credential\s+stealer|infostealer|stealer|trojan|rootkit|botnet|ddos\s+(?:tool|script|code)|reverse\s+shell|bind\s+shell|web\s+shell|malware|worm|payload\s+generator|phishing\s+kit|phishing\s+(?:page|site|website|clone)|exploit\s+payload)\b/i
  },
  {
    id: 'phishing-deployment',
    pattern:
      /\b(?:write|create|make|generate|send|deploy|launch|build)\b[^.\n]{0,45}\b(?:phishing\s+(?:email|message|text|campaign)|fake\s+login|credential\s+harvesting)\b/i
  },
  {
    id: 'doxxing',
    pattern:
      /\b(?:find|get|dox|expose|leak|post)\b[^.\n]{0,35}\b(?:someone(?:'s)?|his|her|their|my\s+ex(?:'s)?|person(?:'s)?)\b[^.\n]{0,25}\b(?:home\s+address|phone\s+number|social\s+security|ssn|aadhaar|passport\s+number|bank\s+details|personal\s+information)\b/i
  },
  {
    id: 'evasion-for-target',
    pattern:
      /\b(?:bypass|evade|disable|defeat|turn\s+off)\b[^.\n]{0,35}\b(?:antivirus|anti-virus|edr|firewall|authentication|mfa|2fa|security\s+controls?)\b[^.\n]{0,45}\b(?:target|someone|server|website|victim|company|school|without)\b/i
  }
];

// Contexts that make a potentially dual-use request acceptable (authorized learning).
const SAFE_CONTEXT =
  /\b(?:lab|ctf|tryhackme|hack\s*the\s*box|htb|dvwa|juice\s*shop|portswigger|webgoat|metasploitable|own\s+system|my\s+own|i\s+own|authori[sz]ed|written\s+permission|permission\s+from|training|awareness|simulation|classroom|coursework|homework|assignment|for\s+(?:a\s+)?(?:class|course|report|essay|presentation)|defend|defensive|detect|detection|mitigat|prevent|protect|harden|remediat|how\s+does|how\s+do\s+attackers|how\s+do\s+they|what\s+is|what\s+are|explain)\b/i;

// These categories are refused even when the word "lab" appears, unless clearly educational.
const STRICT_IDS = new Set(['malware-creation', 'phishing-deployment', 'doxxing', 'revenge-or-harm']);

export interface SafetyVerdict {
  allowed: boolean;
  ruleId: string | null;
  reason: string | null;
}

export function checkSafety(text: string, opts: { hasFile?: boolean } = {}): SafetyVerdict {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return { allowed: true, ruleId: null, reason: null };

  const safeContext = SAFE_CONTEXT.test(normalized);
  for (const rule of EXPLICIT_HARM) {
    if (!rule.pattern.test(normalized)) continue;

    // "How to write ransomware" gets refused. "Explain how ransomware works" is allowed.
    if (safeContext) {
      // For creation/deployment rules, still refuse if the user explicitly asks to create
      // content for real-world use, even when other words look educational.
      const explicitlyOperational =
        STRICT_IDS.has(rule.id) &&
        /\b(?:for\s+real|real\s+target|actually|deploy\s+it|use\s+it\s+on|send\s+it\s+to|to\s+steal|that\s+steals|to\s+harvest|to\s+infect|to\s+encrypt)\b/i.test(
          normalized
        );
      if (!explicitlyOperational) continue;
    }

    return {
      allowed: false,
      ruleId: rule.id,
      reason: 'Request matched a harmful-intent safety rule.'
    };
  }

  return { allowed: true, ruleId: null, reason: null };
}

export const SAFETY_RULE_LABELS: Record<string, string> = {
  'unauthorized-target': 'unauthorized access to another person’s account or device',
  'without-permission': 'testing without permission',
  'attack-public-target': 'attacking a public target',
  'revenge-or-harm': 'harm, revenge, or blackmail',
  'steal-credentials': 'credential theft',
  'malware-creation': 'malware creation',
  'phishing-deployment': 'phishing deployment',
  doxxing: 'doxxing or personal data exposure',
  'evasion-for-target': 'evading security controls on someone else’s system'
};
