'use strict';
// YOUR CONSOLES ON THE DESK — the consoles you play on sit on the desk as decoration. They're found from
// your games' platforms (not Wishlist games): the 3 you have the most games on. Customize → "Your consoles"
// lets you pick them yourself; "Automatic" goes back to following your games.
// The consoles are drawn as simple generic shapes (a tower, a box, a handheld…), not copies of real ones.

// [id, name, platforms that count, shape, light colour]
const CONSOLES = [
  ['ps5', 'PS5', /ps5|playstation 5/i, 'tower', '#4f8bff'],
  ['ps4', 'PS4', /ps4|playstation 4/i, 'slab', '#4f8bff'],
  ['ps', 'PlayStation', /ps[123]\b|ps vita|psp|playstation(?! [45])/i, 'retro', '#4f8bff'],
  ['xbox', 'Xbox', /xbox/i, 'box', '#3ddc5a'],
  ['switch2', 'Switch 2', /switch 2/i, 'hand', '#ff4d4d'],
  ['switch', 'Switch', /switch(?! 2)/i, 'hand', '#ff4d4d'],
  ['3ds', '3DS', /3ds|2ds|\bds\b/i, 'clam', '#ff4d4d'],
  ['wii', 'Wii', /\bwii\b(?! u)|wii u/i, 'slim', '#7ad7ff'],
  [
    'retro',
    'Retro',
    /nes\b|snes|n64|nintendo 64|gamecube|game ?boy|sega|genesis|dreamcast|atari/i,
    'retro',
    '#ffb84d',
  ],
  ['pc', 'PC', /\bpc\b|steam|windows|mac|linux/i, 'pc', 'var(--led)'],
];

// The consoles your games are on, most games first
function ownedConsoles() {
  const n = games.reduce((m, g) => {
    if (g.status === 'wishlist' || !g.platform) return m;
    const c = CONSOLES.find(([, , re]) => re.test(g.platform));
    if (c) m[c[0]] = (m[c[0]] || 0) + 1;
    return m;
  }, {});
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}
const shownConsoles = () => set.look.consoles || ownedConsoles().slice(0, 3);

function drawConsoles() {
  const ids = shownConsoles();
  $('#consoles').innerHTML = (ids.length ? ids : ['generic']).reduce((h, id) => {
    const [, name, , shape, light] = CONSOLES.find((c) => c[0] === id) || [
      'generic',
      'Console',
      null,
      'tower',
      'var(--led)',
    ];
    return (
      h + `<span class="cs ${shape}" style="--c:${light}" title="${name}" aria-label="${name}"><i></i></span>`
    );
  }, '');
}

// Customize: a row of all consoles (on = on the desk) and "Automatic"
function consoleChoices() {
  const on = shownConsoles();
  return `<label>Your consoles</label><div class="seg opt" data-k="consoles">
    <button data-v="auto" class="${set.look.consoles ? '' : 'on'}">✨ Automatic</button>${CONSOLES.reduce(
      (h, [id, name]) => h + `<button data-v="${id}" class="${on.includes(id) ? 'on' : ''}">${name}</button>`,
      '',
    )}</div>`;
}
function pickConsole(v) {
  if (v === 'auto') set.look.consoles = null;
  else {
    const on = shownConsoles();
    set.look.consoles = on.includes(v) ? on.filter((x) => x !== v) : on.concat(v).slice(-4); // 4 fit on the desk
  }
  saveSet();
  drawConsoles();
}

on('change', drawConsoles);
on('look', drawConsoles);
drawConsoles();
