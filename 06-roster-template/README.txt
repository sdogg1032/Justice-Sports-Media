ROSTER POSTER TEMPLATE - Justice Sports Media
==============================================
File: roster_template.psd (2160 x 2700 px, 4:5 Instagram portrait, RGB, 72 ppi)
Preview: preview.png (half-size 1080x1350 to keep the download small; the full-res composite is inside the PSD)

FONTS (install first, then restart Photoshop)
- Names + numbers: Abril Fatface (free, Google Fonts)
  https://fonts.google.com/specimen/Abril+Fatface
  Set at 62% horizontal scale with negative tracking to get the tall condensed Didone look.
  Names: 208 pt, tracking -55 (Chandler -75 so it fits its column). Numbers: 270 pt, tracking -40.
- Footer: Playfair Display Regular, 40 pt - https://fonts.google.com/specimen/Playfair+Display
  (Copies of both font files are in the fonts/ folder.)

FIRST OPEN
Photoshop may say some text layers "need to be updated before they can be used for vector-based output".
Click UPDATE. The text gets redrawn with your installed font. If the font is missing,
Photoshop will substitute one, so install Abril Fatface first.

COLORS
- Names: dark green #0F4D2E
- Numbers: gold #C9A227, layer opacity 62% (the soft, see-through look)
- Footer: dark grey #3A3A38
- Circles: about #E9E9E7 at roughly 86% opacity, soft edge

LAYER STRUCTURE (top to bottom in the Layers panel)
  GRUNGE (adjust opacity) - these sit above the photos and type, so new headshots get the texture too.
    GRAIN                     coarse print grain (Overlay 52%), masked to the photos, type, and logos so the graph grid stays visible
    GRAIN paper (fine)        lighter 1px grain on the whole page (Overlay 34%)
    GRUNGE ink wash           subtle uneven fade (Soft Light 36%)
    Lower a layer's opacity or hide the group if you want a cleaner look.
  FOOTER                  - editable text
  Logos (placeholders)    - team badge, divider, swoosh. Paste your logos and delete the placeholders.
  Players
    01 Matthew ... 23 Landon - one group per player (2026-27 varsity roster, reading order), each containing:
      NAME                        live text (green), on top
      Halftone texture (clipped)  newsprint dot texture on the photo only (Multiply 34%)
      Desaturate (clipped)        Hue/Saturation -30 on the photo only
      PHOTO - replace contents    Smart Object (head + neck cutout)
      NUMBER                      live text (gold), sits behind the face
      Circle                      soft pale circle (slightly mottled, like the paper)
  Background - even light-grey paper, straight small-square graph grid, soft vignette, cream border

SWAPPING A PHOTO
Option A (recommended): Smart Object
 1. Open the player's group and double-click the thumbnail of "PHOTO - replace contents".
 2. A 600x800 layered PSD opens (transparent background). Paste your head-and-neck cutout
    (background already removed) and size it to fill the frame — the head should fill about
    the top 70%. Delete the "PLACEHOLDER - delete me" layer.
 3. Cmd+S to save, then close. The poster updates and the halftone + desaturate stay clipped to it.
    (Because the smart object is a layered PSD, Photoshop can save it back and keep the transparency.)
 Or right-click the layer > Replace Contents... and pick a transparent PNG or PSD cutout.
Option B: paste and clip
 1. Cut out the head (Select > Subject > Select and Mask, then output to Layer Mask).
 2. Drag the cutout into the player's group directly above "PHOTO - replace contents".
 3. Alt/Option-click the line between the two layers to clip it, or hide the placeholder and move the
    Desaturate + Halftone layers so they sit right above your cutout and stay clipped.
Each player has their own smart object, so replacing one doesn't change the others.

EDITING NAMES AND NUMBERS
- Double-click the T thumbnail of NAME or NUMBER and type. The names are center-aligned, so they stay centered on the column.
- For a long name, select the text and lower the horizontal scale (Character panel) or tracking slightly.
- Names and numbers are already set for the varsity roster, so you only need to swap photos.
- For a two-digit number, nudge the NUMBER layer with the Move tool so it trails out to the right of the name.
- To change every name color at once: select all the NAME layers (filter the Layers panel by "NAME")
  and change the color in the Character panel.

The build script that generated this file is in src/build.js (Node + ag-psd), in case it needs to be regenerated.
