To import games from the Selenite `semag` library:

1) Download the `semag` folder from:
   https://gitlab.com/lstotler079/selenite/-/tree/main/semag

2) Place the entire `semag` folder here:
   assets/semag/

Expected structure example:
   assets/semag/run/index.html
   assets/semag/happywheels/index.html
   assets/semag/geometrydash/index.html
   ...

3) Open:
   - All games list: pages/semag.html
   - Individual game: games/semag_player.html?game=run

Notes:
- Ruffle emulator is already loaded (js/main.js) and will enable Flash games that use object/embed tags.
- Some games might rely on additional assets or paths; keep the original folder names intact.
- If you want us to auto-generate the game list from the folders, we can add a build step or script. For now, the list is in js/semag_list.js (append more entries there).