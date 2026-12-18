// Builds roster_template.psd + preview.png (Justice Sports Media)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createCanvas, registerFont } = require('canvas');
require('ag-psd/initialize-canvas');
const { writePsdBuffer } = require('ag-psd');

const FONT_FILE = '/usr/share/fonts/truetype/sand-box/google/Abril Fatface/AbrilFatface-Regular.ttf';
registerFont(FONT_FILE, { family: 'Abril Fatface' });
const PS_FONT = 'AbrilFatface-Regular';
const FOOT_FONT_FILE = '/usr/share/fonts/truetype/sand-box/google/Playfair Display/PlayfairDisplay-VariableFont_wght.ttf';
registerFont(FOOT_FONT_FILE, { family: 'Playfair Display' });

const OUT = '/workspace/roster-template';
const W = 2160, H = 2700;
const GREEN = { r: 0x0F, g: 0x4D, b: 0x2E };
const GOLD = { r: 0xC9, g: 0xA2, b: 0x27 };
const FOOT = { r: 0x3A, g: 0x3A, b: 0x38 };
const hex = c => '#' + [c.r, c.g, c.b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();

// ---------- seeded RNG ----------
let seed = 20262027;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 1e9) / 1e9; };
const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 0.577; };

const mk = (w = W, h = H) => createCanvas(w, h);
function lowFreq(w, h, cells, octaves = 3) {
  // smooth value-noise in [0,1] at full size
  const c = mk(w, h), x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let o = 0; o < octaves; o++) {
    const gw = Math.ceil(cells * 2 ** o), gh = Math.ceil(gw * h / w);
    const g = mk(gw, gh), gx = g.getContext('2d'), id = gx.createImageData(gw, gh);
    for (let i = 0; i < gw * gh; i++) { const v = Math.floor(rnd() * 255); id.data.set([v, v, v, 255], i * 4); }
    gx.putImageData(id, 0, 0);
    x.globalAlpha = 1 / (o + 1.6); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(g, 0, 0, w, h);
  }
  x.globalAlpha = 1;
  return x.getImageData(0, 0, w, h).data;
}

// ---------- background layers ----------
const BORDER = Math.round(W * 0.03); // 65px cream frame
function paperFill() {
  const c = mk(), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data;
  const mot = lowFreq(W, H, 10, 4);
  for (let i = 0; i < W * H; i++) {
    const m = (mot[i * 4] - 128) / 128; // mottling -1..1
    const n = 0;                         // fine grain now comes from the tiled Print grain layer
    d[i * 4] = 211 + m * 6 + n; d[i * 4 + 1] = 212 + m * 6 + n; d[i * 4 + 2] = 207 + m * 6.5 + n; d[i * 4 + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
function gridLines() {
  const c = mk(), x = c.getContext('2d');
  const step = W / 45; // 48px squares
  // Same 2px light-on-grey grid as v1; a touch more opacity so fine paper grain doesn't wash it out
  x.strokeStyle = 'rgba(238,239,235,0.70)'; x.lineWidth = 2;
  for (let gx = BORDER; gx <= W - BORDER; gx += step) { x.beginPath(); x.moveTo(Math.round(gx) + 0.5, BORDER); x.lineTo(Math.round(gx) + 0.5, H - BORDER); x.stroke(); }
  for (let gy = BORDER; gy <= H - BORDER; gy += step) { x.beginPath(); x.moveTo(BORDER, Math.round(gy) + 0.5); x.lineTo(W - BORDER, Math.round(gy) + 0.5); x.stroke(); }
  const id = x.getImageData(0, 0, W, H), d = id.data, lf = lowFreq(W, H, 30, 2);
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3]) d[i * 4 + 3] *= Math.min(1, Math.max(0.40, (lf[i * 4] - 60) / 120));
  x.putImageData(id, 0, 0); return c;
}
function clamp8(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

// Smooth value-noise, returns Float32Array in 0..1
function valueNoiseF(w, h, gw, gh) {
  const grid = new Float32Array((gw + 1) * (gh + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = y * gh / h, gy = Math.min(gh - 1e-9, fy), y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < w; x++) {
      const fx = x * gw / w, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const i00 = y0 * (gw + 1) + x0, i10 = i00 + 1, i01 = i00 + (gw + 1), i11 = i01 + 1;
      out[y * w + x] = grid[i00] * (1 - sx) * (1 - sy) + grid[i10] * sx * (1 - sy) + grid[i01] * (1 - sx) * sy + grid[i11] * sx * sy;
    }
  }
  return out;
}
function fbm(w, h, baseCells, octaves, persistence = 0.55) {
  const out = new Float32Array(w * h);
  let amp = 1, sum = 0, cells = baseCells;
  for (let o = 0; o < octaves; o++) {
    const n = valueNoiseF(w, h, cells, Math.max(2, Math.round(cells * h / w)));
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp; amp *= persistence; cells *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
// Soft Light layer: uneven ink wash (faded / pooled toner) plus tiled speckle dropout for rough type edges.
function inkWashLayer() {
  const w = W / 2, h = H / 2;
  const mot = fbm(w, h, 16, 4, 0.52);
  const small = mk(w, h), sx = small.getContext('2d'), sid = sx.createImageData(w, h), sd = sid.data;
  for (let i = 0; i < w * h; i++) {
    const v = clamp8(Math.round(128 + (mot[i] - 0.5) * 56));
    const o = i * 4; sd[o] = sd[o + 1] = sd[o + 2] = v; sd[o + 3] = 255;
  }
  sx.putImageData(sid, 0, 0);
  const c = mk(), x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(small, 0, 0, W, H);
  // high-freq flecks live on the tiled GRAIN layer so this wash stays low-frequency and compresses
  return c;
}

function grainOverlay() { // coarse film / print grain for the whole poster (top layer)
  const c = mk(), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data;
  // 270px tile (divides 2160 and 2700 exactly) repeated -> invisible at grain scale, compresses well
  // 2px clusters = coarse print grain that still reads at the 1080 preview size
  const T = 270, SCALE = 2, tw = T / SCALE;
  const small = new Uint8Array(tw * tw);
  for (let i = 0; i < tw * tw; i++) small[i] = clamp8(Math.round(128 + gauss() * 46));
  const tile = new Uint8Array(T * T);
  for (let y = 0; y < T; y++) for (let xx = 0; xx < T; xx++) tile[y * T + xx] = small[((y / SCALE) | 0) * tw + ((xx / SCALE) | 0)];
  // 1px salt-and-pepper + a few 2-3px flecks so type edges break up like a photocopy
  for (let k = 0; k < T * T * 0.015; k++) tile[(rnd() * T * T) | 0] = rnd() < 0.5 ? 32 : 223;
  for (let k = 0; k < 220; k++) {
    const fx = (rnd() * T) | 0, fy = (rnd() * T) | 0, r = 1 + (rnd() * 2) | 0, val = rnd() < 0.5 ? 48 : 210;
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
      if (xx * xx + yy * yy > r * r) continue;
      tile[((fy + yy + T) % T) * T + ((fx + xx + T) % T)] = val;
    }
  }
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4, v = tile[(y % T) * T + (xx % T)];
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
function grainPaper() { // finer, milder grain so the graph grid stays visible on the paper
  const c = mk(), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data;
  const T = 270, tile = new Uint8Array(T * T);
  for (let i = 0; i < T * T; i++) tile[i] = clamp8(Math.round(128 + gauss() * 24));
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4, v = tile[(y % T) * T + (xx % T)];
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
function alphaAsWhite(src) {
  const t = mk(), x = t.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  return t;
}
function buildContentMask(canvases) {
  // White = full heavy grain (photos, type, logos). Black = paper, so the grid isn't drowned out.
  const c = mk(), x = c.getContext('2d');
  x.fillStyle = '#000000'; x.fillRect(0, 0, W, H);
  for (const src of canvases) x.drawImage(alphaAsWhite(src), 0, 0);
  const out = mk(), ox = out.getContext('2d');
  ox.filter = 'blur(10px)';
  ox.drawImage(c, 0, 0);
  ox.filter = 'none';
  return out;
}
function applyLayerMask(canvas, maskCanvas, blendMode) {
  // For overlay / soft light, a mask is equivalent to lerping the layer toward a neutral 128.
  const t = mk(), x = t.getContext('2d');
  x.drawImage(canvas, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data;
  const md = maskCanvas.getContext('2d').getImageData(0, 0, W, H).data;
  const neutral = (blendMode === 'overlay' || blendMode === 'soft light') ? 128 : 0;
  for (let i = 0; i < d.length; i += 4) {
    const m = md[i] / 255;
    d[i] = Math.round(neutral + (d[i] - neutral) * m);
    d[i + 1] = Math.round(neutral + (d[i + 1] - neutral) * m);
    d[i + 2] = Math.round(neutral + (d[i + 2] - neutral) * m);
  }
  x.putImageData(id, 0, 0); return t;
}
function vignette() { // multiply layer: white center -> soft grey edges
  const c = mk(), x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95);
  g.addColorStop(0, 'rgb(255,255,255)'); g.addColorStop(1, 'rgb(222,220,216)');
  x.fillStyle = g; x.fillRect(0, 0, W, H); return c;
}
function border() {
  const c = mk(), x = c.getContext('2d');
  x.fillStyle = '#F3F0E7';
  x.fillRect(0, 0, W, BORDER); x.fillRect(0, H - BORDER, W, BORDER); x.fillRect(0, 0, BORDER, H); x.fillRect(W - BORDER, 0, BORDER, H);
  // slightly ragged inner edge + faint paper noise
  const id = x.getImageData(0, 0, W, H), d = id.data;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4; if (!d[i + 3]) continue;
    // (grain supplied by Print grain layer)
  }
  x.putImageData(id, 0, 0); return c;
}

// ---------- logos ----------
const LOGO_Y = 150, LOGO_R = 46;
const LOGO_X1 = W - BORDER - 260, LOGO_DIV = W - BORDER - 190, LOGO_X2 = W - BORDER - 110;
function logoBadge() {
  const c = mk(), x = c.getContext('2d');
  x.fillStyle = '#1B1B1B'; x.beginPath(); x.arc(LOGO_X1, LOGO_Y, LOGO_R, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#D2D3CE'; x.lineWidth = 3; x.beginPath(); x.arc(LOGO_X1, LOGO_Y, LOGO_R - 8, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#D2D3CE'; x.font = '22px "Playfair Display"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LOGO', LOGO_X1, LOGO_Y + 1);
  return c;
}
function logoDivider() { const c = mk(), x = c.getContext('2d'); x.fillStyle = '#2A2A2A'; x.fillRect(LOGO_DIV - 1, LOGO_Y - 40, 2, 80); return c; }
function logoSwoosh() {
  const c = mk(), x = c.getContext('2d');
  const cx = LOGO_X2, cy = LOGO_Y;
  x.fillStyle = '#1B1B1B'; x.beginPath();
  x.moveTo(cx - 60, cy - 6);
  x.bezierCurveTo(cx - 78, cy + 22, cx - 62, cy + 40, cx - 30, cy + 28);
  x.lineTo(cx + 66, cy - 22);
  x.lineTo(cx - 28, cy + 12);
  x.bezierCurveTo(cx - 52, cy + 20, cx - 66, cy + 12, cx - 60, cy - 6);
  x.fill();
  x.fillStyle = '#1B1B1B'; x.font = '18px "Playfair Display"'; x.textAlign = 'center'; x.fillText('LOGO', cx + 4, cy - 22);
  return c;
}

// ---------- player cells ----------
const players = [
  ['Matthew', '1'], ['Ali', '2'], ['Cayden', '3'],
  ['Colin', '4'], ['Roland', '5'], ['Preston', '10'],
  ['Trey', '11'], ['Remy', '12'], ['Owen', '13'],
  ['Connor', '14'], ['Will', '15'], ['Joel', '20'],
  ['Greyson', '21'], ['Chandler', '22'], ['Landon', '23'],
];
const COLS = [0.22, 0.50, 0.78].map(f => Math.round(W * f));
const GRID_TOP = H * 0.07, GRID_BOT = H * 0.92, ROW_H = (GRID_BOT - GRID_TOP) / 5;
const CIRCLE_R = Math.round(W * 0.18 / 2); // 194
const CAP = 700 / 1000;                      // Abril cap-height / em
const NAME_SIZE = Math.round((H * 0.054) / CAP);      // ~208 px -> cap ~146
const NUM_SIZE = Math.round(NAME_SIZE * 1.3);          // ~300 px
const HSCALE = 0.62;                                    // condensed look
const NAME_TRACK = -55, NUM_TRACK = -40;                // 1/1000 em
const NUM_OPACITY = 0.62;

// draw text the way Photoshop will: horizontal scale + tracking, kerning from font
function textWidth(ctx, s, size, track, hs) {
  ctx.font = `${size}px "Abril Fatface"`;
  return (ctx.measureText(s).width + track / 1000 * size * (s.length - 1)) * hs;
}
function drawText(s, { x, y, size, track, hs, color, align }) {
  const c = mk(), ctx = c.getContext('2d');
  ctx.font = `${size}px "Abril Fatface"`;
  const w = textWidth(ctx, s, size, track, hs);
  let left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = `rgb(${color.r},${color.g},${color.b})`;
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < s.length; i++) {
    const pre = ctx.measureText(s.slice(0, i)).width; // includes kerning of preceding pairs
    const px = left + (pre + track / 1000 * size * i) * hs;
    ctx.save(); ctx.translate(px, y); ctx.scale(hs, 1); ctx.fillText(s[i], 0, 0); ctx.restore();
  }
  return { canvas: c, width: w, left };
}

function circleLayer(cx, cy) {
  const pad = 20, s = CIRCLE_R * 2 + pad * 2;
  const c = mk(), x = c.getContext('2d');
  const tmp = mk(s, s), tx = tmp.getContext('2d'), id = tx.createImageData(s, s), d = id.data;
  const lf = lowFreq(s, s, 6, 3);
  for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) {
    const dx = xx - s / 2, dy = yy - s / 2, r = Math.sqrt(dx * dx + dy * dy);
    const edge = Math.max(0, Math.min(1, (CIRCLE_R - r) / 7 + 0.5)); // soft edge ~7px
    if (edge <= 0) continue;
    const i = (yy * s + xx) * 4, m = (lf[i] - 128) / 128;
    const v = Math.round(232 + m * 16);
    d[i] = v; d[i + 1] = v; d[i + 2] = v - 2;
    d[i + 3] = 255 * edge * (0.84 + m * 0.14);
  }
  tx.putImageData(id, 0, 0);
  x.drawImage(tmp, cx - s / 2, cy - s / 2);
  return c;
}

// placeholder head+neck cutout (embedded layered PSD = smart-object contents)
const PH_W = 600, PH_H = 800;
function placeholderPng(label) {
  const c = mk(PH_W, PH_H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, PH_W, PH_H);
  g.addColorStop(0, '#A5A6A2'); g.addColorStop(1, '#7E7F7B');
  x.fillStyle = g;
  // neck + trapezius hint
  x.beginPath(); x.moveTo(215, 500); x.lineTo(385, 500); x.lineTo(400, 690); x.quadraticCurveTo(470, 740, 560, 800); x.lineTo(40, 800); x.quadraticCurveTo(130, 740, 200, 690); x.closePath(); x.fill();
  // head
  x.beginPath(); x.ellipse(300, 320, 185, 240, 0, 0, Math.PI * 2); x.fill();
  // ears
  x.beginPath(); x.ellipse(112, 360, 34, 62, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(488, 360, 34, 62, 0, 0, Math.PI * 2); x.fill();
  // jaw shading
  x.fillStyle = 'rgba(0,0,0,0.08)'; x.beginPath(); x.ellipse(300, 560, 150, 40, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#F2F2EF'; x.textAlign = 'center';
  x.font = '64px "Playfair Display"'; x.fillText('PHOTO', 300, 320);
  x.font = '34px "Playfair Display"'; x.fillText(label, 300, 375);
  x.font = '26px "Playfair Display"'; x.fillText('double-click to replace', 300, 420);
  return c;
}
function placeholderPsd(ph) {
  const inner = {
    width: PH_W, height: PH_H, canvas: ph,
    imageResources: {
      resolutionInfo: {
        horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
        verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches',
      },
    },
    children: [
      { name: 'PLACEHOLDER - delete me', canvas: ph },
    ],
  };
  return writePsdBuffer(inner, { generateThumbnail: false, trimImageData: true, noBackground: true });
}
// photo box on poster (head pokes over top of circle)
const PHOTO_W = 255, PHOTO_H = Math.round(PHOTO_W * PH_H / PH_W); // 255 x 340

function halftoneLayer(bx, by, bw, bh) { // newsprint dots, multiply, clipped to photo
  const c = mk(), x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = 'rgba(40,40,40,1)';
  const step = 8;
  for (let yy = by; yy < by + bh; yy += step) for (let xx = bx + ((yy / step) % 2 ? step / 2 : 0); xx < bx + bw; xx += step) {
    const r = 0.9 + rnd() * 1.8; x.beginPath(); x.arc(xx, yy, r, 0, Math.PI * 2); x.fill();
  }
  return c;
}
function desatLayer(bx, by, bw, bh) { const c = mk(), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(bx, by, bw, bh); return c; }

const uuid = () => crypto.randomUUID();
const linkedFiles = [];
const layersForComposite = []; // flat bottom->top list {canvas, opacity, blend, clipTo}

function textLayer(name, s, opts, layerOpacity = 1) {
  const r = drawText(s, opts);
  return {
    name, opacity: layerOpacity, canvas: r.canvas,
    text: {
      text: s,
      transform: [1, 0, 0, 1, opts.x, opts.y],
      antiAlias: 'smooth',
      style: {
        font: { name: PS_FONT }, fontSize: opts.size, fillColor: opts.color,
        tracking: opts.track, horizontalScale: opts.hs, verticalScale: 1, autoKerning: true, autoLeading: true,
      },
      paragraphStyle: { justification: opts.align || 'left' },
    },
  };
}

const playerGroups = [];
players.forEach(([name, num], idx) => {
  const row = Math.floor(idx / 3), col = idx % 3;
  const colX = COLS[col], rowTop = GRID_TOP + ROW_H * row;
  const cx = colX + 22, cy = Math.round(rowTop + 205);
  const photoCx = colX - 8, photoTop = Math.round(cy - CIRCLE_R - 34);
  const px = Math.round(photoCx - PHOTO_W / 2), py = photoTop;

  const circle = { name: 'Circle', canvas: circleLayer(cx, cy), opacity: 1 };

  // fit: keep size; nudge center / number overlap / tracking only if the cell would exceed its lane
  const ctx1 = mk(1, 1).getContext('2d');
  const LANE_L = colX - 282, LANE_R = colX + 282;
  const numW = textWidth(ctx1, num, NUM_SIZE, NUM_TRACK, HSCALE);
  let fit = null;
  outer: for (const ov of [num.length > 1 ? 0.55 : 0.45, 0.62, 0.7]) for (const track of [NAME_TRACK, -65, -75, -85]) for (const shift of [0, -15, -30, -45, -60, 15, 30]) {
    const nw = textWidth(ctx1, name, NAME_SIZE, track, HSCALE), nc = colX - 14 + shift;
    const nl = nc - nw / 2, nr = nc + nw / 2;
    const nx = Math.max(colX + 45, nr - numW * ov);
    if (nl >= LANE_L && nx + numW <= LANE_R) { fit = { track, ov, shift, nw, nc, nx }; break outer; }
  }
  if (!fit) throw new Error('no fit for ' + name);
  if (fit.track !== NAME_TRACK || fit.shift || fit.ov > 0.56) console.log('adjusted', name, JSON.stringify({ track: fit.track, shift: fit.shift, overlap: fit.ov }));
  const nameW = fit.nw, nameCenter = fit.nc, NAME_TRACK_P = fit.track;
  const nameBase = Math.round(cy + CIRCLE_R + 18);
  const nameRight = nameCenter + nameW / 2;
  // number: right of head, from mid-circle down, trailing to the right of the name
  const numX = Math.round(fit.nx);
  const numBase = Math.round(cy + CIRCLE_R + 30);
  const numberL = textLayer('NUMBER', num, { x: numX, y: numBase, size: NUM_SIZE, track: NUM_TRACK, hs: HSCALE, color: GOLD, align: 'left' }, NUM_OPACITY);
  const nameL = textLayer('NAME', name, { x: Math.round(nameCenter), y: nameBase, size: NAME_SIZE, track: NAME_TRACK_P, hs: HSCALE, color: GREEN, align: 'center' });

  const id = uuid();
  const ph = placeholderPng(`${num.padStart(2, '0')} ${name}`);
  const soName = `PHOTO_${name}.psd`;
  linkedFiles.push({ id, name: soName, type: '8BPS', creator: '8BIM', data: placeholderPsd(ph) });
  const photoCanvas = mk(); photoCanvas.getContext('2d').drawImage(ph, px, py, PHOTO_W, PHOTO_H);
  const photo = {
    name: 'PHOTO - replace contents', canvas: photoCanvas,
    placedLayer: { id, placed: uuid(), type: 'raster', width: PH_W, height: PH_H,
      transform: [px, py, px + PHOTO_W, py, px + PHOTO_W, py + PHOTO_H, px, py + PHOTO_H] },
  };
  const bx = px - 40, by = py - 20, bw = PHOTO_W + 80, bh = PHOTO_H + 40;
  const desat = { name: 'Desaturate (clipped)', clipping: true, adjustment: { type: 'hue/saturation', master: { hue: 0, saturation: -30, lightness: 0 } } };
  const halftone = { name: 'Halftone texture (clipped)', canvas: halftoneLayer(bx, by, bw, bh), blendMode: 'multiply', opacity: 0.34, clipping: true };

  const children = [circle, numberL, photo, desat, halftone, nameL]; // bottom -> top
  playerGroups.push({ name: `${num.padStart(2, '0')} ${name}`, opened: false, children });
});

const bgGroup = { name: 'Background', opened: false, children: [
  { name: 'Paper - fill + mottling', canvas: paperFill() },
  { name: 'Paper - graph grid', canvas: gridLines(), opacity: 1 },
  { name: 'Paper - vignette', canvas: vignette(), blendMode: 'multiply', opacity: 1 },
  { name: 'Paper - border (cream stock)', canvas: border() },
]};
const logoGroup = { name: 'Logos (placeholders)', opened: false, children: [
  { name: 'LOGO - team badge (replace)', canvas: logoBadge() },
  { name: 'Divider', canvas: logoDivider() },
  { name: 'LOGO - swoosh (replace)', canvas: logoSwoosh() },
]};
const footY = Math.round(H - BORDER - 52);
const footC = mk(), fx = footC.getContext('2d');
fx.font = '40px "Playfair Display"'; fx.fillStyle = hex(FOOT); fx.textAlign = 'center'; fx.fillText('2026-27 Dublin Jerome Basketball', W / 2, footY);
const footer = { name: 'FOOTER', canvas: footC, text: {
  text: '2026-27 Dublin Jerome Basketball', transform: [1, 0, 0, 1, W / 2, footY], antiAlias: 'smooth',
  style: { font: { name: 'PlayfairDisplay-Regular' }, fontSize: 40, fillColor: FOOT, tracking: 0, autoKerning: true },
  paragraphStyle: { justification: 'center' } } };
const maskSources = [];
for (const g of playerGroups) for (const ch of g.children) {
  if (ch.canvas && (ch.name === 'Circle' || ch.name === 'NAME' || ch.name === 'NUMBER' || ch.name.startsWith('PHOTO'))) maskSources.push(ch.canvas);
}
for (const ch of logoGroup.children) if (ch.canvas) maskSources.push(ch.canvas);
if (footer.canvas) maskSources.push(footer.canvas);
const grainMask = buildContentMask(maskSources);

const grungeGroup = { name: 'GRUNGE (adjust opacity)', opened: true, children: [
  { name: 'GRUNGE ink wash', canvas: inkWashLayer(), blendMode: 'soft light', opacity: 0.36 },
  { name: 'GRAIN paper (fine)', canvas: grainPaper(), blendMode: 'overlay', opacity: 0.34 },
  { name: 'GRAIN', canvas: grainOverlay(), blendMode: 'overlay', opacity: 0.52, mask: { canvas: grainMask, defaultColor: 0 } },
]};

const playersGroup = { name: 'Players', opened: true, children: playerGroups.slice().reverse() }; // row 1 on top of stack
const docChildren = [bgGroup, playersGroup, logoGroup, footer, grungeGroup]; // bottom -> top

// ---------- composite (simple PS-like compositor) ----------
const blendMap = { normal: 'source-over', multiply: 'multiply', overlay: 'overlay', 'soft light': 'soft-light', saturation: 'saturation' };
function compositeList(list, target) {
  const tx = target.getContext('2d');
  for (let i = 0; i < list.length; i++) {
    const L = list[i];
    if (L.children) { compositeList(L.children, target); continue; }
    if (!L.canvas) continue;
    // collect clipped layers above
    const clips = []; let j = i + 1;
    while (j < list.length && list[j].clipping) clips.push(list[j++]);
    let src = L.canvas;
    if (clips.length) {
      const tmp = mk(), x = tmp.getContext('2d');
      x.drawImage(L.canvas, 0, 0);
      for (const C of clips) {
        // apply clipped layer inside base alpha
        if (C.adjustment) { // desaturate pixels by |saturation|%
          const id = x.getImageData(0, 0, W, H), d = id.data, k = -C.adjustment.master.saturation / 100;
          for (let q = 0; q < d.length; q += 4) { if (!d[q + 3]) continue; const l = (Math.max(d[q], d[q+1], d[q+2]) + Math.min(d[q], d[q+1], d[q+2])) / 2;
            d[q] += (l - d[q]) * k; d[q+1] += (l - d[q+1]) * k; d[q+2] += (l - d[q+2]) * k; }
          x.putImageData(id, 0, 0); continue;
        }
        const t2 = mk(), x2 = t2.getContext('2d');
        x2.drawImage(tmp, 0, 0);
        x2.globalAlpha = C.opacity ?? 1; x2.globalCompositeOperation = blendMap[C.blendMode || 'normal'];
        x2.drawImage(C.canvas, 0, 0);
        x2.globalAlpha = 1; x2.globalCompositeOperation = 'destination-in'; x2.drawImage(L.canvas, 0, 0);
        x.clearRect(0, 0, W, H); x.drawImage(t2, 0, 0);
      }
      src = tmp; i = j - 1;
    }
    if (L.mask && L.mask.canvas) src = applyLayerMask(src, L.mask.canvas, L.blendMode);
    tx.globalAlpha = L.opacity ?? 1; tx.globalCompositeOperation = blendMap[L.blendMode || 'normal'];
    tx.drawImage(src, 0, 0);
    tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
  }
}
const comp = mk(); comp.getContext('2d').fillStyle = '#fff'; comp.getContext('2d').fillRect(0, 0, W, H);
compositeList(docChildren, comp);
{ const pv = mk(W / 2, H / 2), px2 = pv.getContext('2d'); px2.imageSmoothingQuality = 'high'; px2.drawImage(comp, 0, 0, W / 2, H / 2);
  fs.writeFileSync(path.join(OUT, 'preview.png'), pv.toBuffer('image/png', { compressionLevel: 9 })); } // half-res preview; full-res composite is inside the PSD

// Knock the lowest bit off the flattened composite only (layers stay full quality).
// Invisible, but the merged image then zip-compresses instead of looking like raw film grain.
{ const cx = comp.getContext('2d'), id = cx.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) { d[i] &= 0xFE; d[i + 1] &= 0xFE; d[i + 2] &= 0xFE; }
  cx.putImageData(id, 0, 0); }

const psd = {
  width: W, height: H, canvas: comp, linkedFiles,
  imageResources: { resolutionInfo: { horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches', verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } },
  children: docChildren,
};
const buf = writePsdBuffer(psd, { generateThumbnail: true, trimImageData: true });
fs.writeFileSync(path.join(OUT, 'roster_template.psd'), buf);
console.log('wrote', buf.length, 'bytes; name size', NAME_SIZE, 'num size', NUM_SIZE, 'GREEN', hex(GREEN), 'GOLD', hex(GOLD));
