# Ash Returns · The Litter Lockout

A standalone, cat-themed escape room inspired by the chapter-by-chapter structure of Ash Escape. Help Ash and Pip get past five barriers: The Pawprint Gate → The Counterweight Crossing → The Recovery Door → The Box Room → An Audience with Foo.

Open [Ash Returns.html](Ash%20Returns.html) in a browser to play the self-contained edition. It includes the cover art, styles, and game code in one file. Open [index.html](index.html) to run the editable source version from the project folder. For browser storage tied to a local origin, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

Completed barriers are saved in the current browser when local storage is available. You can retry each puzzle, reveal a hint, or clear your save with **Restart game**.

Counterweight Crossing begins with two introductory levels using an I-beam: a gap supported on both sides, then an overhang supported by two squares on the near side. Each crossing leads straight into the next level, with no transition screen. Reset restarts the current layout; the barrier is saved as complete only after the main crossing. Unstable pieces tip as whole shapes, then fall below the screen; reduced-motion settings use a short transition instead. Run `node --test crossing.test.cjs bridge-physics.test.cjs` to check the levels, progression, and falling behavior.

Choose **Try the Box Room** on the welcome screen to play the 4×4 logic puzzle directly. Crates A1–D4 use rows A–D and columns 1–4. Open boxes contain cats and must have true statements; closed, empty boxes must have false statements. Each light shows whether its box matches the current arrangement. The clue set combines linked statements with row and column counts, including the counting crate itself. Three clues have been tuned to provide small opening deductions while retaining harder connections in the middle. Run `node --test box-room.test.cjs` to verify the rules, uniqueness, and deduction progression.

Run `node box-room-analysis.cjs` for a spoiler-free difficulty report: it counts solutions and the boxes settled in successive rounds using groups of one, two, or three clues. Each round can use facts established in previous rounds. This measures how many clues a deduction needs, not human solving time. The tuned version has three opening deductions using two clues each; groups of up to three clues finish in six rounds. Pairs alone stall after four boxes.

Open [Bridge Level Editor.html](Bridge%20Level%20Editor.html) to build layouts using the same balance rules as the game. The editor supports all seven tetrominoes, movable pillars, multiple cat weights, live instability highlighting, and JSON export and import. Run `python3 build-standalone.py` after editing the source files to refresh both single-file editions.
