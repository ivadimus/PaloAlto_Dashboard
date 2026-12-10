/* Panorama ACC redesign: working prototype.
   Plain JavaScript, no build step. All data is local and illustrative
   (Network tab numbers come from the original ACC screenshot). */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- helpers ---------------- */
const fb = gb => gb >= 1000 ? (gb / 1000).toFixed(1) + ' TB' : gb >= 1 ? gb.toFixed(1) + ' GB' : gb * 1000 >= 1 ? Math.round(gb * 1000) + ' MB' : (gb * 1e6).toFixed(1) + ' kB';
const fn = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chev = d => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>`;
const U2 = chev('M2 6.5l4-4 4 4M2 10.5l4-4 4 4'), U1 = chev('M2 8.5l4-4 4 4'), D1 = chev('M2 4l4 4 4-4');
const SEV = { 5: ['Critical', 'var(--c5)', U2], 4: ['High', 'var(--c4)', U2], 3: ['Medium', 'var(--c3)', U1], 2: ['Low', 'var(--c1)', D1], 1: ['Low', 'var(--c1)', D1] };
const sev = r => `<span class="rk rk${Math.max(r, 2)}">${SEV[r][2]}${r} · ${SEV[r][0]}</span>`;
const sevWord = r => `<span class="rk rk${Math.max(r, 2)}">${SEV[r][2]}${SEV[r][0]}</span>`;
const ALERT = { 5: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="var(--c5)"/><path d="M8 4.2v4.6" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="11.4" r="1.15" fill="#fff"/></svg>',
  4: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.3l7 12.6H1z" fill="var(--c3)" stroke="var(--c3)" stroke-width="1" stroke-linejoin="round"/><path d="M8 5.6v4" stroke="#2a1d00" stroke-width="1.9" stroke-linecap="round"/><circle cx="8" cy="11.8" r="1.05" fill="#2a1d00"/></svg>' };
const ICON = {
  gear: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.4" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" stroke="currentColor" stroke-width="1.6"/></svg>',
  shield: '<svg viewBox="0 0 16 16"><path d="M8 1.5l5.5 2v4c0 3.3-2.3 5.9-5.5 7-3.2-1.1-5.5-3.7-5.5-7v-4z" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M5.5 8l1.8 1.8L10.8 6.3" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
  bolt: '<svg viewBox="0 0 16 16"><path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>',
  apps: '<svg viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="9" y="2" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="2" y="9" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="9" y="9" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  user: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5.5" r="3" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M2.5 14c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  bug: '<svg viewBox="0 0 16 16"><ellipse cx="8" cy="9" rx="3.5" ry="4.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M8 4.5V2.5M4.5 7H2M11.5 7H14M4.5 11H2M11.5 11H14" stroke="currentColor" stroke-width="1.5"/></svg>',
  block: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M3.8 12.2l8.4-8.4" stroke="currentColor" stroke-width="1.5"/></svg>',
  tunnel: '<svg viewBox="0 0 16 16"><path d="M2 14V8a6 6 0 0112 0v6" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5.5 14V9a2.5 2.5 0 015 0v5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  globe: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" fill="none"/><ellipse cx="8" cy="8" rx="2.6" ry="6" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M2 8h12" stroke="currentColor" stroke-width="1.5"/></svg>',
  lock: '<svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>'
};

/* ---------------- data ---------------- */
const TIME = [['Past hour', 1], ['Past 24 hours', 22], ['Past 7 days', 140]];
const DEV = [['All NGFWs (32)', 1, 32], ['HQ cluster (4)', .35, 4], ['Branch offices (28)', .65, 28], ['Lab firewall (1)', .002, 1]];
const LAB = () => S.dev === 3;
// [app, category, risk, GB, sessions, threats, files]  (from the original screenshot; facebook-chat sessions illustrative)
const APPS = [
  ['web-browsing', 'general-internet', 4, 908.4, 2.4e6, 0, 0], ['http-audio', 'media', 4, 888.3, 100.2e3, 0, 0],
  ['http-video', 'media', 4, 701.7, 999.4e3, 0, 0], ['bittorrent', 'file-sharing', 5, 251.6, 877.6e3, 0, 0],
  ['ms-ds-smbv2', 'business-systems', 3, 166, 10.1e6, 0, 0], ['facebook-chat', 'collaboration', 3, 131.9, 212e3, 0, 0],
  ['ftp', 'file-sharing', 5, 94.9, 1.6e6, 858, 21.9e3], ['smtp', 'collaboration', 5, 89.9, 4.4e6, 0, 0],
  ['ms-ds-smbv1', 'business-systems', 3, 48.8, 1.9e6, 0, 0], ['unknown-udp', 'unknown', 1, 46.2, 962.4e3, 0, 0]
].map(([app, cat, risk, gb, ses, thr, files]) => ({ app, cat, risk, gb, ses, thr, files }));
const APPINFO = {
  'bittorrent': 'Peer-to-peer file sharing. Evasive, can tunnel other apps, often used to move pirated or malicious files.',
  'ftp': 'Legacy file transfer with passwords in clear text. Transfers files, has known vulnerabilities.',
  'smtp': 'Email delivery. Needed by mail servers, risky from regular workstations (spam bots, data leaks).',
  'web-browsing': 'Plain HTTP browsing. High volume, usually expected traffic.',
  'http-audio': 'Audio streaming over HTTP.', 'http-video': 'Video streaming over HTTP.',
  'ms-ds-smbv2': 'Windows file sharing inside the network.', 'ms-ds-smbv1': 'Old Windows file sharing protocol. Exploited by WannaCry; should be retired.',
  'facebook-chat': 'Social media messaging.', 'unknown-udp': 'UDP traffic the firewall could not identify.'
};
const USERS = [
  { user: 'Unidentified', gb: 3500, thr: 108.2e3, apps: 46, bad: true },
  { user: 'ab-1-0-112-73', gb: .101, thr: 0, apps: 20 }, { user: 'ab-1-0-4-187', gb: .009, thr: 0, apps: 7 },
  { user: 'ab-172-15-19-75', gb: 22.5e-6, thr: 0, apps: 3 }
];
const RISK = { dns: 3, ssl: 4, msrpc: 3, 'unknown-tcp': 1, ftp: 5, quic: 2, tor: 4, teamviewer: 4, psiphon: 5 };
const CAT = { dns: 'networking', ssl: 'networking', msrpc: 'business-systems', 'unknown-tcp': 'unknown', ftp: 'file-sharing', quic: 'general-internet', tor: 'networking', teamviewer: 'networking', psiphon: 'networking' };
const THREATS = [
  ['Suspicious DNS query (C2 domain)', 'spyware', 5, 'dns', 41.2e3, 'sinkhole'], ['SSL invalid certificate', 'vulnerability', 3, 'ssl', 24.6e3, 'alert'],
  ['DNS tunneling', 'spyware', 4, 'dns', 17.1e3, 'alert'], ['MS-RPC endpoint scan', 'scan', 3, 'msrpc', 14.1e3, 'reset-both'],
  ['TCP port sweep', 'scan', 2, 'unknown-tcp', 10.3e3, 'alert'], ['FTP brute-force login', 'brute-force', 4, 'ftp', 512, 'alert'],
  ['Win32 trojan in FTP download', 'virus', 5, 'ftp', 214, 'alert'], ['FTP bounce scan', 'scan', 3, 'ftp', 132, 'alert']
].map(([name, type, s, app, n, action]) => ({ name, type, s, app, n, action, risk: RISK[app], cat: CAT[app] }));
const BLOCKED = [
  ['quic', 'Application', 'Block-QUIC', 5.2e3, 'quic'], ['Suspicious DNS (sinkholed)', 'Threat', 'Anti-Spyware: default', 3.1e3, 'dns'],
  ['tor', 'Application', 'Block-anonymizers', 1.4e3, 'tor'], ['MS-RPC scan (reset)', 'Threat', 'Vulnerability: strict', 1.2e3, 'msrpc'],
  ['malware (URL category)', 'URL', 'URL Filtering: default', 1.1e3], ['teamviewer', 'Application', 'Block-remote-access', 900, 'teamviewer'],
  ['phishing (URL category)', 'URL', 'URL Filtering: default', 700], ['psiphon', 'Application', 'Block-anonymizers', 600, 'psiphon']
].map(([what, type, rule, n, app]) => ({ what, type, rule, n, app, risk: app ? RISK[app] : null, cat: app ? CAT[app] : null }));
const TUNNELS = [['tlv-branch-01', 'IPSec', 42.1, 18.2e3, true], ['dc-backup', 'GRE', 3.2, 640, true], ['cloud-overlay', 'VXLAN', .8, 1.1e3, false]];
const GATEWAYS = [['gw-tel-aviv', 'EMEA', 188, 18], ['gw-frankfurt', 'EMEA', 96, 31], ['gw-virginia', 'US-East', 84, 92], ['gw-singapore', 'APAC', 44, 140]];
const SSL = [['Pinned-certificate apps', "Can't decrypt (technical)", 520], ['financial-services', 'Excluded by policy (privacy)', 410], ['Unsupported cipher', "Can't decrypt (technical)", 220], ['health-and-medicine', 'Excluded by policy (privacy)', 180]];

// All findings, ranked. The first three are the cards; the rest live in "View all".
const FINDINGS = [
  [5, 'Traffic with no user', '3.5 TB · 108.2k threats', 'Set up User-ID', 'uid', ''],
  [5, 'Risk-5 apps allowed', '436.4 GB · bittorrent, ftp, smtp', 'Create blocking rule', 'rule', ''],
  [4, 'Threats inside ftp', '858 threats · 21.9k files', 'Investigate threats', 'investigate', ''],
  [4, 'DNS queries to C2 domains', '41.2k queries · 14 hosts · sinkholed', 'Review hosts', 'goto', 'threats|app:dns'],
  [4, 'DNS tunneling only alerted', '17.1k events · traffic allowed', 'Review threat', 'goto', 'threats|app:dns'],
  [4, 'SMBv1 still in use', '48.8 GB · 1.9M sessions', 'View app', 'appd', 'ms-ds-smbv1'],
  [4, 'Tunnel not inspected', 'cloud-overlay · VXLAN', 'Open Tunnels', 'goto', 'tunnels'],
  [4, 'SSL traffic not decryptable', '23% · pinned certificates, old ciphers', 'Open SSL', 'goto', 'ssl'],
  [4, 'Vulnerability profile set to alert', '24.6k events allowed', 'Open Threats', 'goto', 'threats'],
  [4, 'Internal port sweep', '10.3k probes · 3 hosts', 'Open Threats', 'goto', 'threats|app:unknown-tcp'],
  [3, 'Risk index above usual', '3.6 vs 2.8 · rising since 05:00', 'See drivers', 'driver', '1'],
  [3, 'Slow GlobalProtect gateway', 'gw-singapore · 140 ms', 'Open GlobalProtect', 'goto', 'gp'],
  [3, 'Unidentified UDP traffic', '46.2 GB · 962.4k sessions', 'View app', 'appd', 'unknown-udp'],
  [3, 'Social media volume', 'facebook-chat · 131.9 GB', 'View app', 'appd', 'facebook-chat'],
  [3, 'Decryption exclusions', '15% of SSL · privacy categories', 'Open SSL', 'goto', 'ssl']
];
const LAB_FINDINGS = [FINDINGS[11], FINDINGS[13]];
const FILTERS = {
  r4: ['Risk ≥ 4', r => r.risk == null || r.risk >= 4],
  r5: ['Risk = 5', r => r.risk == null || r.risk === 5],
  unid: ['User: Unidentified', r => r.user == null || r.user === 'Unidentified']
};
const getF = id => {
  if (FILTERS[id]) return FILTERS[id];
  const [k, v] = id.split(':');
  if (k === 'cat') return ['Category: ' + v, r => r.cat === undefined || r.cat === v];
  if (k === 'app') return ['App: ' + v, r => r.app === undefined || r.app === v];
  return ['?', () => true];
};

/* ---------------- state ---------------- */
const S = { view: 'after', tab: 'network', time: 0, dev: 0, filters: [], cols: { gb: true, ses: true, thr: true, files: true }, sort: 'risk', rule: 'none', uid: 'none', ruleApps: [], collapsed: (() => { try { return localStorage.getItem('acc-attn') === '1'; } catch (e) { return false; } })(), fsev: 0 };
const k = () => TIME[S.time][1] * DEV[S.dev][1];
const pass = r => S.filters.every(id => getF(id)[1](r));

/* ---------------- toast ---------------- */
let tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }

/* ---------------- navigation rail ---------------- */
const NAV = [
  ['Dashboard', '<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>'],
  ['ACC', '<circle cx="8" cy="8" r="6"/><path d="M8 2v6h6"/>'],
  ['Monitor', '<path d="M1.5 9h3l2-5 3 9 2-4h3"/>'],
  ['Policies', '<path d="M8 1.5l5.5 2v4c0 3.3-2.3 5.9-5.5 7-3.2-1.1-5.5-3.7-5.5-7v-4z"/>'],
  ['Objects', '<path d="M8 1.5l6 3.2v6.6L8 14.5l-6-3.2V4.7zM2 4.7l6 3.2 6-3.2M8 7.9v6.6"/>'],
  ['Network', '<circle cx="8" cy="8" r="6"/><ellipse cx="8" cy="8" rx="2.6" ry="6"/><path d="M2 8h12"/>'],
  ['Device', '<rect x="2" y="2.5" width="12" height="4.5" rx="1"/><rect x="2" y="9" width="12" height="4.5" rx="1"/><path d="M4.5 4.7h1M4.5 11.2h1"/>'],
  ['Panorama', '<path d="M8 2l6 3-6 3-6-3zM2 8l6 3 6-3M2 11l6 3 6-3"/>']
];
const svgNav = p => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
$('#nav').innerHTML = NAV.map(([n, p]) => `<button class="${n === 'ACC' ? 'on' : ''}" data-act="nav" data-arg="${n}" aria-label="${n}" title="${n}" ${n === 'ACC' ? 'aria-current="page"' : ''}>${svgNav(p)}</button>`).join('');
$('#flyout').insertAdjacentHTML('beforeend', NAV.map(([n, p]) => `<button class="${n === 'ACC' ? 'on' : ''}" data-act="nav" data-arg="${n}">${svgNav(p)}${n === 'ACC' ? 'Application Command Center' : n}</button>`).join(''));

/* risk model: index = 0.40·App + 0.35·Threats + 0.25·Blind spots.
   share of rise = weight × shift / total rise (0.25·1.7 + 0.40·0.6 + 0.35·0.4 = 0.805) */
const FACTORS = [
  [1, 'No user', 'Blind spots', 25, '4.0', '1.7', 53],
  [2, 'Risk-5 apps', 'App risk', 40, '3.6', '0.6', 30],
  [3, 'ftp threats', 'Threats', 35, '3.3', '0.4', 17]
];
const BANDS = [['Low', 0, 1], ['Guarded', 1, 2], ['Moderate', 2, 3], ['Elevated', 3, 4], ['Critical', 4, 5]];
/* ---------------- risk gauge + trend (static) ---------------- */
(function riskScale() {
  const V = 3.6, U = 2.8, pc = x => (x / 5 * 100) + '%';
  const draw = v => {
    $('#rBase').style.width = pc(Math.min(v, U));
    $('#rRise').style.left = pc(U); $('#rRise').style.width = pc(Math.max(0, v - U));
    $('#rMk').style.left = pc(v);
    $('#rv').textContent = v.toFixed(1);
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) draw(V); else { const DELAY = 1000, D = 1600; let t0; const step = t => { t0 = t0 || t; const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3); draw(V * e); if (p < 1) requestAnimationFrame(step); }; draw(0); setTimeout(() => requestAnimationFrame(step), DELAY); }
  const v = [2.8, 2.7, 2.8, 2.9, 2.8, 2.7, 2.8, 2.9, 2.9, 2.8, 2.8, 2.9, 2.9, 3.0, 3.0, 3.1, 3.2, 3.2, 3.3, 3.4, 3.4, 3.5, 3.6, 3.6];
  const u = [2.7, 2.6, 2.6, 2.6, 2.6, 2.7, 2.7, 2.8, 2.9, 2.9, 2.9, 2.9, 2.9, 2.9, 2.9, 2.9, 2.9, 2.9, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8];
  const W = 196, H = 62, lo = 2.4, hi = 3.8, y = x => H - 6 - (x - lo) / (hi - lo) * (H - 12), X = i => 2 + i * (W - 8) / (v.length - 1);
  const line = v.map((x, i) => `${X(i)},${y(x)}`).join(' ');
  $('#spark').innerHTML = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3d" stop-opacity=".3"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></linearGradient></defs><polyline points="${u.map((x, i) => `${X(i)},${y(x)}`).join(' ')}" fill="none" stroke="#93a3b4" stroke-dasharray="3 3"/><polygon id="spArea" points="${X(0)},${H} ${line} ${X(v.length - 1)},${H}" fill="url(#sg)"/><polyline id="spLine" points="${line}" fill="none" stroke="#ff8a3d" stroke-width="2"/><circle id="spDot" cx="${X(v.length - 1)}" cy="${y(3.6)}" r="3.5" fill="#fff"/>`;
  const sl = $('#spLine'); sl.style.setProperty('--len', Math.ceil(sl.getTotalLength()) + 1);
  if (!still) { document.body.classList.add('intro'); setTimeout(() => document.body.classList.remove('intro'), 9000); }
  $('#drivers').innerHTML = '<span class="drvh">What drove the +0.8</span>' + FACTORS
    .map(([n, l, f, w, now, d, p]) => `<button data-act="driver" data-arg="${n}" title="Show finding ${n}"><span class="num">${n}</span><span class="dl">${l}</span><span class="pc">${p}%</span><small class="fv">${f} ${now} (+${d})</small></button>`).join('');
})();

/* ---------------- header menus ---------------- */
function renderMenus() {
  $('#mTime').innerHTML = TIME.map(([l], i) => `<button role="menuitemradio" aria-checked="${i === S.time}" class="${i === S.time ? 'on' : ''}" data-act="time" data-arg="${i}">${l}</button>`).join('');
  $('#mDev').innerHTML = DEV.map(([l], i) => `<button role="menuitemradio" aria-checked="${i === S.dev}" class="${i === S.dev ? 'on' : ''}" data-act="dev" data-arg="${i}">${l}</button>`).join('');
  $('#mExp').innerHTML = `<button role="menuitem" data-act="toast" data-arg="PDF report generated for the current view (prototype)">PDF report</button><button role="menuitem" data-act="toast" data-arg="CSV of the current tab downloaded (prototype)">CSV of this tab</button>`;
  const opts = [['r4'], ['r5'], ['cat:file-sharing'], ['unid'], ['app:ftp']].map(([id]) => id).filter(id => !S.filters.includes(id));
  $('#mAdd').innerHTML = '<div class="lbl">Quick filters</div>' + (opts.length ? opts.map(id => `<button role="menuitem" data-act="addf" data-arg="${id}">${getF(id)[0]}</button>`).join('') : '<div class="lbl">All quick filters applied</div>');
  $('#lTime').textContent = TIME[S.time][0];
  $('#lDev').textContent = DEV[S.dev][0];
  $('#scope').textContent = `Panorama · ${DEV[S.dev][2]} managed firewalls`;
}

/* ---------------- tabs ---------------- */
const TABS = () => [
  ['network', 'Network', 'globe', fb(USERS.reduce((a, u) => a + u.gb, 0) * k()), '#5d7a99'],
  ['threats', 'Threats', 'bug', fn(108.2e3 * k()), 'var(--c5)', '#ff8fa3'],
  ['blocked', 'Blocked', 'block', fn(14.2e3 * k()), '#5d7a99'],
  ['tunnels', 'Tunnels', 'tunnel', '3 · 1 uninspected', 'var(--c3)'],
  ['gp', 'GlobalProtect', 'user', (n => n + (n === 1 ? ' user' : ' users'))(Math.max(1, Math.round(412 * DEV[S.dev][1]))), '#5d7a99'],
  ['ssl', 'SSL', 'lock', '62% decrypted', 'var(--c3)']
];
function renderTabs() {
  $('#tabs').innerHTML = TABS().map(([id, n, ic, v, c, vc]) => `<button class="tile" role="tab" id="tab-${id}" aria-selected="${S.tab === id}" tabindex="${S.tab === id ? 0 : -1}" data-act="tab" data-arg="${id}"><span class="ti" style="color:${c}">${ICON[ic]}</span><span><b>${n}</b><small${vc ? ` style="color:${vc}"` : ''}>${v}</small></span></button>`).join('');
}

/* ---------------- filters ---------------- */
function renderChips() {
  $('#chipList').innerHTML = S.filters.length
    ? S.filters.map(id => `<span class="chip">${esc(getF(id)[0])}<button data-act="rmf" data-arg="${id}" aria-label="Remove filter ${esc(getF(id)[0])}">×</button></span>`).join('') + `<button class="addf" style="color:var(--mu);font-weight:500" data-act="clearf">Clear all</button>`
    : '<span style="color:var(--mu);font-size:12px">None</span>';
}

/* ---------------- findings ---------------- */
function renderFindings() {
  const K = k(), act = (icon, label, a, arg = '', pin = '') => `<button class="go" data-act="${a}" data-arg="${arg}" ${pin}><i>${ICON[icon]}</i>${label}</button>`;
  const sec = (label, a, arg = '') => `<button class="sec" data-act="${a}" data-arg="${arg}">${label}</button>`;
  const head = (n, s) => `<div class="tp"><span class="num">${n}</span><span class="caps" style="color:${s === 5 ? '#ffb3c0' : s === 0 ? '#9ff0cb' : '#f5d98a'}">${s === 0 ? '<span style="color:var(--mint)">' + U1 + '</span>' : `<span class="alrt">${ALERT[s] || SEV[s][2]}</span>`}${s === 0 ? 'In progress' : SEV[s][0]}</span></div>`;
  let c1, c2;
  if (S.uid === 'none') c1 = `<div class="card fc c" id="f1">${head(1, 5)}<b class="t">Traffic with no user</b><div class="k">${fb(3500 * K)}<small style="color:#ffb3c0">${fn(108.2e3 * K)} threats</small></div><p>99% of traffic isn’t mapped to a person, so threats can’t be traced to anyone.</p><div class="act">${act('gear', 'Set up User-ID', 'uid')}${sec('View traffic', 'addf', 'unid')}</div></div>`;
  else c1 = `<div class="card fc ok" id="f1">${head(1, 0)}<b class="t">User-ID setup started</b><div class="k">2 zones<small style="color:#9ff0cb">${S.uidSrc}</small></div><p>Names will replace “Unidentified” as new logs arrive. Check this card again in 24 hours.</p><div class="act"><span class="st">✓ Pending commit</span>${sec('Undo', 'uidUndo')}</div></div>`;
  if (S.rule === 'none') c2 = `<div class="card fc c" id="f2">${head(2, 5)}<b class="t">Risk-5 apps allowed</b><div class="k">${fb(436.4 * K)}<small style="color:#ffb3c0">3 apps</small></div><p>bittorrent · ftp · smtp. Current policy lets them through.</p><div class="act">${act('shield', 'Create blocking rule', 'rule', '', 'data-pin="7"')}${sec('Filter', 'addf', 'r5')}</div></div>`;
  else if (S.rule === 'pending') c2 = `<div class="card fc h" id="f2">${head(2, 4).replace('High', 'Pending commit')}<b class="t">Rule added to candidate config</b><div class="k">${S.ruleApps.length} apps<small style="color:#f5d98a">not pushed yet</small></div><p>Nothing is blocked yet. Commit to push the rule to ${DEV[S.dev][2]} firewalls.</p><div class="act">${act('up', 'Commit and push', 'commit', '', 'data-pin="7"')}${sec('Edit rule', 'rule')}</div></div>`;
  else c2 = `<div class="card fc ok" id="f2">${head(2, 0).replace('In progress', 'Resolved')}<b class="t">Risk-5 apps blocked</b><div class="k">${S.ruleApps.length} apps<small style="color:#9ff0cb">${S.ruleApps.join(' · ')}</small></div><p>Rule “${esc(S.ruleName)}” is live on ${DEV[S.dev][2]} firewalls. New sessions are denied.</p><div class="act"><span class="st" data-pin="7">✓ Pushed</span>${sec('View in Policies', 'toast', 'Policies is outside the scope of this prototype')}</div></div>`;
  const c3 = `<div class="card fc h" id="f3">${head(3, 4)}<b class="t">Threats inside ftp</b><div class="k">${fn(858 * K)}<small style="color:#f5d98a">${fn(21.9e3 * K)} files</small></div><p>The only top-10 app with detected threats. Most were only logged, not blocked.</p><div class="act">${act('bolt', 'Investigate threats', 'investigate')}${sec('Details', 'appd', 'ftp')}</div></div>`;
  $('#findings').innerHTML = c1 + c2 + c3;
}

/* ---------------- lower row per tab ---------------- */
const card = (icon, bg, fg, title, sub, right, body) => `<div class="card"><div class="wh"><span class="ic" style="background:${bg};color:${fg}">${ICON[icon]}</span><span><b>${title}</b><small>${sub}</small></span>${right ? `<span class="r">${right}</span>` : ''}</div>${body}</div>`;
const emptyRow = cols => `<tr><td colspan="${cols}" class="empty">No rows match these filters. <button class="addf" data-act="clearf">Clear filters</button></td></tr>`;
const bars = (rows, color) => { const max = Math.max(...rows.map(r => r[1]), 1); return `<div class="bars">${rows.map(([l, v, txt, c]) => `<div><span>${l}</span><i style="width:${Math.max(2, v / max * 100)}%;background:${c || color}"></i><span>${txt}</span></div>`).join('')}</div>`; };
const dd = (id, label, val) => `<span class="ddw"><button class="ghost" data-menu="${id}" aria-haspopup="true" aria-expanded="false"><em>${label}</em> ${val} <svg width="10" height="10" viewBox="0 0 12 12"><path d="M2 4l4 4 4-4" stroke="currentColor" stroke-width="1.8" fill="none"/></svg></button><div class="menu" id="${id}" role="menu"></div></span>`;
const COLS = { gb: ['Bytes', fb], ses: ['Sessions', fn], thr: ['Threats', fn], files: ['Files', fn] };

function lowerNetwork() {
  const K = k(), vis = Object.keys(COLS).filter(c => S.cols[c]);
  if (S.sort !== 'risk' && !S.cols[S.sort]) S.sort = 'risk';
  const m = S.sort !== 'risk' ? S.sort : vis[0];   // metric that gets the inline bar
  let rows = APPS.filter(pass);
  rows.sort((a, b) => S.sort === 'risk' ? (b.risk - a.risk) || (b[m] - a[m]) : (b[m] - a[m]));
  const max = Math.max(...APPS.map(a => a[m]), 1);
  const cell = (a, key) => `<td class="n ${key === 'thr' && a.thr ? 'hot' : ''}">${COLS[key][1](a[key] * K)}${key === m ? `<span class="bar" style="width:${Math.max(2, a[key] / max * 56)}px"></span>` : ''}</td>`;
  const tbody = rows.length ? rows.map(a => `<tr class="${a.risk === 5 ? 'crit' : ''}" data-act="appd" data-arg="${a.app}" tabindex="0"><td class="nm">${a.app}<span class="sub">${a.cat}</span></td><td>${sev(a.risk)}</td>${vis.map(c => cell(a, c)).join('')}</tr>`).join('') : emptyRow(2 + vis.length);
  // treemap by category (from filtered apps)
  const cats = {};
  for (const a of rows) { const c = cats[a.cat] || (cats[a.cat] = { gb: 0, risk: 0, apps: [] }); c.gb += a.gb; c.risk = Math.max(c.risk, a.risk); c.apps.push(a.app); }
  const list = Object.entries(cats).sort((a, b) => b[1].gb - a[1].gb).slice(0, 5), cmax = Math.max(...list.map(([, c]) => c.gb), 1);
  const catF = S.filters.find(f => f.startsWith('cat:'));
  const tm = list.length ? `<div class="cbars">${list.map(([n, c]) => `<button class="${catF && catF !== 'cat:' + n ? 'dim' : ''}" data-act="addf" data-arg="cat:${n}" title="Filter by ${n}: ${c.apps.join(', ')}"><span class="cl">${n}</span><span class="ct"><i style="width:${Math.max(2, c.gb / cmax * 100)}%;background:${c.risk >= 5 ? 'var(--c5)' : '#5d7a99'}"></i></span><span class="cv2">${fb(c.gb * K)}</span></button>`).join('')}</div>` : '';
  const crit = rows.filter(a => a.risk === 5), critGb = crit.reduce((t, a) => t + a.gb, 0);
  const left = card('apps', '#203a5c', '#9cc8ff', crit.length ? `${crit.length} critical-risk app${crit.length > 1 ? 's' : ''} carry ${fb(critGb * K)}` : 'No critical-risk apps in view', 'Application usage · ' + (S.sort === 'risk' ? 'sorted by risk, then ' + COLS[m][0].toLowerCase() : 'sorted by ' + COLS[m][0].toLowerCase()),
    `<span data-pin="3" style="display:flex;gap:10px">${dd('mCols', 'Columns', vis.length === 4 ? 'All' : vis.length + ' of 4')}${dd('mSort', 'Sort', S.sort === 'risk' ? 'Risk' : COLS[S.sort][0])}</span>`,
    `<div data-pin="4">${tm}<div class="lgd" style="margin-top:4px"><span>By category · <i style="background:var(--c5)"></i>contains critical-risk apps · click a bar to filter</span></div></div>
     <div class="tscroll" data-pin="5"><table class="t"><thead><tr><th>Application</th><th>Risk</th>${vis.map(c => `<th class="n">${COLS[c][0]}</th>`).join('')}</tr></thead><tbody>${tbody}</tbody></table></div>
     <div class="foot"><span>${rows.length} of ${APPS.length} top applications · 46 in total${rows.length > 6 ? ' · scroll for more' : ''}</span><button data-act="toast" data-arg="Full application list is outside the scope of this prototype">All applications ›</button></div>`);
  const users = USERS.filter(pass), umax = USERS[0].gb;
  const ub = users.map(u => `<tr class="${u.bad ? 'bad crit' : ''}" ${u.bad ? 'data-pin="6"' : ''} data-act="${u.bad ? 'uid' : 'toast'}" data-arg="${u.bad ? '' : 'User details are outside the scope of this prototype'}" tabindex="0"><td>${u.bad ? `<b style="color:#ff8fa3">Unidentified</b> <span class="rk rk5 mini">${U2}Critical</span><span class="sub" style="color:#d6a3ad">IP addresses not mapped to a person</span>` : `<span class="nm">${u.user}</span>`}</td><td class="n">${fb(u.gb * K)}<span class="bar" style="width:${Math.max(1, u.gb / umax * 56)}px"></span></td><td class="n ${u.thr ? 'hot' : ''}">${fn(u.thr * K)}</td><td class="n">${u.apps}</td></tr>`).join('') || emptyRow(4);
  const right = card('user', '#5a1f33', '#ff9db0', S.uid === 'none' ? '99% of traffic has no user' : 'User-ID setup pending commit', 'User activity · who generates the traffic', '',
    `<table class="t"><thead><tr><th>User</th><th class="n">Bytes</th><th class="n">Threats</th><th class="n">Apps</th></tr></thead><tbody>${ub}</tbody></table>
     <div class="note">${S.uid === 'none' ? 'Until User-ID is set up, per-person investigation covers only 1% of traffic.' : 'User-ID setup is pending commit. Names will appear as new logs arrive.'}</div>
     <div class="foot"><span>Next: Source IP · Destination IP</span><button data-act="toast" data-arg="Full user list is outside the scope of this prototype">All users ›</button></div>`);
  return left + right;
}
function lowerThreats() {
  const K = k(), rows = THREATS.filter(pass).sort((a, b) => b.n - a.n);
  const pill = a => a === 'alert' ? `<span class="pillst" style="color:#f5d98a;border-color:rgba(245,194,66,.5)">alert · allowed</span>` : `<span class="pillst" style="color:#9ff0cb;border-color:rgba(62,230,160,.5)">${a} · blocked</span>`;
  const body = rows.length ? rows.map(t => `<tr class="${t.s === 5 ? 'crit' : ''}" data-act="thrd" data-arg="${THREATS.indexOf(t)}" tabindex="0"><td class="nm">${t.name}<span class="sub">${t.type}</span></td><td>${sevWord(t.s)}</td><td>${t.app}</td><td class="n">${fn(t.n * K)}</td><td>${pill(t.action)}</td></tr>`).join('') : emptyRow(5);
  const by = {}; rows.forEach(t => by[t.app] = (by[t.app] || 0) + t.n);
  const alerted = rows.filter(t => t.action === 'alert').reduce((s, t) => s + t.n, 0), all = rows.reduce((s, t) => s + t.n, 0) || 1;
  return card('bug', '#5a1f33', '#ff9db0', `${Math.round(alerted / all * 100)}% of threats were only logged, not blocked`, 'Threat activity · top threats by count', '', `<table class="t"><thead><tr><th>Threat</th><th>Severity</th><th>Application</th><th class="n">Count</th><th>Action</th></tr></thead><tbody>${body}</tbody></table>`)
    + card('apps', '#203a5c', '#9cc8ff', 'Threats by application', 'Where threats travel', '', `${bars(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([a, n]) => [a, n, fn(n * K), RISK[a] >= 5 ? 'var(--c5)' : '#5d7a99']))}
      <div class="note">“Alert” means the firewall logged the threat but let the traffic through. Switching Security profile actions to reset-both or drop would block them.</div>
      <div class="foot"><span>Profiles: Anti-Spyware, Vulnerability, Antivirus</span><button data-act="toast" data-arg="Security profiles are outside the scope of this prototype">Review profiles ›</button></div>`);
}
function lowerBlocked() {
  const K = k(), rows = BLOCKED.filter(pass);
  const body = rows.length ? rows.map(b => `<tr data-act="toast" data-arg="Log drill-down is outside the scope of this prototype" tabindex="0"><td class="nm">${b.what}</td><td>${b.type}</td><td>${b.rule}</td><td class="n">${fn(b.n * K)}</td></tr>`).join('') : emptyRow(4);
  const t = {}; rows.forEach(b => t[b.type] = (t[b.type] || 0) + b.n);
  return card('block', '#1d4a3a', '#7ff0be', `${fn(rows.reduce((t, b) => t + b.n, 0) * K)} blocked: policy is working`, 'Blocked activity · what the firewall stopped', '', `<table class="t"><thead><tr><th>Blocked</th><th>Type</th><th>Rule or profile</th><th class="n">Count</th></tr></thead><tbody>${body}</tbody></table>`)
    + card('shield', '#203a5c', '#9cc8ff', 'Blocked by type', 'Applications, threats, URLs', '', `${bars(Object.entries(t).map(([l, n]) => [l, n, fn(n * K)]), '#5d7a99')}<div class="note" style="border-color:rgba(62,230,160,.4);background:rgba(20,80,55,.25);color:#bdf3da">Blocked is good news: policy worked. Use this tab to check nothing business-critical is blocked by mistake.</div>`);
}
function lowerTunnels() {
  const K = k();
  const body = TUNNELS.map(([n, t, gb, s, on]) => `<tr tabindex="0" data-act="toast" data-arg="Tunnel details are outside the scope of this prototype"><td class="nm">${n}</td><td>${t}</td><td class="n">${fb(gb * K)}</td><td class="n">${fn(s * K)}</td><td>${on ? '<span class="pillst" style="color:#9ff0cb;border-color:rgba(62,230,160,.5)">Inspected</span>' : '<span class="pillst" style="color:#f5d98a;border-color:rgba(245,194,66,.5)">Not inspected</span>'}</td></tr>`).join('');
  return card('tunnel', '#203a5c', '#9cc8ff', '1 of 3 tunnels is not inspected', 'Tunnel activity · IPSec, GRE and VXLAN', '', `<table class="t"><thead><tr><th>Tunnel</th><th>Type</th><th class="n">Bytes</th><th class="n">Sessions</th><th>Content inspection</th></tr></thead><tbody>${body}</tbody></table>`)
    + card('shield', '#5a4416', '#f5d98a', 'Tunnel inspection', '2 of 3 tunnels inspected', '', `${bars([['Inspected', 2, '2'], ['Not inspected', 1, '1', 'var(--c3)']], '#5d7a99')}<div class="note">Traffic inside an uninspected tunnel is invisible to threat prevention.</div><div class="act" style="margin-top:0"><button class="go" data-act="toast" data-arg="Inspection policy for cloud-overlay added to candidate config (prototype)"><i>${ICON.shield}</i>Enable inspection for cloud-overlay</button></div>`);
}
function lowerGP() {
  const d = DEV[S.dev][1];
  const body = GATEWAYS.map(([g, r, u, l]) => `<tr tabindex="0" data-act="toast" data-arg="Gateway details are outside the scope of this prototype"><td class="nm">${g}</td><td>${r}</td><td class="n">${Math.round(u * d)}</td><td class="n" style="${l > 100 ? 'color:#f5d98a;font-weight:700' : ''}">${l} ms</td></tr>`).join('');
  return card('globe', '#203a5c', '#9cc8ff', 'One gateway is slow: gw-singapore, 140 ms', 'GlobalProtect · remote users by gateway', '', `<table class="t"><thead><tr><th>Gateway</th><th>Region</th><th class="n">Users</th><th class="n">Avg latency</th></tr></thead><tbody>${body}</tbody></table>`)
    + card('user', '#1d4a3a', '#7ff0be', 'Connection method', 'How remote users connect', '', `${bars([['Always-on', 318 * d, String(Math.round(318 * d))], ['On-demand', 94 * d, String(Math.round(94 * d))]], '#5d7a99')}<div class="note" style="border-color:rgba(62,230,160,.4);background:rgba(20,80,55,.25);color:#bdf3da">Remote users are identified: User-ID works for GlobalProtect. The gap in finding 1 is the office network.</div>`);
}
function lowerSSL() {
  const K = k();
  const body = SSL.map(([d, r, gb]) => `<tr tabindex="0" data-act="toast" data-arg="Decryption policy is outside the scope of this prototype"><td class="nm">${d}</td><td>${r}</td><td class="n">${fb(gb * K)}</td></tr>`).join('');
  return card('lock', '#5a4416', '#f5d98a', '38% of encrypted traffic isn’t inspected', 'SSL · traffic not decrypted', '', `<table class="t"><thead><tr><th>Destination</th><th>Reason</th><th class="n">Bytes</th></tr></thead><tbody>${body}</tbody></table>`)
    + card('lock', '#203a5c', '#9cc8ff', 'Decryption coverage', 'Share of SSL/TLS traffic', '', `${bars([['Decrypted', 62, '62%', '#5d7a99'], ["Can't decrypt", 23, '23%', 'var(--c3)'], ['Excluded by policy', 15, '15%', '#5d7a99']])}<div class="note">Threats can hide in the 38% the firewall can’t see inside. Privacy exclusions are expected; technical failures are worth fixing.</div>`);
}
const LOWER = { network: lowerNetwork, threats: lowerThreats, blocked: lowerBlocked, tunnels: lowerTunnels, gp: lowerGP, ssl: lowerSSL };

function renderLower() {
  $('#lower').innerHTML = LOWER[S.tab]();
  if ($('#mCols')) {
    const n = Object.values(S.cols).filter(Boolean).length;
    $('#mCols').innerHTML = '<div class="lbl">Show columns</div>' + Object.entries(COLS).map(([kk, [l]]) => `<button role="menuitemcheckbox" class="ck" aria-checked="${S.cols[kk]}" data-act="col" data-arg="${kk}" ${S.cols[kk] && n === 1 ? 'aria-disabled="true" title="At least one column stays visible"' : ''}><span class="box">${S.cols[kk] ? '<svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.4 2.4 4.6-5" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>' : ''}</span>${l}</button>`).join('');
    $('#mSort').innerHTML = [['risk', 'Risk, then volume'], ...Object.entries(COLS).filter(([kk]) => S.cols[kk]).map(([kk, [l]]) => [kk, l])].map(([kk, l]) => `<button role="menuitemradio" aria-checked="${S.sort === kk}" class="${S.sort === kk ? 'on' : ''}" data-act="sort" data-arg="${kk}">${l}</button>`).join('');
  }
}

function renderAttn() {
  const list = LAB() ? LAB_FINDINGS : FINDINGS, c = s => list.filter(f => f[0] === s).length;
  const lab = LAB();
  $('#attnCounts').innerHTML = [[5, 'Critical'], [4, 'High'], [3, 'Medium']].filter(([s]) => c(s)).map(([s, l]) => `<button class="rk rk${s}" data-act="allf" data-arg="${s}">${s === 5 ? U2 : s === 4 ? U2 : U1}${c(s)} ${l}</button>`).join('');
  $('#viewAll').textContent = `View all ${list.length} findings ›`;
  $('#viewAll').hidden = lab;
  $('#row1').hidden = lab || S.collapsed;
  $('#allClear').hidden = !lab;
  $('#bCollapse').hidden = lab;
  $('#bCollapse').setAttribute('aria-expanded', !S.collapsed);
  $('#bCollapse').innerHTML = S.collapsed ? `<span style="color:var(--c4);font-weight:700">Risk 3.6</span> Expand <svg width="10" height="10" viewBox="0 0 12 12"><path d="M2 4l4 4 4-4" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>` : `Collapse <svg width="10" height="10" viewBox="0 0 12 12"><path d="M2 8l4-4 4 4" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>`;
}
function riskDrawer() {
  const pc = x => x / 5 * 100 + '%';
  openDrawer('Risk index', `
    <p class="rlead">Your network’s risk now, 0–5. Updates automatically.</p>
    <dl class="kv rkv"><dt>Now</dt><dd><b style="color:var(--c4)">3.6 · Elevated</b></dd><dt>Usual</dt><dd>2.8 · median for this hour, last 30 days</dd><dt>Change</dt><dd>▲ 0.8 since 05:00</dd></dl>
    <div class="pb" role="img" aria-label="Bullet graph: usual 2.8, now 3.6, Elevated band 3 to 4">
      <div class="ab"><span class="ul" style="left:${pc(2.8)}">usual 2.8</span><span class="nl" style="left:${pc(3.6)}">now 3.6</span></div>
      <div class="trk">${[1, 2, 3, 4].map(x => `<span class="sg" style="left:${pc(x)}"></span>`).join('')}<i class="base" style="width:${pc(2.8)}"></i><i class="rise" style="left:${pc(2.8)};width:${pc(0.8)}"></i><span class="usual" style="left:${pc(2.8)}"></span><span class="mk" style="left:${pc(3.6)}"></span></div>
      <div class="nums">${[0, 1, 2, 3, 4, 5].map(x => `<span style="left:${pc(x)}">${x}</span>`).join('')}</div>
      <div class="bands">${BANDS.map(([l]) => `<span class="${l === 'Elevated' ? 'on' : ''}">${l}</span>`).join('')}</div>
    </div>
    <div class="ft3">
      <div class="fh"><span>Factor</span><span>Weight in formula</span><span>Now · change</span><span>What drove the rise</span></div>
      ${FACTORS.map(([n, l, f, w, now, d, p]) => `<div class="fr"><span><b>${f}</b><small>${l}</small></span><span class="w">${w}%</span><span><b>${now}</b> <em>+${d}</em></span><span class="sh"><i style="width:${p / 53 * 100}%"></i><b>${p}%</b></span></div>`).join('')}
      <p class="fn">Weight is fixed in the formula. “What drove the rise” is each factor’s share of today’s +0.8 (weight × change).</p>
    </div>
    <div class="alertrow${S.alertOn ? '' : ' off'}"><span><b>Alert me</b><small>when the index goes above</small></span><input id="thr" type="number" min="1" max="5" step=".1" aria-label="Alert threshold" value="${S.thr || '4.0'}" ${S.alertOn ? '' : 'disabled'}><label class="sw" aria-label="Alert me"><input type="checkbox" id="alertOn" data-act="alertToggle" ${S.alertOn ? 'checked' : ''}><i></i></label></div>`,
    '', 'left');
}
const SHORT = { 'Create blocking rule': 'Block apps', 'Investigate threats': 'Investigate', 'Review threat': 'Review', 'Open GlobalProtect': 'Open GP' };
function findingsList() {
  const list = LAB() ? LAB_FINDINGS : FINDINGS, rows = list.filter(f => !S.fsev || f[0] === S.fsev);
  const row = f => `<div class="fi${f[0] === 5 ? ' crit' : ''}">${sevWord(f[0])}<div class="ft"><b title="${f[1]}">${f[1]}</b><small title="${f[2]}">${f[2]}</small></div><button class="btn sm" data-act="${f[4]}" data-arg="${f[5]}" title="${f[3]}">${SHORT[f[3]] || f[3]}</button></div>`;
  const top = rows.filter(f => FINDINGS.indexOf(f) < 3), rest = rows.filter(f => FINDINGS.indexOf(f) >= 3);
  return (top.length ? `<div class="fgrp">On your dashboard · ${top.length}</div><div class="flist">${top.map(row).join('')}</div>` : '')
    + (rest.length ? `<div class="fgrp">More findings · ${rest.length}</div><div class="flist">${rest.map(row).join('')}</div>` : '');
}
function moveInd(animate) {
  const seg = $('.fseg'); if (!seg) return;
  const b = seg.querySelector('[aria-pressed="true"]'), ind = seg.querySelector('.ind');
  if (!b || !ind) return;
  if (!animate) ind.style.transition = 'none';
  ind.style.left = b.offsetLeft + 'px'; ind.style.width = b.offsetWidth + 'px';
  if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
}
function findingsDrawer() {
  const list = LAB() ? LAB_FINDINGS : FINDINGS;
  const seg = [[0, 'All ' + list.length], [5, 'Critical'], [4, 'High'], [3, 'Medium']].filter(([s]) => !s || list.some(f => f[0] === s))
    .map(([s, l]) => `<button aria-pressed="${S.fsev === s}" data-act="fsev" data-arg="${s}">${l}${s ? ' ' + list.filter(f => f[0] === s).length : ''}</button>`).join('');
  openDrawer('All findings', `<p style="margin:0;color:#c3cdd8">Ranked by severity, then scale. Related events are grouped into one finding.</p>
    <div class="fseg" role="group" aria-label="Severity"><span class="ind" aria-hidden="true"></span>${seg}</div>
    <div id="fwrap" class="fwrap">${findingsList()}</div>`, '', 'narrow');
  requestAnimationFrame(() => moveInd(false));
}
function render() { renderMenus(); renderTabs(); renderChips(); renderAttn(); renderFindings(); renderLower(); placePins(); }

/* ---------------- drawer ---------------- */
let lastFocus;
function openDrawer(title, body, foot, side) {
  const d = $('#drawer'), left = side === 'left';
  d.classList.toggle('narrow', side === 'narrow');
  if (d.classList.contains('left') !== left) {   // switch sides off-screen, without animating across the page
    d.classList.remove('open'); d.style.transition = 'none';
    d.classList.toggle('left', left); d.classList.toggle('plain', left);
    void d.offsetWidth; d.style.transition = '';
  }
  lastFocus = document.activeElement;
  $('#dTitle').textContent = title; $('#dBody').innerHTML = body; $('#dFoot').innerHTML = foot;
  $('#dFoot').hidden = !foot; $('#scrim').classList.add('open'); requestAnimationFrame(() => d.classList.add('open'));
  setTimeout(() => { ($('#dBody input, #dBody select, #dBody button') || $('#dClose')).focus({ preventScroll: true }); $('#dBody').scrollTop = 0; }, 50);
}
function closeDrawer() { $('#drawer').classList.remove('open'); $('#scrim').classList.remove('open'); lastFocus && lastFocus.focus && lastFocus.focus(); }
function ruleDrawer(apps) {
  if (apps) S.ruleApps = apps;
  const chips = S.ruleApps.map(a => `<span class="chip">${a}<button data-act="rmRuleApp" data-arg="${a}" aria-label="Remove ${a}">×</button></span>`).join('') || '<span style="color:var(--mu)">No applications</span>';
  openDrawer('Create security rule', `
    <p style="margin:0;color:#c3cdd8">Prefilled from the finding. The rule goes to the <b>candidate config</b>: nothing changes on the firewalls until you commit.</p>
    <div class="fld"><label for="rName">Rule name</label><input id="rName" value="${esc(S.ruleName || 'Block risk-5 apps')}"></div>
    <div class="fld"><label>Applications</label><div class="chips" id="rApps">${chips}</div></div>
    <div class="fld"><label for="rZone">Source zone</label><select id="rZone"><option>Trust (office network)</option><option>Any</option><option>Guest</option></select></div>
    <div class="fld"><label for="rAct">Action</label><select id="rAct"><option>Deny</option><option>Drop</option><option>Reset both</option></select></div>
    <div class="fld"><label for="rDg">Device group</label><select id="rDg"><option>Shared · all ${DEV[S.dev][2]} firewalls</option><option>HQ cluster</option><option>Branch offices</option></select></div>
    <div class="fld"><label for="rPos">Position</label><select id="rPos"><option>Top of pre-rules</option><option>Bottom of pre-rules</option></select></div>
    ${S.ruleApps.includes('smtp') ? '<div class="note">smtp is used by mail servers. Consider an exception for the mail server address so outgoing email keeps working.</div>' : ''}`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="addRule" ${S.ruleApps.length ? '' : 'disabled style="opacity:.5"'}>Add to candidate config</button>`);
}
function uidDrawer() {
  openDrawer('Set up User-ID', `
    <p style="margin:0;color:#c3cdd8"><b style="color:#fff">What it does:</b> User-ID links IP addresses to people. Traffic and threats then show a name, like “j.smith”, instead of “Unidentified”.</p>
    <ol class="steps"><li><span>Pick where user identities come from.</span></li><li><span>Turn on User-ID in the zones where people work.</span></li><li><span>Commit and push to the firewalls.</span></li></ol>
    <div class="fld"><label>1 · Identity source</label><div class="radio">
      <label><input type="radio" name="src" value="Cloud Identity Engine" checked><span><b style="color:#fff">Cloud Identity Engine</b><br><small style="color:var(--mu)">Recommended. Azure AD, Okta, Google. No agent to install.</small></span></label>
      <label><input type="radio" name="src" value="Active Directory"><span><b style="color:#fff">Active Directory</b><br><small style="color:var(--mu)">On-premises, reads Windows logon events.</small></span></label></div></div>
    <div class="fld"><label>2 · Zones</label><div class="radio">
      <label><input type="checkbox" checked> Trust (office network)</label><label><input type="checkbox" checked> Guest Wi-Fi</label><label><input type="checkbox"> DMZ (servers)</label></div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="startUid">Add to candidate config</button>`);
}
function appDrawer(name) {
  const a = APPS.find(x => x.app === name); if (!a) return;
  const K = k();
  openDrawer(name, `<div>${sev(a.risk)}</div><p style="margin:0;color:#c3cdd8">${APPINFO[name] || ''}</p>
    <dl class="kv"><dt>Category</dt><dd>${a.cat}</dd><dt>Bytes</dt><dd>${fb(a.gb * K)}</dd><dt>Sessions</dt><dd>${fn(a.ses * K)}</dd><dt>Threats</dt><dd class="${a.thr ? 'hot' : ''}">${fn(a.thr * K)}</dd><dt>Files transferred</dt><dd>${fn(a.files * K)}</dd><dt>Top user</dt><dd>Unidentified (99%)</dd><dt>Allowed by</dt><dd>Rule “Allow-Internet” (pre-rules)</dd></dl>`,
    `<button class="btn" data-act="addf" data-arg="app:${name}">Filter by this app</button>${a.risk >= 4 ? `<button class="btn p" data-act="ruleFor" data-arg="${name}">Create blocking rule</button>` : ''}`);
}
function threatDrawer(i) {
  const t = THREATS[i], K = k();
  openDrawer(t.name, `<div>${sevWord(t.s)}</div><dl class="kv"><dt>Type</dt><dd>${t.type}</dd><dt>Application</dt><dd>${t.app}</dd><dt>Count</dt><dd>${fn(t.n * K)}</dd><dt>Action taken</dt><dd>${t.action === 'alert' ? 'Alert: logged, traffic allowed' : t.action + ': blocked'}</dd><dt>Source user</dt><dd>Unidentified</dd></dl>
    ${t.action === 'alert' ? '<div class="note">The firewall saw this threat and let it through. Switch the matching Security profile action to “reset-both” or “drop”.</div>' : ''}`,
    `<button class="btn" data-act="addf" data-arg="app:${t.app}">Filter by ${t.app}</button>${t.action === 'alert' ? `<button class="btn p" data-act="toast" data-arg="Profile change added to candidate config (prototype)">Block this threat</button>` : ''}`);
}

/* ---------------- explanation + pins ---------------- */
const ANCHOR = { 1: 'l', 3: 'l', 6: 'l', 7: 'l', 8: 'l' };
function placePins() {
  const layer = $('#pinsAfter'); layer.innerHTML = '';
  if (!document.body.classList.contains('explain') || S.view !== 'after') return;
  const app = $('#app').getBoundingClientRect();
  for (let n = 1; n <= 8; n++) {
    const el = $(`#vAfter [data-pin="${n}"]`); if (!el) continue;
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const x = r.left - app.left + (ANCHOR[n] ? -16 : 4), y = r.top - app.top + (ANCHOR[n] ? r.height / 2 : 4);
    layer.insertAdjacentHTML('beforeend', `<button class="pin${n === activePin ? ' active' : ''}" data-act="pin" data-arg="${n}" style="left:${x}px;top:${y}px" aria-label="Explanation ${n}">${n}</button>`);
  }
}
let activePin = 0;
function setExplain(on) {
  document.body.classList.toggle('explain', on);
  panel(on);
  if (!on) { activePin = 0; $$('.xi.hl').forEach(e => e.classList.remove('hl')); }
  placePins(); markPins();
}
function panel(open) {
  $('#xpanel').classList.toggle('open', open); $('#xtab').setAttribute('aria-expanded', open); document.body.classList.toggle('xopen', open);
  if (!open && document.body.classList.contains('explain')) { document.body.classList.remove('explain'); activePin = 0; $$('.xi.hl').forEach(e => e.classList.remove('hl')); }
  setTimeout(placePins, 260);
}
function markPins() { $$('.pin').forEach(p => p.classList.toggle('active', +(p.dataset.pin || p.dataset.arg) === activePin)); }
function focusPin(n) {
  if (!document.body.classList.contains('explain')) setExplain(true);
  panel(true);
  if (S.view === 'after' && n >= 3 && n <= 6 && S.tab !== 'network') { S.tab = 'network'; render(); }
  activePin = n;
  $$('.xi').forEach(e => e.classList.toggle('hl', e.id === 'x' + n));
  $('#x' + n).scrollIntoView({ behavior: 'smooth', block: 'start' });
  markPins();
  const target = S.view === 'after' ? $(`#vAfter [data-pin="${n}"]`) : $(`#shot [data-pin="${n}"]`);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
}

/* ---------------- view switch ---------------- */
function setView(v) {
  S.view = v;
  $('#vBefore').hidden = v !== 'before'; $('#vAfter').hidden = v !== 'after';
  $('#bBefore').setAttribute('aria-pressed', v === 'before'); $('#bAfter').setAttribute('aria-pressed', v === 'after');
  closeMenus(); closeDrawer(); $('#flyout').classList.remove('open');
  $('#stage').scrollTop = 0; placePins(); markPins();
}

/* ---------------- menus ---------------- */
function closeMenus(except) { $$('.menu.open').forEach(m => { if (m !== except) { m.classList.remove('open'); const b = $(`[data-menu="${m.id}"]`); b && b.setAttribute('aria-expanded', 'false'); } }); }

/* ---------------- actions ---------------- */
const A = {
  nav: n => { $('#flyout').classList.remove('open'); $('#bExpand').setAttribute('aria-expanded', 'false'); if (n !== 'ACC') toast(`${n} is outside the scope of this prototype`); },
  tab: id => { S.tab = id; render(); $('#tab-' + id).focus(); },
  time: i => { S.time = +i; render(); toast('Time range: ' + TIME[S.time][0]); },
  dev: i => { S.dev = +i; render(); toast('Scope: ' + DEV[S.dev][0]); },
  toast: m => toast(m),
  addf: id => { if (!S.filters.includes(id)) { if (id.startsWith('cat:')) S.filters = S.filters.filter(f => !f.startsWith('cat:')); S.filters.push(id); } closeDrawer(); render(); },
  rmf: id => { S.filters = S.filters.filter(f => f !== id); render(); },
  clearf: () => { S.filters = []; render(); },
  col: c => {
    if (S.cols[c] && Object.values(S.cols).filter(Boolean).length === 1) return toast('At least one column stays visible');
    S.cols[c] = !S.cols[c]; render();
    const m = $('#mCols'); m.classList.add('open'); $('[data-menu="mCols"]').setAttribute('aria-expanded', 'true');
    const b = m.querySelector(`[data-arg="${c}"]`); b && b.focus();
  },
  sort: m => { S.sort = m; render(); },
  driver: n => { closeDrawer(); if (S.collapsed) { S.collapsed = false; render(); } const c = $('#f' + n); c.classList.add('flash'); c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); setTimeout(() => c.classList.remove('flash'), 900); },
  uid: () => uidDrawer(),
  startUid: () => { S.uidSrc = ($('input[name=src]:checked') || {}).value || 'Cloud Identity Engine'; S.uid = 'started'; closeDrawer(); render(); toast('User-ID added to candidate config · ' + S.uidSrc); },
  uidUndo: () => { S.uid = 'none'; render(); toast('User-ID change removed from candidate config'); },
  rule: () => ruleDrawer(S.rule === 'none' ? ['bittorrent', 'ftp', 'smtp'] : null),
  ruleFor: app => ruleDrawer([app]),
  rmRuleApp: a => { S.ruleName = $('#rName').value; S.ruleApps = S.ruleApps.filter(x => x !== a); ruleDrawer(); },
  addRule: () => { S.ruleName = $('#rName').value || 'Block risk-5 apps'; S.rule = 'pending'; closeDrawer(); render(); toast(`Rule “${S.ruleName}” added to candidate config · commit to push to ${DEV[S.dev][2]} firewalls`); },
  commit: () => { S.rule = 'committed'; render(); toast(`Committed and pushed to ${DEV[S.dev][2]} firewalls`); },
  investigate: () => { closeDrawer(); S.tab = 'threats'; if (!S.filters.includes('app:ftp')) S.filters.push('app:ftp'); render(); toast('Threats tab · filtered to ftp'); },
  appd: name => appDrawer(name),
  thrd: i => threatDrawer(+i),
  close: () => closeDrawer(),
  risk: () => riskDrawer(),
  alertToggle: () => { S.alertOn = $('#alertOn').checked; $('#thr').disabled = !S.alertOn; $('.alertrow').classList.toggle('off', !S.alertOn); S.thr = $('#thr').value || '4.0'; toast(S.alertOn ? `Alert on: you’ll get an email when the index goes above ${S.thr}` : 'Alert off'); },
  allf: s => { S.fsev = +s || 0; findingsDrawer(); },
  fsev: s => {
    S.fsev = +s;
    $$('.fseg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.arg === S.fsev));
    moveInd(true);
    const w = $('#fwrap'); w.classList.add('fade'); setTimeout(() => { w.innerHTML = findingsList(); w.classList.remove('fade'); }, 120);
  },
  collapse: () => { S.collapsed = !S.collapsed; try { localStorage.setItem('acc-attn', S.collapsed ? '1' : '0'); } catch (e) {} render(); },
  goto: arg => { const [tab, f] = arg.split('|'); closeDrawer(); S.tab = tab; if (f && !S.filters.includes(f)) S.filters.push(f); render(); $('#lower').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  pin: n => focusPin(+n)
};

document.addEventListener('click', e => {
  const mb = e.target.closest('[data-menu]');
  if (mb) { const m = $('#' + mb.dataset.menu); const open = !m.classList.contains('open'); closeMenus(m); m.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); if (open) { const f = m.querySelector('button'); f && f.focus(); } return; }
  const a = e.target.closest('[data-act]');
  if (!e.target.closest('.menu')) closeMenus();
  if (!e.target.closest('#flyout, #bExpand')) { $('#flyout').classList.remove('open'); $('#bExpand').setAttribute('aria-expanded', 'false'); }
  if (a && A[a.dataset.act]) { if (a.dataset.act !== 'col') closeMenus(); A[a.dataset.act](a.dataset.arg); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('.menu.open')) return closeMenus();
    if ($('#drawer').classList.contains('open')) return closeDrawer();
    if ($('#xpanel').classList.contains('open')) setExplain(false);
    return;
  }
  const row = e.target.closest('tr[data-act], .bb');
  if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); row.click(); }
  const tab = e.target.closest('[role=tab]');
  if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const ids = TABS().map(t => t[0]), i = ids.indexOf(S.tab);
    A.tab(ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length]);
  }
});
$('#bBefore').onclick = () => setView('before');
$('#bAfter').onclick = () => setView('after');
$('#xClose').onclick = () => setExplain(false);
$('#xtab').onclick = () => setExplain(!document.body.classList.contains('explain'));
$('#bExpand').onclick = e => { e.stopPropagation(); const o = $('#flyout').classList.toggle('open'); $('#bExpand').setAttribute('aria-expanded', o); };
$('#dClose').onclick = closeDrawer; $('#scrim').onclick = closeDrawer;
$$('#shot .pin').forEach(p => p.addEventListener('click', () => focusPin(+p.dataset.pin)));
$$('.xi').forEach(x => x.addEventListener('click', () => focusPin(+x.id.slice(1))));
new ResizeObserver(() => placePins()).observe($('#app'));
window.addEventListener('resize', placePins);
document.addEventListener('scroll', e => { const t = e.target; if (t.classList && t.classList.contains('tscroll')) t.classList.toggle('end', t.scrollTop + t.clientHeight >= t.scrollHeight - 2); }, true);
document.fonts && document.fonts.ready.then(placePins);

// deep links: ?view=before, ?explain=1
const q = new URLSearchParams(location.search);
render();
if (q.get('view') === 'before') setView('before');
if (q.get('explain')) setExplain(true);
})();
