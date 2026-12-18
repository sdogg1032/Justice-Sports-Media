// =====================================================================
//  SEASON SCHEDULE TEMPLATE BUILDER  v3  -  Justice Sports Media
//  Dublin Jerome Celtics Boys Basketball 2026-27 (22 games)
//  Photoshop ExtendScript. Run with: File > Scripts > Browse... > this file
//  Builds a 1080 x 1350 px (4:5) template where EVERYTHING is editable:
//  vector shape layers (double-click thumbnail to recolor), live text,
//  live layer styles. Only the optional BG texture layers are pixels.
//
//  To change the schedule: edit the GAMES list below, save, run again.
// =====================================================================
#target photoshop

var CFG = {
    W: 1080, H: 1350, RES: 72,           // keep 72 ppi (1 pt = 1 px for paths/text)
    // ---- colors (hex, no #) ----
    GREEN: "123525",        // Forest Green: HOME band, frame, glow, title, home swatch
    GOLD: "BBA06C",         // Vegas Gold: AWAY band + away swatch
    NEUTRAL: "FFFFFF",      // white NEUTRAL band + neutral swatch (outlined in NEUTRAL_EDGE)
    NEUTRAL_EDGE: "123525", NEUTRAL_EDGE_PX: 2,
    TEXT_ON_HOME: "FFFFFF",     // day/date/note text color on each band
    TEXT_ON_AWAY: "123525",
    TEXT_ON_NEUTRAL: "123525",
    BG: "F1F2F0",           // background color
    CARD: "FFFFFF", CARD_EDGE: "C9CECB",
    INK: "1B1F1D",          // opponent text, underline, subtitle, legend, footer
    LOGO_BOX: "E8EBE9", LOGO_TEXT: "9AA19D",
    GRIDLINE: "9AA09C",
    // ---- words ----
    TITLE: "SEASON\rSCHEDULE",
    SUBTITLE: "2026-27  \u2022  DUBLIN JEROME CELTICS  \u2022  BOYS BASKETBALL",
    FOOTER: "GAMES AT 4:30 / 6:00 / 7:30 UNLESS NOTED",

    // ---- frame ----
    FRAME_INSET: 22, FRAME_R: 45, GLOW_FEATHER: 45, GLOW_OPACITY: 60,
    // ---- layout of the cards: cards per row (partial rows are centered) ----
    ROW_COUNTS: [6, 6, 6, 4],
    CARD_W: 148, CARD_H: 204, GAP_X: 18, GAP_Y: 16, GRID_TOP: 46,
    // ---- inside a card (pixels from the card's top-left) ----
    BODY_H: 160, BODY_R: 8, STRIP_TOP: 164, LINE_H: 4,
    ARCH_TOP: 70, ARCH_DEPTH: 22,
    LOGO_SIZE: 56, LOGO_TOP: 8, LOGO_R: 6,
    DAY_Y: 111, DAY_SIZE: 14, DATE_Y: 140, DATE_SIZE: 28,
    NOTE_Y: 154, NOTE_SIZE: 10, NOTE_MIN: 8,
    OPP_Y: 187, OPP_SIZES: [14, 13, 12],          // one line: largest size that fits
    OPP_Y2: 180, OPP_SIZE2: 12, OPP_LEAD2: 13,    // too long: two lines at 12 px
    OPP_PAD: 5,                                   // side padding inside the card
    // ---- bottom area ----
    LEGEND_Y: 932, LEGEND_SIZE: 16, SUB_Y: 974, SUB_SIZE: 20,
    TITLE_Y: 1094, TITLE_SIZE: 150, TITLE_LEADING: 125,
    FOOTER_Y: 1292, FOOTER_SIZE: 15,
    PLAYERS_TOP: 945
};

// type: "home" (green band), "away" (gold band) or "neutral" (white band)
// opp: what prints on the card. Home = name only, away = "@ NAME", neutral = "VS NAME".
// note: optional small line under the date (leave "" for none).
// Long opponent names shrink automatically, or wrap to two lines.
var GAMES = [
    {type: "away",    day: "TUESDAY",   date: "DEC 1",  opp: "@ LOGAN",              note: ""},
    {type: "home",    day: "FRIDAY",    date: "DEC 4",  opp: "HILLIARD DAVIDSON",    note: ""},
    {type: "away",    day: "FRIDAY",    date: "DEC 11", opp: "@ MARYSVILLE",         note: ""},
    {type: "home",    day: "FRIDAY",    date: "DEC 18", opp: "HILLIARD DARBY",       note: ""},
    {type: "neutral", day: "SATURDAY",  date: "DEC 19", opp: "VS CINCY WESTERN HILLS", note: "Hoopla Showcase \u2022 1:00 PM"},
    {type: "away",    day: "WEDNESDAY", date: "DEC 23", opp: "@ DUBLIN SCIOTO",      note: ""},
    {type: "home",    day: "WEDNESDAY", date: "DEC 30", opp: "DUBLIN COFFMAN",       note: ""},
    {type: "away",    day: "TUESDAY",   date: "JAN 5",  opp: "@ HILLIARD BRADLEY",   note: ""},
    {type: "home",    day: "FRIDAY",    date: "JAN 8",  opp: "OLENTANGY BERLIN",     note: ""},
    {type: "away",    day: "FRIDAY",    date: "JAN 15", opp: "@ OLENTANGY",          note: ""},
    {type: "home",    day: "TUESDAY",   date: "JAN 19", opp: "WESTERVILLE CENTRAL",  note: ""},
    {type: "home",    day: "FRIDAY",    date: "JAN 22", opp: "THOMAS WORTHINGTON",   note: ""},
    {type: "away",    day: "TUESDAY",   date: "JAN 26", opp: "@ NEW ALBANY",         note: ""},
    {type: "home",    day: "FRIDAY",    date: "JAN 29", opp: "MARYSVILLE",           note: ""},
    {type: "neutral", day: "SATURDAY",  date: "JAN 30", opp: "VS GROVE CITY",        note: "ODU Showcase \u2022 Time TBA"},
    {type: "away",    day: "TUESDAY",   date: "FEB 2",  opp: "@ URBANA",             note: ""},
    {type: "away",    day: "FRIDAY",    date: "FEB 5",  opp: "@ HILLIARD DARBY",     note: ""},
    {type: "home",    day: "TUESDAY",   date: "FEB 9",  opp: "GAHANNA",              note: ""},
    {type: "away",    day: "FRIDAY",    date: "FEB 12", opp: "@ OLENTANGY BERLIN",   note: ""},
    {type: "home",    day: "TUESDAY",   date: "FEB 16", opp: "ST. CHARLES",          note: ""},
    {type: "home",    day: "FRIDAY",    date: "FEB 19", opp: "OLENTANGY",            note: ""},
    {type: "away",    day: "FRIDAY",    date: "FEB 26", opp: "@ THOMAS WORTHINGTON", note: ""}
];

var FONT_TITLE = ["Arial-Black", "ArialBlack", "Impact", "Arial-BoldMT"];
var FONT_BOLD  = ["Arial-BoldMT", "Arial-Bold", "ArialMT-Bold", "Helvetica-Bold", "Impact"];

// ---------------------------------------------------------------------
var doc, F_TITLE, F_BOLD;
var WARN = [];
var HIDE_LATER = [];
var SHOW_LATER = [];

function cTID(s) { return charIDToTypeID(s); }
function sTID(s) { return stringIDToTypeID(s); }
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function hexColor(hex) { var c = new SolidColor(); c.rgb.hexValue = hex; return c; }
function hexRGB(hex) {
    return [parseInt(hex.substr(0, 2), 16), parseInt(hex.substr(2, 2), 16), parseInt(hex.substr(4, 2), 16)];
}
function rgbDesc(hex) {
    var c = hexRGB(hex), d = new ActionDescriptor();
    d.putDouble(cTID("Rd  "), c[0]);
    d.putDouble(cTID("Grn "), c[1]);
    d.putDouble(cTID("Bl  "), c[2]);
    return d;
}
function warn(s) { WARN.push(s); }

function pickFont(list) {
    var have = {}, i;
    try {
        for (i = 0; i < app.fonts.length; i++) { have[app.fonts[i].postScriptName] = true; }
    } catch (e) { return list[0]; }
    for (i = 0; i < list.length; i++) { if (have[list[i]]) { return list[i]; } }
    warn("None of these fonts found: " + list.join(", ") + " (Photoshop default used)");
    return null;
}

// ---- text fitting (Arial Bold advance widths, 1/1000 em) ----------------
var AW = {" ":278,"!":333,"\"":474,"#":556,"$":556,"%":889,"&":722,"'":238,"(":333,")":333,"*":389,"+":584,",":278,"-":333,".":278,"/":278,"0":556,"1":556,"2":556,"3":556,"4":556,"5":556,"6":556,"7":556,"8":556,"9":556,":":333,";":333,"<":584,"=":584,">":584,"?":611,"@":975,"A":722,"B":722,"C":722,"D":722,"E":667,"F":611,"G":778,"H":722,"I":278,"J":556,"K":722,"L":611,"M":833,"N":722,"O":778,"P":667,"Q":778,"R":722,"S":667,"T":611,"U":722,"V":667,"W":944,"X":667,"Y":667,"Z":611,"[":333,"\\":278,"]":333,"^":584,"_":556,"`":333,"a":556,"b":611,"c":556,"d":611,"e":556,"f":333,"g":611,"h":611,"i":278,"j":278,"k":556,"l":278,"m":889,"n":611,"o":611,"p":611,"q":611,"r":389,"s":556,"t":333,"u":611,"v":556,"w":778,"x":556,"y":556,"z":500,"{":389,"|":280,"}":389,"~":584,"\u2022":350};
function textW(str, size, tracking) {
    var i, w = 0, ch;
    for (i = 0; i < str.length; i++) { ch = str.charAt(i); w += (AW[ch] !== undefined ? AW[ch] : 640); }
    return (w + (tracking || 0) * Math.max(0, str.length - 1)) * size / 1000;
}
// split at the space closest to the middle -> [line1, line2]
function split2(str) {
    var best = -1, mid = str.length / 2, i;
    for (i = 0; i < str.length; i++) {
        if (str.charAt(i) === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) { best = i; }
    }
    if (best < 0) { return [str]; }
    return [str.substr(0, best), str.substr(best + 1)];
}
// opponent text: {text, size, lines}
function fitOpp(str, tracking) {
    var c = CFG, maxW = c.CARD_W - 2 * c.OPP_PAD, i, s, parts;
    for (i = 0; i < c.OPP_SIZES.length; i++) {
        if (textW(str, c.OPP_SIZES[i], tracking) <= maxW) { return {text: str, size: c.OPP_SIZES[i], lines: 1}; }
    }
    parts = split2(str);
    if (parts.length === 2) {
        for (s = c.OPP_SIZE2; s >= 9; s--) {
            if (textW(parts[0], s, tracking) <= maxW && textW(parts[1], s, tracking) <= maxW) {
                return {text: parts[0] + "\r" + parts[1], size: s, lines: 2};
            }
        }
    }
    warn("Opponent '" + str + "' is too long for the card; shorten it or lower its size.");
    return {text: str, size: c.OPP_SIZES[c.OPP_SIZES.length - 1], lines: 1};
}
function fitOne(str, size, minSize, maxW, tracking) {
    while (size > minSize && textW(str, size, tracking) > maxW) { size--; }
    return size;
}

// ---- geometry (pixel coordinates; corner points only = no bezier risk) ----
function arc(pts, cx, cy, r, a0, a1, seg) {
    var k, a;
    for (k = 0; k <= seg; k++) {
        a = (a0 + (a1 - a0) * k / seg) * Math.PI / 180;
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
}
function rrect(x, y, w, h, tl, tr, br, bl) {
    var p = [], s = 8;
    if (tl > 0) { arc(p, x + tl, y + tl, tl, 180, 270, s); } else { p.push([x, y]); }
    if (tr > 0) { arc(p, x + w - tr, y + tr, tr, 270, 360, s); } else { p.push([x + w, y]); }
    if (br > 0) { arc(p, x + w - br, y + h - br, br, 0, 90, s); } else { p.push([x + w, y + h]); }
    if (bl > 0) { arc(p, x + bl, y + h - bl, bl, 90, 180, s); } else { p.push([x, y + h]); }
    return p;
}
function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function bandPoly(x, y) {
    var p = [], n = 32, k, t, xx, half = CFG.CARD_W / 2;
    for (k = 0; k <= n; k++) {
        xx = CFG.CARD_W * k / n;
        t = (xx - half) / half;
        p.push([x + xx, y + CFG.ARCH_TOP + CFG.ARCH_DEPTH * Math.sqrt(Math.max(0, 1 - t * t))]);
    }
    p.push([x + CFG.CARD_W, y + CFG.BODY_H]);
    p.push([x, y + CFG.BODY_H]);
    return p;
}

// ---- layer helpers --------------------------------------------------
// IMPORTANT (v2.1): the script never "selects" a layer that sits inside a group.
// Each new layer is created where Photoshop puts it (it becomes active by itself),
// finished while active, then moved into its group with layer.move().
var STAGE = "starting";
var TMP_PATH_N = 0;

function activeLayerID() {
    try {
        var r = new ActionReference();
        r.putProperty(cTID("Prpr"), cTID("LyrI"));
        r.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
        return executeActionGet(r).getInteger(cTID("LyrI"));
    } catch (e) { return -1; }
}
function layerID(layer) {
    try { return layer.id; } catch (e) { return -2; }
}
// Select a layer only if it is not already active. Tries the DOM, then ActionManager by ID.
function selectLayer(layer) {
    var id = layerID(layer), act = activeLayerID();
    if (id > 0 && id === act) { return true; }
    // can't tell which layer is active (older Photoshop): we only call this right after
    // creating the layer, when it is already active, so do nothing rather than risk "Select".
    if (id <= 0 || act < 0) { return true; }
    try { doc.activeLayer = layer; return true; } catch (e1) {}
    if (id > 0) {
        try {
            var d = new ActionDescriptor(), r = new ActionReference();
            r.putIdentifier(cTID("Lyr "), id);
            d.putReference(cTID("null"), r);
            d.putBoolean(cTID("MkVs"), false);
            executeAction(cTID("slct"), d, DialogModes.NO);
            return true;
        } catch (e2) {}
    }
    return false;
}
// move a finished layer to the top of its group (fallback: INSIDE)
function putInto(layer, parent) {
    try { layer.move(parent, ElementPlacement.PLACEATBEGINNING); return; } catch (e) {}
    try { layer.move(parent, ElementPlacement.INSIDE); return; } catch (e2) {}
    warn("Could not move '" + layer.name + "' into group '" + parent.name + "' (drag it in by hand).");
}
function deselect() { try { doc.selection.deselect(); } catch (e) {} }
function makeFillDesc(hex) {
    var desc = new ActionDescriptor();
    var ref = new ActionReference();
    ref.putClass(sTID("contentLayer"));
    desc.putReference(cTID("null"), ref);
    var layerDesc = new ActionDescriptor();
    var typeDesc = new ActionDescriptor();
    typeDesc.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(hex));
    layerDesc.putObject(cTID("Type"), sTID("solidColorLayer"), typeDesc);
    desc.putObject(cTID("Usng"), sTID("contentLayer"), layerDesc);
    return desc;
}
function buildPath(subs) {
    // subs: [{pts: [[x,y],...], op: ShapeOperation.X}, ...]
    var all = [], i, j, spi, pp, pts;
    for (i = 0; i < subs.length; i++) {
        pts = [];
        for (j = 0; j < subs[i].pts.length; j++) {
            pp = new PathPointInfo();
            pp.kind = PointKind.CORNERPOINT;
            pp.anchor = subs[i].pts[j];
            pp.leftDirection = subs[i].pts[j];
            pp.rightDirection = subs[i].pts[j];
            pts.push(pp);
        }
        spi = new SubPathInfo();
        spi.closed = true;
        spi.operation = subs[i].op || ShapeOperation.SHAPEADD;
        spi.entireSubPath = pts;
        all.push(spi);
    }
    TMP_PATH_N++;
    return doc.pathItems.add("__tmpShape" + TMP_PATH_N, all);
}
function bw(b) { return b[2].as("px") - b[0].as("px"); }

// Vector SHAPE layer (solid color fill + vector mask). Double-click thumbnail to recolor.
// subs = list of sub-paths; expectFull = true if shape spans the whole canvas.
// finish(layer) runs while the new layer is still active (styles, opacity) BEFORE it is
// moved into its group. Returns the layer, or null if it could not be made (warned).
function shapeLayer(parent, name, subs, hex, expectFull, finish) {
    var path = null, l = null, fellBack = false;
    try {
        deselect();
        path = buildPath(subs);
        try { path.select(); } catch (e0) {}
        executeAction(cTID("Mk  "), makeFillDesc(hex), DialogModes.NO);
        l = doc.activeLayer;
        // sanity check: if Photoshop ignored the path, the fill covers the whole canvas
        if (!expectFull) {
            try { if (bw(l.bounds) >= CFG.W - 1) { l.remove(); l = null; fellBack = true; } } catch (e1) {}
        }
        if (fellBack) {
            path.makeSelection(0, true, SelectionType.REPLACE);
            executeAction(cTID("Mk  "), makeFillDesc(hex), DialogModes.NO);
            l = doc.activeLayer;
            deselect();
            warn("Some shapes were made as fill layers with pixel masks (still recolorable).");
        }
    } catch (e) {
        warn("Shape '" + name + "' skipped (" + STAGE + "): " + e.message);
        l = null;
    }
    try { if (path) { path.remove(); } } catch (e2) {}
    deselect();
    if (!l) { return null; }
    try { l.name = name; } catch (e3) {}
    if (finish) { try { finish(l); } catch (e4) { warn("Extra settings skipped on " + name); } }
    putInto(l, parent);
    return l;
}
function poly(pts, op) { return {pts: pts, op: op || ShapeOperation.SHAPEADD}; }

// Layer style: drop shadow (+ optional inside stroke). Fails silently.
function applyFx(layer, sh, strokeHex, strokePx) {
    function build(withStroke) {
        var desc = new ActionDescriptor();
        var ref = new ActionReference();
        ref.putProperty(cTID("Prpr"), cTID("Lefx"));
        ref.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
        desc.putReference(cTID("null"), ref);
        var fx = new ActionDescriptor();
        fx.putUnitDouble(cTID("Scl "), cTID("#Prc"), 100);
        if (sh) {
        var ds = new ActionDescriptor();
        ds.putBoolean(cTID("enab"), true);
        ds.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Mltp"));
        ds.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(sh.color || "000000"));
        ds.putUnitDouble(cTID("Opct"), cTID("#Prc"), sh.opacity);
        ds.putBoolean(cTID("uglg"), false);
        ds.putUnitDouble(cTID("lagl"), cTID("#Ang"), sh.angle);
        ds.putUnitDouble(cTID("Dstn"), cTID("#Pxl"), sh.distance);
        ds.putUnitDouble(cTID("Ckmt"), cTID("#Pxl"), sh.spread || 0);
        ds.putUnitDouble(cTID("blur"), cTID("#Pxl"), sh.size);
        fx.putObject(cTID("DrSh"), cTID("DrSh"), ds);
        }
        if (withStroke) {
            var st = new ActionDescriptor();
            st.putBoolean(cTID("enab"), true);
            st.putEnumerated(cTID("Styl"), cTID("FStl"), cTID("InsF"));
            st.putEnumerated(cTID("PntT"), cTID("FrFl"), cTID("SClr"));
            st.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Nrml"));
            st.putUnitDouble(cTID("Opct"), cTID("#Prc"), 100);
            st.putUnitDouble(cTID("Sz  "), cTID("#Pxl"), strokePx);
            st.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(strokeHex));
            fx.putObject(cTID("FrFX"), cTID("FrFX"), st);
        }
        desc.putObject(cTID("T   "), cTID("Lefx"), fx);
        executeAction(cTID("setd"), desc, DialogModes.NO);
    }
    // called while the layer is still the active one (just created); select only if needed
    selectLayer(layer);
    try { build(!!strokeHex); return; } catch (e1) {}
    if (!sh) { warn("Outline skipped on " + layer.name); return; }
    try { build(false); warn("Outline skipped on " + layer.name + " (shadow kept)"); } catch (e2) { warn("Layer style skipped on " + layer.name); }
}
// Soft edge for the glow: live vector-mask feather (Properties panel > Feather).
// Fallback: Outer Glow layer style.
function softenShape(layer, px, hex) {
    selectLayer(layer);
    try {
        var d = new ActionDescriptor(), r = new ActionReference(), l = new ActionDescriptor();
        r.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
        d.putReference(cTID("null"), r);
        l.putUnitDouble(sTID("vectorMaskFeather"), cTID("#Pxl"), px);
        d.putObject(cTID("T   "), cTID("Lyr "), l);
        executeAction(cTID("setd"), d, DialogModes.NO);
        return;
    } catch (e) {}
    try {
        var desc = new ActionDescriptor(), ref = new ActionReference(), fx = new ActionDescriptor(), og = new ActionDescriptor();
        ref.putProperty(cTID("Prpr"), cTID("Lefx"));
        ref.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
        desc.putReference(cTID("null"), ref);
        fx.putUnitDouble(cTID("Scl "), cTID("#Prc"), 100);
        og.putBoolean(cTID("enab"), true);
        og.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Nrml"));
        og.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(hex));
        og.putUnitDouble(cTID("Opct"), cTID("#Prc"), 100);
        og.putUnitDouble(cTID("Ckmt"), cTID("#Pxl"), 0);
        og.putUnitDouble(cTID("blur"), cTID("#Pxl"), px * 2);
        fx.putObject(cTID("OrGl"), cTID("OrGl"), og);
        desc.putObject(cTID("T   "), cTID("Lefx"), fx);
        executeAction(cTID("setd"), desc, DialogModes.NO);
        warn("Glow made with an Outer Glow layer style (double-click the fx to recolor it).");
    } catch (e2) { warn("Glow softening skipped (glow will look like a second border; lower its opacity or delete it)."); }
}

function addText(parent, name, contents, font, sizePx, hex, x, y, o) {
    o = o || {};
    var l;
    try {
        l = doc.artLayers.add();
        l.kind = LayerKind.TEXT;
        var t = l.textItem;
        t.kind = TextType.POINTTEXT;
        t.contents = contents;
        if (font) { try { t.font = font; } catch (e) {} }
        t.size = new UnitValue(sizePx, "px");
        t.color = hexColor(hex);
        t.justification = (o.left ? Justification.LEFT : Justification.CENTER);
        try { t.antiAliasMethod = AntiAlias.STRONG; } catch (e) {}
        if (o.tracking !== undefined) { try { t.tracking = o.tracking; } catch (e) {} }
        if (o.leading) {
            try { t.useAutoLeading = false; t.leading = new UnitValue(o.leading, "px"); } catch (e) {}
        }
        t.position = [new UnitValue(x, "px"), new UnitValue(y, "px")];
        l.name = name;
    } catch (err) {
        warn("Text '" + name + "' skipped (" + STAGE + "): " + err.message);
        return null;
    }
    if (o.finish) { try { o.finish(l); } catch (e5) { warn("Extra settings skipped on " + name); } }
    putInto(l, parent);
    return l;
}
// groups are all made up front at the top level, so nothing ever lands inside the wrong one
function newGroup(name) {
    var g = doc.layerSets.add();
    try { g.move(doc, ElementPlacement.PLACEATBEGINNING); } catch (e) {}
    g.name = name;
    return g;
}

// ---- card -----------------------------------------------------------
function bandText(type) {
    if (type === "away") { return CFG.TEXT_ON_AWAY; }
    if (type === "neutral") { return CFG.TEXT_ON_NEUTRAL; }
    return CFG.TEXT_ON_HOME;
}
function buildCard(gamesSet, idx, g, x, y) {
    var c = CFG, set = gamesSet.layerSets.add();
    try { set.move(gamesSet, ElementPlacement.PLACEATEND); } catch (e) {}
    set.name = "GAME " + pad2(idx + 1);
    var tag = "card " + pad2(idx + 1) + ": ";
    var type = String(g.type || "home").toLowerCase();
    if (type !== "home" && type !== "away" && type !== "neutral") {
        warn("GAME " + pad2(idx + 1) + ": type '" + g.type + "' unknown, used home"); type = "home";
    }

    STAGE = tag + "card base";
    shapeLayer(set, "CARD BASE", [
        poly(rrect(x, y, c.CARD_W, c.BODY_H, c.BODY_R, c.BODY_R, 0, 0)),
        poly(rect(x, y + c.STRIP_TOP, c.CARD_W, c.CARD_H - c.STRIP_TOP))
    ], c.CARD, false, function (l) { applyFx(l, {opacity: 45, angle: 120, distance: 5, size: 11}, c.CARD_EDGE, 1); });

    STAGE = tag + "bands";
    var bands = {};
    bands.away = shapeLayer(set, "GOLD - AWAY BAND", [poly(bandPoly(x, y))], c.GOLD);
    bands.neutral = shapeLayer(set, "NEUTRAL BAND (white)", [poly(bandPoly(x, y))], c.NEUTRAL, false,
        function (l) { applyFx(l, null, c.NEUTRAL_EDGE, c.NEUTRAL_EDGE_PX); });
    bands.home = shapeLayer(set, "GREEN - HOME BAND", [poly(bandPoly(x, y))], c.GREEN);
    var k;
    for (k in bands) {
        if (bands.hasOwnProperty(k)) { if (k === type) { SHOW_LATER.push(bands[k]); } else { HIDE_LATER.push(bands[k]); } }
    }

    STAGE = tag + "underline";
    shapeLayer(set, "LABEL UNDERLINE", [poly(rect(x, y + c.CARD_H - c.LINE_H, c.CARD_W, c.LINE_H))], c.INK);

    STAGE = tag + "logo box";
    var lx = x + (c.CARD_W - c.LOGO_SIZE) / 2, ly = y + c.LOGO_TOP;
    shapeLayer(set, "LOGO BOX (placeholder)",
        [poly(rrect(lx, ly, c.LOGO_SIZE, c.LOGO_SIZE, c.LOGO_R, c.LOGO_R, c.LOGO_R, c.LOGO_R))], c.LOGO_BOX);

    STAGE = tag + "text";
    var cx = x + c.CARD_W / 2, tc = bandText(type), maxW = c.CARD_W - 2 * c.OPP_PAD;
    addText(set, "LOGO TEXT (placeholder)", "LOGO", F_BOLD, 13, c.LOGO_TEXT, cx, ly + c.LOGO_SIZE / 2 + 5, {tracking: 100});
    addText(set, "DAY", g.day, F_BOLD, fitOne(g.day, c.DAY_SIZE, 11, maxW, 40), tc, cx, y + c.DAY_Y, {tracking: 40});
    addText(set, "DATE", g.date, F_BOLD, fitOne(g.date, c.DATE_SIZE, 20, maxW, -10), tc, cx, y + c.DATE_Y, {tracking: -10});
    var note = g.note ? String(g.note) : "";
    var nl = addText(set, "NOTE (optional)", note || "Add a note", F_BOLD,
        fitOne(note || "Add a note", c.NOTE_SIZE, c.NOTE_MIN, maxW, 0), tc, cx, y + c.NOTE_Y, {tracking: 0});
    if (!note) { HIDE_LATER.push(nl); }
    var f = fitOpp(String(g.opp), 10);
    if (f.lines === 2) {
        addText(set, "OPPONENT", f.text, F_BOLD, f.size, c.INK, cx, y + c.OPP_Y2, {tracking: 10, leading: c.OPP_LEAD2});
    } else {
        addText(set, "OPPONENT", f.text, F_BOLD, f.size, c.INK, cx, y + c.OPP_Y, {tracking: 10});
    }
}

// ---- main -----------------------------------------------------------
function main() {
    var c = CFG, i;
    var oldRU = app.preferences.rulerUnits, oldTU = app.preferences.typeUnits;
    var oldFG = app.foregroundColor, oldBGc = app.backgroundColor;
    app.preferences.rulerUnits = Units.PIXELS;
    app.preferences.typeUnits = TypeUnits.PIXELS;
    app.displayDialogs = DialogModes.NO;

    STAGE = "creating the document";
    doc = app.documents.add(c.W, c.H, c.RES, "Season Schedule Template", NewDocumentMode.RGB, DocumentFill.WHITE);
    try { app.activeDocument = doc; } catch (e) {}
    STAGE = "checking fonts";
    F_TITLE = pickFont(FONT_TITLE);
    F_BOLD = pickFont(FONT_BOLD);

    // ---------- all groups first (bottom to top) ----------
    STAGE = "creating groups";
    var gBG = newGroup("BACKGROUND");
    var gFR = newGroup("GREEN FRAME");
    var gGM = newGroup("GAMES (" + GAMES.length + ")");
    var gLG = newGroup("LEGEND");
    var gPL = newGroup("PLAYERS - put your cutouts in this group");
    var gTT = newGroup("TITLE");

    // ---------- BACKGROUND ----------
    STAGE = "background color";
    shapeLayer(gBG, "BACKGROUND COLOR", [poly(rect(0, 0, c.W, c.H))], c.BG, true);
    STAGE = "background grid lines";
    var gl = [], gx, gy;
    for (gx = 90; gx < c.W; gx += 90) { gl.push(poly(rect(gx, 0, 1, c.H))); }
    for (gy = 90; gy < c.H; gy += 90) { gl.push(poly(rect(0, gy, c.W, 1))); }
    shapeLayer(gBG, "BG GRID LINES (optional)", gl, c.GRIDLINE, true, function (l) { l.opacity = 18; });

    // optional pixel textures (the only non-vector layers; hide/delete freely)
    STAGE = "background shading texture";
    try {
        var shade = doc.artLayers.add();          // new layer = active layer, no select needed
        shade.name = "BG SHADING (optional texture)";
        try {
            app.foregroundColor = hexColor("FFFFFF");
            app.backgroundColor = hexColor("C4C9C6");
            shade.applyClouds();
            shade.blendMode = BlendMode.MULTIPLY;
            shade.opacity = 35;
        } catch (e1) { warn("Clouds texture skipped (empty layer left; delete it)"); }
        putInto(shade, gBG);
    } catch (e2) { warn("Shading texture layer skipped: " + e2.message); }

    STAGE = "background noise texture";
    try {
        var tex = doc.artLayers.add();
        tex.name = "BG NOISE (optional texture)";
        try {
            doc.selection.selectAll();
            doc.selection.fill(hexColor("808080"), ColorBlendMode.NORMAL, 100, false);
            deselect();
            tex.applyAddNoise(10, NoiseDistribution.GAUSSIAN, true);
            tex.blendMode = BlendMode.OVERLAY;
            tex.opacity = 30;
        } catch (e3) { warn("Noise texture skipped (empty layer left; delete it)"); }
        deselect();
        putInto(tex, gBG);
    } catch (e4) { warn("Noise texture layer skipped: " + e4.message); }

    // ---------- FRAME ----------
    var inner = rrect(c.FRAME_INSET, c.FRAME_INSET, c.W - 2 * c.FRAME_INSET, c.H - 2 * c.FRAME_INSET,
                      c.FRAME_R, c.FRAME_R, c.FRAME_R, c.FRAME_R);
    var frameSubs = [poly(rect(0, 0, c.W, c.H)), poly(inner, ShapeOperation.SHAPESUBTRACT)];
    STAGE = "green glow";
    shapeLayer(gFR, "GREEN - GLOW", frameSubs, c.GREEN, true, function (l) {
        l.opacity = c.GLOW_OPACITY;
        softenShape(l, c.GLOW_FEATHER, c.GREEN);
    });
    STAGE = "green frame border";
    shapeLayer(gFR, "GREEN - FRAME BORDER", frameSubs, c.GREEN, true);

    // ---------- GAMES (each card on its own; one failure does not stop the rest) ----------
    var slots = 0, r, n = 0;
    for (r = 0; r < c.ROW_COUNTS.length; r++) { slots += c.ROW_COUNTS[r]; }
    if (GAMES.length > slots) { warn(GAMES.length + " games but only " + slots + " card spots (add to CFG.ROW_COUNTS); extra games skipped."); }
    for (r = 0; r < c.ROW_COUNTS.length && n < GAMES.length; r++) {
        var inRow = Math.min(c.ROW_COUNTS[r], GAMES.length - n);
        var rowW = inRow * c.CARD_W + (inRow - 1) * c.GAP_X;
        var x0 = Math.round((c.W - rowW) / 2);
        var y = c.GRID_TOP + r * (c.CARD_H + c.GAP_Y);
        for (i = 0; i < inRow; i++, n++) {
            STAGE = "card " + pad2(n + 1);
            try { buildCard(gGM, n, GAMES[n], x0 + i * (c.CARD_W + c.GAP_X), y); }
            catch (eC) { warn("GAME " + pad2(n + 1) + " incomplete (" + STAGE + "): " + eC.message + (eC.line ? " line " + eC.line : "")); }
        }
    }

    // ---------- LEGEND (3 items, centered as a row) ----------
    STAGE = "legend";
    var sw = 42, sh = 15, ly = c.LEGEND_Y, sgap = 10, igap = 44;
    var items = [
        {label: "HOME", sw: "GREEN - HOME SWATCH", hex: c.GREEN, edge: false},
        {label: "AWAY", sw: "GOLD - AWAY SWATCH", hex: c.GOLD, edge: false},
        {label: "NEUTRAL", sw: "NEUTRAL SWATCH (white)", hex: c.NEUTRAL, edge: true}
    ];
    var totalW = 0, it;
    for (i = 0; i < items.length; i++) {
        items[i].tw = textW(items[i].label, c.LEGEND_SIZE, 80);
        totalW += sw + sgap + items[i].tw + (i ? igap : 0);
    }
    var lxp = Math.round((c.W - totalW) / 2);
    for (i = 0; i < items.length; i++) {
        it = items[i];
        shapeLayer(gLG, it.sw, [poly(rect(lxp, ly - sh / 2, sw, sh))], it.hex, false,
            it.edge ? function (l) { applyFx(l, null, c.NEUTRAL_EDGE, c.NEUTRAL_EDGE_PX); } : null);
        addText(gLG, it.label, it.label, F_BOLD, c.LEGEND_SIZE, c.GREEN, lxp + sw + sgap, ly + 6, {tracking: 80, left: true});
        lxp += sw + sgap + it.tw + igap;
    }

    // ---------- PLAYERS GUIDE (hidden) ----------
    STAGE = "players guide";
    var guide = shapeLayer(gPL, "PLAYERS GO HERE (guide - delete me)",
        [poly(rect(c.FRAME_INSET, c.PLAYERS_TOP, c.W - 2 * c.FRAME_INSET, c.H - c.PLAYERS_TOP - c.FRAME_INSET))], "FF00AA",
        false, function (l) { l.opacity = 18; });
    var gtxt = addText(gPL, "PLAYERS GO HERE (label - delete me)", "PLAYERS GO HERE", F_BOLD, 30, "FF00AA", c.W / 2, c.H - 60, {tracking: 200});
    HIDE_LATER.push(guide); HIDE_LATER.push(gtxt);

    // ---------- TITLE ----------
    STAGE = "subtitle";
    addText(gTT, "SUBTITLE", c.SUBTITLE, F_BOLD, c.SUB_SIZE, c.INK, c.W / 2, c.SUB_Y, {tracking: 150});
    STAGE = "title";
    addText(gTT, "GREEN - TITLE", c.TITLE, F_TITLE, c.TITLE_SIZE, c.GREEN, c.W / 2, c.TITLE_Y,
            {tracking: -20, leading: c.TITLE_LEADING,
             finish: function (l) { applyFx(l, {opacity: 40, angle: 120, distance: 4, size: 10}); }});
    STAGE = "footer";
    if (c.FOOTER) { addText(gTT, "FOOTER", c.FOOTER, F_BOLD, c.FOOTER_SIZE, c.INK, c.W / 2, c.FOOTER_Y, {tracking: 100}); }

    // ---------- tidy up ----------
    STAGE = "tidy up";
    try {
        var bgl = doc.artLayers.getByName("Background");
        bgl.isBackgroundLayer = false;
        bgl.remove();
    } catch (e) {}
    for (i = 0; i < SHOW_LATER.length; i++) { try { if (SHOW_LATER[i]) { SHOW_LATER[i].visible = true; } } catch (e) {} }
    for (i = 0; i < HIDE_LATER.length; i++) { try { if (HIDE_LATER[i]) { HIDE_LATER[i].visible = false; } } catch (e) {} }

    try { app.preferences.rulerUnits = oldRU; app.preferences.typeUnits = oldTU; } catch (e) {}
    try { app.foregroundColor = oldFG; app.backgroundColor = oldBGc; } catch (e) {}

    var msg = "Schedule template built.\n\nSave it as a PSD (File > Save As) and reuse it.";
    if (WARN.length) {
        var seen = {}, uniq = [];
        for (i = 0; i < WARN.length; i++) { if (!seen[WARN[i]]) { seen[WARN[i]] = true; uniq.push(WARN[i]); } }
        if (uniq.length > 25) { uniq = uniq.slice(0, 25); uniq.push("(more notes not shown)"); }
        msg += "\n\nNotes:\n- " + uniq.join("\n- ");
    }
    alert(msg);
}

try {
    main();
} catch (err) {
    alert("Template script stopped.\n\nFailed during: " + STAGE + " -- " + (err.message || err) +
          (err.line ? " (line " + err.line + ")" : "") +
          "\n\nPlease send a screenshot of this message.");
}
