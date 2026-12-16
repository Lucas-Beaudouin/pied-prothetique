/* Pied prothétique pour enfant — comportements de la page */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fr = (v, d = 0) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const DATA = fetch('data.json').then(r => r.json()).catch(() => null);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const safe = f => (...a) => { try { return f(...a); } catch (e) { console.warn(e); } };

/* ------------------------------------------------------------------ onglets */
const panels = $$('.panel');
const slug = p => p.id.slice(2);
const tabrow = $('#tabrow');
let lastG = null;
panels.forEach((p, i) => {
  if (p.dataset.g !== lastG) { lastG = p.dataset.g; const g = document.createElement('span'); g.className = 'grp'; g.textContent = lastG; tabrow.append(g); }
  const b = document.createElement('button');
  b.className = 'tab'; b.setAttribute('role', 'tab'); b.id = 't-' + slug(p);
  b.setAttribute('aria-controls', p.id); b.setAttribute('aria-selected', 'false');
  b.innerHTML = `<em>${i + 1}</em>${p.dataset.t}`;
  b.onclick = () => go(slug(p), true);
  p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
  tabrow.append(b);
});
tabrow.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const i = panels.findIndex(p => p.classList.contains('on')) + (e.key === 'ArrowRight' ? 1 : -1);
  if (panels[i]) { go(slug(panels[i]), false); $('#t-' + slug(panels[i])).focus(); }
});

let cur = null;
function show(name, scroll) {
  const p = $('#p-' + name) || panels[0];
  if (p === cur) { if (scroll) toTop(); return; }
  panels.forEach(x => x.classList.toggle('on', x === p));
  $$('.tab').forEach(t => t.setAttribute('aria-selected', String(t.id === 't-' + slug(p))));
  const tb = $('#t-' + slug(p));
  tabrow.scrollTo({ left: tb.offsetLeft - tabrow.clientWidth / 2 + tb.clientWidth / 2, behavior: RM ? 'auto' : 'smooth' });
  const i = panels.indexOf(p), pv = panels[i - 1], nx = panels[i + 1];
  const P = $('#prev'), N = $('#next');
  P.hidden = !pv; N.hidden = !nx;
  $('#tprev').disabled = !pv; $('#tnext').disabled = !nx;
  if (pv) { P.querySelector('span').textContent = pv.dataset.t; P.onclick = () => go(slug(pv), true); }
  if (nx) { N.querySelector('span').textContent = nx.dataset.t; N.onclick = () => go(slug(nx), true); }
  cur = p;
  document.title = `${p.dataset.t} · Pied prothétique pour enfant`;
  if (scroll) toTop();
  requestAnimationFrame(() => { scan(p); onScroll(); });
}
function toTop() {
  const y = $('#main').getBoundingClientRect().top + scrollY - 76;
  scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
}
function go(name, scroll) {
  if (location.hash !== '#' + name) history.pushState(null, '', '#' + name);
  show(name, scroll);
}
addEventListener('popstate', () => show(location.hash.slice(1), true));
addEventListener('hashchange', () => show(location.hash.slice(1), true));
document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]');
  if (!a) return;
  e.preventDefault(); go(a.dataset.go, true);
});

$('#tprev').onclick = () => { const i = panels.indexOf(cur); if (panels[i - 1]) go(slug(panels[i - 1]), true); };
$('#tnext').onclick = () => { const i = panels.indexOf(cur); if (panels[i + 1]) go(slug(panels[i + 1]), true); };

/* --------------------------------------------- apparitions, compteurs, barres */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; io.unobserve(el);
  if (el.classList.contains('rv')) el.classList.add('in');
  if (el.classList.contains('cnt')) count(el);
  if (el.dataset.w !== undefined) el.style.width = el.dataset.w + '%';
  if (el.dataset.chart) safe(drawChart)(el);
  if (el.classList.contains('viewer')) safe(initViewer)(el);
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
const ioFar = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; ioFar.unobserve(e.target); safe(initViewer)(e.target);
}), { rootMargin: '300px 0px' });

function scan(root = document) {
  $$('.rv:not(.in), .cnt:not([data-done]), [data-w], .chart:not([data-done])', root).forEach(el => io.observe(el));
  $$('.viewer:not([data-init])', root).forEach(el => ioFar.observe(el));
}
function count(el) {
  el.dataset.done = 1;
  const to = parseFloat(el.dataset.to), d = +(el.dataset.d || 0);
  if (RM) { el.textContent = fr(to, d); return; }
  const t0 = performance.now(), dur = 1500;
  const step = t => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fr(to * e, d);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function bars(host, items, max, cls = '') {
  if (!host) return;
  host.innerHTML = items.map(it => `<div class="bar ${it.cls ?? cls}" title="${it.title || ''}"><span>${it.l}</span><div class="t"${it.track ? ` style="${it.track}"` : ''}><i data-w="${Math.max(1.5, Math.abs(it.v) / max * 100).toFixed(1)}"></i></div><span class="v">${it.s}</span></div>`).join('');
}

/* ---------------------------------------------- lightbox */
const lb = $('#lb');
document.addEventListener('click', e => {
  const im = e.target.closest('img.zoomable');
  if (!im) return;
  lb.querySelector('img').src = im.currentSrc || im.src;
  lb.querySelector('img').alt = im.alt;
  lb.querySelector('p').textContent = im.closest('figure')?.querySelector('figcaption')?.textContent || im.alt;
  lb.classList.add('on');
});
lb.onclick = () => lb.classList.remove('on');
addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('on'); });

/* ---------------------------------------------- progression */
const bar = $('#progbar');
function onScroll() {
  const m = $('#main'), r = m.getBoundingClientRect();
  const k = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  bar.style.width = (k * 100).toFixed(2) + '%';
  scrollHooks.forEach(f => f());
}
const scrollHooks = [];
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

/* ---------------------------------------------- contenus statiques */
const loop = [
  ['Prévoir', 'Résistance des matériaux, modèles 2D, simulations CATIA et Abaqus'],
  ['Fabriquer', 'Impression FDM en PLA, sur le flanc, mêmes réglages à chaque version'],
  ['Mesurer', 'Machine à mesurer 3D, banc Instron et essais de roulement'],
  ['Comprendre', 'Écarts entre calcul et mesure, lieu et cause de la rupture'],
  ['Recaler', 'Corriger le modèle, puis dessiner la version suivante'],
];
$('#loop').innerHTML = loop.map((s, i) => `<div class="card rv lift${i === 4 ? ' ind' : ''}"><div class="step" style="margin-bottom:10px"><b>${i + 1}</b></div><h4>${s[0]}</h4><p class="sub" style="margin:0">${s[1]}</p></div>`).join('');

const af = [
  ['FP1', 'Permettre à l\'enfant de marcher et de se tenir debout de façon naturelle et confortable', 'Enfant, sol / terrain', 24.3, 17],
  ['FC2', 'Résister aux charges et aux chocs transmis par le sol', 'Sol / terrain', 20, 14],
  ['FC1', 'S\'adapter sur le dispositif prothétique existant', 'Dispositif prothétique', 17.1, 12],
  ['FC5', 'Être fabricable par impression 3D FDM en plastique', 'Procédé FDM', 11.4, 8],
  ['FC6', 'Respecter la réglementation des dispositifs médicaux', 'Normes', 10, 7],
  ['FC4', 'S\'insérer dans une chaussure d\'enfant standard', 'Chaussure', 10, 7],
  ['FC7', 'Être facile à régler par les professionnels de santé', 'Corps médical', 4.3, 3],
  ['FC3', 'Résister à l\'environnement extérieur', 'Agressions extérieures', 2.9, 2],
  ['FC8', 'Avoir un aspect esthétique adapté à un enfant', 'Œil', 0, 0],
];
bars($('#afbars'), af.map((f, i) => ({ l: f[0], v: f[3], s: fr(f[3], 1) + ' %', cls: i === 0 ? '' : i < 3 ? 'alt' : 'alt', title: `${f[4]} points` })), 25);
$$('#afbars .bar')[0]?.classList.add('best');
$('#aftable').innerHTML = af.map(f => `<tr${f[0] === 'FP1' ? ' class="hl"' : ''}><td><b>${f[0]}</b></td><td>${f[1]}</td><td>${f[2]}</td><td class="n">${fr(f[3], 1)} %</td></tr>`).join('');

const life = ['Conception', 'Fabrication', 'Stockage et transport', 'Appareillage et montage', 'Utilisation quotidienne', 'Utilisation en extérieur', 'Entretien', 'Fin de vie et remplacement'];
$('#lifecycle').innerHTML = life.map((l, i) => `<div class="card rv lift${[3, 4, 5, 6].includes(i) ? ' lavc' : ''}" style="padding:18px 20px"><div class="step" style="margin-bottom:8px"><b>${i + 1}</b></div><h4 style="margin:0;font-size:17px">${l}</h4></div>`).join('')
  + `<p class="note" style="grid-column:1/-1;margin:4px 0 0">En lavande, les phases retenues pour le diagramme pieuvre : appareillage, usage et entretien.</p>`;

bars($('#tpbars'), [
  { l: 'XY mesuré', v: 85, s: '85,0' }, { l: 'XY réf.', v: 91.6, s: '91,6', cls: 'alt' },
  { l: 'YZ mesuré', v: 97.2, s: '97,2', cls: 'best' }, { l: 'YZ réf.', v: 83, s: '83,0', cls: 'alt' },
  { l: 'Z mesuré', v: 69.4, s: '69,4' }, { l: 'Z réf.', v: 61.3, s: '61,3', cls: 'alt' },
], 100);
$('#tpbars')?.insertAdjacentHTML('beforebegin', '<p class="sub" style="margin:16px 0 8px">σ max en flexion (MPa), mesure du binôme et fiche Ultimaker</p>');

/* Abaqus V2 : balayage un facteur à la fois (écart min / max en % à la référence) */
const ab = [
  // libellé, [min, max] course à 1 080 N, [min, max] course à 270 N, [min, max] effort maximal
  ['E du PLA', [-20, 19], [-19, 17], [-13, 21]],
  ['Angle de pose', [-6, 7], [-4, 4], [-1, 26]],
  ['ν du PLA', [-5, 0], [-4, 0], [0, 12]],
  ['µ acier / PLA', [-1, 0], [0, 0], [-2, 7]],
  ['µ PLA / PLA', [0, 0], [0, 0], [0, 0]],
];
const abRef = [['Course à 1 080 N', 'Référence ramenée au modèle du Bloc 2 : 24,71 mm à 1 080 N (essai : 32,4 mm).'], ['Course à 270 N', 'Référence ramenée au modèle du Bloc 2 : 17,07 mm à 270 N (essai : 20,1 mm).'], ['Effort maximal', 'Effort maximal en fin d\'écrasement de la planche, relevé dans le balayage brut.']];
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fr(Math.abs(v), 0);
function drawAb(k) {
  const host = $('#abbars'); if (!host) return;
  const mx = 30;
  host.innerHTML = ab.map(r => {
    const [a, b] = r[k];
    const l = (50 + a / mx * 50).toFixed(1), w = Math.max(0.8, (b - a) / mx * 50).toFixed(1);
    return `<div class="dv rg"><span>${r[0]}</span><div class="t"><i data-l="${l}" data-w="${w}" style="left:50%"></i></div><span class="v">${a === b ? '0 %' : `${sg(a)} à ${sg(b)} %`}</span></div>`;
  }).join('');
  const ref = $('#abref');
  if (ref) ref.textContent = abRef[k - 1][1] + ' Échelle de −30 % à +30 %.';
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#abbars [data-w]').forEach(i => { i.style.left = i.dataset.l + '%'; i.style.width = i.dataset.w + '%'; })));
}
const abk = $('#abkeys');
if (abk) {
  abk.innerHTML = abRef.map((r, i) => `<button aria-pressed="${i === 0}" data-k="${i + 1}">${r[0]}</button>`).join('');
  abk.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', abk).forEach(x => x.setAttribute('aria-pressed', String(x === b))); drawAb(+b.dataset.k); };
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { drawAb(1); io.disconnect(); } }, { threshold: .2 });
  io.observe($('#abbars'));
}
/* Abaqus V2 : captures S11 / S22 / S33 */
const abs = $('#abshots');
if (abs) {
  const cap = {
    s11: 'S11, contrainte dans la largeur du pied (axe X). Maximum 21,7 MPa, très localisé en haut de l\'arc.',
    s22: 'S22, contrainte dans la longueur du pied (axe Y). Maximum 59,1 MPa en traction sur le dessus de l\'arc, minimum −74,0 MPa en compression.',
    s33: 'S33, contrainte verticale (axe Z). Tout le dos de l\'arc travaille en traction, jusqu\'à 29,1 MPa : c\'est la flexion de l\'arc en C.',
  };
  abs.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', abs).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const im = $('#abimg'), k = b.dataset.s;
    im.style.opacity = 0;
    setTimeout(() => {
      im.onload = () => { im.style.opacity = 1; };
      im.src = `img/abq-${k}.webp`; im.alt = `Capture Abaqus de la V2, ${k.toUpperCase()}`;
      $('#abcap').textContent = cap[k] + ' État à 1 340 N, cas de référence.';
    }, 180);
  };
}

const acv = { S0: [0.403, 0.184, 0.017, 6.54, 0.34], S1: [1.947, 0.206, 0.266, 13.08, 0.026], S2: [0.559, 0.097, 0.127, 6.54, 0.004] };
const acvN = ['Matières', 'Fabrication', 'Transport', 'Usage', 'Fin de vie'];
const acvC = ['var(--royal)', 'var(--perv)', 'var(--lime)', 'var(--violet)', 'var(--navy)'];
const acvH = $('#acvbars');
if (acvH) {
  const mx = 15.525;
  acvH.innerHTML = `<div class="keys" style="pointer-events:none">${acvN.map((n, i) => `<button tabindex="-1"><i style="background:${acvC[i]}"></i>${n}</button>`).join('')}</div>`
    + Object.entries(acv).map(([k, v]) => {
      const tot = v.reduce((a, b) => a + b, 0);
      return `<div class="bar" style="grid-template-columns:2.5em minmax(0,1fr) 4.4em"><span><b>${k}</b></span><div class="t" style="height:34px;background:transparent"><i data-w="${(tot / mx * 100).toFixed(1)}" style="display:flex;background:none;gap:2px">${v.map((x, i) => `<span title="${acvN[i]} : ${fr(x, 3)} kg CO₂ éq." style="flex:${x} 0 0;min-width:${x > 0.05 ? 3 : 2}px;background:${acvC[i]};border-radius:4px"></span>`).join('')}</i></div><span class="v">${fr(tot, 2)}</span></div>`;
    }).join('')
    + '<p class="note" style="margin-bottom:0">L\'usage domine, car le transport des patients vers l\'orthoprothésiste est compté. S1 double ce poste avec deux pieds par an. Survolez un segment pour lire sa valeur.</p>';
  acvH.classList.add('bars');
}

/* ---------------------------------------------- graphiques SVG */
const NS = 'http://www.w3.org/2000/svg';
const sv = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; };
function nice(max, n = 5) {
  const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
  const st = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  return st;
}
const COL = { royal: '#1f4fd1', violet: '#4b3bc9', perv: '#8a7ee6', navy: '#0d2463', lime: '#9cb92a', sky: '#5b8cf0', red: '#d0473f', ind: '#2a1c6e' };

async function chartSpec(kind) {
  const D = await DATA;
  if (kind === 'v1') return {
    x: 'Déplacement lu à la machine (mm)', y: 'Force (N)', xu: 'mm', yu: 'N', xmin: 0, ymin: 0,
    series: [
      { id: 'e1', name: 'Essai 1, jusqu\'à 270 N', c: COL.perv, w: 2.5, pts: D.v1e1 },
      { id: 'e2', name: 'Essai 2, jusqu\'à rupture', c: COL.royal, w: 2.5, pts: D.v1e2 },
      { id: 'rdm', name: 'Calcul RdM V1 (linéaire, 20,0 mm à 270 N)', c: COL.violet, w: 2, dash: '7 5', pts: [[0, 0], [20, 270], [37, 499.5]] },
    ],
    hl: [{ y: 270, t: '270 N, charge de marche' }, { y: 1080, t: '1080 N exigés' }],
    marks: [{ x: 36.52, y: 316.4, t: 'Rupture, 316 N', c: COL.red }],
  };
  if (kind === 'v2') return {
    x: 'Déplacement lu à la machine (mm)', y: 'Force (N)', xu: 'mm', yu: 'N', xmin: 0, ymin: 0,
    series: [
      { id: 'e1', name: 'Essai 1', c: COL.perv, w: 2.5, pts: D.v2e1 },
      { id: 'e2', name: 'Essai 2', c: COL.royal, w: 2.8, pts: D.v2e2 },
      { id: 'ab', name: 'Abaqus, cas de référence', c: COL.violet, w: 2.2, dash: '6 4', pts: D.sim.abaqus },
    ],
    hl: [{ y: 270, t: '270 N' }, { y: 1080, t: '1080 N' }],
    marks: [{ x: 19.6, y: 273, t: 'Mise en butée ≈ 273 N', c: COL.violet }],
  };
  if (kind === 'abq') {
    const A = D.sim.abq;
    return {
      x: 'Déplacement imposé à la plaque (mm)', y: 'Effort de réaction (N)', xu: 'mm', yu: 'N', xmin: 0, ymin: 0, xmax: 33, ymax: 2500,
      series: [
        { id: 'r', name: 'Référence', c: COL.ind, w: 3.2, pts: A[0] },
        { id: 'a21', name: 'Angle 21°', c: COL.sky, w: 1.8, dash: '6 4', pts: A[1], off: true },
        { id: 'a19', name: 'Angle 19°', c: COL.sky, w: 1.8, dash: '2 3', pts: A[2], off: true },
        { id: 'e29', name: 'E = 2 950 MPa', c: COL.perv, w: 1.8, dash: '6 4', pts: A[3], off: true },
        { id: 'e25', name: 'E = 2 500 MPa', c: COL.perv, w: 2.2, pts: A[4] },
        { id: 'm3', name: 'Plaque µ = 0,3', c: COL.royal, w: 1.8, dash: '6 4', pts: A[5], off: true },
        { id: 'm6', name: 'Plaque µ = 0,6', c: COL.royal, w: 2.2, pts: A[6] },
        { id: 'b6', name: 'Butée µ = 0,6', c: COL.violet, w: 1.8, dash: '2 3', pts: A[7], off: true },
        { id: 'ex', name: 'Essai V2 mesuré', c: COL.lime, w: 2.4, pts: D.v2e2, off: true },
      ],
      hl: [{ y: 270, t: '270 N' }, { y: 1080, t: '1080 N' }],
      marks: [{ x: 14.88, y: 156.8, t: 'Contact de la butée', c: COL.violet, below: true }],
    };
  }
  if (['mt', 'ma', 'mab', 'mac', 'ros'].includes(kind)) {
    const G = D.gc, GC = { nu: COL.ind, pro: COL.lime, V1: COL.perv, V2: COL.royal };
    const GN = { nu: 'Pied nu (marche, 72 kg)', pro: 'Prothèse carbone du commerce (marche, 72 kg)', V1: 'Pied V1 (bascule, 30 kg)', V2: 'Pied V2 (bascule, 30 kg)' };
    const four = (src, extra = {}) => ['nu', 'pro', 'V1', 'V2'].map(k => ({ id: k, name: GN[k], c: GC[k], w: k === 'V2' ? 3 : 2.4, pts: src[k], ...extra }));
    const ang = 'Angle de cheville (°), + = flexion dorsale', mom = 'Moment de cheville (N·m/kg)';
    if (kind === 'mt') return { x: 'Appui (%) : attaque du talon → décollement', y: mom, xu: '%', yu: 'N·m/kg', yd: 2, xmin: 0, xmax: 100, series: four(G.mt), hl: [{ y: 0 }] };
    if (kind === 'ma') return { x: ang, y: mom, xu: '°', yu: 'N·m/kg', yd: 2, series: four(G.ma, { ends: true }), hl: [{ y: 0 }], vl: [{ x: 0 }] };
    if (kind === 'mab') return { x: ang, y: mom, xu: '°', yu: 'N·m/kg', yd: 2, xmin: -13, xmax: 14, ymin: 0, ymax: 1.9, series: four(G.mab), vl: [{ x: 0 }] };
    if (kind === 'mac') return {
      x: ang, y: mom, xu: '°', yu: 'N·m/kg', yd: 2, xmin: -5, xmax: 12, ymin: 0, ymax: 2.1,
      series: [
        { id: 'nu', name: 'Pied nu, phase de chargement', c: GC.nu, w: 2.6, pts: G.mac.nu },
        { id: 'V1', name: 'Pied V1 mesuré', c: GC.V1, w: 2.6, pts: G.mac.V1 },
        { id: 'V1x', name: 'Pied V1 prolongé', c: GC.V1, w: 2.2, dash: '7 5', pts: G.mac.V1x },
        { id: 'V2', name: 'Pied V2 mesuré', c: GC.V2, w: 3, pts: G.mac.V2 },
        { id: 'V2x', name: 'Pied V2 prolongé', c: GC.V2, w: 2.4, dash: '7 5', pts: G.mac.V2x },
      ],
      hl: [{ y: 1.76, t: 'Pic du pied nu, 1,76 N·m/kg', left: true }],
      marks: [{ x: 12, y: G.mac.V2x[1][1], t: 'V2 : ≈ 1,51 à 12°', c: GC.V2, left: true, below: true }, { x: 12, y: G.mac.V1x[1][1], t: 'V1 : ≈ 1,13 à 12°', c: GC.V1, left: true, below: true }],
    };
    if (kind === 'ros') return {
      x: 'Avant (+) / arrière (−), repère du tibia (mm)', y: 'Hauteur, repère du tibia (mm)', xu: 'mm', yu: 'mm', equal: true,
      series: ['nu', 'pro', 'V1', 'V2'].flatMap(k => [
        { id: k, name: `${GN[k].split(' (')[0]}, R ≈ ${G.ro[k].R} mm`, c: GC[k], w: k === 'V2' ? 2.8 : 2.2, pts: G.ro[k].pts },
        { id: k + 'f', name: `Cercle ajusté, ${GN[k].split(' (')[0]}`, c: GC[k], w: 1.4, dash: '5 4', op: .8, pts: G.ro[k].fit, off: k === 'pro' },
      ]),
      marks: [{ x: 0, y: 0, t: 'Cheville', c: COL.ink || '#0f1733' }],
    };
  }
  if (kind === 'tp') {
    const T = D.tp, op = .32;
    return {
      x: 'Déformation en flexion (%)', y: 'Contrainte en flexion (MPa)', xu: '%', yu: 'MPa', xmin: 0, ymin: 0,
      series: [
        { id: 't3', name: 'Test 3, YZ (comme le pied)', c: COL.violet, w: 3, pts: T[2] },
        { id: 't4', name: 'Test 4, YZ (comme le pied)', c: COL.ind, w: 3, pts: T[3] },
        { id: 't1', name: 'Test 1, XY', c: COL.royal, w: 2, op, pts: T[0] },
        { id: 't2', name: 'Test 2, XY', c: COL.royal, w: 2, op, dash: '6 4', pts: T[1] },
        { id: 't5', name: 'Test 5, Z', c: COL.perv, w: 2, op: .5, pts: T[4] },
        { id: 't6', name: 'Test 6, XY rempli à 10 %', c: COL.sky, w: 2, op, dash: '2 4', pts: T[5] },
        { id: 't7', name: 'Test 7, XY rempli à 10 %', c: COL.sky, w: 2, op, dash: '8 4', pts: T[6] },
      ],
      hl: [{ y: 75, t: '75 MPa, résistance admissible retenue', left: true }],
    };
  }
  if (kind === 'moment') {
    const R = 55, d = 165, Fx = -270 * Math.sin(Math.PI / 9), Fy = -270 * Math.cos(Math.PI / 9), arc = Math.PI * R, pts = [];
    for (let i = 0; i <= 90; i++) { const th = Math.PI * (1 - i / 90); pts.push([R * (Math.PI - th), (Fy * (d + R * Math.sin(th)) - Fx * R * (1 - Math.cos(th))) / 1000]); }
    for (let i = 1; i <= 40; i++) { const x = d * i / 40; pts.push([arc + x, (d - x) * Fy / 1000]); }
    const t70 = 70 * Math.PI / 180;
    return {
      x: 'Abscisse le long de la poutre, depuis O (mm)', y: 'Moment fléchissant (N·m)', xu: 'mm', yu: 'N·m', xmin: 0, xmax: 340, ymin: -60, ymax: 5,
      series: [{ id: 'm', name: 'M sous F = 270 N', c: COL.violet, w: 3, pts }],
      hl: [{ y: 0 }], vl: [{ x: arc, t: 'A : fin de l\'arc' }],
      marks: [
        { x: 0, y: -31.71, t: 'O : −31,7 N·m', c: COL.royal },
        { x: R * (Math.PI - t70), y: -51.63, t: 'θ = 70° : −51,6 N·m', c: COL.violet, below: true },
        { x: arc, y: -41.86, t: 'A : −41,9 N·m', c: COL.royal, below: true },
      ],
    };
  }
  if (kind === 'patents') {
    const P = [['WO2026125292', 4, 3], ['3086860', 6, 2], ['WO2026125072', 4, 6], ['WO2023170590', 7, 5], ['2965997', 5, 5], ['EP4427232', 4, 7], ['2936943', 6, 5], ['WO2023076083', 3, 3], ['EP2037847', 6, 4], ['EP4408351', 9, 7], ['EP1962736', 5, 4], ['FR3141611', 4, 8], ['WO2023195665', 5, 6], ['WO2023244999', 4, 2], ['WO2026170114', 8, 4], ['EP3981366', 4, 4], ['WO2020012507', 3, 3], ['WO2020012319', 4, 5]];
    const seen = {};
    const pts = P.map(p => { const k = p[1] + ',' + p[2]; const n = seen[k] = (seen[k] || 0) + 1; return [p[1] + (n - 1) * 0.22, p[2] + (n - 1) * 0.22, p[0], p[1], p[2]]; });
    return { x: 'Encombrement (note sur 10)', y: 'Complexité technique (note sur 10)', xmin: 0, ymin: 0, xmax: 10, ymax: 10, scatter: true, zone: [0, 0, 5, 3], series: [{ id: 'p', name: 'Brevets', c: COL.royal, pts }] };
  }
}

async function drawChart(el, again) {
  el.dataset.done = 1;
  const spec = el._spec || (el._spec = await chartSpec(el.dataset.chart));
  if (!spec) return;
  const keys = $(`.keys[data-for="${el.dataset.chart}"]`);
  if (keys && !keys.dataset.done) {
    keys.dataset.done = 1;
    keys.innerHTML = spec.series.map(s => `<button aria-pressed="${!s.off}" data-id="${s.id}"><i style="opacity:${s.op ? Math.max(.5, s.op) : 1};background:${s.c}${s.dash ? `;background:repeating-linear-gradient(90deg,${s.c} 0 5px,transparent 5px 8px)` : ''}"></i>${s.name}</button>`).join('');
    keys.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const s = spec.series.find(x => x.id === b.dataset.id); s.off = !s.off;
      b.setAttribute('aria-pressed', String(!s.off));
      el.querySelector(`[data-s="${s.id}"]`)?.style.setProperty('display', s.off ? 'none' : '');
    };
  }
  el.innerHTML = '';
  const W = el.clientWidth || 600, H = el.clientHeight || 380;
  const small = W < 480;
  const m = { l: small ? 46 : 58, r: 18, t: 16, b: small ? 46 : 52 };
  const all = spec.series.flatMap(s => s.pts);
  let x0 = spec.xmin ?? Math.min(...all.map(p => p[0])), x1 = spec.xmax ?? Math.max(...all.map(p => p[0]));
  let y0 = spec.ymin ?? Math.min(...all.map(p => p[1])), y1 = spec.ymax ?? Math.max(...all.map(p => p[1]));
  const sx0 = nice(x1 - x0), sy0 = nice(y1 - y0);
  if (spec.xmin === undefined) x0 = Math.floor(x0 / sx0) * sx0;
  if (spec.ymin === undefined) y0 = Math.floor(y0 / sy0) * sy0;
  if (spec.xmax === undefined) x1 = Math.ceil(x1 / sx0) * sx0;
  if (spec.ymax === undefined) y1 = Math.ceil((y1 * 1.04) / sy0) * sy0;
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  if (spec.equal) { // même échelle en x et en y
    const k = Math.max((x1 - x0) / iw, (y1 - y0) / ih);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    x0 = cx - k * iw / 2; x1 = cx + k * iw / 2; y0 = cy - k * ih / 2; y1 = cy + k * ih / 2;
  }
  const X = v => m.l + (v - x0) / (x1 - x0) * iw, Y = v => m.t + ih - (v - y0) / (y1 - y0) * ih;
  const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${spec.y} en fonction de ${spec.x}` }, el);
  const sx = nice(x1 - x0, small ? 4 : 6), sy = nice(y1 - y0, 5);
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) {
    sv('line', { class: 'gl', x1: X(v), x2: X(v), y1: m.t, y2: m.t + ih }, svg);
    sv('text', { x: X(v), y: m.t + ih + 20, 'text-anchor': 'middle' }, svg).textContent = fr(v, sx < 1 ? 1 : 0);
  }
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) {
    sv('line', { class: 'gl', x1: m.l, x2: m.l + iw, y1: Y(v), y2: Y(v) }, svg);
    sv('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, svg).textContent = fr(v, sy < 1 ? 1 : 0);
  }
  sv('line', { class: 'ax', x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih }, svg);
  sv('line', { class: 'ax', x1: m.l, x2: m.l, y1: m.t, y2: m.t + ih }, svg);
  sv('text', { x: m.l + iw, y: H - 6, 'text-anchor': 'end', class: 'lab' }, svg).textContent = spec.x;
  sv('text', { x: m.l + 4, y: m.t + 12, class: 'lab' }, svg).textContent = spec.y;

  if (spec.zone) {
    const [a, b, c, d] = spec.zone;
    sv('rect', { x: X(a), y: Y(d), width: X(c) - X(a), height: Y(b) - Y(d), rx: 10, fill: '#d8f25a', opacity: .45 }, svg);
    sv('text', { x: X(a) + 10, y: Y(d) - 8, class: 'lab' }, svg).textContent = 'Zone visée : monobloc imprimable';
  }
  (spec.hl || []).forEach(h => {
    if (h.y < y0 || h.y > y1) return;
    sv('line', { x1: m.l, x2: m.l + iw, y1: Y(h.y), y2: Y(h.y), style: 'stroke:var(--ink)', 'stroke-opacity': .35, 'stroke-dasharray': '4 4' }, svg);
    if (h.t) sv('text', { x: h.left ? m.l + 8 : m.l + iw - 4, y: Y(h.y) - 6, 'text-anchor': h.left ? 'start' : 'end' }, svg).textContent = h.t;
  });

  (spec.vl || []).forEach(v => {
    sv('line', { x1: X(v.x), x2: X(v.x), y1: m.t, y2: m.t + ih, style: 'stroke:var(--ink)', 'stroke-opacity': .3, 'stroke-dasharray': '4 4' }, svg);
    if (v.t) sv('text', { x: X(v.x) + 6, y: m.t + 14, class: 'lab' }, svg).textContent = v.t;
  });

  const clipId = 'c' + Math.random().toString(36).slice(2);
  const clip = sv('rect', { x: m.l - 6, y: 0, width: RM ? iw + 12 : 0, height: m.t + ih + 1 }, sv('clipPath', { id: clipId }, sv('defs', {}, svg)));
  const g = sv('g', { 'clip-path': `url(#${clipId})` }, svg);
  spec.series.forEach(s => {
    const sg = sv('g', { 'data-s': s.id }, g);
    if (s.off) sg.style.display = 'none';
    if (spec.scatter) {
      s.pts.forEach(p => sv('circle', { cx: X(p[0]), cy: Y(p[1]), r: small ? 6 : 8, fill: s.c, 'fill-opacity': .85, stroke: '#fff', 'stroke-width': 2 }, sg));
    } else {
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('') + (s.loop ? 'Z' : '');
      sv('path', { d, fill: 'none', stroke: s.c, 'stroke-width': s.w || 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-opacity': s.op ?? 1, ...(s.dash ? { 'stroke-dasharray': s.dash } : {}) }, sg);
      if (s.ends) {
        const f = s.pts[0], l = s.pts[s.pts.length - 1];
        sv('circle', { cx: X(f[0]), cy: Y(f[1]), r: 5.5, fill: s.c, stroke: '#fff', 'stroke-width': 1.6 }, sg);
        sv('rect', { x: X(l[0]) - 5, y: Y(l[1]) - 5, width: 10, height: 10, fill: s.c, stroke: '#fff', 'stroke-width': 1.6 }, sg);
      }
      if (spec.legend) { const l = s.pts[s.pts.length - 1]; sv('text', { x: X(l[0]) + 6, y: Y(l[1]) + (s.id === 'V2' ? -6 : 14), fill: s.c, style: `fill:${s.c};font-weight:500` }, sg).textContent = s.name; }
    }
  });
  (spec.marks || []).forEach(k => {
    const mg = sv('g', {}, g);
    sv('circle', { cx: X(k.x), cy: Y(k.y), r: 6, fill: k.c, stroke: '#fff', 'stroke-width': 2 }, mg);
    const lft = k.left ?? X(k.x) > m.l + iw * .7;
    sv('text', { x: X(k.x) + (lft ? -10 : 10), y: Y(k.y) + (k.below ? 22 : -10), 'text-anchor': lft ? 'end' : 'start', class: 'lab', style: 'font-weight:500' }, mg).textContent = k.t;
  });
  if (!RM && !again) {
    const t0 = performance.now(), dur = 1700;
    const f = t => { const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; clip.setAttribute('width', (iw + 12) * e); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  } else clip.setAttribute('width', iw + 12);

  // infobulle
  const tip = document.createElement('div'); tip.className = 'tip'; el.append(tip);
  const dot = sv('circle', { r: 5.5, style: 'fill:var(--card)', 'stroke-width': 3, opacity: 0 }, svg);
  const move = ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * W / r.width, py = (ev.clientY - r.top) * H / r.height;
    let best = null, bd = Infinity;
    spec.series.forEach(s => { if (s.off) return; s.pts.forEach(p => { const d = (X(p[0]) - px) ** 2 + (spec.scatter || spec.equal || s.loop ? (Y(p[1]) - py) ** 2 : (Y(p[1]) - py) ** 2 * .08); if (d < bd) { bd = d; best = [s, p]; } }); });
    if (!best || bd > 3600) { tip.style.opacity = 0; dot.setAttribute('opacity', 0); return; }
    const [s, p] = best;
    dot.setAttribute('cx', X(p[0])); dot.setAttribute('cy', Y(p[1])); dot.setAttribute('stroke', s.c); dot.setAttribute('opacity', 1);
    tip.innerHTML = spec.scatter
      ? `<b>${p[2]}</b><br>Encombrement ${p[3]} / 10 · complexité ${p[4]} / 10`
      : `<b style="color:${s.c}">${s.name}</b><br>${fr(p[0], 1)} ${spec.xu} · <b>${fr(p[1], spec.yd ?? (spec.yu === 'N' ? 0 : 1))} ${spec.yu}</b>`;
    tip.style.opacity = 1;
    const tx = X(p[0]) / W * el.clientWidth, ty = Y(p[1]) / H * el.clientHeight;
    tip.style.left = Math.min(el.clientWidth - tip.offsetWidth, Math.max(0, tx - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(0, ty - tip.offsetHeight - 14) + 'px';
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerleave', () => { tip.style.opacity = 0; dot.setAttribute('opacity', 0); });
}
let rzT;
addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => $$('.chart[data-done]').forEach(c => c.offsetParent && safe(drawChart)(c, true)), 200); });

/* ---------------------------------------------- trame de points du bandeau */
async function dots() {
  const cv = $('canvas.dots'); if (!cv) return;
  const hero = cv.parentElement, ctx = cv.getContext('2d');
  const D = await DATA;
  let W, H, pts = [], t0 = performance.now(), mx = -1e4, my = -1e4, raf;
  const build = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = [];
    const gap = W < 700 ? 16 : 20;
    // silhouette du pied V2, grande, en bas à gauche du bandeau
    let path = null, sc = 1, ox = 0, oy = 0;
    const pr = D?.profils?.V7;
    if (pr) {
      sc = Math.min(W * 0.55, 900) / 220; ox = -W * 0.04; oy = H * 0.06;
      path = new Path2D();
      [pr.o, ...(pr.h || [])].forEach(poly => poly.forEach((p, i) => path[i ? 'lineTo' : 'moveTo'](ox + p[0] * sc, oy + (110 - p[1]) * sc)));
    }
    for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) {
      const inside = path && ctx.isPointInPath(path, x * dpr, y * dpr, 'evenodd');
      const corner = Math.max(0, (x / W) * 0.9 + (1 - y / H) * 0.3 - 0.75); // halftone qui s'éteint vers le centre
      const r = inside ? 1.9 : corner * 9;
      if (r < 0.35) continue;
      const butee = inside && pr && Math.abs((x - ox) / sc - 150) < 22 && (110 - (y - oy) / sc) > 40 && (110 - (y - oy) / sc) < 95;
      pts.push({ x, y, r: Math.min(r, 3.2), a: inside ? 0.26 : 0.22, lime: butee });
    }
    for (let i = 0; i < 18; i++) { const p = pts[(i * 977) % pts.length]; if (p && !p.lime && Math.random() < .5) p.lime = 2; }
  };
  const draw = t => {
    ctx.clearRect(0, 0, W, H);
    const k = (t - t0) / 1000, R = k * 900; // vague de chargement
    for (const p of pts) {
      const d = Math.hypot(p.x - W * 0.2, p.y - H * 0.75);
      const wave = RM ? 0 : Math.exp(-((d - R) ** 2) / 9000) * 1.2;
      const hov = Math.max(0, 1 - Math.hypot(p.x - mx, p.y - my) / 140);
      const r = p.r * (1 + wave * .8 + hov * .7);
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283);
      ctx.fillStyle = p.lime ? `rgba(216,242,90,${Math.min(1, .75 + wave)})` : `rgba(255,255,255,${Math.min(.9, p.a + wave * .4 + hov * .3)})`;
      ctx.fill();
    }
    if (!RM && (R < Math.hypot(W, H) + 300 || mx > -1e3)) raf = requestAnimationFrame(draw); else raf = 0;
  };
  build(); requestAnimationFrame(draw);
  addEventListener('resize', () => { build(); if (!raf) requestAnimationFrame(draw); });
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (!raf && !RM) raf = requestAnimationFrame(draw); });
  hero.addEventListener('pointerleave', () => { mx = my = -1e4; });
}
safe(dots)();

/* ---------------------------------------------- modèles 3D */
let T3;
const three = () => T3 || (T3 = Promise.all([
  import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/environments/RoomEnvironment.js'),
]).then(([THREE, { OrbitControls }, { RoomEnvironment }]) => ({ THREE, OrbitControls, RoomEnvironment })));
const progressOf = el => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };

async function initViewer(el) {
  if (el.dataset.init) return; el.dataset.init = 1;
  const load = el.querySelector('.load');
  let L;
  try { L = await three(); } catch (e) { if (load) load.textContent = 'Le modèle 3D n\'a pas pu se charger. Rechargez la page pour réessayer.'; return; }
  const { THREE, OrbitControls, RoomEnvironment } = L;
  const mode = el.dataset.mode;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a1c6e, 0.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(120, 260, 180); scene.add(dl);
  const dl2 = new THREE.DirectionalLight(0xb9c8ff, 0.7); dl2.position.set(-200, 60, -120); scene.add(dl2);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 5000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.enableZoom = mode === 'hero' || mode === 'spin';
  controls.minDistance = 220; controls.maxDistance = 900;
  controls.autoRotate = !RM && (mode === 'spin');
  controls.autoRotateSpeed = 1.2;
  const holder = new THREE.Group(); scene.add(holder);
  const color = new THREE.Color(el.dataset.color || (mode === 'hero' ? '#e4e0ff' : mode === 'morph' ? '#dad5fa' : '#4b3bc9'));
  const mat = (o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .08, side: THREE.DoubleSide, ...o });

  const size = () => { const w = el.clientWidth, h = el.clientHeight || 360; renderer.setSize(w, h, false); renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  let visible = true, dirty = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; renderer.setAnimationLoop(visible ? tick : null); }).observe(el);
  controls.addEventListener('change', () => dirty = true);
  const updates = [];
  function tick() { updates.forEach(f => f()); if (controls.update() || dirty || controls.autoRotate) { renderer.render(scene, camera); dirty = false; } }

  const place = (dist, el2 = 25, az = 35) => {
    const a = THREE.MathUtils.degToRad(az), b = THREE.MathUtils.degToRad(el2);
    camera.position.set(Math.sin(a) * Math.cos(b) * dist, Math.sin(b) * dist, Math.cos(a) * Math.cos(b) * dist);
    controls.target.set(0, 0, 0); controls.update();
  };

  if (mode === 'morph') {
    const D = await DATA; if (!D) return;
    const order = ['V1', 'E1', 'E2', 'E3', 'E4', 'V7'];
    const meshes = order.map(k => {
      const pr = D.profils[k], sh = new THREE.Shape(pr.o.map(p => new THREE.Vector2(p[0], p[1])));
      (pr.h || []).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 45, bevelEnabled: false, curveSegments: 4 });
      geo.translate(-110, -55, -22.5); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat({ color: k === 'V7' ? new THREE.Color('#d8f25a') : color, transparent: true }));
      m.visible = false; holder.add(m); return m;
    });
    const ghost = new THREE.Mesh(meshes[0].geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .12 }));
    holder.add(ghost);
    place(420, 18, 28);
    const CAP = [
      ['V1, imprimée et testée', 'Le profil en C d\'origine, avec son ergot de talon et son angle rentrant, là où la pièce a cassé.'],
      ['Supprimer l\'ergot', 'L\'ergot du talon disparaît. Le dos devient droit, de grands congés adoucissent les angles et la semelle s\'affine.'],
      ['Ajouter une butée', 'Un plot de butée sous la plaque limite la flèche aux fortes charges. La plaque est prolongée.'],
      ['Un arc d\'épaisseur variable', 'L\'arc prend une épaisseur variable et le dessous un profil en bascule. La semelle reste pleine, donc le talon reste rigide.'],
      ['Fendre la lame plantaire', 'Une fente libère la lame, mais elle s\'arrête au milieu du pied, vers y ≈ 120 mm, et crée une concentration de contraintes.'],
      ['V2, la version imprimée', 'Le fond de fente est repoussé jusqu\'à la pointe, vers y ≈ 196 mm : la concentration disparaît.'],
    ];
    const ms = $('#mstep'); ms.innerHTML = order.map(() => '<i></i>').join('');
    const sec = $('#morph'); let last = -1;
    const upd = () => {
      const p = RM ? 1 : progressOf(sec), f = p * 6, s = Math.min(5, Math.floor(f)), t = Math.min(1, (f - s) / .45);
      meshes.forEach((m, i) => { m.visible = i === s; });
      const e = 1 - Math.pow(1 - t, 3);
      meshes[s].scale.z = Math.max(.02, s === 0 ? 1 : e); meshes[s].position.z = (1 - meshes[s].scale.z) * -22.5;
      ghost.geometry = meshes[Math.max(0, s - 1)].geometry; ghost.visible = s > 0 && t < 1;
      holder.rotation.y = RM ? 0 : (p - .5) * 0.9;
      if (s !== last) {
        last = s;
        $$('i', ms).forEach((x, i) => x.classList.toggle('on', i <= s));
        $('#mtitle').textContent = CAP[s][0]; $('#mdesc').textContent = CAP[s][1];
        $('#mbadge').textContent = `Étape ${s} sur 5`; $('#mtag').textContent = order[s] === 'V7' ? 'V2' : order[s];
      }
      dirty = true;
    };
    scrollHooks.push(upd); upd();
    load?.remove(); renderer.setAnimationLoop(tick); return;
  }

  let geo;
  try {
    const m = await (await fetch(el.dataset.stl)).json();
    const ig = new THREE.BufferGeometry();
    ig.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); ig.setIndex(m.i);
    geo = ig.toNonIndexed();
  } catch (e) { if (load) load.textContent = 'Le fichier du modèle n\'a pas pu être lu.'; return; }
  geo.rotateX(-Math.PI / 2); geo.computeBoundingBox(); geo.center(); geo.computeVertexNormals();
  const bb = geo.boundingBox;

  if (mode === 'print') {
    const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const part = new THREE.Mesh(geo, mat({ clippingPlanes: [plane] }));
    const ghost = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x4b3bc9, transparent: true, opacity: .07, depthWrite: false }));
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(320, 200), new THREE.MeshStandardMaterial({ color: 0x8a7ee6, transparent: true, opacity: .18, side: THREE.DoubleSide }));
    bed.rotation.y = Math.PI / 2; bed.position.x = bb.min.x - .5;
    const layer = new THREE.Mesh(new THREE.PlaneGeometry(240, 130), new THREE.MeshBasicMaterial({ color: 0xd8f25a, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false }));
    layer.rotation.y = Math.PI / 2;
    holder.add(part, ghost, bed, layer);
    place(470, 22, 62);
    const sec = $('#printsec'), tag = $('#layertag'), w = bb.max.x - bb.min.x;
    const upd = () => {
      const p = RM ? 1 : Math.min(1, progressOf(sec) * 1.15);
      const n = Math.round(p * 150), xc = bb.min.x + n / 150 * w + .01;
      plane.constant = xc; layer.position.x = xc; layer.visible = n < 150 && n > 0;
      tag.textContent = `Couche ${n} / 150`; dirty = true;
    };
    scrollHooks.push(upd); upd();
  } else {
    const mesh = new THREE.Mesh(geo, mat());
    holder.add(mesh);
    place(mode === 'hero' ? 430 : 440, 20, mode === 'hero' ? 55 : 40);
    if (mode === 'hero') {
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0xd8f25a, transparent: true, opacity: .55 }));
      holder.add(edges);
      let t0 = performance.now();
      updates.push(() => { if (RM) return; const k = (performance.now() - t0) / 1000; holder.rotation.y = scrollY * 0.004 + k * 0.15; dirty = true; });
    }
  }
  load?.remove();
  renderer.setAnimationLoop(tick);
}

/* ---------------------------------------------- démarrage */
show(location.hash.slice(1) || 'contexte', false);
scan(document);
scan($('header.hero'));
onScroll();

/* RdM : survol des trois contributions de la flèche */
document.querySelectorAll('.three[data-fig]').forEach(ol => {
  const fig = ol.closest('.cols')?.querySelector('svg.sup'); if (!fig) return;
  const set = p => { if (p) fig.dataset.on = p; else delete fig.dataset.on; ol.querySelectorAll('li[data-p]').forEach(li => li.classList.toggle('on', li.dataset.p === p)); };
  ol.querySelectorAll('li[data-p]').forEach(li => { li.addEventListener('pointerenter', () => set(li.dataset.p)); li.addEventListener('pointerleave', () => set()); });
  fig.querySelectorAll('.g[data-p]').forEach(g => { g.addEventListener('pointerenter', () => set(g.dataset.p)); g.addEventListener('pointerleave', () => set()); });
});

/* Modélisation V1 : cotes de l'esquisse */
document.querySelectorAll('.kchips[data-for]').forEach(box => {
  const svg = box.closest('.sketch')?.querySelector('svg.' + box.dataset.for); if (!svg) return;
  const set = k => { if (k) svg.dataset.on = k; else delete svg.dataset.on; box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
  box.querySelectorAll('button').forEach(b => { b.addEventListener('pointerenter', () => set(b.dataset.k)); b.addEventListener('pointerleave', () => set()); b.addEventListener('focus', () => set(b.dataset.k)); b.addEventListener('blur', () => set()); });
  svg.querySelectorAll('.g[data-k]').forEach(g => { g.addEventListener('pointerenter', () => set(g.dataset.k)); g.addEventListener('pointerleave', () => set()); });
});
