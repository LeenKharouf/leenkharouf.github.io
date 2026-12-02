# images

Full-size photos live in `/originals`. That folder is never deployed (see `.gitignore`).
The site only uses the web copies in `/images`.

## Adding or changing a picture
1. Put the full-size file in `/originals`. To replace one, save over the same file.
   Paintings go in `originals/Art/<oils|Watercolour|charcoals and pencils|Digital|photography>/`.
2. Run:
   ```
   cd tools/images
   npm install      # first time only
   npm run build
   ```
   Only new or changed files are processed. `images/manifest.json` lists every image with its sizes.

## What it makes
- 800, 1400 and 2000 px versions (long side). A picture is never made bigger than its original.
- WebP at quality 85, plus a JPG copy (PNG for transparent images) for old browsers.
- Colours converted to sRGB. GPS and camera details are removed. "© Leen Kharouf" is added to each file.

## When a picture needs more
In `images.config.json`, add a bigger size or higher quality for that one file. For example:
`"Art/oils/dog.jpeg": { "widths": [800, 1400, 2000, 2400], "quality": 90 }`
Landscape pieces have 2400 px so they stay sharp full-screen on Retina. Film photos are at quality 90 to keep the grain.
