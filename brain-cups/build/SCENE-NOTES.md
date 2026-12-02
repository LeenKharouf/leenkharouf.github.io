# Brain cups — Spline scene build notes

Staged 2026-11-20. Everything here is derived from the photos; nothing in
`cutouts/` or `originals/` was modified.

## Participant mapping (verified, NOT timestamp order)

Confirmed from `originals/PXL_20261004_144118316.PORTRAIT.ORIGINAL.jpg`,
which shows all four bases. Note 002 and 003 are swapped relative to
chronological file order — do not infer the numbering from filenames.

| Participant | Glaze | Brain outline | Source cutout |
|---|---|---|---|
| 001 | blue speckled, dark rim + base band | white | PXL_20261004_143908152 |
| 002 | near-black gloss, amber rim | red | PXL_20261004_143953943 |
| 003 | cream / oatmeal, amber-gold rim | purple-blue | PXL_20261004_143934992 |
| 004 | olive-khaki speckled, dark brown rim | teal | PXL_20261004_144011958 |

## Form

- Width/height ratio measured from the alpha bounds of all four cutouts:
  0.932, 0.934, 0.935, 0.933 — call it 0.933. Slightly taller than wide.
- Straight sides with a shallow barrel; vertical throwing ribs visible,
  strongest on 003 and 004. Rounded base. Thin rim. No handle.
- Base: unglazed white/cream foot ring around a recessed glazed disc.
  "PARTICIPANT" hand-lettered in an arc across the top of the disc, the
  number centred below it. Lettering colour per cup: 001 blue, 002 red,
  003 amber, 004 green.

## Reference frames

- `originals/PXL_20261004_144118316...jpg` — all four bases, flat on.
  Source of truth for the base lettering.
- `originals/PXL_20261004_144219820...jpg` — cups tipped on their sides,
  which is close to the pose the click animation should land in.

## Textures

`cup_001_trim.png` … `cup_004_trim.png` are the cutouts cropped to their
alpha bounding box (transparent padding removed), ready to map.

## Open question

Unverified whether the Spline 3D MCP tools accept a local image file as a
texture map. The DSL's texture layer takes an image asset id from Spline's
own generation, and the local-upload tool seen so far (`2d_upload_assets`)
is Hana 2D, not 3D. Check this first; if there is no local-upload path,
say so rather than substituting a lookalike glaze.
