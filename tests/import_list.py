"""Importing lists from other apps (CSV): columns recognised by name, ratings rescaled, hours and dates read,
games already on the rack skipped. Needs a server on port 8765."""
from playwright.sync_api import sync_playwright
import json

BACKLOGGD = 'Name,Platform,Status,Rating,Review\n"Hades",PC,Played,4.5,"Great, loved it"\nCeleste,Switch,Wishlist,,\nOuter Wilds,PC,Shelved,3,\n'
HLTB = ('Title,Platform,Playing,Backlog,Completed,Retired,Review,Review Notes,Main Story,Progress\n'
        'Hollow Knight,PC,X,,,,80,,,"32:15:00"\n'
        'Hades,PC,,,X,,90,,20:00:00,\n'
        'Portal 2,PC,,,X,,100,"Funny",8h 30m,\n')
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(service_workers='block').new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("localStorage.setItem('gr.games','[]');localStorage.setItem('gr.set',JSON.stringify({toured:true,seen:'99'}))")
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(1200)
    pg.evaluate(f"importList({json.dumps(BACKLOGGD)})")
    pg.evaluate(f"importList({json.dumps(HLTB)})")
    got = pg.evaluate("games.map(g => [g.title, g.platform, g.status, g.rating, g.hours, g.finished, g.notes])")
    for g in got: print(g)
    by = {g[0]: g for g in got}
    assert len(got) == 5, 'Hades from the 2nd list should be skipped'
    assert by['Hades'][2:5] == ['finished', 9, 0] and by['Hades'][6] == 'Great, loved it'
    assert by['Celeste'][2] == 'wishlist' and by['Outer Wilds'][2] == 'paused' and by['Outer Wilds'][3] == 6
    assert by['Hollow Knight'][2] == 'playing' and by['Hollow Knight'][4] == 32.3 and by['Hollow Knight'][3] == 8
    assert by['Portal 2'][2] == 'finished' and by['Portal 2'][4] == 8.5 and by['Portal 2'][3] == 10 and by['Portal 2'][6] == 'Funny'
    assert not errs, errs
    print('OK')
