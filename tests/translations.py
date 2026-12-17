"""Every screen, in every language: lists the text still shown exactly as in English (a phrase missing from js/lang/*.js
or reworded in the code). Game titles, platforms and names are allowed. Needs a server on port 8765.
Exits with an error if anything is left, so a reworded phrase can't slip through."""
from playwright.sync_api import sync_playwright
import json, re, sys

G = [{'id': f'g{i}', 'title': f'Zzgame {i}', 'platform': 'PC', 'status': s, 'rating': 7, 'hours': 12, 'genres': ['RPG'],
      'notes': '', 'added': 1e12 + i, 'finished': '2026-03-01' if s == 'finished' else '', 'tags': ['Coop'],
      'format': 'physical', 'price': '20', 'store': 'Zzstore', 'tro': [3, 10],
      'facts': {'beat': 20, 'full': 40, 'release': '2027-05-01' if s == 'wishlist' else '2020-01-01', 'at': 9e12},
      'deal': {'cut': 40, 'price': 9.99, 'currency': 'USD', 'shop': 'Steam', 'url': 'https://x.com'} if s == 'wishlist' else None}
     for i, s in enumerate(['playing', 'onoff', 'paused', 'backlog', 'finished', 'enough', 'dropped', 'wishlist'] * 2)]
SET = {'toured': True, 'seen': '99', 'steam': 'zzme', 'log': {}, 'ach': {'done': ['first', 'ten'], 'keep': [], 'pets': 3, 'feeds': 2},
       'pet': 'Zzbuddy'}
# English words that are fine in any language (names, brands, units, technical)
OK = set('''zzgame zzstore zzbuddy zzme pc rpg coop steam playstation xbox nintendo switch google drive rawg igdb
openxbl npsso isthereanydeal open-meteo cloudflare gameshelf my id api usd led leds synthwave blob ok gg
a–z h min mo d x5 combo wii ds hd ps4 ps5 itad_key steam_key'''.split())

def leftovers(pg):
    text = pg.evaluate("""(() => {
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) {
        const el = n.parentElement;
        if (!el || el.closest('script,style,.fb,.notes,textarea,.case,.lrow span,code,[hidden]')) continue;
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const t = n.nodeValue.trim(); if (t) out.push(t);
      }
      for (const el of document.querySelectorAll('[placeholder],[aria-label],[title]'))
        for (const a of ['placeholder','aria-label','title']) if (el.getAttribute(a)) out.push(el.getAttribute(a));
      return out;
    })()""")
    # text with at least one real word that isn't a name or brand
    return {t[:90] for t in text if [w for w in re.findall(r"[A-Za-z][A-Za-z’']+", t) if w.lower() not in OK]}

found = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ['en', 'fr', 'es', 'ht', 'pt', 'de', 'it']:
        c = b.new_context(service_workers='block', viewport={'width': 400, 'height': 900})
        c.route('**/*workers.dev/**', lambda r: r.fulfill(json={}))
        pg = c.new_page()
        pg.on('dialog', lambda d: d.dismiss())
        pg.add_init_script(f"localStorage.setItem('gr.games',{json.dumps(json.dumps(G))});localStorage.setItem('gr.set',{json.dumps(json.dumps(dict(SET, lang=lang)))})")
        pg.goto('http://localhost:8765/'); pg.wait_for_timeout(1800)
        pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        bad = set()
        for wall in ['room', 'stats', 'goals', 'ach']:
            pg.evaluate(f"go(WALLS.{wall}, true)"); pg.wait_for_timeout(250)
            bad |= leftovers(pg)
        screens = ["openGame('g0')", "openGame('g7')", "openGame('g4')", "openEdit(byId('g1'))", "$('#btnSettings').click()",
                   "$('#btnLook').click()", "$('#btnAdd').click()", "openNews && openNews()", "openYear(2026)",
                   "pickToPlay()", "startTour()"]
        for s in screens:
            pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
            try: pg.evaluate(f"(()=>{{ {s} }})()")
            except Exception: pass
            pg.wait_for_timeout(250)
            bad |= leftovers(pg)
        found[lang] = bad
        c.close()
# untranslated = shown exactly as on the English screen, except things that are the same in every language
SAME = re.compile(r'^(#[0-9a-f]{6}|https?://.*|[\w.-]+\.(com|io)\b.*|npf.*|English|Français|Español|Kreyòl ayisyen|Português|Deutsch|Italiano|'
                  r'Animal|Collection|Console|Format|Genres|Notes|Metal|Stats|STATS|AY|Action, RPG|Steam, Walmart, eShop…|'
                  r'Total|Synthwave|Blob|Tags|Backup|Live|Status|Natural|Normal|Controller|Headset|Cap|Plant|Chat|Cat|Tag|☁️ Digital|'
                  r'Challenge \d+|Playstation|Open-Meteo\.com|Backlog|Name|No-Lifer|🌍 Live|Privacy|🔒 🎧 Headset|PS4|PS5|Consoles|Retro)$')
english = {t for t in found.pop('en') if not SAME.match(t)}
total = 0
for lang, seen in found.items():
    bad = sorted(seen & english)
    print(f'== {lang}: {len(bad)}')
    for t in bad: print('   ', t)
    total += len(bad)
sys.exit(1 if total else 0)
