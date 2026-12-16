# The gallery

`paintings.json` lists every piece. Each entry has an `image` (its path inside `/originals`), a title, year, medium, size and a line about it (blank is fine), plus:

- `in_gallery`: true if it hangs in the Spline gallery. Everything shows in the art page grid either way.
- `slot`: which spot it hangs in (`Art 01` … `Art 11`, and 16 for the parallax screen).

The Spline gallery is the second "Untitled" tab in Spline.

## Adding a painting

1. **Photo.** Save the full-size photo into `originals/Art/<folder>/`, then build the web sizes:
   `cd tools/images && npm run build`
2. **Entry.** Add it to `paintings.json` with `in_gallery: true` and a free slot number.
3. **Canvas.** Resize `Art XX Canvas` to the painting's proportions. Keep sizes believable next to each other. On pillars, keep it 46 wide.
4. **Picture.** Select `Art XX Image` (the face just in front of the canvas) and set it to the same width and height. In its Material panel, add an Image layer and drop in the 2000 px copy:
   `images/art/<folder>/<name>-2000.jpg`
   Only the front face gets the picture. The canvas sides stay off-white.
5. **Label.** It goes 12 units to the viewer's right of the painting, with its bottom edge level with the painting's bottom. On pillars it goes underneath, with an 11-unit gap. Put "year · medium · size" in `Label Meta`, the title in `Label Title`, and the line in `Label Text`. Each text object holds at most 50 characters. If the line is longer, stack extra text objects about 2.05 apart. If it doesn't fit, make the card taller and move the pins; don't make the text smaller.
6. **Lamp.** Place `Lamp XX Light` in front of the painting:
   - out from the canvas front by `max(45, biggest side × 0.55)`
   - at centre height `+ height × 0.25`
   - distance = that offset × 2.4, decay 1.6, intensity 1.4, colour `#fff4e6`, no shadows

   Slide `Lamp XX Head` and `Stem` along the ceiling track to sit above it.
7. **Click-to-view.** Update that piece's entry in `PIECES` in the scene's Code tab:
   - `c`: centre of the painting plus its label
   - `n`: which way it faces
   - `w`/`h`: size of that area
   - `label.c`: the label card's front face

   New slots go **at the end** of `PIECES`, after the three cups, so the cups' orbit code keeps working.

## Who hangs where

| Slot | Wall | Piece |
|---|---|---|
| 01 | north | pearl earring (oil) |
| 02 | north | bunny in red boot (oil) |
| 11 | north | Arrak (watercolour) |
| 03 | west | hand and bulb (oil) |
| 04 | west | row of dogs (watercolour) |
| 05 | west | pug (oil) |
| 06 | pillar | razaan (charcoal) |
| 07 | pillar | hands (pencil) |
| 08 | pets wall | two dogs (watercolour); Lola is grid only |
| 09 | south | old man (watercolour) |
| 10 | south | Noah (watercolour) |
| 12 | north | boots (watercolour) |
| 13 | south | jenna (digital), by the east corner, no label |
| 16 | south | parallax screen |

## Free wall space

Keep at least 40 units from other paintings and labels. Stay clear of the "art." wall text (north wall, x −500 to −160) and the doorway (south wall, x −520 to −350).

- **North wall:** x ≈ 440 to 540 (right of slot 01's label)
- **West wall:** z ≈ 250 to 380
- **South wall:** x ≈ −90 to 40, and x ≈ 230 to 245 (jenna is at 290)
- **Pillars:** each pillar has one free face left (max one extra painting per pillar).
