# Tests

Run from the repo folder. The browser tests need Python Playwright and a local server:

```
python3 -m http.server 8765 &
python3 tests/full_app.py        # every wall, dialog and button, in English and French
python3 tests/features.py        # timer, merge, sync, time to beat, sales, year in review, drag, treats
python3 tests/touch_drag.py      # dragging a game with a finger
python3 tests/hostile_share.py   # a shared room full of attack attempts runs none of them
python3 tests/visit_keeps_photos.py  # visiting a room never deletes your own cover photos
python3 tests/import_list.py     # importing CSV lists from other apps
python3 tests/compare.py         # comparing with a friend's shelf
python3 tests/translations.py    # no English left on any screen in the other 6 languages
node tests/files_exist.mjs       # the offline copy has every file it needs
node tests/helper_share.mjs      # helper: shared rooms (save, update, wrong key, stop)
node tests/helper_prices.mjs     # helper: library worth (Steam price first, console names)
node tests/helper_nintendo.mjs   # helper: Nintendo games and hours
node tests/helper_search.mjs     # helper: search finds remakes and brand-new games
```
