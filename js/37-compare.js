'use strict';
// COMPARE WITH A FRIEND — Stats wall → "👥 Compare with a friend": paste the link a friend shared
// (Settings → Share your room on their phone) and see both shelves side by side: games you both have and
// who played them more, and the games they loved that you haven't played yet.
// Their copy is read through your helper (HELPER/shelf) and checked like any shared room (cleanGames).

STATS_EXTRAS.push(() =>
  VIEW
    ? ''
    : `<div class="card"><h3>👥 Compare with a friend</h3>
    <p class="dim small">Paste the link a friend shared from their room.</p>
    <input id="cmpLink" type="url" placeholder="https://…/shelf.html?id=…" value="${esc(set.compare || '')}">
    <button class="btn primary wide" id="cmpGo" style="margin-top:8px">Compare</button></div>`,
);

const dlgCmp = document.createElement('dialog');
dlgCmp.id = 'dlgCmp';
dlgCmp.innerHTML = `<div class="sheet-h"><h2 id="cmpH"></h2><button class="x" data-close aria-label="Close">✕</button></div><div id="cmpBody"></div>`;
document.body.append(dlgCmp);
dlgCmp.addEventListener('click', (e) => e.target === dlgCmp && dlgCmp.close());

async function compareWith(link) {
  const id = (link.match(/[?&](?:id|view)=([\w-]+)/) || [])[1];
  if (!id) return toast('That isn’t a shared room link');
  set.compare = link;
  saveSet();
  let r;
  try {
    r = await fetch(`${HELPER}/shelf?id=${id}`, { signal: AbortSignal.timeout(15000) }).then((x) => x.json());
  } catch {
    return toast('No connection. Try again later.');
  }
  if (!r.data) return toast('That room isn’t shared anymore');
  const theirs = cleanGames(r.data['gr.games']);
  const who = cleanSet(r.data['gr.set']).owner || 'Your friend';
  const mine = new Map(games.map((g) => [sameTitle(g.title), g]));
  const sum = (list) =>
    list.reduce((a, g) => ({ n: a.n + 1, fin: a.fin + beaten(g), h: a.h + (+g.hours || 0) }), {
      n: 0,
      fin: 0,
      h: 0,
    });
  const both = theirs.reduce(
    (a, t) => (mine.has(sameTitle(t.title)) ? a.concat([[mine.get(sameTitle(t.title)), t]]) : a),
    [],
  );
  const loved = theirs.reduce(
    (a, t) => (t.rating >= 8 && beaten(t) && !(mine.get(sameTitle(t.title))?.hours > 0) ? a.concat(t) : a),
    [],
  );
  const [me, them] = [sum(games), sum(theirs)];
  const row = (label, a, b) => `<tr><td>${label}</td><td>${a}</td><td>${b}</td></tr>`;
  $('#cmpH').textContent = `You & ${who}`;
  $('#cmpBody').innerHTML = `
    <table class="cmp"><tr><th></th><th>You</th><th>${esc(who)}</th></tr>
      ${row('Games', me.n, them.n)}${row('Finished', me.fin, them.fin)}${row('Hours', Math.round(me.h), Math.round(them.h))}</table>
    <h3>🤝 ${both.length} games in common</h3>
    <div class="list">${both
      .sort((a, b) => (+b[0].hours || 0) + (+b[1].hours || 0) - (+a[0].hours || 0) - (+a[1].hours || 0))
      .slice(0, 8)
      .reduce((h, [m, t]) => h + listRow(m, `${m.hours || 0} h · ${t.hours || 0} h`), '')}</div>
    ${
      loved.length
        ? `<h3>💜 ${esc(who)} loved these</h3><div class="list">${loved
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 8)
            .reduce(
              (h, t) =>
                h +
                `<div class="lrow">${caseHTML(t)}<span>${esc(t.title)}</span><small class="dim">${t.rating}/10</small></div>`,
              '',
            )}</div>`
        : ''
    }`;
  dlgCmp.showModal();
}
$('#view-stats').addEventListener(
  'click',
  (e) => e.target.closest('#cmpGo') && compareWith($('#cmpLink').value.trim()),
);
renderWalls();
