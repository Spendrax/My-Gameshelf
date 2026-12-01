'use strict';
// IMPORT A LIST — Settings → Backup → "Import a list (CSV)": games from Backloggd, HowLongToBeat, Playnite,
// GOG Galaxy or your own spreadsheet. Any CSV with a title column works; the other columns are recognised
// by their usual names (platform, status, rating, hours/playtime, finished date, notes, genres).
// Games already on your rack (same title) are left as they are.

// Column names each field may have in other apps' exports (lowercase, without spaces)
const COLS = {
  title: ['title', 'name', 'game', 'gamename', 'gametitle'],
  platform: ['platform', 'platforms', 'console', 'system'],
  status: ['status', 'state', 'list', 'playstatus', 'completionstatus'],
  rating: ['rating', 'score', 'myrating', 'userrating', 'stars'],
  hours: ['hours', 'playtime', 'timeplayed', 'hoursplayed', 'time', 'totalplaytime', 'progress', 'mainstory'],
  finished: [
    'finished',
    'completed',
    'completiondate',
    'finishdate',
    'datefinished',
    'beatdate',
    'datecompleted',
  ],
  started: ['started', 'startdate', 'datestarted'],
  notes: ['notes', 'note', 'comment', 'comments', 'description', 'reviewnotes'],
  genres: ['genres', 'genre'],
};
// Status words in other apps → this app's statuses
const STATUS_WORDS = [
  [/wish|want|plan/i, 'wishlist'],
  [/abandon|drop|retire/i, 'dropped'],
  [/shelv|hold|pause/i, 'paused'],
  [/endless|continu|enough/i, 'enough'],
  [/complet|beat|finish|done|mastered|played/i, 'finished'],
  [/playing|current|progress|active/i, 'playing'],
  [/backlog|unplayed|owned|not ?started|to ?play/i, 'backlog'],
];

// A CSV file → rows of cells (handles "quoted, cells" and "" inside quotes; commas or semicolons)
function parseCSV(text) {
  const sep =
    (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length
      ? ';'
      : ',';
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') ((cell += '"'), i++);
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) (rows.at(-1).push(cell), (cell = ''));
    else if (ch === '\n') (rows.at(-1).push(cell.replace(/\r$/, '')), rows.push([]), (cell = ''));
    else cell += ch;
  }
  rows.at(-1).push(cell.replace(/\r$/, ''));
  return rows.filter((r) => r.some((c) => c.trim()));
}

// "12.5", "12h 30m", "12:30:00", "750 min" → hours
function toHours(v) {
  const s = String(v || '')
    .trim()
    .toLowerCase();
  if (!s) return 0;
  const hms = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (hms) return +hms[1] + hms[2] / 60 + (hms[3] || 0) / 3600;
  const h = +(s.match(/([\d.,]+)\s*h/)?.[1] || '').replace(',', '.') || 0;
  const m = +(s.match(/([\d.,]+)\s*m(in)?/)?.[1] || '').replace(',', '.') || 0;
  if (h || m) return h + m / 60;
  return +s.replace(',', '.') || 0;
}

// A date in most formats → YYYY-MM-DD ('' if it can't be read)
function toDay(v) {
  const s = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = s && new Date(s);
  return d && !isNaN(d) ? new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : '';
}

function importList(text) {
  const [head, ...rows] = parseCSV(text);
  const at = Object.fromEntries(
    Object.entries(COLS).map(([k, names]) => [
      k,
      head.findIndex((h) => names.includes(h.toLowerCase().replace(/[^a-z]/g, ''))),
    ]),
  );
  if (at.title < 0) return toast('No title column found in that file');
  const name = (h) => h.toLowerCase().replace(/[^a-z]/g, '');
  const cell = (r, k) => (at[k] >= 0 ? (r[at[k]] || '').trim() : '');
  // "Review": a score in some apps (HowLongToBeat), your words in others (Backloggd)
  const review = head.findIndex((h) => name(h) === 'review');
  if (review >= 0) {
    const numbers = rows.every((r) => !r[review]?.trim() || !isNaN(+r[review].replace(',', '.')));
    if (numbers && at.rating < 0) at.rating = review;
    else if (!numbers && at.notes < 0) at.notes = review;
  }
  // "Completed" with X marks instead of dates is a list (below), not a finish date
  if (at.finished >= 0 && rows.every((r) => !r[at.finished]?.trim() || !toDay(r[at.finished])))
    at.finished = -1;
  // Several time columns (HowLongToBeat: "Main Story", "Progress"…): the longest time counts
  const timeCols = head.reduce((a, h, i) => (COLS.hours.includes(name(h)) ? a.concat(i) : a), []);
  // One column per list ("Playing", "Backlog", "Completed"… marked with an X), as in HowLongToBeat
  const lists = head.reduce((a, h, i) => {
    const s = STATUS_WORDS.find(([re]) => re.test(h))?.[1];
    return s && i !== at.title && i !== at.status && !timeCols.includes(i) && i !== at.finished
      ? a.concat([[i, s]])
      : a;
  }, []);
  // rating scale of the file: up to 5 (stars), up to 10, or up to 100
  const top = rows.reduce((m, r) => Math.max(m, +cell(r, 'rating').replace(',', '.') || 0), 0);
  const scale = top <= 5 ? 2 : top <= 10 ? 1 : 0.1;
  const have = new Set(games.map((g) => sameTitle(g.title)));
  let added = 0;
  for (const r of rows) {
    const title = cell(r, 'title');
    if (!title || have.has(sameTitle(title))) continue;
    have.add(sameTitle(title));
    const word = cell(r, 'status');
    const finished = toDay(cell(r, 'finished'));
    games.push({
      id: uid(),
      title,
      platform: cell(r, 'platform').split(/[,;|]/)[0].trim(),
      status:
        STATUS_WORDS.find(([re]) => word && re.test(word))?.[1] ||
        lists.find(([i]) => r[i]?.trim())?.[1] ||
        (finished ? 'finished' : 'backlog'),
      rating: Math.min(10, Math.round((+cell(r, 'rating').replace(',', '.') || 0) * scale)),
      hours: Math.round(Math.max(0, ...timeCols.map((i) => toHours(r[i]))) * 10) / 10,
      started: toDay(cell(r, 'started')),
      finished,
      notes: cell(r, 'notes'),
      genres: cell(r, 'genres')
        .split(/[,;|]/)
        .reduce((a, x) => ((x = x.trim()) ? a.concat(x) : a), []),
      tags: [],
      cover: '',
      added: Date.now(),
      updated: Date.now(),
    });
    added++;
  }
  save();
  if (added) emit('added', games.at(-1)); // the buddy notices, and release years and time to beat are looked up
  toast(`${added} games added from the list`);
}

$('#sCsv').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) importList(await f.text());
};
