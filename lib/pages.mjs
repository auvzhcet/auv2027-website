// The archive, the forms and the organisers' desk. build.mjs puts them into the site.
export function archivePage({ A, head, esc, webpSize, fs }) {
  const KN = { film: 'Films', doc: 'Documents', poster: 'Posters', photo: 'Photos', press: 'Press', site: 'Old websites' }, one = { film: 'Film', doc: 'Document', poster: 'Poster', photo: 'Photo', press: 'Press', site: 'Website' };
  const yt = (id) => `assets/archive/yt${id.replace(/-/g, '_')}.webp`, bare = (i) => !i.img && i.kind !== 'film';
  const cover = (i) => i.img ? `assets/archive/${i.img}.webp`.replace('archive/../', '') : yt(i.cover || i.id || i.parts[0][0]);
  const count = (k) => A.years.flatMap(y => y.items).filter(i => i.kind === k).reduce((n, i) => n + (i.parts ? i.parts.length : 1), 0);
  const tile = (i) => {
    const f = cover(i), [w, h] = webpSize(f), s = f.replace('.webp', '-s.webp'), small = fs.existsSync(s) ? webpSize(s) : null, sheet = i.kind === 'doc';
    const url = i.pdf ? `assets/${i.pdf}` : i.file ? `assets/${i.file}` : i.id ? `https://www.youtube.com/watch?v=${i.id}` : i.parts ? `https://www.youtube.com/watch?v=${i.parts[0][0]}` : i.kind === 'site' || i.kind === 'photo' && i.link ? i.link : f;
    const show = i.kind === 'film' || (['poster', 'photo', 'doc'].includes(i.kind) && !i.pdf), len = i.parts ? `${i.parts.length} parts` : i.len || (i.pdf ? 'PDF' : '');
    const data = show ? ` data-show='${JSON.stringify({ t: i.t, d: i.date, x: i.x || '', ...(i.id ? { v: [[i.id, i.t, i.len]] } : i.parts ? { v: i.parts } : i.file ? { f: `assets/${i.file}` } : { i: f, a: i.alt, w, h }), ...(i.link ? { l: i.link, s: i.src } : {}) }).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}'` : '';
    return `<figure class="it" data-k="${i.kind}" style="--ar:${(w / h).toFixed(3)}"><a href="${url}" target="_blank" rel="noopener"${data}><span class="pic${sheet ? ' sheet' : ''}"><img src="${f}"${small ? ` srcset="${s} ${small[0]}w, ${f} ${w}w" sizes="(max-width:820px) 90vw, 30vw"` : ''} width="${w}" height="${h}" alt="${esc(i.alt || '')}" loading="lazy" decoding="async">${i.kind === 'film' ? '<span class="go"></span>' : ''}${len ? `<span class="len">${len}</span>` : ''}</span><b>${esc(i.t)}</b></a><figcaption><span>${one[i.kind]}${i.date ? `, ${i.approx ? 'around ' : ''}${i.date.replace(/^Granted/, 'granted')}` : ''}</span>${i.x ? `<p>${esc(i.x)}</p>` : ''}</figcaption></figure>`;
  };
  const line = (i) => `<a class="row" data-k="${i.kind}" href="${i.link}"${/^https?:/.test(i.link) ? ' target="_blank" rel="noopener"' : ''}><b>${esc(i.t)}</b><span>${esc(i.x || '')}</span><i>${i.src || one[i.kind]}, ${i.date}</i></a>`;
  return `
<section class="sea deep" data-tone="sea">
  ${head('Archive', `<p>${A.intro}</p>`, `<div class="chips" role="group" aria-label="Show">${[['all', 'Everything'], ...Object.entries(KN)].map(([k, n], i) => `<button data-k="${k}" aria-pressed="${!i}">${n}${i ? ` <i>${count(k)}</i>` : ''}</button>`).join('')}</div>`)}
  <nav class="gauge" aria-label="Go to a year"><i class="now"></i>${A.years.map(y => `<a href="archive#y${y.y}">${y.y}</a>`).join('')}</nav>
  <div class="g years">${A.years.map(y => `<section class="yy" id="y${y.y}"><div class="yy-h"><h2>${y.y}</h2><p>${y.note}</p></div><div class="yy-b">${y.items.some(i => !bare(i)) ? `<div class="wall">${y.items.filter(i => !bare(i)).map(tile).join('')}</div>` : ''}${y.items.some(bare) ? `<div class="rows">${y.items.filter(bare).map(line).join('')}</div>` : ''}</div></section>`).join('')}</div>
</section>
<section class="k floor" data-tone="k"><div class="g"><h2 class="t4 c7">${A.missing.t}</h2><p class="mut c4r">${A.missing.x} <a href="mailto:auvzhcet@zhcet.ac.in?subject=For%20the%20archive">Send it here</a>.</p><ul>${A.missing.list.map(m => `<li>${m}</li>`).join('')}</ul></div></section>
<section class="k kit" data-tone="k"><div class="g"><h2 class="c7">Making a poster or running an event?</h2><p class="mut c4r"><a href="brand">Club logos and event screens</a> are kept here too.</p></div></section>`;
}

export const strip = ({ A, esc, webpSize }, picks) => picks.map(([y, t]) => { const i = A.years.find(x => x.y === y).items.find(x => x.t === t); if (!i) throw new Error(`no ${t} in ${y}`); const f = i.img ? `assets/archive/${i.img}.webp` : `assets/archive/yt${(i.cover || i.id || i.parts[0][0]).replace(/-/g, '_')}.webp`, [w, h] = webpSize(f); return `<a href="archive#y${y}" style="--ar:${(w / h).toFixed(3)}"><img src="${f}" width="${w}" height="${h}" alt="${esc(i.alt || i.t)}" loading="lazy" decoding="async"><span><b>${y}</b>${esc(i.t)}</span></a>`; }).join('');

const input = (f, k) => {
  const id = `${k}-${f.id}`, d = f.h ? ` aria-describedby="${id}-h"` : '', opt = f.req ? '' : ' <small>optional</small>';
  if (f.type === 'chips') return `<fieldset class="fd" data-f="${f.id}"><legend>${f.l}${opt}</legend><div class="ch">${f.o.map((o, i) => `<label><input type="radio" name="${f.id}" value="${o}"${i ? '' : ` id="${id}"`}><span>${o}</span></label>`).join('')}</div>${f.h ? `<p class="hp" id="${id}-h">${f.h}</p>` : ''}<p class="er" role="alert"></p></fieldset>`;
  if (f.type === 'tick') return `<div class="fd tk" data-f="${f.id}"><label><input type="checkbox" name="${f.id}" id="${id}"><span>${f.l}</span></label><p class="er" role="alert"></p></div>`;
  if (f.type === 'people') return `<div class="fd pp" data-f="${f.id}" data-max="${f.max}"><div class="pl"></div><button type="button" class="btn" data-add>Add a member</button><p class="er" role="alert"></p></div>`;
  const auto = { email: 'email', phone: 'tel', name: 'name' }[f.id], base = `id="${id}" name="${f.id}"${d}${auto ? ` autocomplete="${auto}"` : ' autocomplete="off"'}${f.max ? ` maxlength="${f.max}"` : ''}`;
  const el = f.type === 'long' ? `<textarea ${base} rows="4"></textarea>` : `<input ${base} type="${f.type === 'number' || f.type === 'url' ? 'text' : f.type}"${f.type === 'number' ? ' inputmode="decimal"' : f.type === 'url' ? ' inputmode="url" placeholder="https://"' : ''}>`;
  return `<div class="fd${f.type === 'number' ? ' nb' : ''}${f.type === 'long' ? ' lg' : ''}${f.wide ? ' wd' : ''}" data-f="${f.id}"><label for="${id}">${f.l}${opt}</label><div class="bx">${el}${f.unit ? `<i>${f.unit}</i>` : ''}</div>${f.h ? `<p class="hp" id="${id}-h">${f.h}</p>` : ''}<p class="er" role="alert"></p></div>`;
};
export const formHTML = (kind, form, open, { closed, email }) => `
<form class="form" data-kind="${kind}" data-open="${open}" novalidate>
  <ol class="st" aria-label="Steps">${form.steps.map((s, i) => `<li><button type="button" data-go="${i}">${s.t}</button></li>`).join('')}<li><button type="button" data-go="${form.steps.length}">Check and send</button></li></ol>
  ${form.steps.map((s, i) => `<section class="sp" data-s="${i}"${i ? ' hidden' : ''}><h2 tabindex="-1">${s.t}</h2><p class="mut">${s.h || ''}</p><div class="fs">${s.f.map(f => input(f, kind)).join('')}</div></section>`).join('')}
  <section class="sp" data-s="${form.steps.length}" hidden><h2 tabindex="-1">Check and send</h2><p class="mut">${open ? 'Read it once more. You can change anything by going back to a step.' : closed}</p><dl class="kv rv"></dl></section>
  <p class="hp-box" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></p>
  <p class="fe" role="alert"></p>
  <div class="btns"><button type="button" class="btn" data-back hidden>Back</button><button type="button" class="btn solid" data-next>Next</button><button type="submit" class="btn solid" data-send hidden${open ? '' : ' disabled'}>${form.send}</button></div>
  <p class="sv mut" aria-live="polite">Your answers are kept on this device until you send them. <button type="button" data-clear>Clear them</button></p>
</form>
<div class="ok" hidden tabindex="-1"><h2 class="t4">${form.done}</h2><p class="ref">Entry number <b></b></p><p>${form.after || ''}</p><p class="mut">Keep the entry number. To change something, email <a href="mailto:${email}">${email}</a> and mention it.</p></div>`;

export const notifyHTML = (about, line) => `<form class="nt" data-about="${about}" novalidate><label>${line}<span class="bx"><input type="email" name="email" autocomplete="email" placeholder="you@example.com" maxlength="120"><button class="btn solid">Tell me</button></span></label><p class="hp-box" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></p><p class="er" role="alert"></p></form>`;

export const deskHTML = `
<section class="k desk" data-tone="k">
  <header class="ph g"><h1>Desk</h1><div class="lead"><p>For the club’s organisers. Entries for AMU ROVc, applications, and people waiting to hear when either opens.</p><form class="key"><label for="key">Organisers’ key</label><span class="bx"><input id="key" type="password" autocomplete="off"><button class="btn solid">Open</button></span><p class="er" role="alert"></p></form></div></header>
  <div class="g in" hidden><div class="chips" role="group" aria-label="List"><button data-l="team" aria-pressed="true">AMU ROVc teams</button><button data-l="member" aria-pressed="false">Applications</button><button data-l="notify" aria-pressed="false">Waiting to hear</button></div>
  <div class="bar"><label class="vh" for="df">Filter</label><input id="df" type="search" placeholder="Filter this list" autocomplete="off"><p class="n" aria-live="polite"></p><button class="btn" data-csv>Download as a spreadsheet</button></div><div class="list"></div></div>
</section>`;
