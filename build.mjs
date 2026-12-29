// Turns the files in content/ into the site in dist/. Run: npm run build
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { marked } from 'marked';
import { archivePage, strip, formHTML, notifyHTML, deskHTML } from './lib/pages.mjs';
const R = (f) => fs.readFileSync(f, 'utf8'), J = (n) => JSON.parse(R(`content/${n}.json`));
const site = J('site'), V = J('vehicles'), C = J('challenge'), E = J('events'), T = J('team'), JO = J('join'), H = J('handbook'), A = J('archive'), F = J('forms');
const OUT = 'dist', esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const d of ['fonts', 'js', 'css']) fs.cpSync(d, `${OUT}/${d}`, { recursive: true });

/* ---------- pieces ---------- */
// big headings start exactly on the margin: undo the space the font leaves before each first letter
const BEAR = J('_bearing'), align = (html) => html.replace(/<(h1|h2 class="t[45][^"]*"|h3)>([A-Z0-9])/g, (m, t, c) => BEAR[c] ? `<${t} style="margin-left:-.052em;text-indent:${(.052 - BEAR[c]).toFixed(3)}em">${c}` : m);
function webpSize(f) { const b = fs.readFileSync(f), k = b.toString('ascii', 12, 16); if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; } return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
const img = (src, alt, { sizes = '100vw', cls = '', eager = false } = {}) => { const f = `assets/${src}.webp`, [w, h] = webpSize(f), s = `assets/${src}-s.webp`, small = fs.existsSync(s) ? webpSize(s) : null; return `<img${cls ? ` class="${cls}"` : ''} src="${f}"${small ? ` srcset="${s} ${small[0]}w, ${f} ${w}w" sizes="${sizes}"` : ''} width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`; };
const btn = (href, t, cls = '') => `<a class="btn ${cls}" href="${href}">${t}</a>`;
const slug = (n) => n.toLowerCase().replace('dr. ', '').replace(/[^a-z]+/g, '-');
const head = (title, lead, extra = '') => `<header class="ph g"><h1>${title}</h1><div class="lead">${lead}${extra}</div></header>`;
const docs = H.flatMap(t => [...t.guides.map(d => ({ ...d, team: t.team, kind: 'Guide' })), ...t.reports.map(d => ({ ...d, team: t.team, kind: 'Report' }))]);
const NAV = [['vehicles', 'Vehicles'], ['challenge', 'AMU ROVc'], ['events', 'Events'], ['team', 'Team'], ['archive', 'Archive']];
const appl = site.applications, ch = site.challenge, regTo = ch.form || 'register', applyTo = appl.form || 'apply';

/* ---------- pages ---------- */
const pages = [];
const page = (name, o) => pages.push({ name, ...o });

const PARTS = [['plates', 'Top and bottom plate'], ['corners', 'Corner panels'], ['horizontal', 'Four thrusters to<br>move and turn'], ['vertical', 'Four thrusters to<br>rise, sink and level'], ['hull', 'Acrylic hull'], ['eyes', 'Depth camera'], ['esc', 'Speed controllers'], ['autopilot', 'Pixhawk autopilot'], ['computer', 'NVIDIA Jetson'], ['battery', 'Battery, 8,000 mAh']];
const work = { Mechanical: ['grind', 'A member at a grinder, sparks flying'], Electronics: ['wiring', 'Hands wiring the end cap of a vehicle'], Computer: ['lab', 'Members at computers in the lab'], Management: ['launch', 'A crowd at the pool as a vehicle goes in'] };
page('index', { tone: 'k', title: `${site.name}, underwater robotics at Aligarh Muslim University`, desc: site.description, body: `
<section class="open" data-tone="film" data-solid="k" aria-label="SEA 6.0">
  <div class="op-s">
    <div class="op-f"><img class="op-0" src="assets/open/still.webp" srcset="assets/open/still-s.webp 1200w, assets/open/still.webp 2560w" sizes="100vw" width="2560" height="1440" alt="SEA 6.0, a white, black and blue underwater robot, on wet sand at the edge of the sea, with its lamps on" fetchpriority="high"><img data-rest="apart" data-f="66" data-src="assets/film/rest-apart.webp" width="3840" height="2160" alt="Every part of SEA 6.0 spread out in the dark"><img data-rest="tray" data-f="99" data-src="assets/film/rest-tray.webp" width="3840" height="2160" alt="The electronics tray: a Pixhawk autopilot, a Jetson computer, two speed controllers and the battery"></div>
    <span class="vh" id="apart"></span><canvas class="op-l" aria-hidden="true"></canvas>
    <div class="op-shade"></div>
    <div class="op-n" aria-hidden="true">${PARTS.map(([k, n]) => `<span data-l="${k}">${n}</span>`).join('')}</div>
    <div class="op-c g">
      <div class="cap first"><h1>Underwater robots, made in Aligarh</h1><p>AUV-ZHCET is the student club at Aligarh Muslim University that designs, builds and races them.</p><div class="btns">${btn('join', 'Join the club', 'solid')}${btn('index#apart', 'Take it apart')}</div></div>
      <div class="cap"><h2>SEA 6.0</h2><p>Our sixth vehicle. 67 cm across, eight thrusters, 16.2 kg on dry land.</p></div>
      <div class="cap"><h2>Every part has a job</h2><p>Four thrusters push it around and four hold its depth. Lose one and the rest take over.</p></div>
      <div class="cap"><h2>The part that thinks</h2><p>A Pixhawk keeps it level. A Jetson makes sense of what the cameras see.</p></div>
    </div>
    <p class="op-hint">Move your cursor to move the light</p>
  </div>
</section>
<section class="real" data-tone="film" aria-label="SEA 6.0 in the water">
  ${img('photo/real', 'SEA 6.0 floating in a blue-lit pool at night, wet, with its cables trailing', {})}
  <div class="g"><div class="real-t"><h2 class="t5">This one is real</h2><p>SEA 6.0 on 29 January 2026, nine days before it came second at AMU ROVc 4.0.</p></div>
  <figure><video data-src="assets/water/dive.mp4" data-small="assets/water/dive-s.mp4" muted loop playsinline preload="none" aria-label="SEA 6.0 swimming in a turquoise pool"></video><figcaption>Swimming on 4 January 2026</figcaption></figure></div>
</section>
<section class="w say" data-tone="w"><div class="g">
  <h2>GPS and Wi-Fi stop at the surface. Below it, a robot has to find its own way.</h2>
  <p>That is the problem. Students here have been working on it since 2012.</p>
</div></section>
<section class="w craft" data-tone="w"><div class="g"><h2 class="vh">What the four teams do</h2>
  <ul>${['Mechanical', 'Electronics', 'Computer', 'Management'].map(n => { const t = JO.teams.find(x => x.name === n), [p, a] = work[n]; return `<li><a href="join#teams"><div class="ph-i">${img(`photo/${p}`, a, { sizes: '(max-width:820px) 50vw, 25vw' })}</div><h3>${n}</h3><p>${t.text}</p></a></li>`; }).join('')}</ul>
</div></section>
<section class="b pool" data-tone="film">
  ${img('photo/photographer', 'A club member filming at the edge of the pool', { cls: 'cover' })}
  <div class="g"><div class="pool-t"><h2 class="t5">AMU ROVc</h2><p>Teams from across India bring their robots to our pool and drive them through gates, darkness and a delivery run. ${ch.open ? `Edition ${ch.edition} is open for registration.` : `Edition ${ch.edition} is planned for ${ch.year}.`}</p><div class="btns">${ch.open ? btn(regTo, 'Register your team', 'solid') + btn('challenge', 'About the challenge') : btn('challenge', 'About the challenge', 'solid') + btn('challenge#course', 'Try the course')}</div></div></div>
</section>
<section class="k lineup" data-tone="k"><div class="g">
  <h2 class="t4 c7">Six vehicles, all made on campus</h2>
  <div class="c4r"><p class="ur" lang="ur" dir="rtl">سفینۂ آبدوز</p><p class="mut">Each is called SEA, short for Safina-e-Aabdoz. Pick one to see what it can do.</p></div>
  <ul class="six">${V.vehicles.map(v => `<li><a href="vehicles#${v.id}">${img(`vehicle/${v.id}`, '', { sizes: '(max-width:700px) 50vw, 33vw' })}<span><b>${v.name}</b><i>${v.year}</i></span></a></li>`).join('')}</ul>
</div></section>
<section class="sea dig" data-tone="sea2"><div class="g"><h2 class="t4 c7">Everything since 2012 is still here</h2><div class="c4r"><p class="mut">${A.years.flatMap(y => y.items).filter(i => i.kind === 'film').reduce((n, i) => n + (i.parts ? i.parts.length : 1), 0)} films, the rulebooks, posters, patents and the old websites.</p><div class="btns">${btn('archive', 'Open the archive', 'solid')}</div></div></div>
  <div class="shelf" tabindex="0" aria-label="A few things from the archive">${strip({ A, esc, webpSize }, [[2026, 'Fundamentals of Robotics'], [2024, 'AMU ROVc 3.0, live'], [2023, 'Science fair'], [2022, 'Everyone at SAUVC 2022'], [2022, 'Patent 405990'], [2022, 'AMU ROVc'], [2020, 'SAUVC: the arena'], [2018, 'Team at SAUVC 2018'], [2018, 'SAUVC 2018'], [2012, 'The first design review']])}</div>
</section>
<section class="w come" data-tone="w"><div class="g"><h2 class="t5">Build the next one</h2><p>${JO.who} You don’t need to know the tools already.</p><div class="btns">${appl.open ? btn(applyTo, 'Apply', 'solid') + btn('join', 'How it works') : btn('join', 'How to join', 'solid')}</div></div>
  ${img('photo/strachey', 'The club in front of Strachey Hall, Aligarh Muslim University', { cls: '' })}
</section>` });

const nr = '<span class="nr" title="Not recorded">–</span>';
const apart = { 'sea-5': btn('vehicles#inside-5', 'Take it apart', 'line'), 'sea-6': btn('index#apart', 'Take it apart', 'line') + btn('vehicles#steer', 'Drive it', 'line') };
const spec = [['Thrusters', v => v.thrusters], ['Degrees of freedom', v => v.dof], ['Depth', v => v.depth && `${v.depth} m`], ['Top speed', v => v.speed && `${v.speed} knot${v.speed > 1 ? 's' : ''}`], ['Endurance', v => v.endurance], ['Size', v => v.size], ['Weight', v => v.weight], ['Carries', v => v.carries.length ? v.carries.join(', ') : null]];
page('vehicles', { tone: 'k', title: 'Vehicles', desc: 'The six SEA vehicles of AUV-ZHCET, from 2014 to today, with their specifications.', body: `
<section class="show" data-tone="k" aria-label="Vehicles">
  <div class="show-m g"><div class="show-img">${V.vehicles.map(v => img(`vehicle/${v.id}`, `${v.name}, a render of the vehicle`, { eager: v.id === 'sea-6' })).join('')}</div>
    <div class="show-l">${V.vehicles.map(v => `<div class="sv" data-v="${v.id}"><h1>${v.name}</h1><p class="yr">${v.year}</p><p class="ln">${v.line}</p>${apart[v.id] ? `<div class="btns">${apart[v.id]}</div>` : ''}</div>`).join('')}</div></div>
  <div class="g"><div class="show-r">${V.vehicles.map(v => `<dl class="sv" data-v="${v.id}">${spec.map(([k, f]) => [k, f(v), v]).filter(([k, x]) => x).map(([k, x]) => `<div><dt>${k}</dt><dd>${x}${k === 'Thrusters' && v.thrusterNote ? `<small>${v.thrusterNote}</small>` : ''}</dd></div>`).join('')}</dl>`).join('')}</div>
  <div class="picker" role="tablist" aria-label="Choose a vehicle">${V.vehicles.map(v => `<button role="tab" data-v="${v.id}" aria-selected="false"><span>${v.name.replace('SEA ', '')}</span><i>${v.year}</i></button>`).join('')}</div></div>
</section>
<section class="k inside" data-tone="k" id="inside" data-for="sea-6"><div class="g">
  <h2 class="t4 c7">Inside SEA 6.0</h2><div class="c4r"><p class="mut">${V.vehicles.at(-1).inside.note}</p><div class="btns">${btn('index#apart', 'See SEA 6.0 come apart', 'solid')}</div></div>
  <div class="tray">${img('film/rest-tray', 'The electronics tray of SEA 6.0: a Pixhawk autopilot, a Jetson computer, two speed controllers and the battery')}</div>
  <div class="rows">${V.vehicles.at(-1).inside.rows.map(([a, b, c]) => `<div class="row"><i>${a}</i><b>${b}</b><span>${c}</span></div>`).join('')}</div>
</div></section>
<section class="k inside" data-tone="k" id="inside-5" data-for="sea-5" hidden><div class="g">
  <h2 class="t4 c12">Inside SEA 5.0</h2>
  <div class="tray"><video data-src="assets/film/standby.mp4" poster="assets/film/still-3.webp" muted loop playsinline preload="none" aria-label="SEA 5.0 coming apart: its thrusters, cooling block and electronics tray"></video></div>
  <div class="rows">${[['Hulls', 'Two sealed tubes', 'The computers sit in one tube and the battery in the other. The electronics slide out as one tray.'], ['Cooling', 'A water block made by the club', 'A sealed hull has no moving air, so water carries the heat of the computer away.'], ['Thrusters', 'Motors that run flooded', 'Water cools them and lubricates their bearings, so there is no shaft seal to fail.']].map(([a, b, c]) => `<div class="row"><i>${a}</i><b>${b}</b><span>${c}</span></div>`).join('')}</div>
</div></section>
<section class="k steer" data-tone="k" id="steer" data-for="sea-6"><div class="g">
  <h2 class="t4 c7">Eight thrusters, any direction</h2>
  <p class="mut c4r">Press a direction and see which thrusters of SEA 6.0 push, and how hard. The numbers come from the code that drives the real vehicle.</p>
  <div class="steer-stage"><canvas aria-label="3D model of SEA 6.0"></canvas><p class="steer-off">The 3D model needs WebGL, which this browser has turned off.</p></div>
  <div class="steer-keys" role="group" aria-label="Directions">${[['surge', 1, 'Forward', 'W'], ['surge', -1, 'Back', 'S'], ['sway', -1, 'Left', 'A'], ['sway', 1, 'Right', 'D'], ['heave', -1, 'Up', 'R'], ['heave', 1, 'Down', 'F'], ['yaw', -1, 'Turn left', 'Q'], ['yaw', 1, 'Turn right', 'E'], ['roll', 1, 'Roll', 'X'], ['pitch', 1, 'Pitch', 'C']].map(([a, d, n, k]) => `<button data-a="${a}" data-d="${d}" data-k="${k.toLowerCase()}">${n}<kbd>${k}</kbd></button>`).join('')}</div>
  <div class="steer-out">
    <p>Thrust in kilograms. Tap a thruster to break it, and the rest take over its work.</p>
    <div class="thr">${['Front left', 'Front right', 'Rear left', 'Rear right', 'Front left, vertical', 'Front right, vertical', 'Rear left, vertical', 'Rear right, vertical'].map((n, i) => `<button data-t="${i}" aria-pressed="false" aria-label="Thruster ${i + 1}, ${n}"><b>T${i + 1}</b><span class="bar"><i></i></span><output>0.0</output></button>`).join('')}</div>
  </div>
</div></section>
<section class="k cmp" data-tone="k"><div class="g">
  <h2 class="t4 c12">Side by side</h2>
  <div class="scroll"><table><thead><tr><th scope="col"><span class="vh">Specification</span></th>${V.vehicles.map(v => `<th scope="col"><a href="vehicles#${v.id}">${v.name}</a><i>${v.year}</i></th>`).join('')}</tr></thead><tbody>
  ${spec.map(([k, f]) => `<tr><th scope="row">${k}</th>${V.vehicles.map(v => `<td>${f(v) || nr}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="mut">A dash means the club has no record of it.</p>
</div></section>
<section class="w projects" data-tone="w"><div class="g">
  <h2 class="t4 c12">Projects behind the vehicles</h2>
  ${V.projects.filter(p => p.photo).map(p => `<figure class="pj-pic">${img(`photo/${p.photo}`, p.alt)}</figure><div class="pj-t"><h3>${p.name}</h3><p>${p.text}</p><p class="mut">${p.made}<br>${p.people.join(', ')}, ${p.year}</p></div>`).join('')}
  <div class="rows">${V.projects.filter(p => !p.photo).map(p => `<div class="row"><b>${p.name}</b><span>${p.text ? `${p.text} <em>${p.people.join(', ')}</em>` : ''}</span><i>${p.year}</i></div>`).join('')}</div>
</div></section>` });

const reg = btn(regTo, ch.open ? 'Register your team' : 'Prepare your entry', 'solid');
page('challenge', { tone: 'b', title: 'AMU ROVc', desc: 'The national underwater robot competition at Aligarh Muslim University: tasks, scoring, rules and past winners.', body: `
<section class="b hero" data-tone="film">
  ${img('photo/rov', 'A vehicle with white floats at the surface of the competition pool', { cls: 'cover', eager: true })}${head('AMU ROVc', `<p>${C.intro}</p><p class="status">${ch.open ? `Edition ${ch.edition} is open${ch.deadline ? ` until ${ch.deadline}` : ''}.` : `Edition ${ch.edition} is planned for ${ch.year}. Registration is not open yet.`}</p>`, `<div class="btns">${reg}${btn('assets/AMU-ROVc-4.0-rulebook.pdf', 'Rulebook, edition 4.0 (PDF)')}</div>${ch.open ? '' : notifyHTML('AMU ROVc', 'Get one email when registration opens')}`)}${(C.updates || []).length ? `<div class="g ups"><h2>News for teams</h2><div class="rows">${C.updates.map(u => `<div class="row"><b>${u.text}</b><span></span><i>${u.date}</i></div>`).join('')}</div></div>` : ''}
</section>
<section class="b course" data-tone="b" id="course"><div class="g">
  <div class="course-h"><h2 class="t4">Drive the course</h2><div class="tabs" role="tablist" aria-label="Task">${[['gate', 'Gate'], ['zigzag', 'Night zigzag'], ['pickup', 'Pickup'], ['race', 'Race']].map(([k, n], i) => `<button role="tab" data-task="${k}" aria-selected="${!i}">${n}</button>`).join('')}</div></div>
  <div class="water"><canvas tabindex="0" aria-label="The pool from above. Use the arrow keys to drive, or press and hold where you want to go."></canvas><div class="water-msg" aria-live="polite"></div></div>
  <div class="course-i"><p class="rule"></p><dl class="hud"><div><dt>Time</dt><dd data-h="time">0.0 s</dd></div><div><dt>Touches</dt><dd data-h="touch">0</dd></div><div><dt>Points</dt><dd data-h="pts">0</dd></div></dl><div class="btns"><button class="btn solid" data-start>Drive</button></div></div>
</div></section>
<section class="w calc" data-tone="w" id="score"><div class="g">
  <div class="calc-l"><h2 class="t4">What would you score?</h2><p class="mut">Tick what your vehicle can do. Points are from the edition 4.0 rulebook.</p><p class="total"><output>0</output><span>of ${C.scoring.reduce((s, g) => s + g.max, 0)}</span></p><button class="btn" data-reset>Start again</button></div>
  <div class="calc-r">${C.scoring.map(g => `<fieldset data-g="${g.id}" data-max="${g.max}"><legend>${g.name}<span><output>0</output> of ${g.max}</span></legend>${g.items.map((it, i) => { const id = `${g.id}-${i}`; if (it.k === 'tick') return `<label class="ci"><input type="checkbox" id="${id}" data-p="${it.p}"><span>${it.t}</span><i>${it.p}</i></label>`; if (it.k === 'range') return `<label class="ci"><span>${it.t}</span><input type="range" id="${id}" min="0" max="${it.p}" value="0" data-p="1"><i>0 of ${it.p}</i></label>`; if (it.k === 'pick') return `<div class="ci"><label for="${id}">${it.t}</label><select id="${id}">${it.o.map(([t, p]) => `<option value="${p}">${t}</option>`).reverse().join('')}</select><i>0</i></div>`; return `<div class="ci"><span id="${id}-l">${it.t}</span><span class="step"><button type="button" data-s="-1" aria-label="Fewer">−</button><output id="${id}" data-p="${it.p}" data-n="${it.n || 60}"${it.of !== undefined ? ` data-of="${it.of}"` : ''} aria-labelledby="${id}-l">0</output><button type="button" data-s="1" aria-label="More">+</button></span><i>${it.p > 0 ? `${it.p} each` : `${String(it.p).replace('-', '−')} each`}</i></div>`; }).join('')}</fieldset>`).join('')}</div>
</div></section>
<section class="w enter" data-tone="w" id="enter"><div class="g">
  <h2 class="t4 c12">How to enter</h2>
  <ol class="steps five">${C.steps.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol>
  <div class="two"><div><h3>The basics</h3><dl class="kv">${C.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div><div><h3>Your vehicle</h3><dl class="kv">${C.limits.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></div>
  <p class="mut c12">${C.factsNote}</p><div class="btns c12">${reg}</div>
</div></section>
<section class="k editions" data-tone="k" id="past"><div class="g">
  <h2 class="t4 c12">Past editions</h2>
  ${C.editions.map(e => `<article class="ed" id="edition-${e.n[0]}"><div class="ed-l"><h3>${e.n}</h3><p class="yr">${e.date}</p><p>${e.text}</p><p class="mut">With ${e.with}</p><p><a href="archive#y${e.date.slice(-4)}">Films, posters and press from ${e.date.slice(-4)}</a></p></div><div class="ed-r"><div class="reel" tabindex="0" aria-label="Photos of edition ${e.n}">${e.photos.map(([p, a]) => `<figure>${img(`photo/${p}`, a, { sizes: '(max-width:800px) 90vw, 50vw' })}<figcaption>${a}</figcaption></figure>`).join('')}</div><ol class="podium">${e.podium.map(([t, c], i) => `<li><i>${(e.places || ['1st', '2nd', '3rd'])[i]}</i><b>${t}</b><span>${c}</span></li>`).join('')}</ol></div></article>`).join('')}
</div></section>
<section class="w faq" data-tone="w"><div class="g">
  <h2 class="t4 faq-h">Questions</h2>
  <div class="faq-l">${C.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<p class="ask">Something else? Write to <a href="mailto:${site.email}">${site.email}</a>.</p></div>
  <p class="partners"><span class="mut">Partners over the years</span> ${C.partners.join(', ')}</p>
</div></section>` });

const kinds = { competition: 'Competitions', challenge: 'AMU ROVc', workshop: 'Workshops', talk: 'Outreach', club: 'Club' };
const years = [...new Set(E.events.map(e => e.year))];
page('events', { tone: 'w', title: 'Events', desc: 'Competitions, workshops and talks by AUV-ZHCET since 2012.', body: `
<section class="w" data-tone="w">
  ${head('Events', '<p>Every competition, workshop and talk since 2012.</p>', `<div class="chips" role="group" aria-label="Show">${[['all', 'All'], ...Object.entries(kinds)].map(([k, n], i) => `<button data-k="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div>`)}
  <div class="g log">${years.map(y => `<section class="yr-g" data-y><h2>${y}</h2><div>${E.events.filter(e => e.year === y).map(e => `<article class="ev" data-kind="${e.kind}"><div class="ev-t"><p class="mut">${e.date === String(y) ? kinds[e.kind].replace(/s$/, '') : e.date}</p><h3>${e.link ? `<a href="${e.link}">${e.name}</a>` : e.name}</h3>${e.text ? `<p>${e.text}</p>` : ''}</div>${e.photo ? `<figure>${img(`photo/${e.photo}`, e.alt, { sizes: '(max-width:800px) 100vw, 40vw' })}</figure>` : ''}</article>`).join('')}</div></section>`).join('')}</div>
</section>` });

page('handbook', { tone: 'w', title: 'Handbook', desc: 'Guides and reports written by AUV-ZHCET members, covering vision, acoustics, electronics, fabrication and running the club.', body: `
<section class="w" data-tone="w">
  ${head('Handbook', '<p>What members learned, written down for whoever comes next. Most of it dates from 2019 and 2020.</p>', `<button class="find" data-search><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l5 5"/></svg>Search ${docs.length} pages</button>`)}
  <div class="g books">${H.map(t => `<section class="bk"><h2>${t.team}</h2><div>${t.guides.length ? `<div><h3>${t.reports.length ? 'Guides' : 'How it works'}</h3><ul>${t.guides.map(d => `<li><a href="handbook-${d.slug}">${d.title}</a></li>`).join('')}</ul></div>` : ''}${t.reports.length ? `<div><h3>Reports</h3><ul>${t.reports.map(d => `<li><a href="handbook-${d.slug}">${d.title}</a><span>${esc(d.by)}</span></li>`).join('')}</ul></div>` : ''}</div></section>`).join('')}</div>
</section>` });

const heads = {};
docs.forEach((d, i) => {
  const used = new Set(), toc = [], renderer = new marked.Renderer();
  renderer.heading = function ({ tokens, depth, text }) { const h = this.parser.parseInline(tokens); let id = text.replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || 'part'; while (used.has(id)) id += '-2'; used.add(id); const l = Math.min(4, Math.max(2, depth)); const plain = text.replace(/[*_`#]|\[|\]\([^)]*\)/g, '').trim(); if (depth <= 2) toc.push([id, plain]); return `<h${l} id="${id}">${h}</h${l}>`; };
  renderer.image = ({ href, text }) => { let wh = ''; if (href.startsWith('assets/') && fs.existsSync(href)) { const [w, h] = webpSize(href); wh = ` width="${w}" height="${h}"`; } return `<img src="${href}" alt="${esc(text || '')}"${wh} loading="lazy">`; };
  let html = marked.parse(R(`content/handbook/${d.slug}.md`), { renderer, gfm: true }).replace(/<table>/g, '<div class="scroll"><table>').replace(/<\/table>/g, '</table></div>').replace(/<div class="scroll"><table>\s*<thead>\s*<tr>\s*<th[^>]*>(\s*<img[^>]*>\s*)<\/th>\s*<\/tr>\s*<\/thead>\s*(?:<tbody>\s*<tr>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>\s*<\/tbody>)?\s*<\/table><\/div>/g, (m, im, cap) => `<figure>${im}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`);
  html = html.replace(/href="#([^"]+)"/g, (m, id) => { const k = decodeURIComponent(id).toLowerCase().replace(/[^\w\s-]/g, ''); return used.has(k) ? `href="#${k}"` : `href="#${id}"`; });
  heads[d.slug] = html.replace(/<[^>]+>/g, ' ').replace(/&\w+;|&#\d+;/g, ' ').replace(/\s+/g, ' ').trim(); d.toc = toc;
  const team = H.find(t => t.team === d.team), prev = docs[i - 1], next = docs[i + 1], li = (x) => `<li><a href="handbook-${x.slug}"${x.slug === d.slug ? ' aria-current="page"' : ''}>${x.title}</a></li>`;
  page(`handbook-${d.slug}`, { tone: 'w', nav: 'handbook', title: d.title, desc: `${d.kind} for the ${d.team.toLowerCase()} team, from the AUV-ZHCET handbook.`, body: `
<article class="w doc" data-tone="w"><div class="g">
  <aside><a class="back" href="handbook">Handbook</a><details class="side" open><summary>${d.team}</summary><h2>${d.team}</h2><ul>${team.guides.map(li).join('')}</ul>${team.reports.length ? `<h2>Reports</h2><ul>${team.reports.map(li).join('')}</ul>` : ''}</details></aside>
  <div class="doc-m"><h1>${d.title}</h1>${d.by || d.when ? `<p class="mut by">${[esc(d.by), esc(d.when)].filter(Boolean).join('<br>')}</p>` : ''}${toc.length > 3 ? `<nav class="toc" aria-label="On this page"><ul>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t.charAt(0) + (t === t.toUpperCase() ? t.slice(1).toLowerCase() : t.slice(1)))}</a></li>`).join('')}</ul></nav>` : ''}
  <div class="prose">${html}</div>
  <footer><nav class="pn" aria-label="More pages">${prev ? `<a href="handbook-${prev.slug}"><span>Previous</span>${prev.title}</a>` : '<span></span>'}${next ? `<a href="handbook-${next.slug}"><span>Next</span>${next.title}</a>` : ''}</nav><p class="mut">Found a mistake? <a href="https://github.com/auvzhcet/Documentation/blob/master/docs/${encodeURI(d.source)}">Edit the original on GitHub</a>.</p></footer></div>
</div></article>` });
});

const face = ([n, r, x]) => `<figure class="face">${img(`people/${slug(n)}`, '', { sizes: '(max-width:700px) 45vw, 22vw' })}<figcaption><b>${n}</b><span>${r}</span>${x ? `<span>${x}</span>` : ''}</figcaption></figure>`;
page('team', { tone: 'k', title: 'Team', desc: `The people who run AUV-ZHCET in ${T.session}, faculty advisors, past leads and alumni.`, body: `
<section class="k" data-tone="k">
  ${head('Team', `<p>The people leading the club in ${T.session}.</p>`)}
  <div class="g crew">${T.groups.map((g, i) => `<section class="cr${i ? '' : ' first'}"><h2>${g.name}</h2><div class="faces">${g.people.map(face).join('')}</div></section>`).join('')}
  <section class="cr"><h2>Faculty</h2><div class="faces">${T.faculty.map(face).join('')}</div></section></div>
</section>
<section class="w past" data-tone="w"><div class="g">
  <h2 class="t4 c12">Before them</h2>
  <div class="past-l">${T.past.map(s => `<section><h3>${s.session}</h3><ul>${s.people.map(([n, r]) => `<li><b>${n}</b><span>${r}</span></li>`).join('')}</ul></section>`).join('')}</div>
</div></section>
<section class="w alumni" data-tone="w"><div class="g">
  <h2 class="t4 c7">Where members went next</h2><p class="mut c4r">As recorded by the club up to 2025. Moved since? <a href="mailto:${site.email}?subject=Alumni%20update">Tell us</a>.</p>
  <div class="rows">${T.alumni.map(([n, b, w]) => `<div class="row"><b>${w}</b><span>${n}</span><i>${b}</i></div>`).join('')}</div>
</div></section>` });

page('join', { tone: 'b', title: 'Join', desc: 'How to join AUV-ZHCET, what each team does, and how to reach or support the club.', body: `
<section class="b hero split" data-tone="film">
  ${img('photo/team', 'Club members kneeling around their vehicle', { cls: 'cover', eager: true })}${head('Join', `<p>${JO.who}</p><p class="status">${appl.open ? `Applications are open${appl.deadline ? ` until ${appl.deadline}` : ''}.` : 'Applications are closed right now. The next round will be announced on Instagram.'}</p>`, `<div class="btns">${appl.open ? btn(applyTo, 'Apply', 'solid') : btn('apply', 'See what we ask', 'solid') + btn(site.social[0].url, 'Follow on Instagram')}</div>${appl.open ? '' : notifyHTML('Applications', 'Get one email when applications open')}`)}
</section>
<section class="w" data-tone="w"><div class="g">
  <h2 class="t4 c12">How you get in</h2><ol class="steps">${JO.steps.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol>
</div></section>
<section class="w teams" data-tone="w" id="teams"><div class="g"><h2 class="t4 c7">Pick a team</h2><p class="mut c4r">You don’t need to know the tools already. The handbook pages are a good way to find out if you’d like the work.</p>
  ${JO.teams.map(t => `<section class="tm"><h3>${t.name}</h3><div><p>${t.text}</p><p class="mut">${t.tools}</p></div><ul>${t.read.map(([s, n]) => `<li><a href="handbook-${s}">${n}</a></li>`).join('')}</ul></section>`).join('')}
</div></section>
<section class="b reach" data-tone="b" id="contact"><div class="g">
  <h2 class="t4 c12">Come and find us</h2>
  <div class="rc"><a class="big" href="mailto:${site.email}">${site.email}</a><p>${site.address.join('<br>')}</p><div class="btns">${btn(site.map, 'Open the map', 'solid')}</div></div>
  <div class="rc2"><h3>Support the club</h3><p>Thrusters, connectors and a trip to Singapore cost more than students can pay. If your company or batch can help with money, parts or machine time, write to us.</p><div class="btns">${btn(`mailto:${site.email}?subject=Supporting%20AUV-ZHCET`, 'Offer support')}</div></div>
</div></section>
<section class="w thanks" data-tone="w"><div class="g"><h2 class="t4 c12">Thank you to</h2><div class="rows">${JO.supporters.map(([n, r]) => `<div class="row"><b>${n}</b><span></span><i>${r}</i></div>`).join('')}</div><p class="mut c12">Earlier supporters: ${JO.earlier.join(', ')}</p></div></section>` });

const files = [['brand/auv-logo.png', 'Club logo', 'PNG, transparent', 'dark'], ['brand/auv-logo-without-rim.png', 'Logo without the ring', 'PNG, white on transparent', 'dark'], ['brand/amu-logo.png', 'University seal', 'PNG', 'light'], ['brand/webcam-frame.png', 'Webcam frame', 'PNG, for streams', 'light'], ['brand/white-background.jpg', 'White background', 'JPG, for slides', 'light']];
page('brand', { tone: 'k', title: 'Brand and screens', desc: 'AUV-ZHCET logos to download, and full-screen films to run at events.', body: `
<section class="k" data-tone="k">
  ${head('Brand and screens', '<p>Logos for posters, and screens to run on the projector while an event gets ready.</p>')}
</section>
<section class="k screens" data-tone="k" id="screens"><div class="g">
  <h2 class="t4 c12">Screens</h2>
  <button class="scr" data-screen="standby"><video src="assets/film/standby.mp4" poster="assets/film/still-3.webp" muted loop playsinline preload="none"></video><b>Before you start</b><span>The SEA 5.0 film, on a loop</span></button>
  <button class="scr" data-screen="apart"><video src="assets/film/apart-loop.mp4" poster="assets/film/rest-apart.webp" muted loop playsinline preload="none"></video><b>SEA 6.0, coming apart</b><span>Apart and back together, on a loop</span></button>
  <button class="scr" data-screen="wait"><video src="assets/film/wait.mp4" muted loop playsinline preload="metadata"></video><b>Short break</b><span>Thank you for your patience</span></button>
  <div class="scr cd"><button data-screen="count" aria-label="Show the countdown"><output>10:00</output></button><b>Countdown</b><span><label>Minutes <input id="mins" type="number" min="1" max="180" value="10" inputmode="numeric"></label></span></div>
  <p class="mut c12">Pick one to fill the screen. Press Esc to leave.</p>
</div></section>
<section class="w" data-tone="w"><div class="g"><h2 class="t4 c12">Logos and backgrounds</h2><ul class="dl">${files.map(([f, n, t, bg]) => `<li><a href="assets/${f}" download><span class="sw ${bg}"><img src="assets/${f}" alt="" loading="lazy"></span><b>${n}</b><i>${t}</i></a></li>`).join('')}</ul></div></section>` });

page('archive', { tone: 'sea', title: 'Archive', desc: 'Films, rulebooks, posters, patents, press and old websites of AUV-ZHCET, year by year from 2026 back to 2012.', body: archivePage({ A, head, esc, webpSize, fs }) });
page('register', { tone: 'b', nav: 'challenge', title: `Register for AMU ROVc ${ch.edition}`, desc: 'Enter your team for AMU ROVc: team, members, vehicle, video and report.', body: `
<section class="b" data-tone="b">${head(ch.open ? 'Register your team' : 'Prepare your entry', ch.open ? `<p>AMU ROVc ${ch.edition}${ch.deadline ? `, open until ${ch.deadline}` : ''}. It takes about five minutes.</p>` : `<p>Registration for AMU ROVc ${ch.edition} isn’t open yet, and these questions may still change. Fill them in now if you like: your answers stay on this device until you can send them.</p>`)}<div class="g fg"><div class="fm-w">${formHTML('team', F.team, ch.open, { closed: 'This is what the club will receive. The button works once registration opens.', email: site.email })}</div><div class="note" aria-live="polite"><h2>Inspection points</h2><p class="pts"><output>0</output><span>of 40 for size and weight</span></p><p class="mut">Give the size and weight of your vehicle to see what the edition 4.0 rules would score it.</p></div></div>
<div class="g"><p class="mut c12 priv">The organisers and the judges see what you send. The club uses it to run the challenge, and deletes it if you ask at <a href="mailto:${site.email}">${site.email}</a>.</p></div></section>` });
page('apply', { tone: 'w', nav: 'join', title: 'Apply', desc: 'Apply to join AUV-ZHCET. Any branch, any year.', body: `
<section class="w" data-tone="w">${head('Apply', appl.open ? `<p>Any branch and any year${appl.deadline ? `, until ${appl.deadline}` : ''}. It takes about three minutes.</p>` : '<p>Applications are closed right now. You can still write your answers: they stay on this device until the next round opens.</p>')}<div class="g fg"><div class="fm-w">${formHTML('member', F.member, appl.open, { closed: 'This is what the club will receive. The button works once applications open.', email: site.email })}</div></div>
<div class="g"><p class="mut c12 priv">Only the club’s leads see what you send. They use it to pick new members, and delete it if you ask at <a href="mailto:${site.email}">${site.email}</a>.</p></div></section>` });
page('desk', { tone: 'k', hide: true, title: 'Desk', desc: 'For organisers.', body: deskHTML });

page('404', { tone: 'k', title: 'Page not found', desc: '', body: `<section class="k lost" data-tone="k">${head('Nothing down here', '<p>This page doesn’t exist. It may have moved when the club’s sites became one.</p>', `<div class="btns">${btn('index', 'Go to the start', 'solid')}<button class="btn" data-search>Search</button></div>`)}</section>` });

/* ---------- shell ---------- */
const icon = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l5 5"/></svg>';
const shell = (p) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(p.name === 'index' ? p.title : `${p.title}, ${site.name}`)}</title>
<meta name="claude:search" content="Website of the AUV-ZHCET underwater robotics club at Aligarh Muslim University. Visitors move a light over their vehicle SEA 6.0, scroll to take it apart, compare six vehicles, steer a 3D model, drive the AMU ROVc competition course, work out a score, search the handbook, and find the team and how to join.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(p.desc)}">
<meta name="theme-color" content="${{ k: '#000000', w: '#ffffff', b: '#050b1c', sea: '#06707f' }[p.tone]}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:type" content="website"><meta property="og:image" content="${site.url}/assets/brand/share.jpg"><meta name="twitter:card" content="summary_large_image">
${p.hide ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<link rel="icon" href="assets/brand/icon-64.png"><link rel="apple-touch-icon" href="assets/brand/icon-180.png">
<link rel="preload" href="fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="${p.tone}">
<a class="skip" href="#main">Skip to content</a>
<header class="top" data-now="${p.tone}"><div class="g">
  <a class="mark" href="index" aria-label="${site.name}, home"><img src="assets/brand/mark-white.png" width="240" height="217" alt=""><span>${site.name}</span></a>
  <nav aria-label="Main">${NAV.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}</nav>
  <div class="top-r"><button class="s-btn" data-search aria-label="Search">${icon}</button><a class="j" href="join">Join</a><button class="m-btn" aria-expanded="false" aria-controls="menu">Menu</button></div>
</div></header>
<div class="menu k" id="menu" hidden><nav aria-label="Menu">${[...NAV, ['join', 'Join'], ['handbook', 'Handbook']].map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}</nav></div>
<main id="main" data-page="${p.name}" data-nav="${p.nav || p.name}" data-title="${esc(p.name === 'index' ? p.title : `${p.title}, ${site.name}`)}" data-body="${p.tone}">${p.body}</main>
<footer class="foot k" data-tone="k"><div class="g">
  <img class="fm" src="assets/brand/mark-white.png" width="240" height="217" alt="">
  <address>${site.address.join('<br>')}<br><a href="${site.map}">Map</a></address>
  <div class="fc"><h2>Look around</h2><ul>${NAV.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div>
  <div class="fc"><h2>Take part</h2><ul><li><a href="join">Join the club</a></li><li><a href="${regTo}">Enter AMU ROVc</a></li><li><a href="join#contact">Support us</a></li><li><a href="handbook">Members’ handbook</a></li></ul></div>
  <div class="fc"><h2>Follow</h2><ul>${site.social.map(s => `<li><a href="${s.url}">${s.name}</a></li>`).join('')}<li><a href="mailto:${site.email}">Email</a></li></ul></div>
  <p class="fl">A student section of the <a href="https://www.mtsociety.org/">Marine Technology Society</a> at Zakir Husain College of Engineering and Technology, Aligarh Muslim University.</p>
</div></footer>
<dialog class="find-d w" aria-label="Search"><form method="dialog"><label class="vh" for="q">Search</label>${icon}<input id="q" type="search" placeholder="Search vehicles, people, guides, events" autocomplete="off" spellcheck="false"><button>Close</button></form><div class="hits" role="listbox" aria-label="Results"></div></dialog>
<dialog class="play k" aria-label="From the archive"><div class="pl-m"></div><div class="pl-t"><p class="mut"></p><h2></h2><p class="x"></p><ol></ol><p class="o"></p></div><form method="dialog"><button>Close</button></form></dialog>
<script type="module" src="js/main.js"></script>
</body></html>`;

// every picture and film is asked for by its content, so a changed file is never taken from an old visitor's cache
const sums = new Map(), ver = (f) => { if (!sums.has(f)) sums.set(f, createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8)); return sums.get(f); }, stamp = (s) => s.replace(/assets\/[\w./-]+\.(?:webp|png|jpg|mp4|json)(?!\?)/g, m => fs.existsSync(m) ? `${m}?v=${ver(m)}` : m);
const used = new Set(), note = (s) => { for (const [f] of s.matchAll(/assets\/[\w./-]+\.(?:webp|png|jpg|mp4|pdf|json)/g)) used.add(f); };
for (const p of pages) { const h = align(shell(p)); note(h); fs.writeFileSync(`${OUT}/${p.name}.html`, stamp(h)); }
// only the pictures and films that something uses go into the site
for (const f of fs.readdirSync('js').filter(f => f.endsWith('.js'))) note(R(`js/${f}`)); note(R('css/site.css')); for (const n of [0, 1, 2, 3]) used.add(`assets/film/still-${n}.webp`); for (const n of ['standby', 'wait', 'apart-loop']) used.add(`assets/film/${n}.mp4`); for (const f of fs.readdirSync('assets/open')) used.add(`assets/open/${f}`); for (const n of ['apart', 'tray']) used.add(`assets/film/rest-${n}-s.webp`); fs.mkdirSync(`${OUT}/content`, { recursive: true }); fs.copyFileSync('content/forms.json', `${OUT}/content/forms.json`);
for (const f of used) { if (!fs.existsSync(f)) { console.error('missing', f); process.exitCode = 1; continue; } fs.mkdirSync(path.dirname(`${OUT}/${f}`), { recursive: true }); fs.copyFileSync(f, `${OUT}/${f}`); }
for (const f of [...fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => `js/${f}`), 'css/site.css']) fs.writeFileSync(`${OUT}/${f}`, stamp(R(f)).replace('assets/open/${name}.webp', `assets/open/\${name}.webp?v=${createHash('md5').update(fs.readdirSync('assets/open').map(x => ver(`assets/open/${x}`)).join('')).digest('hex').slice(0, 8)}`).replace('assets/film/${src}.mp4', `assets/film/\${src}.mp4?v=${ver('assets/film/apart-loop.mp4')}`));

// for a private preview that can only hold a limited number of files: PREVIEW=1 npm run build
if (process.env.PREVIEW) { fs.writeFileSync(`${OUT}/pages.json`, '{\n' + pages.map(p => `${JSON.stringify(p.name)}: ${JSON.stringify(stamp(align(shell(p))).match(/<main[\s\S]*<\/main>/)[0])}`).join(',\n') + '\n}'); for (const p of pages) if (p.name !== 'index') fs.unlinkSync(`${OUT}/${p.name}.html`); }

/* ---------- search index, sitemap ---------- */
const ix = [];
V.vehicles.forEach(v => ix.push({ g: 'Vehicles', t: v.name, u: `vehicles#${v.id}`, d: v.year, x: [v.line, ...v.carries, v.thrusterNote].filter(Boolean).join(' ') }));
V.projects.forEach(p => ix.push({ g: 'Vehicles', t: p.name, u: 'vehicles', d: `Project, ${p.year}`, x: [p.text, p.made, ...(p.people || [])].filter(Boolean).join(' ') }));
[['AMU ROVc', 'challenge', 'The competition', 'rov remotely operated vehicle competition amurovc'], ['Drive the course', 'challenge#course', 'AMU ROVc', 'arena game gate zigzag pickup race task'], ['Score calculator', 'challenge#score', 'AMU ROVc', 'points rubric marks'], ['How to enter AMU ROVc', 'challenge#enter', 'AMU ROVc', `register registration fee rules ${C.facts.flat().join(' ')} ${C.limits.flat().join(' ')}`], ['Rulebook, edition 4.0', 'assets/AMU-ROVc-4.0-rulebook.pdf', 'PDF', 'rules pdf'], ['Join the club', 'join', 'Applications', 'apply recruitment recruit membership interview'], ['Contact and map', 'join#contact', site.email, `email address ${site.address.join(' ')}`], ['Archive', 'archive', 'Since 2012', 'old films videos posters patents documents history rulebook photos press websites'], ['Register for AMU ROVc', 'register', 'Form', 'registration team entry sign up'], ['Apply to join', 'apply', 'Form', 'application form recruitment'], ['SEA 6.0, taken apart', 'index#apart', 'Film', `parts inside exploded ${V.vehicles.at(-1).inside.rows.flat().join(' ')}`], ['Support the club', 'join#contact', 'Sponsorship', 'sponsor donate fund'], ['Logos', 'brand', 'Brand', 'logo png download brand'], ['Event screens and countdown', 'brand#screens', 'Brand', 'standby timer countdown projector'], ['Steer SEA 6.0', 'vehicles#steer', '3D model', 'thruster simulation allocation']].forEach(([t, u, d, x]) => ix.push({ g: 'Pages', t, u, d, x }));
C.editions.forEach(e => ix.push({ g: 'Events', t: `AMU ROVc ${e.n}`, u: `challenge#edition-${e.n[0]}`, d: e.date, x: `${e.text} ${e.podium.flat().join(' ')}` }));
C.faq.forEach(([q, a]) => ix.push({ g: 'Pages', t: q, u: 'challenge', d: a, x: a }));
E.events.filter(e => e.kind !== 'challenge').forEach(e => ix.push({ g: 'Events', t: e.name, u: 'events', d: e.date, x: e.text }));
A.years.forEach(y => y.items.filter(i => !/^handbook/.test(i.link || '')).forEach(i => ix.push({ g: 'Archive', t: i.t, u: `archive#y${y.y}`, d: i.date, x: [i.x, i.kind, i.src, ...(i.parts || []).map(p => p[1])].filter(Boolean).join(' ') })));
const seen = new Set(); const who = (n, d, x = '') => { if (!seen.has(n)) { seen.add(n); ix.push({ g: 'People', t: n, u: 'team', d, x }); } };
T.groups.forEach(g => g.people.forEach(([n, r]) => who(n, g.name === 'Chairpersons' ? r : `${g.name}, ${r.toLowerCase().replace('pr c', 'PR c')}`))); T.faculty.forEach(([n, r, d]) => who(n, `${r}, ${d}`)); T.past.forEach(s => s.people.forEach(([n, r]) => who(n, `${r}, ${s.session}`))); T.alumni.forEach(([n, b, w]) => who(n, w, b));
docs.forEach(d => ix.push({ g: 'Handbook', t: d.title, u: `handbook-${d.slug}`, d: `${d.team}${d.by ? `, ${d.by}` : ''}`, x: heads[d.slug] }));
fs.writeFileSync(`${OUT}/search.json`, '[\n' + ix.map(r => JSON.stringify(r)).join(',\n') + '\n]');
fs.writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(p => p.name !== '404' && !p.hide).map(p => `<url><loc>${site.url}/${p.name === 'index' ? '' : p.name}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /desk\nDisallow: /api/\nSitemap: ${site.url}/sitemap.xml\n`);

/* ---------- every link must lead somewhere ---------- */
const names = new Set(pages.map(p => p.name)); let bad = 0;
for (const p of pages) for (const [, h] of p.body.matchAll(/href="([^"]+)"/g)) { if (/^(https?:|mailto:|#)/.test(h)) continue; const [f, a] = h.split('#'); if (f.startsWith('assets/')) { if (!fs.existsSync(f)) { bad++; console.error(`${p.name}: missing file ${f}`); } continue; } if (!names.has(f)) { bad++; console.error(`${p.name}: no page ${f}`); } else if (a && !pages.find(q => q.name === f).body.match(new RegExp(`(id|data-v)="${a}"`))) { bad++; console.error(`${p.name}: no place #${a} on ${f}`); } }
console.log(`${pages.length} pages, ${ix.length} search entries, ${bad} broken links`); if (bad) process.exitCode = 1;
