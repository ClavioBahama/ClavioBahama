import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const LOGIN = 'ClavioBahama';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const API = 'https://api.github.com';
const OUT = process.cwd();

const REPOS = [
  'freelamz',
  'Bahamaflix',
  'bahama-solution-ecommerce',
  'saudesexual',
  'Cadastro',
  'BahamaStudio',
  'PTP_CSharp',
  'PHP_Consumo_API',
  'Aprender-A-Programar',
  'Bravura',
  'portfolio',
  'port-f-lio',
  'lelio_chemane',
];

const LANG_COLORS = {
  JavaScript: '#F1E05A',
  TypeScript: '#3178C6',
  HTML: '#E34F26',
  CSS: '#563D7C',
  'C#': '#178600',
  PHP: '#4F5D95',
  Python: '#3572A5',
  Java: '#B07219',
  Shell: '#89E051',
  SCSS: '#C6538C',
  Vue: '#41B883',
  Markdown: '#083FA1',
  JSON: '#6B7280',
};

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

async function api(url) {
  const r = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ClavioBahama-profile-cards',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!r.ok) throw new Error(`${url} -> ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

function wrap(text, maxChars = 56, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const joined = words.join(' ');
    if (joined.length > lines.join(' ').length) {
      let last = lines[maxLines - 1];
      if (last.length > maxChars - 1) last = `${last.slice(0, maxChars - 1)}…`;
      else last = `${last.replace(/[\s,.;:]+$/, '')}…`;
      lines[maxLines - 1] = last;
    }
  }
  return lines.slice(0, maxLines);
}

const svgHead = (w, h, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">\n` +
  `  <defs>\n` +
  `    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">\n` +
  `      <stop offset="0%" stop-color="#22D3EE"/>\n` +
  `      <stop offset="100%" stop-color="#A78BFA"/>\n` +
  `    </linearGradient>\n` +
  `    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">\n` +
  `      <stop offset="0%" stop-color="#0D0B1F"/>\n` +
  `      <stop offset="100%" stop-color="#161231"/>\n` +
  `    </linearGradient>\n` +
  `  </defs>\n` +
  `  <style>\n` +
  `    text { font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif; }\n` +
  `  </style>\n`;

const frame = (w, h) =>
  `  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="url(#bg)" stroke="#2D1B69"/>\n`;

const repoIcon = (x, y) =>
  `  <g transform="translate(${x},${y})" fill="none" stroke="#A78BFA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">\n` +
  `    <path d="M4 2.5h9.5a1.5 1.5 0 0 1 1.5 1.5v11H5.5A1.5 1.5 0 0 1 4 14V2.5Z"/>\n` +
  `    <path d="M4 14a1.5 1.5 0 0 1 1.5-1.5H15"/>\n` +
  `    <path d="M7 5.5h5M7 8h3.5"/>\n` +
  `  </g>\n`;

const starIcon = (x, y) =>
  `  <path transform="translate(${x},${y})" fill="#A78BFA" d="m7 0 2.1 4.3 4.7.7-3.4 3.3.8 4.7L7 11.2 2.8 13l.8-4.7L0 5l4.7-.7L7 0Z"/>\n`;

const forkIcon = (x, y) =>
  `  <g transform="translate(${x},${y})" fill="none" stroke="#C4B5FD" stroke-width="1.5" stroke-linecap="round">\n` +
  `    <circle cx="3.5" cy="2.5" r="1.8"/><circle cx="10.5" cy="2.5" r="1.8"/><circle cx="7" cy="11.5" r="1.8"/>\n` +
  `    <path d="M3.5 4.3v1.4a3 3 0 0 0 3 3h1a3 3 0 0 0 3-3V4.3M7 8.7v1"/>\n` +
  `  </g>\n`;

function repoCard(repo) {
  const w = 400;
  const h = 132;
  const title = wrap(repo.name, 30, 1)[0];
  const desc = wrap(repo.description, 55, 2);
  const lang = repo.language || '—';
  const langColor = LANG_COLORS[lang] || '#A78BFA';
  const out = [svgHead(w, h, `${repo.name} — ${lang}`), frame(w, h)];
  out.push(`  <rect x="0.5" y="10" width="4" height="${h - 20}" rx="2" fill="url(#accent)"/>\n`);
  out.push(repoIcon(18, 19));
  out.push(`  <text x="44" y="32" font-size="17" font-weight="700" fill="#22D3EE">${esc(title)}</text>\n`);
  desc.forEach((line, i) => {
    out.push(`  <text x="20" y="${58 + i * 17}" font-size="11.5" fill="#C4B5FD">${esc(line)}</text>\n`);
  });
  out.push(`  <line x1="20" y1="${h - 34}" x2="${w - 20}" y2="${h - 34}" stroke="#2D1B69" stroke-width="0.8"/>\n`);
  out.push(`  <circle cx="25" cy="${h - 18}" r="4" fill="${langColor}"/>\n`);
  out.push(`  <text x="34" y="${h - 14}" font-size="11.5" fill="#C4B5FD">${esc(lang)}</text>\n`);
  out.push(starIcon(215, h - 25));
  out.push(`  <text x="233" y="${h - 14}" font-size="11.5" fill="#A78BFA">${repo.stargazers_count}</text>\n`);
  out.push(forkIcon(285, h - 25));
  out.push(`  <text x="303" y="${h - 14}" font-size="11.5" fill="#A78BFA">${repo.forks_count}</text>\n`);
  out.push('</svg>\n');
  return out.join('');
}

function statsCard(user, totals) {
  const w = 440;
  const h = 168;
  const cells = [
    ['REPOSITORIES', totals.repos],
    ['FOLLOWERS', user.followers],
    ['STARS', totals.stars],
    ['FORKS', totals.forks],
  ];
  const out = [svgHead(w, h, 'GitHub stats'), frame(w, h)];
  out.push(`  <rect x="0.5" y="10" width="4" height="${h - 20}" rx="2" fill="url(#accent)"/>\n`);
  out.push(`  <text x="22" y="32" font-size="15" font-weight="700" fill="#22D3EE">${esc(user.name || LOGIN)}</text>\n`);
  out.push(`  <text x="22" y="48" font-size="10.5" fill="#C4B5FD">GitHub activity at a glance</text>\n`);
  cells.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 22 + col * 208;
    const y = 70 + row * 46;
    out.push(`  <rect x="${x}" y="${y}" width="192" height="38" rx="7" fill="#1B1236" stroke="#2D1B69" stroke-width="0.8"/>\n`);
    out.push(`  <text x="${x + 12}" y="${y + 25}" font-size="18" font-weight="700" fill="#22D3EE">${value}</text>\n`);
    out.push(`  <text x="${x + 72}" y="${y + 24}" font-size="10" letter-spacing="0.8" fill="#A78BFA">${label}</text>\n`);
  });
  out.push('</svg>\n');
  return out.join('');
}

function languagesCard(entries) {
  const w = 440;
  const h = 44 + entries.length * 22 + 14;
  const max = entries[0]?.bytes || 1;
  const total = entries.reduce((s, e) => s + e.bytes, 0) || 1;
  const out = [svgHead(w, h, 'Top languages'), frame(w, h)];
  out.push(`  <rect x="0.5" y="10" width="4" height="${h - 20}" rx="2" fill="url(#accent)"/>\n`);
  out.push(`  <text x="22" y="30" font-size="15" font-weight="700" fill="#22D3EE">Top Languages</text>\n`);
  for (let i = 0; i < Math.min(entries.length, 8); i++) {
    const e = entries[i];
    const y = 48 + i * 22;
    const pct = ((e.bytes / total) * 100).toFixed(1);
    const barW = Math.max(4, Math.round((e.bytes / max) * 150));
    out.push(`  <circle cx="26" cy="${y + 7}" r="4" fill="${e.color}"/>\n`);
    out.push(`  <text x="36" y="${y + 11}" font-size="11.5" fill="#C4B5FD">${esc(e.name)}</text>\n`);
    out.push(`  <rect x="150" y="${y + 1}" width="180" height="9" rx="4.5" fill="#1B1236"/>\n`);
    out.push(`  <rect x="150" y="${y + 1}" width="${barW}" height="9" rx="4.5" fill="${e.color}"/>\n`);
    out.push(`  <text x="${w - 20}" y="${y + 11}" font-size="11" text-anchor="end" fill="#A78BFA">${pct}%</text>\n`);
  }
  out.push('</svg>\n');
  return out.join('');
}

function activityCard(calendar) {
  const weeks = calendar?.weeks || [];
  const cell = 12;
  const gap = 3;
  const step = cell + gap;
  const left = 34;
  const top = 60;
  const w = left + weeks.length * step + 22;
  const h = top + 7 * step + 20;
  const colors = ['#1B1236', '#164E63', '#0E7490', '#22D3EE', '#A78BFA'];
  const levels = { NONE: 0, LIGHT: 1, MODERATE: 2, HIGH: 3, HIGHEST: 4 };
  const out = [svgHead(w, h, 'Contribution activity'), frame(w, h)];
  out.push(`  <rect x="0.5" y="10" width="4" height="${h - 20}" rx="2" fill="url(#accent)"/>\n`);
  out.push(`  <text x="22" y="30" font-size="15" font-weight="700" fill="#22D3EE">Contribution Activity</text>\n`);
  out.push(`  <text x="22" y="47" font-size="11.5" fill="#C4B5FD">${calendar.totalContributions} contributions in the last year</text>\n`);
  weeks.forEach((week, wi) => {
    week.contributionDays.forEach((day, di) => {
      const level = levels[day.contributionLevel] ?? Math.min(4, Math.max(0, Number(day.contributionLevel) || 0));
      const count = day.contributionCount || 0;
      const fill = count === 0 ? colors[0] : colors[level];
      out.push(`  <rect x="${left + wi * step}" y="${top + di * step}" width="${cell}" height="${cell}" rx="2" fill="${fill}"><title>${esc(day.date)}: ${count}</title></rect>\n`);
    });
  });
  out.push('</svg>\n');
  return out.join('');
}

async function main() {
  const user = await api(`${API}/users/${LOGIN}`);
  const allRepos = await api(`${API}/users/${LOGIN}/repos?per_page=100&type=owner&sort=updated`);
  const byName = new Map(allRepos.map((r) => [r.name.toLowerCase(), r]));

  await mkdir(path.join(OUT, 'assets', 'cards'), { recursive: true });

  for (const name of REPOS) {
    const repo = byName.get(name.toLowerCase());
    if (!repo) throw new Error(`Repo not found: ${name}`);
    await writeFile(path.join(OUT, 'assets', 'cards', `${name.toLowerCase()}.svg`), repoCard(repo), 'utf8');
  }

  const totals = {
    repos: user.public_repos,
    stars: allRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0),
    forks: allRepos.reduce((s, r) => s + (r.forks_count || 0), 0),
  };
  await writeFile(path.join(OUT, 'assets', 'stats.svg'), statsCard(user, totals), 'utf8');

  const bytes = new Map();
  const ownRepos = allRepos.filter((r) => !r.fork);
  for (const r of ownRepos) {
    let langs = {};
    try {
      langs = await api(`${API}/repos/${LOGIN}/${encodeURIComponent(r.name)}/languages`);
    } catch {
      continue;
    }
    for (const [lang, size] of Object.entries(langs)) {
      bytes.set(lang, (bytes.get(lang) || 0) + size);
    }
  }
  const entries = [...bytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, size]) => ({ name, bytes: size, color: LANG_COLORS[name] || '#A78BFA' }));
  await writeFile(path.join(OUT, 'assets', 'top-langs.svg'), languagesCard(entries), 'utf8');

  const gql = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'ClavioBahama-profile-cards',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
    body: JSON.stringify({
      query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`,
      variables: { login: LOGIN },
    }),
  });
  if (!gql.ok) throw new Error(`GraphQL -> ${gql.status}`);
  const gqlData = await gql.json();
  if (gqlData.errors) throw new Error(`GraphQL errors: ${JSON.stringify(gqlData.errors).slice(0, 300)}`);
  const calendar = gqlData.data.user.contributionsCollection.contributionCalendar;
  await writeFile(path.join(OUT, 'assets', 'activity.svg'), activityCard(calendar), 'utf8');

  console.log(`Generated ${REPOS.length} repo cards + stats, top-langs and activity SVGs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
