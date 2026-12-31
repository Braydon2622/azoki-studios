# The night desk

The room on azokistudios.com is a 3D scene, rendered once per light. The page adds those pictures up again with
the colours of whatever is on the monitor, so the light in the room is real. Nothing here is loaded by the site.
What the site loads is in `assets/desk/`, and `js/desk/room.js` puts it together.

## What you need

    python3 -m venv venv && venv/bin/pip install bpy numpy pillow

That is all of Blender as a Python package (made with bpy 5.3). There is no need to open Blender. It runs on the
processor. `venv/` and `out/` stay out of git.

## Put a new object on the desk

1. **Build it in `desk.py`.** Copy the block closest to what you want. `lathe` makes round things from an outline,
   `box` makes boxes, and the figure shows how to stand a cut out photo on the desk. Sizes are metres. The desk
   top is z = 0, you sit at y = 0 and the monitor is at y = 1.35. There are two rooms, `wide` for computers and
   `tall` for phones, so give your object a place in both lists of positions at the top.

2. **Look at it.** About half a minute.

       venv/bin/python desk.py -- --lay wide --mode test --scale .25 --spp 24 --out out/w_
       venv/bin/python view.py out/w_test.exr look.jpg 1.5

3. **Render for real.** Seven lights, a mask and a depth picture for each room. The room on the site now was made at
   26 samples, which Blender then cleans up. Allow most of an hour for each room on a
   four core machine. More samples look a little cleaner and take longer.

       venv/bin/python desk.py -- --lay wide --mode all --scale .8333 --spp 26 --out out/w_
       venv/bin/python desk.py -- --lay tall --mode all --scale .8    --spp 26 --out out/t_

4. **Pack it.** This writes the small pictures into `assets/desk/`.

       venv/bin/python pack.py w
       venv/bin/python pack.py t

   Each prints a number called `kz`. Write it as `k` for that room in `LAYOUT`, at the top of `js/desk/room.js`.

5. **Make it clickable, if it should be.** Add it to `obj` for both rooms in `LAYOUT`: x, height of its middle,
   distance, width, height, all in metres. Then add a link or button with the same name to
   `templates/home/hero.html`, next to the others.

6. **Take the still pictures again.** They show before the room is ready, and to people without scripts.

       npm i playwright && npx playwright install chromium
       node tools/build.js --out /tmp/site
       node tools/desk-render/stills.js /tmp/site

## Good to know

- Moved the monitor, the camera or the figure? The same numbers are in `LAYOUT` in `js/desk/room.js`, and the
  figure's place is also in `pack.py`, which keeps its hair green under the warm lamp.
- New resume sheet, figure photo or poster? `venv/bin/python textures.py ../../../azoki-market/assets` makes the
  textures again from the shop's pictures. It needs the Inter font. Set `INTER` to its folder if it is not found.
- The footer picture is `foot.py`, then `pack_extra.py foot`. The desk seen from above is `wood.py`, then
  `pack_extra.py wood`.
