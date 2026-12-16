# Little moments: four interactions, one per page

The folder `little-moments/` has everything. Copy it into the site as `assets/moments/`.
`demo.html` is a working reference with all four. Open it locally to see how each one should behave, and port the code from it rather than rewriting from scratch.

Shared:
- Physics uses matter-js. Load it once from `https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.20.0/matter.min.js`, only on pages that use it (homepage doesn't need it, about and craft do).
- The `World` class in demo.html handles the physics canvas, fixed 60fps steps (important, otherwise it glitches on 120Hz screens), sprites drawn from `sp/*.webp`, and convex hulls from `sp/meta.json`. Put it in `js/moments.js` and reuse it on the about and craft pages.
- No lines, borders or boxes around any of these. Remove focus outlines on mouse click and keep them only for keyboard (`:focus-visible`).
- Background stays `--ground` (#F4EFE7).

## 1. Homepage, bottom: free cookies
In the "let's make something together" section, add the cookie jar from demo.html (the SVG with the "free cookies!" sticker and the cookies inside).
- Click the jar: the lid pops and one cookie comes out and sticks to the cursor (position: fixed, follows across the whole page, including while scrolling).
- While holding a cookie, every click anywhere is a bite (bite marks cut out of the cookie, crumbs fall and fade). Clicks while holding must not trigger links.
- After 4 bites it's gone, the lid wiggles, and "another one?" appears above the jar.
- It never goes back into the jar on its own.
- This replaces any existing cookie jar/cookie banner there. The site has no tracking, so there's no cookie consent banner.

## 2. Tiny apps page: vroom drives off
In the vroom section, use the real vroom wordmark: "vr" + the car SVG + "m" in Figtree 900, at about 76px (not huge), exactly as in demo.html. The car's wheels are the two o's.
- Next to it there's a car key (SVG in demo.html) that sways gently, with a speech bubble: "drag me to the car to start it".
- Drag the key onto the car: the car glows when the key is close enough. Let go and the key snaps in, turns, and fades. The car revs (small shake + exhaust puffs), drives off the right edge of the screen, leaving "vr m" with the gap, then comes back in from the left edge and parks.
- The key reappears in its spot afterwards. The bubble only shows until the first time it works.
- Dropping the key anywhere else floats it back to its spot. Clicking the car still works too, for anyone who tries that.
- `overflow-x: clip` on html/body so it doesn't make a horizontal scrollbar. Touch dragging works on mobile (touch-action: none on the key).

## 3. Craft page, wood block: carve it
Replace the current wood block preview with the carving board (`board.webp` + `fresh.webp`).
- Hint text above: carve "wood" into the board to open the page.
- No guide or outline on the board. People carve freely wherever they drag. Each cut reveals the lighter fresh wood with a shadowed inner edge, and rendered shavings (`sp/s0–s7.webp`) curl off the chisel and drop into a pile below the board.
- When the carving is roughly word-shaped (the `check()` function in demo.html: wide not tall, enough total length, marks spread across the width), a few more shavings fall and a "the wood page →" button appears, linking to wood.html. "sand it down" clears the board.
- On mobile, touch works the same way (touch-action: none on the board).

## 4. About page: watermelons
Use `leen-watermelon.webp` (me holding the painting) on the about page.
- Click the painting: watermelons come out from the painting at random rates. Sometimes 1 to 3 plop out, sometimes a handful, and sometimes a big burst that shakes the photo.
- They are a mix of whole, half and quarter (`sp/full*, half*, q*`) and pile up with normal physics at the bottom of the section.
- Clicking a watermelon blasts the nearby ones away with an explosive force. They do NOT go back to where they were; they just fall wherever physics puts them.
- Cap at about 45; the oldest ones disappear first.

Check each page at 1440x900 and 390x844, try each interaction a few times, and send me screenshots.
