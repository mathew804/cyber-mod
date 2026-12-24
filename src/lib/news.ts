import 'server-only';

export interface NewsItem {
  title: string;
  source: string;
  url: string;
  publishedAt: string | null;
  summary?: string;
}

export interface NewsResult {
  items: NewsItem[];
  mode: 'live' | 'curated';
  fetchedAt: string;
  note: string;
}

const CURATED: NewsItem[] = [
  {
    title: 'CISA Known Exploited Vulnerabilities Catalog',
    source: 'CISA',
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    publishedAt: null,
    summary: 'Track vulnerabilities confirmed as exploited in the wild. Use it to prioritise patching.'
  },
  {
    title: 'CISA Cybersecurity Advisories',
    source: 'CISA',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
    publishedAt: null,
    summary: 'Official alerts and advisories on active threats and mitigations.'
  },
  {
    title: 'SANS Internet Storm Center — Diary',
    source: 'SANS ISC',
    url: 'https://isc.sans.edu/diary/',
    publishedAt: null,
    summary: 'Daily hands-on analysis from defenders around the world.'
  },
  {
    title: 'The Hacker News',
    source: 'The Hacker News',
    url: 'https://thehackernews.com/',
    publishedAt: null,
    summary: 'Breaking cybersecurity news, vulnerability reports and threat research.'
  },
  {
    title: 'BleepingComputer — Security',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/',
    publishedAt: null,
    summary: 'Practical coverage of breaches, malware campaigns and patches.'
  },
  {
    title: 'OWASP Top 10 (2021)',
    source: 'OWASP',
    url: 'https://owasp.org/www-project-top-ten/',
    publishedAt: null,
    summary: 'Reference page for web application security risk categories.'
  }
];

type NewsGlobal = typeof globalThis & {
  __cybermodNewsCache?: { data: NewsResult; expiresAt: number };
};
const newsGlobal = globalThis as NewsGlobal;
const CACHE_MS = 15 * 60 * 1000;

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFeed(xml: string, source: string, limit: number): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const block of blocks) {
    const rawTitle = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    const rawLink =
      block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)?.[1] ??
      block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ??
      '';
    const rawDate = block.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)?.[1] ?? '';
    const rawDescription = block.match(/<(?:description|summary)[^>]*>([\s\S]*?)<\/(?:description|summary)>/i)?.[1] ?? '';
    const title = decodeXml(rawTitle);
    const url = decodeXml(rawLink);
    if (!title || !/^https?:\/\//i.test(url)) continue;
    const date = rawDate ? new Date(decodeXml(rawDate)) : null;
    const summary = decodeXml(rawDescription).slice(0, 190);
    items.push({
      title,
      source,
      url,
      publishedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
      summary: summary || undefined
    });
    if (items.length >= limit) break;
  }
  return items;
}

async function fetchFeed(url: string, source: string, limit: number): Promise<NewsItem[]> {
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'CYBER MOD News Bot (educational dashboard)', accept: 'application/rss+xml, application/xml, text/xml, */*' },
      signal: AbortSignal.timeout(3500),
      cache: 'no-store'
    });
    if (!response.ok) return [];
    const text = await response.text();
    if (text.length > 600_000) return parseFeed(text.slice(0, 600_000), source, limit);
    return parseFeed(text, source, limit);
  } catch {
    return [];
  }
}

export async function getSecurityNews(): Promise<NewsResult> {
  const cached = newsGlobal.__cybermodNewsCache;
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  const feeds = await Promise.allSettled([
    fetchFeed('https://www.cisa.gov/cybersecurity-advisories/all.xml', 'CISA', 4),
    fetchFeed('https://feeds.feedburner.com/TheHackersNews', 'The Hacker News', 4),
    fetchFeed('https://www.bleepingcomputer.com/feed/', 'BleepingComputer', 2)
  ]);
  const live = feeds.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
  // Sort newest first when dates exist, then keep a mix from the three feeds.
  live.sort((a, b) => (b.publishedAt ? Date.parse(b.publishedAt) : 0) - (a.publishedAt ? Date.parse(a.publishedAt) : 0));
  const selected: NewsItem[] = [];
  const seen = new Set<string>();
  for (const item of live) {
    const key = item.url.replace(/\/+$/, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    selected.push(item);
    if (selected.length >= 6) break;
  }

  const data: NewsResult = selected.length > 0
    ? { items: selected, mode: 'live', fetchedAt: new Date().toISOString(), note: 'Headlines are fetched from public RSS feeds. Links open the original publisher.' }
    : { items: CURATED, mode: 'curated', fetchedAt: new Date().toISOString(), note: 'Live feeds could not be reached, so these curated security resources are shown instead.' };

  newsGlobal.__cybermodNewsCache = { data, expiresAt: Date.now() + CACHE_MS };
  return data;
}
