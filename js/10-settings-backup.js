'use strict';
// SETTINGS — your own RAWG key, saving a backup file and loading one back.

$('#btnSettings').onclick = () => {
  $('#sKey').value = set.key;
  $('#ver').textContent = VERSION;
  $('#dlgSet').showModal();
};
$('#sKey').onchange = (e) => {
  set.key = e.target.value.trim();
  saveSet();
};
// Everything worth keeping, with your photos put back inside (also used by the Google Drive backup)
async function backupData() {
  return {
    app: 'my-gameshelf',
    version: VERSION,
    dataVersion: DATA_VERSION,
    saved: new Date().toISOString(),
    settings: {
      ...set,
      key: '',
      psnToken: '',
      xboxKey: '',
      nsToken: '',
      drive: undefined,
    } /* sign-ins stay on this phone */,
    games: await Promise.all(
      games.map(async (g) =>
        g.cover?.startsWith('photos/') ? { ...g, cover: await photoData(g.cover) } : g,
      ),
    ),
  };
}

$('#sExport').onclick = async () => {
  const blob = new Blob([JSON.stringify(await backupData(), null, 1)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: `gameshelf-backup-${today()}.json`,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  set.lastBackup = Date.now();
  saveSet();
  toast('Backup saved');
};
$('#sImport').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const list = Array.isArray(data) ? data : data.games;
    if (!Array.isArray(list)) throw 0;
    migrate(list, data.dataVersion || 0); // a backup from an older version
    const map = new Map(games.map((g) => [g.id, g]));
    const gone = new Set((set.gone || []).map((x) => x.id));
    const n = list.reduce((n, g) => {
      if (!g || !g.title) return n;
      const id = g.id || uid();
      // a game you had deleted: this beats the deletion on your other devices too (22-drive-backup.js)
      map.set(id, { status: 'backlog', rating: 0, genres: [], ...g, id, ...(gone.has(id) && { restored: Date.now() }) });
      return n + 1;
    }, 0);
    games = [...map.values()];
    set.gone = (set.gone || []).filter((x) => !map.has(x.id));
    saveSet();
    save();
    toast(`${n} games loaded`);
  } catch {
    toast("That file isn't a Gameshelf backup");
  }
};

// Calm mode: the decorative animations stop (the buddy still moves)
$('#btnSettings').addEventListener('click', () => ($('#sCalm').checked = !!set.calm));
$('#sCalm').onchange = (e) => {
  set.calm = e.target.checked;
  saveSet();
  applyLook();
};

/* ---------- Deleted games that syncs leave out (set.skip, from 03-edit-form.js) ---------- */

function drawSkip() {
  const n = (set.skip || []).length;
  $('#sSkipTxt').textContent = n ? `${n} deleted games won't come back when you sync.` : '';
  $('#sSkip').hidden = !n;
}
$('#sSkip').onclick = () => {
  if (!confirm(`Let these come back on the next sync?\n\n${set.skip.map((x) => x.title).join(', ')}`)) return;
  set.skip = [];
  saveSet();
  drawSkip();
  toast('They’ll come back on the next sync');
};
$('#btnSettings').addEventListener('click', drawSkip);
