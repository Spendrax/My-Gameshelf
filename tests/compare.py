"""Compare with a friend: games in common with both hours, and games they loved that you haven't played.
Their copy is hostile-safe (cleaned). Needs a server on port 8765."""
from playwright.sync_api import sync_playwright
import json

MINE = [{'id': 'a', 'title': 'Hades', 'platform': 'PC', 'status': 'playing', 'hours': 10, 'added': 1},
        {'id': 'b', 'title': 'Celeste', 'platform': 'PC', 'status': 'backlog', 'hours': 0, 'added': 2}]
THEIRS = {'gr.games': [{'id': 'x', 'title': 'Hades', 'status': 'finished', 'hours': 40, 'rating': 9},
                       {'id': 'y', 'title': 'Celeste', 'status': 'finished', 'hours': 9, 'rating': 10},
                       {'id': 'z', 'title': 'Outer <img src=x onerror=window.PWN=1> Wilds', 'status': 'finished', 'hours': 20, 'rating': 8}],
          'gr.set': {'owner': 'Sam'}}
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(service_workers='block', viewport={'width': 400, 'height': 860})
    c.route('**/shelf?*', lambda r: r.fulfill(json={'data': THEIRS}))
    pg = c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(f"localStorage.setItem('gr.games',{json.dumps(json.dumps(MINE))});localStorage.setItem('gr.set',JSON.stringify({{toured:true,seen:'99'}}))")
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close()); go(WALLS.stats,true)"); pg.wait_for_timeout(400)
    pg.fill('#cmpLink', 'https://spendrax.github.io/My-Gameshelf/shelf.html?id=abc123')
    pg.click('#cmpGo'); pg.wait_for_timeout(600)
    txt = pg.inner_text('#dlgCmp')
    print(txt.replace('\n', ' | '))
    assert 'You & Sam' in txt and '2 games in common' in txt and '10 h · 40 h' in txt
    assert 'Celeste' in txt.split('loved these')[1] and 'Hades' not in txt.split('loved these')[1]
    assert not pg.evaluate('window.PWN') and not errs, errs
    print('OK')
