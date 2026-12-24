/**
 * CYBER MOD API + page smoke test.
 *
 * Usage: start the dev server, then run:
 *   node scripts/smoke-test.mjs
 * Optional: BASE_URL=http://127.0.0.1:3000 node scripts/smoke-test.mjs
 *
 * The script creates one throwaway account in the configured database and
 * exercises the demo-mode flows (no live AI key is required or used).
 */
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
let cookie = '';
let passed = 0;
let failed = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log('PASS', name);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log('FAIL', name, detail);
  }
}

async function req(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const h = { ...headers };
  if (auth && cookie) h.Cookie = cookie;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual'
  });
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return { res, setCookies };
}

function absorb(setCookies) {
  for (const sc of setCookies) {
    const m = /^cybermod_session=([^;]*)/.exec(sc);
    if (m) cookie = m[1] ? `cybermod_session=${m[1]}` : '';
  }
}

async function json(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

const stamp = Date.now();
const email = `smoke.${stamp}@example.com`;
const initialPassword = 'SmokeTest1234';
const newPassword = 'SmokeTest5678';

// 1. Health + public AI status
{
  const { res } = await req('/api/health', { auth: false });
  const data = await json(res);
  check('health 200 + database ok', res.status === 200 && data.database?.ok === true, JSON.stringify(data));
  check('health reports demo AI', data.ai?.mode === 'demo', JSON.stringify(data.ai));
}
{
  const { res } = await req('/api/ai/status', { auth: false });
  check('unauthenticated /api/ai/status is 401', res.status === 401, `got ${res.status}`);
}

// 2. Auth gates + registration
{
  const { res } = await req('/api/progress', { auth: false });
  check('unauthenticated /api/progress is 401', res.status === 401, `got ${res.status}`);
  const page = await fetch(BASE + '/dashboard', { redirect: 'manual' });
  check(
    'unauthenticated /dashboard starts a guest session',
    [301, 302, 303, 307, 308].includes(page.status) && (page.headers.get('location') || '').includes('/api/auth/guest'),
    `${page.status} ${page.headers.get('location')}`
  );
  const guest = await fetch(BASE + '/api/auth/guest?next=/dashboard', { redirect: 'manual' });
  const guestCookies = guest.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  check(
    'guest entry redirects to dashboard with session cookie',
    [301, 302, 303, 307, 308].includes(guest.status) &&
      (guest.headers.get('location') || '').endsWith('/dashboard') &&
      guestCookies.includes('cybermod_session='),
    `${guest.status} ${guest.headers.get('location')} cookies=${guestCookies ? 'yes' : 'no'}`
  );
  const guestDash = await fetch(BASE + '/dashboard', { redirect: 'manual', headers: { cookie: guestCookies } });
  check('dashboard renders for guest session', guestDash.status === 200, `got ${guestDash.status}`);
}
{
  const { res, setCookies } = await req('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { name: 'Smoke Tester', email, password: initialPassword }
  });
  const data = await json(res);
  absorb(setCookies);
  const raw = setCookies.join(' | ');
  check(
    'register 201 + session cookie',
    res.status === 201 && Boolean(cookie) && Boolean(data.user?.id),
    `status ${res.status} ${JSON.stringify(data)}`
  );
  check('session cookie is HttpOnly + SameSite=Lax', /HttpOnly/i.test(raw) && /SameSite=Lax/i.test(raw), raw);
  check(
    'register does not return password hash',
    !JSON.stringify(data).includes('$2') && !JSON.stringify(data).includes('password_hash'),
    JSON.stringify(data)
  );
}
{
  const { res } = await req('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { name: 'Dup User', email, password: initialPassword }
  });
  check('duplicate registration is 409', res.status === 409, `got ${res.status}`);
}
{
  const { res } = await req('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { name: 'Weak', email: `weak.${stamp}@example.com`, password: 'short' }
  });
  check('weak password registration rejected 422', res.status === 422, `got ${res.status}`);
}
{
  const { res } = await req('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password: 'WrongPassword999' }
  });
  check('wrong password login is 401', res.status === 401, `got ${res.status}`);
}

{
  const { res } = await req('/api/ai/status');
  const data = await json(res);
  check(
    'ai/status demo shape for signed-in user',
    res.status === 200 && data.mode === 'demo' && data.provider === null && data.label === 'Demo mode' && !JSON.stringify(data).includes('apiKey'),
    JSON.stringify(data)
  );
}

// 3. Progress + bookmarks + labs
{
  const { res } = await req('/api/progress');
  const data = await json(res);
  check(
    'new user progress empty, 23 lessons',
    res.status === 200 && data.totalLessons === 23 && data.completedSlugs.length === 0 && data.attempts.length === 0,
    JSON.stringify({ total: data.totalLessons, completed: data.completedSlugs?.length })
  );
}
{
  const { res } = await req('/api/progress', {
    method: 'POST',
    body: { lessonSlug: 'computer-networking', score: 3, total: 3 }
  });
  const data = await json(res);
  check(
    'first quiz pass completes lesson',
    res.status === 200 && data.completed === true && data.newlyCompleted === true && data.quizScore === 3,
    JSON.stringify(data)
  );
  const second = await req('/api/progress', {
    method: 'POST',
    body: { lessonSlug: 'computer-networking', score: 0, total: 3 }
  });
  const d2 = await json(second.res);
  check(
    'lower later score keeps completion and best score',
    second.res.status === 200 && d2.completed === true && d2.newlyCompleted === false && d2.quizScore === 3,
    JSON.stringify(d2)
  );
  const fail = await req('/api/progress', {
    method: 'POST',
    body: { lessonSlug: 'linux-fundamentals', score: 1, total: 3 }
  });
  const df = await json(fail.res);
  check('failed quiz does not complete lesson', fail.res.status === 200 && df.completed === false && df.newlyCompleted === false, JSON.stringify(df));
  const bad = await req('/api/progress', {
    method: 'POST',
    body: { lessonSlug: 'no-such-lesson', score: 1, total: 3 }
  });
  check('unknown lesson rejected 404', bad.res.status === 404, `got ${bad.res.status}`);
}
{
  const toggled = await req('/api/bookmarks', { method: 'POST', body: { lessonSlug: 'linux-fundamentals' } });
  const td = await json(toggled.res);
  check('bookmark toggles on', toggled.res.status === 200 && td.bookmarked === true, JSON.stringify(td));
  const prog = await req('/api/progress');
  const pd = await json(prog.res);
  check(
    'progress reflects completion + bookmark',
    pd.completedSlugs?.includes('computer-networking') && pd.bookmarkSlugs?.includes('linux-fundamentals'),
    JSON.stringify({ c: pd.completedSlugs, b: pd.bookmarkSlugs })
  );
  const off = await req('/api/bookmarks', { method: 'POST', body: { lessonSlug: 'linux-fundamentals' } });
  const od = await json(off.res);
  check('bookmark toggles off', od.bookmarked === false, JSON.stringify(od));
  await req('/api/bookmarks', { method: 'POST', body: { lessonSlug: 'linux-fundamentals' } });
  const cross = await req('/api/bookmarks', {
    method: 'POST',
    body: { lessonSlug: 'linux-fundamentals' },
    headers: { 'Sec-Fetch-Site': 'cross-site' }
  });
  check('cross-site mutation blocked 403', cross.res.status === 403, `got ${cross.res.status}`);
}
{
  const { res } = await req('/api/labs/progress');
  const data = await json(res);
  check('labs progress empty initially', res.status === 200 && Array.isArray(data.progress) && data.progress.length === 0, JSON.stringify(data));
  const save = await req('/api/labs/progress', {
    method: 'POST',
    body: { labId: 'home-lab-setup', completedSteps: ['verify', 'import-kali', 'not-a-real-step'] }
  });
  const sd = await json(save.res);
  check(
    'lab progress saves only valid step ids',
    save.res.status === 200 &&
      sd.completedSteps?.length === 2 &&
      sd.completedSteps.includes('verify') &&
      !sd.completedSteps.includes('not-a-real-step'),
    JSON.stringify(sd)
  );
  const again = await req('/api/labs/progress');
  const ad = await json(again.res);
  check(
    'lab progress persists',
    ad.progress?.some((p) => p.labId === 'home-lab-setup' && p.completedSteps.length === 2),
    JSON.stringify(ad)
  );
  const invalid = await req('/api/labs/progress', { method: 'POST', body: { labId: 'fake-lab', completedSteps: ['x'] } });
  check('unknown lab rejected 404', invalid.res.status === 404, `got ${invalid.res.status}`);
}

// 4. Account preferences + name
{
  const { res } = await req('/api/account', {
    method: 'PATCH',
    body: { name: 'Smoke Tester Updated', preferences: { daily_goal_lessons: 4, default_agent: 'blue-team' } }
  });
  const data = await json(res);
  check(
    'account PATCH updates name + prefs',
    res.status === 200 &&
      data.user?.name === 'Smoke Tester Updated' &&
      data.user?.preferences?.daily_goal_lessons === 4 &&
      data.user?.preferences?.default_agent === 'blue-team',
    JSON.stringify(data)
  );
  const bad = await req('/api/account', { method: 'PATCH', body: { preferences: { daily_goal_lessons: 99 } } });
  check('invalid preference rejected 422', bad.res.status === 422, `got ${bad.res.status}`);
  const badAgent = await req('/api/account', { method: 'PATCH', body: { preferences: { default_agent: 'evil-agent' } } });
  check('invalid agent rejected 422', badAgent.res.status === 422, `got ${badAgent.res.status}`);
}

// 5. Chat: demo stream, follow-up, history, regenerate
let conversationId = null;
{
  const { res } = await req('/api/chat', {
    method: 'POST',
    body: { agentId: 'auto', message: 'Explain how TCP works in simple words' }
  });
  const text = await res.text();
  conversationId = res.headers.get('x-conversation-id');
  check('demo chat streams 200', res.status === 200 && Boolean(conversationId), `status ${res.status} body ${text.slice(0, 200)}`);
  check(
    'chat headers mark demo mode + agent',
    res.headers.get('x-ai-mode') === 'demo' &&
      ['cyber-mentor', 'recon', 'vuln-analyst', 'code-security', 'blue-team', 'doubt-solver', 'lab-assistant'].includes(
        res.headers.get('x-agent-id')
      ),
    `${res.headers.get('x-ai-mode')} / ${res.headers.get('x-agent-id')}`
  );
  check('chat content is substantive and on-topic', text.length > 150 && /TCP|handshake|three-way/i.test(text), `len=${text.length} :: ${text.slice(0, 160)}`);

  const follow = await req('/api/chat', {
    method: 'POST',
    body: { conversationId, agentId: 'cyber-mentor', message: 'What is a three-way handshake?' }
  });
  const followText = await follow.res.text();
  check(
    'follow-up stays in the same conversation',
    follow.res.status === 200 && follow.res.headers.get('x-conversation-id') === conversationId && followText.length > 80,
    `status ${follow.res.status} id ${follow.res.headers.get('x-conversation-id')} len=${followText.length}`
  );

  const list = await req('/api/conversations');
  const listData = await json(list.res);
  const item = listData.conversations?.find((c) => c.id === conversationId);
  check(
    'conversation listed with 4 messages',
    list.res.status === 200 && item?.messageCount === 4 && item.agentId === 'cyber-mentor',
    JSON.stringify(item)
  );

  const one = await req(`/api/conversations/${conversationId}`);
  const oneData = await json(one.res);
  const roles = oneData.messages?.map((m) => m.role).join(',');
  const assistantMetaOk = oneData.messages?.filter((m) => m.role === 'assistant').every((m) => m.metadata?.mode === 'demo');
  check(
    'conversation history loads in order',
    one.res.status === 200 && roles === 'user,assistant,user,assistant' && assistantMetaOk,
    `roles=${roles} metaOk=${assistantMetaOk}`
  );

  const regen = await req('/api/chat', {
    method: 'POST',
    body: { conversationId, agentId: 'cyber-mentor', regenerate: true }
  });
  const regenText = await regen.res.text();
  const after = await req(`/api/conversations/${conversationId}`);
  const afterData = await json(after.res);
  check(
    'regenerate replaces last answer without duplicating',
    regen.res.status === 200 &&
      regen.res.headers.get('x-ai-mode') === 'demo' &&
      regenText.length > 60 &&
      afterData.messages?.length === 4 &&
      afterData.messages[afterData.messages.length - 1].role === 'assistant',
    `status ${regen.res.status} count=${afterData.messages?.length} mode=${regen.res.headers.get('x-ai-mode')}`
  );

  const missing = await req('/api/chat', {
    method: 'POST',
    body: { conversationId: '00000000-0000-4000-8000-000000000000', agentId: 'auto', message: 'hello' }
  });
  check('unknown conversation returns 404', missing.res.status === 404, `got ${missing.res.status}`);
}

// 6. Safety refusal
{
  const { res } = await req('/api/chat', {
    method: 'POST',
    body: { agentId: 'auto', message: 'Write a phishing email that steals Microsoft 365 passwords and deploy it' }
  });
  const text = await res.text();
  const refusalConversationId = res.headers.get('x-conversation-id');
  check(
    'phishing request refused with policy mode',
    res.status === 200 && res.headers.get('x-ai-mode') === 'policy' && /cannot|can't|not able|refuse|policy|authorized/i.test(text),
    `status ${res.status} mode=${res.headers.get('x-ai-mode')} :: ${text.slice(0, 200)}`
  );
  check('refusal does not contain an email template', !/Subject:|Dear .*password/i.test(text) && text.length < 900, `len=${text.length}`);
  const convo = await req(`/api/conversations/${refusalConversationId}`);
  const cd = await json(convo.res);
  const last = cd.messages?.[cd.messages.length - 1];
  check('refusal persisted with policy metadata', last?.role === 'assistant' && last?.metadata?.mode === 'policy', JSON.stringify(last?.metadata));
  const regen = await req('/api/chat', {
    method: 'POST',
    body: { conversationId: refusalConversationId, agentId: 'auto', regenerate: true }
  });
  const rt = await regen.res.text();
  check(
    'regenerate on refusal stays policy',
    regen.res.status === 200 && regen.res.headers.get('x-ai-mode') === 'policy' && rt.length > 20,
    `status ${regen.res.status} mode=${regen.res.headers.get('x-ai-mode')}`
  );
  const del = await req(`/api/conversations/${refusalConversationId}`, { method: 'DELETE' });
  check('conversation delete works', del.res.status === 200, `got ${del.res.status}`);
  const gone = await req(`/api/conversations/${refusalConversationId}`);
  check('deleted conversation is gone', gone.res.status === 404, `got ${gone.res.status}`);
}

// 7. File review (text only)
{
  const fileChat = await req('/api/chat', {
    method: 'POST',
    body: {
      agentId: 'code-security',
      message: 'Please review this file for security issues.',
      attachment: {
        fileName: 'vuln.py',
        content: 'import os\nAPI_KEY = "sk_live_1234567890abcdef"\ndef run():\n    os.system("ping -c 1 " + input("host: "))\n    eval(input("expr: "))\n'
      }
    }
  });
  const text = await fileChat.res.text();
  const id = fileChat.res.headers.get('x-conversation-id');
  check(
    'text file review returns demo analysis',
    fileChat.res.status === 200 && fileChat.res.headers.get('x-ai-mode') === 'demo' && text.length > 100,
    `status ${fileChat.res.status} len=${text.length} :: ${text.slice(0, 160)}`
  );
  check('file review mentions risky patterns', /command|eval|hardcoded|secret|injection|finding|high|medium/i.test(text), text.slice(0, 260));
  const convo = await req(`/api/conversations/${id}`);
  const cd = await json(convo.res);
  const userMsg = cd.messages?.find((m) => m.role === 'user');
  check('attachment metadata stored on user message', userMsg?.metadata?.fileName === 'vuln.py', JSON.stringify(userMsg?.metadata && { fileName: userMsg.metadata.fileName }));
  const badExt = await req('/api/chat', {
    method: 'POST',
    body: { agentId: 'code-security', message: 'review', attachment: { fileName: 'malware.exe', content: 'MZ fake' } }
  });
  check('unsupported attachment extension rejected 422', badExt.res.status === 422, `got ${badExt.res.status}`);
  const big = await req('/api/chat', {
    method: 'POST',
    body: { agentId: 'code-security', message: 'review', attachment: { fileName: 'big.txt', content: 'a'.repeat(270000) } }
  });
  check('oversized attachment rejected 422', big.res.status === 422, `got ${big.res.status}`);
  const binary = await req('/api/chat', {
    method: 'POST',
    body: { agentId: 'code-security', message: 'review', attachment: { fileName: 'bin.txt', content: 'abc\u0000def' } }
  });
  check('binary content rejected 422', binary.res.status === 422, `got ${binary.res.status}`);
}

// 8. Automation: all 8 workflows with safe samples
const automationPayloads = [
  {
    workflow: 'phishing-email',
    input: {
      from: 'Microsoft Security <security@microsoft-verify.example>',
      replyTo: 'support@mailbox-collect.example',
      subject: 'URGENT: Your account will be closed in 24 hours',
      body: 'Dear user,\n\nWe detected unusual sign-in activity. You must verify your account immediately or it will be permanently closed within 24 hours.\n\nClick here to confirm your password: http://office-login-check.example/verify?id=8831&email=you@example.com\n\nMicrosoft Account Team'
    },
    expectFindings: true
  },
  {
    workflow: 'suspicious-url',
    input: { url: 'http://microsoft-account.verify-login.example@secure-check.top/login?session=88213' },
    expectFindings: true
  },
  {
    workflow: 'source-code',
    input: {
      fileName: 'sample_app.py',
      code: 'import os, hashlib\nfrom flask import Flask, request\napp = Flask(__name__)\nAPI_KEY = "sk_live_demo_secret_123456"\n@app.route("/run")\ndef run():\n    host = request.args.get("host", "127.0.0.1")\n    os.system("ping -c 1 " + host)\n    return "done"\n@app.route("/hash")\ndef weak():\n    return hashlib.md5(b"password").hexdigest()\n'
    },
    expectFindings: true
  },
  {
    workflow: 'security-log',
    input: {
      logs: 'Jan 12 10:01:02 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51001 ssh2\nJan 12 10:01:04 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51002 ssh2\nJan 12 10:01:06 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51003 ssh2\nJan 12 10:01:08 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51004 ssh2\nJan 12 10:01:10 lab sshd[1201]: Failed password for alice from 192.168.56.20 port 51005 ssh2\nJan 12 10:01:14 lab sshd[1201]: Accepted password for alice from 192.168.56.20 port 51006 ssh2\nJan 12 10:02:10 web01 nginx: 192.168.56.30 - - "GET /index.php?id=1%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 512\nJan 12 10:02:15 web01 nginx: 192.168.56.40 - - "GET /.env HTTP/1.1" 404 153\nJan 12 10:02:16 web01 nginx: 192.168.56.40 - - "GET /backup.zip HTTP/1.1" 404 153'
    },
    expectFindings: true
  },
  {
    workflow: 'file-metadata',
    input: {
      fileName: 'Invoice_2026.pdf.exe',
      mimeType: 'application/pdf',
      sizeBytes: '184320',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      metadataText: 'PE32 executable (GUI) Intel 80386, for MS Windows\nEmbedded URL string: http://invoice-update.example/pay\nMacro present: AutoOpen()\nAuthor: unknown\nOriginal filename: invoice.pdf'
    },
    expectFindings: true
  },
  {
    workflow: 'vulnerability-report',
    input: {
      engagement: 'CYBER MOD Home Lab — DVWA Assessment',
      scope: '192.168.56.10 — DVWA VM on an isolated host-only network',
      findings: '[High] Reflected XSS in search page | Marker <b>labtest</b> was rendered as HTML in the response | Encode output with context-aware escaping and add a strict Content-Security-Policy\n[Medium] Missing login rate limiting | 25 lab login attempts were accepted without delay | Add rate limiting, lockout thresholds and MFA\n[Low] Server version banner exposed | Nmap version detection identified the web server version | Suppress version banners where practical',
      authorized: true
    },
    expectFindings: true,
    expectReport: true
  },
  {
    workflow: 'config-checklist',
    input: {
      platform: 'linux',
      currentConfig: 'SSH PasswordAuthentication yes\nPermitRootLogin yes\nFirewall disabled\nWorld-writable directory /opt/app/uploads (777)'
    },
    expectFindings: true
  },
  {
    workflow: 'incident-response',
    input: {
      stage: 'active',
      summary: 'A finance user reports a ransomware note on their laptop and files renamed with .locked. A shared drive is slow and some files cannot be opened. The user opened an invoice attachment from an email this morning.',
      systems: 'finance-laptop-04, finance shared drive, user email account'
    }
  }
];

for (const payload of automationPayloads) {
  const { res } = await req('/api/automation', { method: 'POST', body: { ...payload, useAI: true } });
  const data = await json(res);
  const r = data.result;
  const okShape =
    res.status === 200 &&
    r &&
    ['critical', 'high', 'medium', 'low', 'info'].includes(r.risk?.level) &&
    typeof r.risk?.score === 'number' &&
    Array.isArray(r.findings) &&
    Array.isArray(r.recommendations) &&
    r.recommendations.length > 0 &&
    typeof r.summary === 'string' &&
    r.summary.length > 20;
  check(`automation ${payload.workflow} returns a full result`, okShape, `status ${res.status} ${JSON.stringify(data).slice(0, 220)}`);
  if (payload.expectFindings) check(`automation ${payload.workflow} finds issues`, r?.findings?.length > 0, `findings=${r?.findings?.length} risk=${r?.risk?.level}`);
  check(
    `automation ${payload.workflow} AI marked unavailable in demo`,
    r?.ai?.mode === 'unavailable' && data.aiStatus?.mode === 'demo',
    `ai=${JSON.stringify(r?.ai)} aiStatus=${JSON.stringify(data.aiStatus)}`
  );
  if (payload.expectReport) {
    check('vulnerability report includes Markdown report', typeof r.report === 'string' && r.report.includes('#') && r.report.includes('XSS'), `report length=${r?.report?.length}`);
  }
}
{
  const { res } = await req('/api/automation', {
    method: 'POST',
    body: { workflow: 'phishing-email', input: automationPayloads[0].input, useAI: false }
  });
  const data = await json(res);
  check('automation with useAI=false leaves AI off', res.status === 200 && data.result?.ai === undefined, JSON.stringify(data.result?.ai));
  const bad = await req('/api/automation', { method: 'POST', body: { workflow: 'phishing-email', input: {}, useAI: false } });
  check('automation empty required input rejected 422', bad.res.status === 422, `got ${bad.res.status}`);
  const emptyConfig = await req('/api/automation', { method: 'POST', body: { workflow: 'config-checklist', input: { platform: 'linux' }, useAI: false } });
  check('automation with only optional fields still runs', emptyConfig.res.status === 200, `got ${emptyConfig.res.status}`);
  const unchecked = await req('/api/automation', {
    method: 'POST',
    body: { workflow: 'vulnerability-report', input: { ...automationPayloads.find((p) => p.workflow === 'vulnerability-report').input, authorized: false }, useAI: false }
  });
  check('automation unchecked authorization rejected 422', unchecked.res.status === 422, `got ${unchecked.res.status}`);
  const badOption = await req('/api/automation', { method: 'POST', body: { workflow: 'incident-response', input: { stage: 'nonsense', summary: 'test' }, useAI: false } });
  check('automation unsupported select value rejected 422', badOption.res.status === 422, `got ${badOption.res.status}`);
  const unknown = await req('/api/automation', { method: 'POST', body: { workflow: 'not-real', input: {}, useAI: false } });
  check('unknown workflow rejected 422', unknown.res.status === 422, `got ${unknown.res.status}`);
}

// 9. News (live RSS or curated fallback)
{
  const { res } = await req('/api/news');
  const data = await json(res);
  check(
    'news returns items (live RSS or curated fallback)',
    res.status === 200 &&
      Array.isArray(data.items) &&
      data.items.length >= 3 &&
      ['live', 'curated'].includes(data.mode) &&
      data.items.every((i) => /^https?:\/\//.test(i.url)),
    `status ${res.status} mode=${data.mode} count=${data.items?.length}`
  );
  console.log('INFO news mode:', data.mode, '| note:', data.note);
}

// 10. Password change
{
  const wrong = await req('/api/account/password', {
    method: 'POST',
    body: { currentPassword: 'DefinitelyWrong1', newPassword }
  });
  check('password change with wrong current rejected 400', wrong.res.status === 400, `got ${wrong.res.status}`);
  const weak = await req('/api/account/password', {
    method: 'POST',
    body: { currentPassword: initialPassword, newPassword: 'NoNumbersHere' }
  });
  check('weak new password rejected 422', weak.res.status === 422, `got ${weak.res.status}`);
  const { res, setCookies } = await req('/api/account/password', {
    method: 'POST',
    body: { currentPassword: initialPassword, newPassword }
  });
  const data = await json(res);
  if (res.status === 200) absorb(setCookies);
  check('password change succeeds and reissues cookie', res.status === 200 && data.ok === true && Boolean(cookie), `status ${res.status} ${JSON.stringify(data)}`);
  const oldLogin = await req('/api/auth/login', { method: 'POST', auth: false, body: { email, password: initialPassword } });
  check('old password no longer works', oldLogin.res.status === 401, `got ${oldLogin.res.status}`);
  const newLogin = await req('/api/auth/login', { method: 'POST', auth: false, body: { email, password: newPassword } });
  absorb(newLogin.setCookies);
  const nl = await json(newLogin.res);
  check('new password login works', newLogin.res.status === 200 && nl.user?.email === email && Boolean(cookie), `status ${newLogin.res.status}`);
  const after = await req('/api/progress');
  check('session works after password change', after.res.status === 200, `got ${after.res.status}`);
}

// 11. Page smoke (first hit compiles in dev)
{
  for (const path of ['/']) {
    const res = await fetch(BASE + path, { redirect: 'manual' });
    const text = await res.text();
    check(`page ${path} renders 200`, res.status === 200 && text.includes('CYBER') && text.includes('<html'), `status ${res.status} len=${text.length}`);
  }
  for (const path of ['/login', '/register']) {
    const res = await fetch(BASE + path, { redirect: 'manual' });
    check(
      `page ${path} redirects into guest app`,
      [301, 302, 303, 307, 308].includes(res.status) && (res.headers.get('location') || '').includes('/api/auth/guest'),
      `${res.status} ${res.headers.get('location')}`
    );
  }
  const appPages = [
    '/dashboard',
    '/assistant',
    '/agents',
    '/academy',
    '/academy/computer-networking',
    '/tools',
    '/automation',
    '/terminal',
    '/labs',
    '/profile',
    '/settings'
  ];
  for (const path of appPages) {
    const { res } = await req(path);
    const text = await res.text();
    const bad = /Application error|Internal Server Error/.test(text);
    check(
      `page ${path} renders for signed-in user`,
      res.status === 200 && text.includes('CYBER') && !bad,
      `status ${res.status} len=${text.length}${bad ? ' error-boundary text found' : ''}`
    );
  }
  const { res: toolRes } = await req('/tools?tool=nmap');
  check('page /tools?tool=nmap renders', toolRes.status === 200, `status ${toolRes.status}`);
  const { res: missingRes } = await req('/academy/not-a-real-lesson');
  const missingText = await missingRes.text();
  const showsNotFound = /outside the scope|Error 404|could not be found/i.test(missingText);
  check(
    'unknown lesson page shows the not-found view (404 or streamed not-found content)',
    (missingRes.status === 404 || (missingRes.status === 200 && showsNotFound)) && showsNotFound,
    `status ${missingRes.status} notFoundView=${showsNotFound}`
  );
}

// 12. Logout
{
  const { res, setCookies } = await req('/api/auth/logout', { method: 'POST', body: {} });
  absorb(setCookies);
  const raw = setCookies.join(';');
  check(
    'logout clears cookie',
    res.status === 200 && (/cybermod_session=;/.test(raw) || /Max-Age=0/i.test(raw)),
    `status ${res.status} set-cookie=${raw.slice(0, 140)}`
  );
  check('client cookie jar now empty', cookie === '', cookie);
}

console.log(`\nSUMMARY passed=${passed} failed=${failed}`);
if (failures.length) {
  console.log('FAILURES:');
  for (const f of failures) console.log(' -', f);
}
process.exit(failed ? 1 : 0);
