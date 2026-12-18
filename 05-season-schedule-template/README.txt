SEASON SCHEDULE TEMPLATE  v3  -  Dublin Jerome Celtics Boys Basketball 2026-27
Justice Sports Media  |  1080 x 1350 px (4:5)  |  everything editable

WHAT'S NEW IN v3
  - 22 game cards (GAME 01 - GAME 22) in rows of 6 / 6 / 6 / 4. The short last row is centered.
  - Three card states: HOME (forest green), AWAY (Vegas gold) and NEUTRAL (white with a thin green outline).
  - The real 2026-27 schedule is filled in. Long names shrink or wrap to two lines on their own.
  - Optional NOTE line on each card. It's turned on for the two showcase games (DEC 19 and JAN 30).
  - Title "SEASON SCHEDULE", subtitle "2026-27 • DUBLIN JEROME CELTICS • BOYS BASKETBALL",
    and a footer line "GAMES AT 4:30 / 6:00 / 7:30 UNLESS NOTED". All of them are live text.
  - The v2.1 fix for the 'command "Select" is not available' error is still in.

HOW TO RUN
  In Photoshop, choose File > Scripts > Browse... and pick build_schedule_template.jsx.
  It builds a new document in about 20-60 seconds. When it's done, save it as a PSD.
  preview.png is a picture of what the script builds.

LAYERS (top to bottom)
  TITLE    : FOOTER, GREEN - TITLE, SUBTITLE
  PLAYERS - put your cutouts in this group : hidden guide plus label, both marked "delete me"
  LEGEND   : HOME / AWAY / NEUTRAL swatches and labels
  GAMES (22) : GAME 01 ... GAME 22. Every card has the same 11 layers:
      OPPONENT
      NOTE (optional)
      DATE
      DAY
      LOGO TEXT (placeholder)
      LOGO BOX (placeholder)
      LABEL UNDERLINE
      GREEN - HOME BAND
      NEUTRAL BAND (white)
      GOLD - AWAY BAND
      CARD BASE
  GREEN FRAME : GREEN - FRAME BORDER, GREEN - GLOW
  BACKGROUND  : BG NOISE and BG SHADING (optional pixel textures), BG GRID LINES, BACKGROUND COLOR

1) THE THREE CARD STATES
  Each card holds all three bands. Only the one that matches the game is visible.
     HOME    = GREEN - HOME BAND   (#123525)  day/date/note text WHITE   (#FFFFFF)
     AWAY    = GOLD - AWAY BAND    (#BBA06C)  day/date/note text DARK GREEN (#123525)
     NEUTRAL = NEUTRAL BAND (white) (#FFFFFF, 2 px inside stroke #123525)  day/date/note text DARK GREEN (#123525)
  The OPPONENT text sits on the white strip and is always near-black (#1B1F1D).
  To switch a card by hand (for example, home to away):
    a. Open that GAME group. Turn the eye OFF on the current band and ON for the new band.
    b. Select DAY, DATE and NOTE (Ctrl/Cmd-click them). In the Character panel, set the color:
       white for green, #123525 for gold or white.
    c. Retype the opponent if needed: home = "NAME", away = "@ NAME", neutral = "VS NAME".
  Or change "type" in the GAMES list and run the script again. It sets the band and text colors for you.

2) RECOLOR EVERYTHING AT ONCE (name filters)
  In the Layers panel, set the filter to "Name" and type GREEN - to show every green layer:
  the home bands, home swatch, frame, glow and title. Type GOLD - for the gold layers
  (the away bands and away swatch).
  Select them all (click the first, Shift-click the last). In Window > Properties, click the Fill swatch
  and pick a new color. All the selected shape layers change together. To change just one layer,
  double-click its thumbnail.
  The text color of the title is set in the Character panel.

3) EDIT THE SCHEDULE
  Quick fix in the PSD: use the Type tool (T) to retype DAY, DATE, OPPONENT or NOTE.
  Bigger change: open the .jsx in any text editor (Notepad or TextEdit in plain-text mode) and edit
  the GAMES list near the top. Each line is one card, in order:
     {type: "home", day: "FRIDAY", date: "DEC 4", opp: "HILLIARD DAVIDSON", note: ""},
     - type: "home", "away" or "neutral"
     - day / date: printed exactly as typed. Use capitals to match the look.
     - opp: home = name only, away = "@ NAME", neutral = "VS NAME"
     - note: a small line under the date, e.g. "Hoopla Showcase • 1:00 PM". Use "" for none.
  Keep the quotes and the comma at the end of each line. Save the file and run it again.
  The script makes as many cards as the list has games, up to the total in CFG.ROW_COUNTS (6+6+6+4 = 22).
  For more games, add a row, e.g. ROW_COUNTS: [6, 6, 6, 6]. Then check the CARD_H and GAP_Y values
  so the grid still clears the legend at about y = 932.
  Fewer games: the last row just gets shorter and stays centered.

4) LONG NAMES (auto-fit)
  The script uses Arial Bold letter widths to fit each opponent across the card (138 px of space):
     - First it tries one line at 14 px, then 13 px, then 12 px.
     - If that still doesn't fit, it breaks the name at the space nearest the middle and sets it
       as two lines at 12 px (it can go down to 9 px if needed).
  This season, these go to two lines: VS CINCY / WESTERN HILLS, WESTERVILLE / CENTRAL,
  THOMAS / WORTHINGTON, @ OLENTANGY / BERLIN and @ THOMAS / WORTHINGTON.
  To change a wrap by hand, click into the text and move the line break (Enter).
  DAY (14 px), DATE (28 px) and NOTE (10 px) also shrink a little if the text is too wide.
  If a name can't fit at all, the final message lists it under "Notes".

5) NOTE LINE
  Each card has a "NOTE (optional)" layer under the date. It's hidden unless the game has a note.
  To add one, turn its eye on and retype "Add a note".

6) FOOTER, TITLE, SUBTITLE
  All live text in the TITLE group. You can also change them in CFG (TITLE, SUBTITLE, FOOTER) at the top of the .jsx.
  The title is two lines (SEASON / SCHEDULE) at 150 px. "BOYS BASKETBALL" is too long for one line at that size,
  so it's in the subtitle.

7) LOGOS (placeholders)
  Click the card's LOGO TEXT layer and choose File > Place Embedded, then pick your logo
  (a PNG with a transparent background works best). Shift-drag a corner so it fits the box, press Enter,
  then hide or delete LOGO BOX and LOGO TEXT.

8) PLAYERS
  Put your cutouts in the "PLAYERS" group. It's reserved from about y = 945 down, behind the title.
  To see the area, turn on the hidden guide layers "PLAYERS GO HERE", then delete them.

9) BACKGROUND IMAGE INSTEAD OF A COLOR
  Select BACKGROUND COLOR, choose File > Place Embedded and pick your image. Then hide the textures and grid if you like.

FONTS (all ship with Windows and macOS)
  Title: Arial Black (Impact is used if Arial Black is missing). Everything else: Arial Bold.
  To swap fonts, select one or more text layers and pick a new font in the Character panel.
  The auto-fit assumes Arial Bold. With another font, check the long names.
  preview.png was drawn with look-alike fonts, so the real text can be very slightly wider or narrower.

IF SOMETHING GOES WRONG
  The script never selects a layer inside a group. That was the cause of the 'command "Select" is not currently available' error.
  - If a single shape, text or card can't be made, the script skips it, keeps going,
    and lists it under "Notes" in the final message.
  - If the script has to stop, the message says "Failed during: <step> -- <reason> (line N)".
    Send a screenshot of that message so the exact step can be fixed.
  - Before running, close any open dialog boxes and leave text-editing mode.
    Any open document is fine; the script makes its own new one.
