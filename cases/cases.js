/* Cortex All Cases redesign prototype. Plain JS, no build step. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = n => n.toLocaleString('en-US');
const short = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : String(n);

/* ---------- severity scale: one order, one color, one icon ---------- */
const SEV = [ // id, label, color, icon path
  ['c', 'Critical', '#ff4d6a', 'M3 9l5-4 5 4M3 13l5-4 5 4'],
  ['h', 'High', '#ff8a3d', 'M3 11l5-4 5 4'],
  ['m', 'Medium', '#f5c242', 'M4 8h8'],
  ['l', 'Low', '#5aa9ff', 'M3 6l5 4 5-4']
];
const sevOf = id => SEV.find(s => s[0] === id);
const sevIcon = id => { const [, , c, p] = sevOf(id); return `<svg class="si" viewBox="0 0 16 16" aria-hidden="true"><path d="${p}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
const sevTag = id => `<span class="sev" style="--c:${sevOf(id)[2]}">${sevIcon(id)}${sevOf(id)[1]}</span>`;

/* counts: totals match the original screenshot (32,404). Its legend only added up to ~32,300,
   so the remainder is shown honestly as "No severity". */
const COUNT = { // domain -> severity -> count
  Security: { c: 9, h: 22, m: 33, l: 7, n: 0 },
  Posture: { c: 12205, h: 6428, m: 13599, l: 0, n: 100 },
  Initiative: { c: 0, h: 0, m: 1, l: 0, n: 0 }
};
const DOMS = ['Security', 'Posture', 'Initiative'];
const TREND = { // sample data: last 7 days, and [now − usual for this hour (30-day median), usual]
  c: [[11.5, 11.6, 11.7, 11.8, 11.8, 11.9, 12.2], [190, 12010, 11.8, 12.4]], h: [[6.6, 6.5, 6.5, 6.4, 6.4, 6.4, 6.5], [40, 6410, 6.2, 6.7]],
  m: [[13.9, 13.8, 13.8, 13.7, 13.7, 13.6, 13.6], [-60, 13690, 13.4, 14.0]], l: [[7, 7, 7, 7, 7, 7, 7], [0, 7, 5, 10]],
  Security: [[52, 55, 58, 60, 63, 62, 71], [19, 52, 44, 62]], Posture: [[31.6, 31.7, 31.8, 31.9, 32.0, 32.0, 32.3], [300, 32030, 31.7, 32.5]], Initiative: [[1, 1, 1, 1, 1, 1, 1], [0, 1, 0, 2]]
};
/* Per-domain trend (sample data): each severity's all-domain trend, split by each domain's share of that severity's count, so the parts add up to the whole. */
const TD = {};
DOMS.forEach(d => { TD[d] = {}; });
['c', 'h', 'm', 'l'].forEach(s => {
  const tot = DOMS.reduce((a, d) => a + COUNT[d][s], 0);
  DOMS.forEach(d => { const k = tot ? COUNT[d][s] / tot : 0, [v, [dl, u, p10, p90]] = TREND[s];
    TD[d][s] = [v.map(x => x * k), [Math.round(dl * k), Math.round(u * k), Math.round(p10 * k), Math.round(p90 * k)]]; });
});
const sumT = list => list.reduce((acc, [v, dd]) => [acc[0].map((x, i) => x + v[i]), acc[1].map((x, i) => x + dd[i])], [Array(7).fill(0), [0, 0, 0, 0]]);
const sevIds = () => S.sev.length ? S.sev : ['c', 'h', 'm', 'l'];
const sevTrend = id => S.dom.length && S.dom.length < DOMS.length ? sumT(S.dom.map(d => TD[d][id])) : TREND[id];
const domTrend = d => S.sev.length && S.sev.length < 4 ? sumT(sevIds().map(s => TD[d][s])) : TREND[d];
const spark = (v, b) => { const lo = Math.min(...v, b[0]), hi = Math.max(...v, b[1]), r = hi - lo || 1, Y = x => 12 - (x - lo) / r * 10;
  return `<svg class="spk" viewBox="0 0 48 14" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="48" height="14" fill="#000"/><polyline points="${v.map((x, i) => `${i * 8},${Y(x)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`; };
/* Shared scale: every sparkline shows % deviation from its own usual, on one axis (-5% to +30%), with a 0% reference line. */
const devOf = (v, u) => v.map(x => (x / u - 1) * 100);
const DEV_LO = -5, DEV_HI = 5;
const sparkDev = (v, u0) => { const u = u0 >= 1000 ? u0 / 1000 : u0, Y = x => 12 - (Math.max(DEV_LO, Math.min(DEV_HI, x)) - DEV_LO) / (DEV_HI - DEV_LO) * 10, dv = devOf(v, u), y0 = Y(0).toFixed(2), last = dv[dv.length - 1];
  return `<svg class="spk" viewBox="0 0 48 14" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="48" y1="${Y(5).toFixed(2)}" y2="${Y(5).toFixed(2)}" stroke="rgba(255,255,255,.55)" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="2 3"/><line x1="0" x2="48" y1="${Y(-5).toFixed(2)}" y2="${Y(-5).toFixed(2)}" stroke="rgba(255,255,255,.55)" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="2 3"/><polyline points="${dv.map((x, i) => `${i * 8},${Y(x).toFixed(2)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`; };
/* Domain bullet track: deviation from usual on a -15%…+15% axis; ticks at ±5% (normal). Beyond the axis the dot pins to the end with a chevron. */
const dtrack = ([d, u]) => { const dev = u ? d / u * 100 : 0, clamped = Math.max(-15, Math.min(15, dev)), pos = (clamped + 15) / 30 * 100, beyond = Math.abs(dev) > 15 ? (dev > 0 ? ' beyond-r' : ' beyond-l') : '';
  return `<i class="dtrack${beyond}" style="--p:${pos.toFixed(1)}%" aria-hidden="true"><i class="dt-dot" style="left:${pos.toFixed(1)}%"></i></i>`; };
const delta = ([d, u, p10, p90]) => {
  const cur = u + d, k = u >= 1000 ? 1000 : 1, odd = cur / k < p10 || cur / k > p90;
  const band = k === 1000 ? `${p10}K–${p90}K` : `${p10}–${p90}`;
  const tip = `Usual (median, same weekday and hour, last 8 weeks): ${fmt(u)}. Unusual = outside the 10th–90th percentile range ${band}. Sample data.`;
  const pc = u ? Math.abs(d) / u * 100 : 0, pcTxt = pc < 10 ? pc.toFixed(1) : Math.round(pc);
  const sg = d > 0 ? '+' : '−', num = `${sg}${fmt(Math.abs(d))} (${sg}${pcTxt}%)`;
  const txt = d === 0 ? 'usual' : odd ? `<span class="flag">Unusual!</span> ${num} <span class="vsu">VS usual</span>` : `${num} <span class="vsu">VS usual</span>`;
  return `<span class="${d > 0 ? 'up' : d < 0 ? 'dn' : 'dl0'}${odd ? ' odd' : ''}" title="${tip}">${txt}</span>`; };
const P = ['Maya Ronen', 'Dan Levi', 'Noa Katz', 'Eli Bar'];
const ROWS = [
  [4211, 94, 'c', 'Phishing email leads to LSASS dump and lateral movement to FIN-DB-PROD-01', 'Security', 17, 'In progress', P[0], '10:41'],
  [4209, 91, 'c', 'Ransomware behavior: mass file encryption on FIN-FS-02', 'Security', 9, 'New', '', '10:38'],
  [4198, 88, 'c', 'Vulnerability CVE-2026-21345 · OpenSSL remote code execution (exploit seen in the wild)', 'Posture', 1240, 'New', '', '10:04'],
  [4202, 86, 'h', 'C2 beaconing from MKT-LAPTOP-22 to a domain registered 2 days ago', 'Security', 6, 'New', '', '10:22'],
  [4187, 83, 'c', 'Vulnerability CVE-2026-1187 · Chrome V8 type confusion', 'Posture', 3912, 'New', '', '10:04'],
  [4205, 81, 'h', 'Credential stuffing against the VPN portal, 3 accounts locked', 'Security', 4, 'In progress', P[1], '09:57'],
  [4176, 79, 'c', 'Vulnerability CVE-2026-0921 · Exchange Server privilege escalation', 'Posture', 14, 'New', '', '10:04'],
  [4199, 77, 'h', 'Suspicious PowerShell download cradle on HR-LAPTOP-03', 'Security', 3, 'New', '', '09:40'],
  [4166, 74, 'c', 'Vulnerability CVE-2026-0412 · Apache HTTP Server path traversal', 'Posture', 220, 'New', '', '10:04'],
  [4190, 72, 'h', 'Impossible travel: j.cohen signed in from Tel Aviv and São Paulo within 20 min', 'Security', 2, 'New', P[2], '09:31'],
  [4160, 70, 'h', 'S3 bucket “finance-exports” is publicly readable', 'Posture', 1, 'New', '', '08:55'],
  [4158, 68, 'c', 'Vulnerability CVE-2025-9934 · Windows SMB client RCE', 'Posture', 7105, 'New', '', '10:04'],
  [4183, 66, 'm', 'New admin account created outside change window on DC-01', 'Security', 1, 'In progress', P[3], '09:12'],
  [4150, 63, 'h', 'Vulnerability CVE-2026-0077 · Fortinet SSL-VPN heap overflow', 'Posture', 2, 'New', '', '10:04'],
  [4142, 60, 'c', 'Vulnerability CVE-2025-8820 · Log4j variant in vendor appliance', 'Posture', 31, 'New', '', '10:04'],
  [4171, 58, 'm', 'Unsigned driver loaded on DEV-WS-118', 'Security', 1, 'New', '', '08:47'],
  [4139, 55, 'h', 'MFA disabled for 12 privileged Okta accounts', 'Posture', 12, 'New', '', '08:30'],
  [4133, 52, 'm', 'Vulnerability CVE-2026-0350 · 7-Zip mark-of-the-web bypass', 'Posture', 4480, 'New', '', '10:04'],
  [4168, 49, 'm', 'Port scan from guest Wi-Fi segment', 'Security', 2, 'Resolved', P[1], '08:02'],
  [4128, 46, 'm', 'TLS 1.0 still enabled on 38 internal web servers', 'Posture', 38, 'New', '', '07:41'],
  [4121, 41, 'm', 'Vulnerability CVE-2025-7710 · Zoom client DLL hijack', 'Posture', 1032, 'New', '', '10:04'],
  [4161, 38, 'l', 'EICAR test file detected on QA-VM-07', 'Security', 1, 'New', '', '07:20'],
  [4117, null, 'm', 'Initiative: retire Windows Server 2012 hosts (Q1)', 'Initiative', 46, 'In progress', P[0], '06:58'],
  [4110, 33, 'm', 'Vulnerability CVE-2025-6602 · Notepad++ updater', 'Posture', 615, 'New', '', '10:04'],
  [4152, 29, 'l', 'Browser extension with broad permissions on 4 endpoints', 'Security', 4, 'New', '', '06:31']
].map(([id, score, sev, name, dom, n, status, who, t]) => ({ id, score, sev, name, dom, n, status, who, t }));

/* score = points from scoring rules, capped at 100 (breakdown illustrative) */
function why(r) {
  if (r.score == null) return [];
  const crown = /PROD|DB|FIN|DC-/.test(r.name), sec = r.dom === 'Security';
  const a = sec ? [[crown ? 'Rule “Crown-jewel hosts”' : 'Rule “Employee endpoints”', crown ? 40 : 15], [r.n > 5 ? 'Rule “Multi-stage attack”' : 'Rule “Single technique”', r.n > 5 ? 25 : 10], [`Rule “${sevOf(r.sev)[1]} issues”`, r.sev === 'c' ? 20 : r.sev === 'h' ? 15 : 8]]
    : [[`Rule “${sevOf(r.sev)[1]} CVE”`, r.sev === 'c' ? 35 : r.sev === 'h' ? 25 : 12], [/exploit|in the wild/i.test(r.name) ? 'Rule “Exploited in the wild”' : 'Rule “Internet-facing assets”', /exploit|in the wild/i.test(r.name) ? 30 : 10], [`Rule “Exposure > ${r.n >= 1000 ? '1,000' : r.n >= 100 ? '100' : '10'} assets”`, Math.min(20, Math.round(Math.log10(r.n + 1) * 6))]];
  const s = a.reduce((x, [, p]) => x + p, 0); a.push(['Other matching rules', r.score - s]);
  return a.filter(([, p]) => p > 0);
}
const NOW = 10 * 60 + 45; // prototype clock: Nov 10, 10:45
const ago = t => { const [h, m] = t.split(':').map(Number), d = NOW - (h * 60 + m); return d < 60 ? `${d} min ago` : `${Math.floor(d / 60)} h ${d % 60 ? (d % 60) + ' min ' : ''}ago`; };

/* ---------- state ---------- */
const S = { view: 'soc', density: 'default', loading: false, confirm: new Set(), sev: [], dom: [], sort: ['score', -1], sel: new Set(), last7: true, notResolved: true, unassignedCrit: false, updates: 12, group: true, morePosture: false, open: null };
/* filters live in the URL, so opening a case and coming back keeps them */
const KEEP = ['view', 'density', 'sev', 'dom', 'sort', 'last7', 'notResolved', 'unassignedCrit', 'group'];
try { Object.assign(S, JSON.parse(decodeURIComponent(location.hash.slice(1)) || '{}')); } catch (e) {}
const saveHash = () => history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(Object.fromEntries(KEEP.map(k => [k, S[k]])))));

/* ---------- nav ---------- */
const NAV = ['Dashboards & Reports', 'Cases & Issues', 'Investigation & Response', 'Threat Management', 'Posture Management', 'Inventory', 'Modules', 'Agentic Assistant Hub'];
const NI = ['M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z', 'M8 1.5l5.5 2v4c0 3.3-2.3 5.9-5.5 7-3.2-1.1-5.5-3.7-5.5-7v-4z', 'M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M3 2h10v12H3zM5.5 5h5M5.5 8h5M5.5 11h3', 'M2 3h5v4H2zM9 3h5v4H9zM2 9h12v4H2z', 'M8 2v12M2 8h12M4 4l8 8M12 4l-8 8', 'M8 2.5c3 0 5.5 2.2 5.5 5s-2.5 5-5.5 5c-1 0-1.9-.2-2.7-.6L2.5 13l.8-2.6C2.8 9.6 2.5 8.6 2.5 7.5c0-2.8 2.5-5 5.5-5z'];
$('#nav').innerHTML = NAV.map((n, i) => `<button class="${i === 1 ? 'on' : ''}" data-act="toast" data-arg="${n} (prototype)" ${i === 1 ? 'aria-current="page"' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${NI[i]}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>${n}</button>`).join('');

/* ---------- derived ---------- */
const domsOn = () => S.dom.length ? S.dom : DOMS;
const sevCount = id => domsOn().reduce((a, d) => a + COUNT[d][id], 0);
const domCount = d => (S.sev.length ? S.sev : ['c', 'h', 'm', 'l', 'n']).reduce((a, s) => a + COUNT[d][s], 0);
const total = () => domsOn().reduce((a, d) => a + (S.sev.length ? S.sev : ['c', 'h', 'm', 'l', 'n']).reduce((b, s) => b + COUNT[d][s], 0), 0);
function visible() {
  let r = ROWS.filter(x => (!S.sev.length || S.sev.includes(x.sev)) && (!S.dom.length || S.dom.includes(x.dom)) && (!S.notResolved || x.status !== 'Resolved') && (!S.unassignedCrit || (!x.who && x.sev === 'c')));
  const [k, d] = S.sort, rank = { c: 4, h: 3, m: 2, l: 1 };
  const val = x => k === 'sev' ? rank[x.sev] * 1000 + (x.score || 0) : k === 'score' ? (x.score ?? -1) : k === 't' ? x.t : k === 'name' ? x.name : k === 'who' ? (x.who || '~') : x[k];
  return r.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * d);
}

/* ---------- summary row (replaces two donuts) ---------- */
function renderSummary() {
  const all = !S.dom.length || S.dom.length === 3;
  $('#sevChips').innerHTML = SEV.map(([id, l, c]) => { const n = sevCount(id), on = S.sev.includes(id), [v, d] = sevTrend(id);
    return `<button class="chip${on ? ' on' : ''} s-${id}" style="--c:${c}" aria-pressed="${on}" data-act="sev" data-arg="${id}" ${n ? '' : 'disabled'}><span class="cl">${sevIcon(id)}${l}</span><span class="cl2">${l}</span>${sparkDev(v, d[1])}<b>${n >= 1000 ? short(n) : fmt(n)}</b><span class="tr2">${delta(d)}</span></button>`; }).join('');
  $('#noSev').textContent = sevCount('n') ? `· ${fmt(sevCount('n'))} without severity · sample data` : '';
  $('#domChips').innerHTML = DOMS.map(d => { const n = domCount(d), on = S.dom.includes(d), [v, dd] = domTrend(d);
    return `<button class="chip dchip${on ? ' on' : ''}" aria-pressed="${on}" data-act="dom" data-arg="${d}"><span class="cl">${d}</span>${dtrack(dd)}<b>${n >= 1000 ? short(n) : fmt(n)}</b><span class="tr2">${delta(dd)}</span></button>`; }).join('');
  const ua = ROWS.filter(x => !x.who && x.sev === 'c' && x.status !== 'Resolved'), uaSec = ua.filter(x => x.dom === 'Security').length;
  $('#owner').hidden = false;
  $('#owner').classList.toggle('good', !ua.length);
  if (!ua.length) { $('#owner').innerHTML = `<span class="oi ok">✓</span><div><b>Every critical case has an owner</b><small>checked 1 min ago</small></div>`; return; }
  $('#owner').innerHTML = `<span class="oi">${sevIcon('c')}</span><div><b>${ua.length} critical cases have no owner</b><small>${uaSec ? `${uaSec} of them ${uaSec === 1 ? 'is an active attack' : 'are active attacks'} (Security)` : 'All are vulnerabilities (Posture)'}</small></div>
    <button class="btn pri" data-act="toggleUnowned" aria-pressed="${S.unassignedCrit}">${S.unassignedCrit ? 'Show all' : 'Show them'}</button><button class="btn" data-act="assignAllCrit">Assign all to me</button>`;
}

/* ---------- filter chips ---------- */
function renderFilters() {
  const f = [];
  if (S.last7) f.push(['last7', 'Last updated: <b>last 7 days</b>']);
  if (S.notResolved) f.push(['notResolved', 'Status is not <b>Resolved</b>']);
  if (S.sev.length) f.push(['sev', 'Severity is ' + SEV.filter(s => S.sev.includes(s[0])).map(s => `<b style="color:${s[2]}">${s[1]}</b>`).join(' or ')]);
  if (S.dom.length) f.push(['dom', 'Domain is <b>' + S.dom.join(' or ') + '</b>']);
  if (S.unassignedCrit) f.push(['unassignedCrit', '<b>Unassigned critical</b>']);
  $('#fChips').innerHTML = f.map(([k, t]) => `<span class="fchip">${t}<button data-act="rmf" data-arg="${k}" aria-label="Remove filter">×</button></span>`).join('')
;
  $('#clearAll').hidden = !f.length;
}

/* ---------- bar: status line or bulk actions ---------- */
function renderBar() {
  const n = S.sel.size;
  $('#bar').classList.toggle('sel', n > 0);
  $('#bar').innerHTML = n
    ? `<b>${n} selected</b><span class="sp"></span>
       <button class="btn" data-act="menu" data-arg="status">Change status ▾</button>
       <button class="btn" data-act="menu" data-arg="assign">Assign ▾</button>
       <button class="btn" data-act="menu" data-arg="sevset">Severity ▾</button>
       <button class="btn" data-act="bulk" data-arg="agent">Dispatch agent</button><button class="btn" data-act="merge" ${n < 2 ? 'disabled title="Select 2 or more cases to merge"' : ''}>Merge</button>
       <button class="btn ghost" data-act="menu" data-arg="more" aria-label="More actions">⋯</button>
       <button class="lnk" data-act="selnone">Clear</button>`
    : `<span><b>${fmt(total())}</b> ${total() === 1 ? 'case matches' : 'cases match'}${S.group ? ', shown by domain' : ''}</span><span class="dot">·</span><span>Sorted by <b>${({ score: 'Score', sev: 'Severity', name: 'Case', status: 'Status', who: 'Assignee', t: 'Last updated' })[S.sort[0]]}, ${S.sort[0] === 't' ? (S.sort[1] < 0 ? 'newest first' : 'oldest first') : S.sort[1] < 0 ? 'highest first' : 'lowest first'}</b>${S.group ? ' within each domain' : ''}</span>
       <span class="sp"></span>${S.updates ? `<span class="upd"><i></i>${S.updates} updates since 10:04</span><span class="rcol"><button class="btn ghost rows-menu" data-act="rowsMenu" aria-haspopup="menu">Rows: ${S.density[0].toUpperCase()+S.density.slice(1)} ▾</button><button class="lnk refresh" data-act="refresh"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Refresh</button></span>` : '<span class="rcol"><button class="btn ghost rows-menu" data-act="rowsMenu" aria-haspopup="menu">Rows: ${S.density[0].toUpperCase()+S.density.slice(1)} ▾</button><span class="mu">Up to date</span></span>'}`;
}

/* ---------- table ---------- */
const COLS = [['score', 'Score', 5], ['sev', 'Severity', 3], ['name', 'Case', 4], ['status', 'Status'], ['who', 'Assignee'], ['t', 'Updated']];
const DOMLINE = { Security: 'Active attacks to investigate', Posture: 'Vulnerabilities and misconfigurations to patch', Initiative: 'Planned remediation projects' };
function rowHTML(r, first) {
  const crit = r.sev === 'c', un = !r.who;
  return `<tr class="${S.sel.has(r.id) ? 'sel' : ''}${S.open === r.id ? ' opn' : ''}${r.status === 'Resolved' ? ' res' : ''}${crit ? ' crit' : ''}" data-id="${r.id}" tabindex="0">
      <td class="cb"><input type="checkbox" aria-label="Select case ${r.id}" data-act="sel" data-arg="${r.id}" ${S.sel.has(r.id) ? 'checked' : ''}></td>
      <td class="c-score">${r.score == null ? '<span class="mu" title="Initiative cases have no score">—</span>' : `<button class="sc" data-act="why" data-arg="${r.id}" aria-label="Score ${r.score}: why?">${r.score}</button>`}</td>
      <td class="c-sev">${sevTag(r.sev)}</td>
      <td class="c-name"><span class="nm">${r.name}</span><small>#${r.id} · ${S.group ? '' : r.dom + ' · '}${fmt(r.n)} ${r.dom === 'Security' ? (r.n === 1 ? 'issue' : 'issues') : (r.n === 1 ? 'asset' : 'assets')}</small></td>
      <td class="c-status"><span class="st st-${r.status.split(' ')[0].toLowerCase()}">${r.status}</span></td>
      <td class="c-who">${r.who ? `<span class="who-pill">${r.who}</span>` : `<span class="un${crit ? ' hot' : ''}">Unassigned</span><button class="btn sm${crit ? ' pri' : ''}" data-act="me" data-arg="${r.id}">Assign to me</button>`}</td>
      <td class="c-t" title="Nov 10 2026, ${r.t}">${ago(r.t)}</td>
      <td class="c-act" ${first ? 'data-pin="10"' : ''}><button class="rm" data-act="ctx" data-arg="${r.id}" aria-label="More actions for case ${r.id}" aria-haspopup="menu">⋯</button></td></tr>`;
}
function renderTable() {
  const rows = visible(), all = rows.length && rows.every(r => S.sel.has(r.id));
  $('#thead').innerHTML = `<th class="cb"><input type="checkbox" aria-label="Select all" data-act="selall" ${all ? 'checked' : ''}></th>`
    + COLS.map(([k, l, pin]) => { const on = S.sort[0] === k;
      return `<th class="c-${k}${on ? ' sorted' : ''}" ${pin ? `data-pin="${pin}"` : ''} aria-sort="${on ? (S.sort[1] < 0 ? 'descending' : 'ascending') : 'none'}"><button data-act="sort" data-arg="${k}">${l}<span class="ar">${on ? (S.sort[1] < 0 ? '↓' : '↑') : '↕'}</span></button>${k === 'score' ? '<button class="qh" data-act="scoreHelp" aria-label="How is Score calculated?">?</button>' : ''}</th>`; }).join('') + '<th class="c-act"><span class="vh">Actions</span></th>';
  let html = '', first = true;
  if (S.loading) { $('#tbody').innerHTML = Array.from({ length: 8 }, () => `<tr class="sk" aria-hidden="true"><td class="cb"><i style="width:16px"></i></td><td><i style="width:28px"></i></td><td><i style="width:64px"></i></td><td><i style="width:80%"></i><i style="width:40%;margin-top:6px"></i></td><td><i style="width:56px"></i></td><td><i style="width:90px"></i></td><td><i style="width:60px"></i></td><td><i style="width:48px"></i></td></tr>`).join(''); $('#foot').innerHTML = '<span role="status">Loading cases…</span>'; return; }
  if (!rows.length) html = `<tr><td colspan="8" class="empty">No cases match these filters. <button class="lnk" data-act="clearAll">Clear all filters</button></td></tr>`;
  else if (!S.group) html = rows.map(r => { const h = rowHTML(r, first); first = false; return h; }).join('');
  else DOMS.forEach(d => {
    let g = rows.filter(r => r.dom === d);
    if (!g.length) { if (d === 'Security' && (!S.dom.length || S.dom.includes('Security'))) html += `<tr class="grp-row g-${d}"><td colspan="8"><b>${d}</b><span>${DOMLINE[d]}</span></td></tr><tr class="ok-row"><td colspan="8"><span class="okc">✓</span><b>No active attacks match these filters.</b> <span class="mu">Data is current: XDR agents reported 1 min ago, NGFW 2 min ago, Okta 4 min ago.</span> <button class="lnk" data-act="toast" data-arg="Data sources health (prototype). If a source is late, this row turns amber: “No cases, but NGFW has not reported for 47 min”.">Sources</button></td></tr>`; return; }
    const limit = d === 'Posture' && !S.morePosture && g.length > 5, shown = limit ? g.slice(0, 5) : g;
    const tot = (S.sev.length ? S.sev : ['c', 'h', 'm', 'l', 'n']).reduce((a, s) => a + COUNT[d][s], 0);
    html += `<tr class="grp-row g-${d}"><td colspan="8" ${d === 'Security' ? 'data-pin="9"' : ''}><b>${d}</b><span>${DOMLINE[d]}</span><em>${shown.length < tot ? `${shown.length} of ${fmt(tot)} cases` : `${fmt(tot)} ${tot === 1 ? 'case' : 'cases'}`}</em></td></tr>`
      + shown.map(r => { const h = rowHTML(r, first); first = false; return h; }).join('')
      + (limit ? `<tr class="more-row"><td colspan="8"><button class="lnk" data-act="morePosture">Show ${g.length - 5} more Posture cases in this sample</button> <span class="mu">· or open the Posture view to work through all ${short(tot)}</span></td></tr>` : '');
  });
  $('#tbody').innerHTML = html;
  $('#foot').innerHTML = rows.length ? `Sample of ${rows.length} rows shown in this prototype · <button class="lnk" data-act="toast" data-arg="Loads the next 50 cases (prototype)">Load 50 more</button>` : '';
}

/* ---------- case drawer: open without losing the list ---------- */
const USERS = { 4211: ['a.mizrahi'], 4209: ['svc-backup'], 4202: ['r.shapiro'], 4205: ['m.golan', 't.weiss', 'k.amar'], 4199: ['hr.intern2'], 4190: ['j.cohen'], 4183: ['admin.tmp'], 4171: ['dev.build'] };
const EVENTS = {
  4211: [['07:06', 'Phishing link clicked', 'a.mizrahi'], ['07:19', 'LSASS memory dump', 'FIN-LAPTOP-07'], ['07:41', 'Lateral movement via SMB', 'FIN-DB-PROD-01']],
  4209: [['10:21', 'Shadow copies deleted', 'FIN-FS-02'], ['10:24', '1,870 files renamed to .lck', 'FIN-FS-02'], ['10:30', 'Ransom note dropped', 'FIN-FS-02']]
};
const hostsOf = r => [...new Set((r.name.match(/\b[A-Z]{2,}(?:-[A-Z0-9]+)+\b/g) || []).filter(x => !x.startsWith('CVE')).concat(r.id === 4211 ? ['FIN-LAPTOP-07'] : []))];
const pv = (kind, v) => `<button class="pv" data-act="pivot" data-arg="${kind}|${v}">${v}<span>›</span></button>`;
function pivots(r) {
  const h = hostsOf(r), u = USERS[r.id] || [], ev = EVENTS[r.id] || [], cve = (r.name.match(/CVE-\d{4}-\d+/) || [])[0];
  return `<h3>Go to</h3><div class="pvs">
    ${h.length ? `<div><span>Hosts</span>${h.map(x => pv('host', x)).join('')}</div>` : ''}
    ${u.length ? `<div><span>Users</span>${u.map(x => pv('user', x)).join('')}</div>` : ''}
    ${cve ? `<div><span>Vulnerability</span>${pv('CVE', cve)}${pv('affected assets', fmt(r.n) + ' assets')}</div>` : ''}
    ${r.dom === 'Security' ? `<div><span>Issues</span>${pv('issues', r.n + ' issues')}${pv('causality', 'Causality chain')}</div>` : ''}</div>
    ${ev.length ? `<h3>Key events</h3><div class="evs">${ev.map(([t, w, o]) => `<button data-act="toast" data-arg="Opens event at ${t} (prototype)"><time>${t}</time><b>${w}</b><small>${o}</small></button>`).join('')}</div>` : ''}`;
}
function pivotView(r) {
  const [kind, v] = S.pivot.split('|'), related = ROWS.filter(x => x.id !== r.id && x.name.includes(v));
  const facts = kind === 'host' ? [['Type', /LAPTOP|WS/.test(v) ? 'Windows 11 endpoint' : 'Windows Server 2022'], ['Agent', 'Connected · 1 min ago'], ['Owner', 'Finance IT']]
    : kind === 'user' ? [['Department', 'Finance'], ['Last sign-in', '09:58 · Tel Aviv'], ['MFA', 'Enabled']] : [['Shown', fmt(r.n)]];
  return `<div class="ch"><div class="trail"><button class="lnk" data-act="closeCase">All Cases</button><span>›</span><button class="lnk" data-act="unpivot">Case #${r.id}</button><span>›</span><b>${v}</b></div><button class="x" data-act="closeCase" aria-label="Close">×</button></div>
    <div class="cb2"><div class="cid">${kind[0].toUpperCase() + kind.slice(1)}</div><h2>${v}</h2>
    <dl class="kv">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    ${kind === 'host' ? `<div class="cacts"><button class="btn" data-act="toast" data-arg="Isolate ${v}: asks for confirmation first (prototype)">Isolate host…</button><button class="btn" data-act="toast" data-arg="Live terminal (prototype)">Live terminal</button></div>` : ''}
    <h3>Other open cases with ${v}</h3>${related.length ? `<div class="evs">${related.map(x => `<button data-act="open" data-arg="${x.id}"><time>#${x.id}</time><b>${x.name}</b><small>${sevOf(x.sev)[1]} · ${x.status}</small></button>`).join('')}</div>` : '<p class="mu small">None. This case is the only one.</p>'}
    <p class="mu small">The list behind keeps its filters (they live in the URL), so you can go case → host → back → next case without re-filtering.</p></div>`;
}
function renderDrawer() {
  const d = $('#case'), r = ROWS.find(x => x.id === S.open);
  d.classList.toggle('open', !!r); if (!r) return;
  if (S.pivot) { d.innerHTML = pivotView(r); return; }
  const w = why(r);
  d.innerHTML = `<div class="ch"><button class="lnk" data-act="closeCase">‹ All Cases <span class="mu">· filters kept</span></button><button class="x" data-act="closeCase" aria-label="Close case">×</button></div>
    <div class="cb2"><div class="cid">#${r.id} · ${r.dom}</div><h2>${r.name}</h2>
    <div class="cmeta">${sevTag(r.sev)}<span class="st st-${r.status.split(' ')[0].toLowerCase()}">${r.status}</span><span>${r.who ? 'Owner: <b>' + r.who + '</b>' : '<span class="un hot">Unassigned</span>'}</span></div>
    <div class="cacts">${r.who ? '' : `<button class="btn pri" data-act="me" data-arg="${r.id}">Assign to me</button>`}<button class="btn" data-act="toast" data-arg="Status changed (prototype)">Change status</button><button class="btn" data-act="toast" data-arg="Investigation agent dispatched (prototype)">Dispatch agent</button></div>
    ${pivots(r)}
    ${r.score == null ? '' : `<h3>Why score ${r.score} <span class="sd">sample data</span></h3>${scoreTable(w, r.score)}`}
    <p class="mu small">Full investigation view (issues, timeline, causality) opens here in the product.</p></div>`;
}
const scoreTable = (w, s) => `<div class="wt">${w.map(([l, p]) => `<div><span>${l}</span><i style="width:${Math.max(0, p) / 40 * 100}%"></i><b>+${p}</b></div>`).join('')}<div class="tot"><span>Score</span><i></i><b>${s}</b></div></div>`;

function render() { document.body.dataset.density = S.density; $('#viewLbl').textContent = VIEWS[S.view][0]; renderSummary(); renderFilters(); renderBar(); renderTable(); renderDrawer(); saveHash(); placePins(); }

/* ---------- menus ---------- */
const MENUS = {
  status: ['New', 'In progress', 'Resolved'],
  assign: ['Assign to me', ...P],
  sevset: SEV.map(s => s[1]),
  more: ['Star cases', 'Manage case score', 'Copy case URLs', 'Copy rows']
};
let menuFor = null;
function openMenu(anchor, items, ctx) {
  const m = $('#ctx'); menuFor = ctx;
  m.innerHTML = items.map(([l, act, arg, cls]) => l === '-' ? '<hr>' : `<button role="menuitem" class="${cls || ''}" data-act="${act}" data-arg="${arg ?? ''}">${l}</button>`).join('');
  m.hidden = false;
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.min(innerWidth - w - 8, r.left) + 'px';
  m.style.top = (r.bottom + h + 8 > innerHeight ? r.top - h - 4 : r.bottom + 4) + 'px';
  m.querySelector('button')?.focus();
}
const closeMenu = () => { $('#ctx').hidden = true; menuFor = null; };
function rowMenu(anchor, id) {
  const r = ROWS.find(x => x.id === id), s = sevOf(r.sev)[1];
  openMenu(anchor, [['Change status…', 'toast', 'Status menu (prototype)'], ['Copy case URL', 'toast', 'Case URL copied'], ['-'], [`Show only ${s}`, 'only', r.sev], [`Hide ${s}`, 'hide', r.sev], ['More actions…', 'toast', 'Change severity, star, score, dispatch agent… (prototype)', 'mu']], id);
}

/* ---------- confirm dialog for bulk assign ---------- */
function confirmBox(list) {
  const n = S.confirm.size, el = $('#confirm');
  const split = name => { const m = name.match(/^(.*?)(:\s|\s·\s)(.*)$/); return m ? [m[1], m[3]] : [name, '']; };
  el.innerHTML = `<div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="cfT">
    <h2 id="cfT">Assign ${n} critical ${n === 1 ? 'case' : 'cases'} to you?</h2>
    <p class="cfsub">(You can undo right after.)</p>
    <p>You become the owner, and teammates see your name.</p>
    <p>Uncheck any case someone is already working on.</p>
    <div class="cfl">${list.map(r => { const [a, b] = split(r.name); return `<label class="cfr">
      <input type="checkbox" data-act="cfToggle" data-arg="${r.id}" ${S.confirm.has(r.id) ? 'checked' : ''} aria-label="Assign #${r.id}">
      <span class="cft"><b class="cfid">#${r.id} ${a}</b><small>${b}</small></span>
      <span class="cfx">${r.dom === 'Security' ? '<em>active attack</em>' : ''}${r.id === 4209 ? '<i>Viewed by Noa Katz 3 min ago</i>' : ''}</span>
    </label>`; }).join('')}</div>
    <div class="cfb"><button class="btn" data-act="cfCancel">Cancel</button><button class="btn pri" data-act="cfOk" ${n ? '' : 'disabled'}>Assign ${n} to me</button></div>
  </div>`;
  el.hidden = false; el.querySelector('.cfb .pri').focus();
}

/* ---------- toast ---------- */
let tt;
function toast(t, undo, kind) {
  const el = $('#toast'); el.classList.toggle('err', kind === 'err'); el.innerHTML = t + (undo ? ' <button class="lnk" data-act="undo">Undo</button>' : '');
  el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 4000);
}
let undoSnap = null;
const snap = () => { undoSnap = ROWS.map(r => ({ ...r })); };

/* ---------- actions ---------- */
const VIEWS = { soc: ['SOC shift', 'Security first, grouped by domain', { group: true, dom: [] }], vuln: ['Vulnerability team', 'Posture only, flat by score', { group: false, dom: ['Posture'] }], all: ['All, by score', 'One flat list', { group: false, dom: [] }] };
const LOADS = ['sev', 'dom', 'rmf', 'clearAll', 'unassignedCrit', 'setView', 'refresh', 'only', 'hide'];
const A = {
  rowsMenu: (a, el) => { openMenu(el, ['compact', 'default', 'comfortable'].map(k => [`${S.density === k ? '✓ ' : ''}${k[0].toUpperCase() + k.slice(1)} rows`, 'density', k, 'opt'])); return 'keep'; },
  display: (a, el) => { openMenu(el, [...Object.entries(VIEWS).map(([k, [l, d]]) => [`${S.view === k ? '✓ ' : ''}${l}<small>${d}</small>`, 'setView', k, 'opt']), ['-'], ...['default', 'comfortable'].map(k => [`${S.density === k ? '✓ ' : ''}${k[0].toUpperCase() + k.slice(1)} rows`, 'density', k, 'opt'])]); return 'keep'; },
  setView: a => { S.view = a; Object.assign(S, structuredClone(VIEWS[a][2])); },
  density: a => { S.density = a; },
  toast: a => toast(a),
  sev: a => { S.sev = S.sev.includes(a) ? S.sev.filter(x => x !== a) : [...S.sev, a].sort((x, y) => 'chml'.indexOf(x) - 'chml'.indexOf(y)); S.sel.clear(); },
  dom: a => { S.dom = S.dom.includes(a) ? S.dom.filter(x => x !== a) : [...S.dom, a]; S.sel.clear(); },
  rmf: a => { if (a === 'sev' || a === 'dom') S[a] = []; else S[a] = false; },
  clearAll: () => { S.sev = []; S.dom = []; S.last7 = false; S.notResolved = false; S.unassignedCrit = false; },
  unassignedCrit: () => { S.unassignedCrit = true; },
  addMenu: (a, el) => {
    const items = [];
    if (!S.last7) items.push(['Last updated: last 7 days', 'addFilter', 'last7']);
    if (!S.notResolved) items.push(['Status is not Resolved', 'addFilter', 'notResolved']);
    if (!S.unassignedCrit) items.push(['Unassigned critical', 'addFilter', 'unassignedCrit']);
    SEV.filter(([id]) => !S.sev.includes(id)).forEach(([id, l]) => items.push([`Severity is ${l}`, 'addFilter', 'sev|' + id]));
    DOMS.filter(d => !S.dom.includes(d)).forEach(d => items.push([`Domain is ${d}`, 'addFilter', 'dom|' + d]));
    openMenu(el, items.length ? items : [['Every filter is already applied', 'noop', '', 'mu']]);
    return 'keep';
  },
  noop: () => {},
  addFilter: a => {
    if (a === 'last7' || a === 'notResolved' || a === 'unassignedCrit') { S[a] = true; return; }
    const [k, v] = a.split('|');
    if (k === 'sev') S.sev = [...S.sev, v].sort((x, y) => 'chml'.indexOf(x) - 'chml'.indexOf(y));
    if (k === 'dom') S.dom = [...S.dom, v];
  },
  toggleUnowned: () => { S.unassignedCrit = !S.unassignedCrit; },
  sort: a => { S.sort = S.sort[0] === a ? [a, -S.sort[1]] : [a, a === 'name' || a === 'who' || a === 'status' ? 1 : -1]; },
  sel: a => { const id = +a; S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); },
  selall: () => { const v = visible(), all = v.every(r => S.sel.has(r.id)); v.forEach(r => all ? S.sel.delete(r.id) : S.sel.add(r.id)); },
  selnone: () => S.sel.clear(),
  refresh: () => { S.updates = 0; toast('Table refreshed'); },
  me: a => { const r = ROWS.find(x => x.id === +a);
    if (r.id === 4202 && !r.raced) { r.raced = true; r.who = 'Noa Katz'; S.sel.delete(r.id); toast(`Not assigned: case #${r.id} was taken by Noa Katz 1 min ago. The row is updated.`, false, 'err'); return; }
    snap(); r.who = 'You'; S.sel.delete(+a); toast(`Case #${a} assigned to you`, true); },
  open: a => { S.open = +a; S.pivot = null; },
  closeCase: () => { S.open = null; S.pivot = null; },
  pivot: a => { S.pivot = a; },
  unpivot: () => { S.pivot = null; },
  group: () => { S.group = !S.group; },
  morePosture: () => { S.morePosture = true; },
  assignAllCrit: () => { const list = ROWS.filter(x => !x.who && x.sev === 'c' && x.status !== 'Resolved'); S.confirm = new Set(list.map(r => r.id)); confirmBox(list); return 'keep'; },
  cfToggle: a => { const id = +a; S.confirm.has(id) ? S.confirm.delete(id) : S.confirm.add(id); confirmBox(ROWS.filter(x => !x.who && x.sev === 'c' && x.status !== 'Resolved')); return 'keep'; },
  cfCancel: () => { $('#confirm').hidden = true; },
  cfOk: () => { snap(); const n = S.confirm.size; ROWS.filter(r => S.confirm.has(r.id)).forEach(r => r.who = 'You'); $('#confirm').hidden = true; toast(`${n} critical ${n === 1 ? 'case' : 'cases'} assigned to you`, true); },
  why: (a, el) => { const r = ROWS.find(x => x.id === +a); const m = $('#ctx'); m.innerHTML = `<div class="pop"><b>Why ${r.score} <span class="sd">sample data</span></b>${scoreTable(why(r), r.score)}<small>Points come from scoring rules. Breakdown is illustrative.</small></div>`; m.hidden = false; const b = el.getBoundingClientRect(); m.style.left = b.left + 'px'; m.style.top = (b.bottom + 6 + m.offsetHeight > innerHeight ? b.top - m.offsetHeight - 6 : b.bottom + 6) + 'px'; return 'keep'; },
  scoreHelp: (a, el) => { const m = $('#ctx'); m.innerHTML = `<div class="pop"><b>How Score works</b><p>Score = sum of your organisation’s scoring rules that match the issues in the case: hosts, asset groups, users, AD groups. Analysts can also set it manually.</p><p>Click any score to see which rules added points.</p><small>Per Cortex XDR docs (Case scoring). Rule names and points in this prototype are sample data.</small></div>`; m.hidden = false; const b = el.getBoundingClientRect(); m.style.left = b.left + 'px'; m.style.top = b.bottom + 6 + 'px'; return 'keep'; },
  only: a => { S.sev = [a]; },
  hide: a => { S.sev = (S.sev.length ? S.sev : ['c', 'h', 'm', 'l']).filter(x => x !== a); },
  ctx: (a, el) => { rowMenu(el, +a); return 'keep'; },
  menu: (a, el) => { openMenu(el, MENUS[a].map(l => [l, 'apply', a + '|' + l])); return 'keep'; },
  apply: a => { const [k, v] = a.split('|'), ids = [...S.sel]; snap();
    ROWS.filter(r => ids.includes(r.id)).forEach(r => { if (k === 'status') r.status = v; if (k === 'assign') r.who = v === 'Assign to me' ? 'You' : v; if (k === 'sevset') r.sev = SEV.find(s => s[1] === v)[0]; });
    toast(k === 'more' ? `${v}: ${ids.length} cases (prototype)` : `${ids.length} ${ids.length === 1 ? 'case' : 'cases'} updated: ${({ status: 'status', assign: 'assignee', sevset: 'severity' })[k]} → ${v}`, k !== 'more'); S.sel.clear(); },
  bulk: () => { toast(`Investigation agent dispatched to ${S.sel.size} cases (prototype)`); S.sel.clear(); },
  undo: () => { if (undoSnap) { undoSnap.forEach((r, i) => Object.assign(ROWS[i], r)); undoSnap = null; toast('Undone'); } },
  pin: a => { panel(true); setTimeout(() => { const x = $('#x' + a); x.scrollIntoView({ behavior: 'smooth', block: 'start' }); x.classList.add('flash'); setTimeout(() => x.classList.remove('flash'), 1400); }, 60); return 'keep'; }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) { if (!e.target.closest('#ctx')) closeMenu(); const tr = e.target.closest('#tbody tr[data-id]'); if (tr) { A.open(tr.dataset.id); render(); } return; }
  const r = A[t.dataset.act]?.(t.dataset.arg, t);
  if (r !== 'keep') { closeMenu(); if (LOADS.includes(t.dataset.act)) { S.loading = true; render(); setTimeout(() => { S.loading = false; render(); }, 450); } else render(); }
});
document.addEventListener('contextmenu', e => { const tr = e.target.closest('#tbody tr[data-id]'); if (!tr) return; e.preventDefault(); const r = { getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY }) }; rowMenu(r, +tr.dataset.id); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#confirm').hidden) $('#confirm').hidden = true; else if (!$('#ctx').hidden) closeMenu(); else if (S.open) { S.open = null; render(); } else if (S.sel.size) { S.sel.clear(); render(); } else panel(false); }
  const tr = e.target.closest?.('#tbody tr[data-id]');
  if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (e.key === ' ') { A.sel(tr.dataset.id); render(); $(`#tbody tr[data-id="${tr.dataset.id}"]`).focus(); } else { A.open(tr.dataset.id); render(); } }
});

/* ---------- before / after + explanation ---------- */
const BEFORE_PINS = { 9: [66, 72], 10: [21, 52.5], 1: [27, 15], 2: [93, 19.5], 3: [64, 21], 4: [63, 47.6], 5: [25, 47.6], 6: [56, 54], 7: [88, 47.6], 8: [69, 42.6] };
function setView(v) {
  $('#vBefore').hidden = v !== 'before'; $('#vAfter').hidden = v !== 'after';
  $('#bBefore').setAttribute('aria-pressed', v === 'before'); $('#bAfter').setAttribute('aria-pressed', v === 'after');
  placePins();
}
function placePins() {
  $('#shot').querySelectorAll('.pin').forEach(p => p.remove());
  $('#shot').insertAdjacentHTML('beforeend', Object.entries(BEFORE_PINS).map(([n, [x, y]]) => `<button class="pin" style="left:${x}%;top:${y}%" data-act="pin" data-arg="${n}" aria-label="Explanation ${n}">${n}</button>`).join(''));
  const host = $('#pinsAfter'); host.innerHTML = '';
  if ($('#vAfter').hidden) return;
  const base = $('#vAfter').getBoundingClientRect();
  $$('#vAfter [data-pin]').forEach(el => { const r = el.getBoundingClientRect(), n = el.dataset.pin;
    host.insertAdjacentHTML('beforeend', `<button class="pin" style="left:${r.left - base.left + 2}px;top:${r.top - base.top + 2}px" data-act="pin" data-arg="${n}" aria-label="Explanation ${n}">${n}</button>`); });
}
function panel(open) {
  $('#xpanel').classList.toggle('open', open); document.body.classList.toggle('xopen', open); document.body.classList.toggle('explain', open);
  $('#xtab').setAttribute('aria-expanded', open); setTimeout(placePins, 240);
}
$('#bBefore').onclick = () => setView('before');
$('#bAfter').onclick = () => setView('after');
$('#xtab').onclick = () => panel(!$('#xpanel').classList.contains('open'));
$('#xClose').onclick = () => panel(false);
addEventListener('resize', placePins);
render();
