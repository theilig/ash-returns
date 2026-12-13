# Ash Returns · The Litter Lockout

A standalone, cat-themed escape room inspired by the chapter-by-chapter structure of Ash Escape. Help Ash and Pip get past six barriers, find out why the litter robots went on strike, and negotiate weekends off with Foo.

Open [Ash Returns.html](Ash%20Returns.html) in a browser to play the self-contained edition. It includes the cover art, styles, and game code in one file. Open [index.html](index.html) to run the editable source version from the project folder. For browser storage tied to a local origin, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

Completed barriers are saved in the current browser when local storage is available. You can retry each puzzle, reveal a hint, or clear your save with **Restart game**.

Open [Bridge Level Editor.html](Bridge%20Level%20Editor.html) to build layouts using the same balance rules as the game. The editor supports all seven tetrominoes, movable pillars, multiple cat weights, live instability highlighting, and JSON export and import. Run `python3 build-standalone.py` after editing the source files to refresh both single-file editions.
