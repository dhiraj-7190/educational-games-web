import { arc, centroid, pt, toPath, type Pt } from '../core/geom';
import { shapeOutline, type ShapeId } from './shapes';
import type { PaintLayoutId } from './types';

/**
 * Authored keyed-paint layouts in a 760 x 430 local box. Each region is a closed, non-overlapping path.
 * `fixed` regions carry their own shape symbol (K18: the region IS the shape). Other regions receive a
 * symbol from the chapter key at instantiation time.
 */
export interface LayoutRegion {
  id: string;
  d: string;
  marker: Pt;
  fixed?: ShapeId;
}
export interface PaintLayout {
  id: PaintLayoutId;
  name: string;
  w: number;
  h: number;
  regions: LayoutRegion[];
  under: string;
  over: string;
  /** symbol groups that should share a value, e.g. repeated panels */
  celebrate?: 'spin' | 'roll' | 'float' | 'bounce';
}

const INK = '#293C36';
const WOOD = '#C98F55';

const poly = (pts: Pt[]) => toPath(pts, true);
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const shapeAt = (s: ShapeId, cx: number, cy: number, size: number) =>
  poly(shapeOutline(s).map((p) => pt(cx + p.x * size, cy + p.y * size)));
const reg = (id: string, d: string, marker: Pt, fixed?: ShapeId): LayoutRegion => ({ id, d, marker, fixed });

/** Vertical band of a symmetric outline given its half-width function on [y0,y1]. */
function band(cx: number, y0: number, y1: number, half: (y: number) => number, xa: number, xb: number): Pt[] {
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps;
    const hw = half(y);
    const l = Math.max(cx - hw, xa);
    const r = Math.min(cx + hw, xb);
    if (r > l) {
      top.push(pt(l, y));
      bottom.push(pt(r, y));
    }
  }
  return [...top, ...bottom.reverse()];
}

function wedge(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): Pt[] {
  return [...arc(cx, cy, r1, r1, a0, a1, 28), ...arc(cx, cy, r0, r0, a1, a0, 28)];
}

/* ------------------------- K09 (numbers 6-10) ------------------------- */

function shell(): PaintLayout {
  const a = 22, b = 0.17, cx = 380, cy = 228;
  const R = (t: number) => a * Math.exp(b * t);
  const P = (t: number, r: number) => pt(cx + r * Math.cos(t), cy + r * Math.sin(t));
  const regions: LayoutRegion[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    inner.push(P(t, R(t)));
  }
  regions.push(reg('c', poly(inner), P(Math.PI * 1.1, 34)));
  const chambers = 6;
  for (let k = 0; k < chambers; k++) {
    const t0 = Math.PI * 2 + (k * Math.PI * 2) / chambers;
    const t1 = Math.PI * 2 + ((k + 1) * Math.PI * 2) / chambers;
    const pts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = t0 + ((t1 - t0) * i) / 16;
      pts.push(P(t, R(t)));
    }
    for (let i = 16; i >= 0; i--) {
      const t = t0 + ((t1 - t0) * i) / 16;
      pts.push(P(t, R(t - Math.PI * 2)));
    }
    const tm = (t0 + t1) / 2;
    regions.push(reg(`s${k}`, poly(pts), P(tm, (R(tm) + R(tm - Math.PI * 2)) / 2)));
  }
  return {
    id: 'shell', name: 'seashell', w: 760, h: 430, regions, celebrate: 'bounce',
    under: `<ellipse cx="380" cy="418" rx="230" ry="14" fill="${INK}" opacity=".12"/>`,
    over: '',
  };
}

function kitePanels(): PaintLayout {
  const top = pt(250, 18), left = pt(110, 170), right = pt(390, 170), bottom = pt(250, 400), c = pt(250, 170);
  const regions = [
    reg('k1', poly([top, left, c]), centroid([top, left, c])),
    reg('k2', poly([top, right, c]), centroid([top, right, c])),
    reg('k3', poly([left, bottom, c]), centroid([left, bottom, c])),
    reg('k4', poly([right, bottom, c]), centroid([right, bottom, c])),
  ];
  const bows = [pt(420, 330), pt(530, 270), pt(640, 330), pt(700, 200)];
  bows.forEach((p, i) => {
    const d = `M${p.x} ${p.y}L${p.x - 52} ${p.y - 34}L${p.x - 52} ${p.y + 34}ZM${p.x} ${p.y}L${p.x + 52} ${p.y - 34}L${p.x + 52} ${p.y + 34}Z`;
    regions.push(reg(`b${i}`, d, pt(p.x - 30, p.y)));
  });
  return {
    id: 'kitePanels', name: 'kite', w: 760, h: 430, regions, celebrate: 'float',
    under: `<path d="M250 400 C300 420 360 340 420 330 S500 260 530 270 S600 340 640 330 S690 220 700 200" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>`,
    over: `<path d="M250 18V400M110 170H390" stroke="${INK}" stroke-width="5" opacity=".7"/>`,
  };
}

function pinwheel(): PaintLayout {
  const cx = 380, cy = 205, R = 190;
  const regions: LayoutRegion[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i * 45 - 90) * Math.PI) / 180;
    const a2 = ((i * 45 - 90 + 40) * Math.PI) / 180;
    const p1 = pt(cx + R * Math.cos(a), cy + R * Math.sin(a));
    const p2 = pt(cx + R * 0.62 * Math.cos(a2), cy + R * 0.62 * Math.sin(a2));
    const c = pt(cx + 22 * Math.cos(a + 0.4), cy + 22 * Math.sin(a + 0.4));
    regions.push(reg(`p${i}`, poly([c, p1, p2]), centroid([c, p1, p1, p2])));
  }
  return {
    id: 'pinwheel', name: 'pinwheel', w: 760, h: 430, regions, celebrate: 'spin',
    under: `<path d="M380 205 L380 430" stroke="${WOOD}" stroke-width="14" stroke-linecap="round"/>`,
    over: `<circle cx="380" cy="205" r="16" fill="#F2BA53" stroke="${INK}" stroke-width="5"/>`,
  };
}

function lanternPanels(): PaintLayout {
  const regions: LayoutRegion[] = [];
  let under = '';
  let over = '';
  [140, 380, 620].forEach((cx, li) => {
    const cy = 225, rx = 100, ry = 150;
    const half = (y: number) => rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    const y0 = cy - ry * 0.88, y1 = cy + ry * 0.88;
    const cuts = [cx - rx, cx - 34, cx + 34, cx + rx];
    for (let k = 0; k < 3; k++) {
      const pts = band(cx, y0, y1, half, cuts[k], cuts[k + 1]);
      regions.push(reg(`l${li}${k}`, poly(pts), pt((Math.max(cuts[k], cx - rx * 0.8) + Math.min(cuts[k + 1], cx + rx * 0.8)) / 2, cy)));
    }
    under += `<path d="M${cx - 30} ${y0 - 14} Q${cx} ${y0 - 70} ${cx + 30} ${y0 - 14}" fill="none" stroke="${INK}" stroke-width="5"/>`;
    over += `<rect x="${cx - 52}" y="${y0 - 18}" width="104" height="20" rx="8" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
      <rect x="${cx - 52}" y="${y1 - 2}" width="104" height="20" rx="8" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>`;
  });
  return { id: 'lanternPanels', name: 'lanterns', w: 760, h: 430, regions, under, over, celebrate: 'bounce' };
}

/* ------------------------- K13 (3, 5, 7, 9) ------------------------- */

function pinPath(x: number, y: number, s = 1): string {
  const p = (dx: number, dy: number) => `${x + dx * s} ${y + dy * s}`;
  return `M${p(0, 0)}C${p(22, 0)} ${p(24, 30)} ${p(18, 52)}C${p(14, 66)} ${p(40, 110)} ${p(38, 150)}C${p(36, 190)} ${p(22, 210)} ${p(0, 210)}C${p(-22, 210)} ${p(-36, 190)} ${p(-38, 150)}C${p(-40, 110)} ${p(-14, 66)} ${p(-18, 52)}C${p(-24, 30)} ${p(-22, 0)} ${p(0, 0)}Z`;
}

function bowling(): PaintLayout {
  const regions: LayoutRegion[] = [];
  let over = '';
  const xs = [70, 165, 260, 355, 450, 545];
  xs.forEach((x, i) => {
    const y = i % 2 === 0 ? 120 : 160;
    regions.push(reg(`pin${i}`, pinPath(x, y), pt(x, y + 150)));
    over += `<path d="M${x - 17} ${y + 62}Q${x} ${y + 70} ${x + 17} ${y + 62}" fill="none" stroke="${INK}" stroke-width="3" opacity=".5"/>`;
  });
  regions.push(reg('ball', ellipse(670, 330, 72, 72), pt(670, 345)));
  over += `<circle cx="650" cy="300" r="8" fill="${INK}"/><circle cx="676" cy="292" r="8" fill="${INK}"/><circle cx="668" cy="318" r="7" fill="${INK}"/>`;
  return {
    id: 'bowling', name: 'bowling pins', w: 760, h: 430, regions, over, celebrate: 'roll',
    under: `<path d="M20 400 H740" stroke="${WOOD}" stroke-width="14" stroke-linecap="round"/>`,
  };
}

function cars(): PaintLayout {
  const regions: LayoutRegion[] = [];
  let under = '';
  const car = (x: number, y: number, i: number) => {
    const body = `M${x} ${y + 80}Q${x} ${y + 62} ${x + 20} ${y + 62}H${x + 290}Q${x + 310} ${y + 62} ${x + 310} ${y + 82}V${y + 128}H${x}Z`;
    const cab = poly([pt(x + 70, y + 62), pt(x + 104, y), pt(x + 214, y), pt(x + 252, y + 62)]);
    regions.push(reg(`body${i}`, body, pt(x + 155, y + 98)));
    regions.push(reg(`cab${i}`, cab, pt(x + 160, y + 34)));
    under += `<circle cx="${x + 70}" cy="${y + 132}" r="28" fill="${INK}"/><circle cx="${x + 70}" cy="${y + 132}" r="10" fill="#ddd"/>
      <circle cx="${x + 244}" cy="${y + 132}" r="28" fill="${INK}"/><circle cx="${x + 244}" cy="${y + 132}" r="10" fill="#ddd"/>`;
  };
  car(20, 20, 0);
  car(420, 20, 1);
  car(220, 250, 2);
  return { id: 'cars', name: 'toy cars', w: 760, h: 430, regions, under, over: '', celebrate: 'roll' };
}

function picnicMosaic(): PaintLayout {
  const regions: LayoutRegion[] = [];
  const kinds = ['plate', 'sandwich', 'napkin', 'cup', 'sandwich', 'plate', 'cup', 'napkin', 'napkin', 'cup', 'plate', 'sandwich'];
  let over = '';
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      const i = r * 4 + c;
      const cx = 95 + c * 190, cy = 72 + r * 143;
      let d = '';
      const k = kinds[i];
      if (k === 'plate') d = ellipse(cx, cy, 62, 58);
      else if (k === 'sandwich') d = poly([pt(cx - 68, cy + 50), pt(cx + 68, cy + 50), pt(cx, cy - 58)]);
      else if (k === 'napkin') d = rect(cx - 58, cy - 54, 116, 108);
      else {
        d = poly([pt(cx - 48, cy - 52), pt(cx + 48, cy - 52), pt(cx + 34, cy + 54), pt(cx - 34, cy + 54)]);
        over += `<path d="M${cx + 44} ${cy - 30} q36 6 30 34 q-6 20 -36 16" fill="none" stroke="${INK}" stroke-width="5"/>`;
      }
      regions.push(reg(`m${i}`, d, pt(cx, k === 'sandwich' ? cy + 18 : cy)));
    }
  return {
    id: 'picnicMosaic', name: 'picnic mosaic', w: 760, h: 430, regions, over, celebrate: 'bounce',
    under: `<rect x="0" y="0" width="760" height="430" rx="22" fill="#fff" opacity=".5"/>`,
  };
}

function boats(): PaintLayout {
  const regions: LayoutRegion[] = [];
  let under = '';
  const boat = (x: number, y: number, i: number) => {
    regions.push(reg(`main${i}`, poly([pt(x + 150, y), pt(x + 150, y + 150), pt(x + 268, y + 150)]), pt(x + 188, y + 112)));
    regions.push(reg(`jib${i}`, poly([pt(x + 138, y + 26), pt(x + 138, y + 150), pt(x + 50, y + 150)]), pt(x + 110, y + 118)));
    under += `<path d="M${x + 144} ${y - 8}V${y + 160}" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x + 20} ${y + 160}H${x + 300}Q${x + 280} ${y + 200} ${x + 250} ${y + 202}H${x + 70}Q${x + 40} ${y + 200} ${x + 20} ${y + 160}Z" fill="${WOOD}" stroke="${INK}" stroke-width="5"/>`;
  };
  boat(10, 10, 0);
  boat(400, 10, 1);
  boat(10, 225, 2);
  boat(400, 225, 3);
  return { id: 'boats', name: 'sailboats', w: 760, h: 430, regions, under, over: '', celebrate: 'float' };
}

/* ------------------------- K18 (basic shape key) ------------------------- */

function shapeHouse(): PaintLayout {
  const win1 = rect(150, 235, 70, 70), win2 = rect(300, 235, 70, 70), door = rect(232, 320, 56, 90);
  return {
    id: 'shapeHouse', name: 'shape house', w: 760, h: 430, celebrate: 'bounce',
    regions: [
      reg('body', `${rect(110, 200, 300, 210)}${win1}${win2}${door}`, pt(160, 360), 'rectangle'),
      reg('roof', poly([pt(90, 200), pt(430, 200), pt(260, 62)]), pt(260, 158), 'triangle'),
      reg('win1', win1, pt(185, 270), 'square'),
      reg('win2', win2, pt(335, 270), 'square'),
      reg('door', door, pt(260, 365), 'rectangle'),
      reg('sun', ellipse(660, 78, 54, 54), pt(660, 78), 'circle'),
      reg('crown', ellipse(580, 238, 92, 66), pt(580, 238), 'oval'),
      reg('trunk', rect(562, 304, 36, 106), pt(580, 360), 'rectangle'),
      reg('star', shapeAt('star', 480, 70, 46), pt(480, 74), 'star'),
    ],
    under: `<path d="M20 412H740" stroke="#73A97B" stroke-width="10" stroke-linecap="round"/>`,
    over: '',
  };
}

function shapeTrain(): PaintLayout {
  const w1 = rect(420, 250, 60, 60), w2 = rect(545, 250, 60, 60);
  return {
    id: 'shapeTrain', name: 'shape train', w: 760, h: 430, celebrate: 'roll',
    regions: [
      reg('body', rect(70, 232, 260, 92), pt(150, 280), 'rectangle'),
      reg('cab', rect(232, 130, 98, 98), pt(281, 180), 'square'),
      reg('chimney', rect(96, 150, 42, 78), pt(117, 190), 'rectangle'),
      reg('smoke1', ellipse(130, 108, 40, 24), pt(130, 108), 'oval'),
      reg('smoke2', ellipse(196, 58, 46, 28), pt(196, 58), 'oval'),
      reg('wheel1', ellipse(110, 364, 38, 38), pt(110, 364), 'circle'),
      reg('wheel2', ellipse(210, 364, 38, 38), pt(210, 364), 'circle'),
      reg('wheel3', ellipse(300, 364, 38, 38), pt(300, 364), 'circle'),
      reg('catcher', poly([pt(66, 262), pt(66, 324), pt(14, 324)]), pt(50, 308), 'triangle'),
      reg('carriage', `${rect(388, 232, 250, 92)}${w1}${w2}`, pt(512, 280), 'rectangle'),
      reg('w1', w1, pt(450, 280), 'square'),
      reg('w2', w2, pt(575, 280), 'square'),
      reg('cw1', ellipse(440, 364, 38, 38), pt(440, 364), 'circle'),
      reg('cw2', ellipse(590, 364, 38, 38), pt(590, 364), 'circle'),
      reg('star', shapeAt('star', 512, 168, 50), pt(512, 172), 'star'),
    ],
    under: `<path d="M10 404H750" stroke="${WOOD}" stroke-width="10" stroke-linecap="round"/><path d="M330 290H388" stroke="${INK}" stroke-width="8"/>`,
    over: '',
  };
}

function gardenSign(): PaintLayout {
  return {
    id: 'gardenSign', name: 'garden sign', w: 760, h: 430, celebrate: 'bounce',
    regions: [
      reg('sq1', rect(70, 70, 106, 106), pt(123, 123), 'square'),
      reg('c1', ellipse(254, 123, 56, 56), pt(254, 123), 'circle'),
      reg('t1', poly([pt(328, 178), pt(452, 178), pt(390, 70)]), pt(390, 145), 'triangle'),
      reg('sq2', rect(474, 70, 106, 106), pt(527, 123), 'square'),
      reg('o1', ellipse(648, 123, 56, 40), pt(648, 123), 'oval'),
      reg('st1', shapeAt('star', 123, 262, 62), pt(123, 266), 'star'),
      reg('r1', rect(204, 214, 210, 100), pt(309, 264), 'rectangle'),
      reg('sq3', rect(438, 210, 106, 106), pt(491, 263), 'square'),
      reg('c2', ellipse(632, 263, 56, 56), pt(632, 263), 'circle'),
    ],
    under: `<rect x="40" y="40" width="680" height="300" rx="20" fill="${WOOD}" stroke="${INK}" stroke-width="6"/>
      <rect x="120" y="340" width="26" height="90" fill="#A06A3A" stroke="${INK}" stroke-width="5"/><rect x="614" y="340" width="26" height="90" fill="#A06A3A" stroke="${INK}" stroke-width="5"/>`,
    over: '',
  };
}

function puppetTheatre(): PaintLayout {
  const opening = rect(232, 196, 296, 150);
  const b1 = rect(136, 208, 64, 64), b2 = rect(560, 208, 64, 64);
  const l1 = ellipse(168, 352, 28, 28), l2 = ellipse(592, 352, 28, 28);
  return {
    id: 'puppetTheatre', name: 'puppet theatre', w: 760, h: 430, celebrate: 'bounce',
    regions: [
      reg('star', shapeAt('star', 380, 48, 44), pt(380, 52), 'star'),
      reg('roof', poly([pt(100, 172), pt(660, 172), pt(380, 96)]), pt(380, 146), 'triangle'),
      reg('frame', `${rect(104, 172, 552, 230)}${opening}${b1}${b2}${l1}${l2}`, pt(380, 380), 'rectangle'),
      reg('stage', ellipse(380, 290, 120, 46), pt(380, 290), 'oval'),
      reg('b1', b1, pt(168, 240), 'square'),
      reg('b2', b2, pt(592, 240), 'square'),
      reg('l1', l1, pt(168, 352), 'circle'),
      reg('l2', l2, pt(592, 352), 'circle'),
    ],
    under: `<rect x="232" y="196" width="296" height="150" fill="#5a3d5c"/>`,
    over: `<path d="M232 196 q40 70 0 150 M528 196 q-40 70 0 150" fill="#D96B55" stroke="${INK}" stroke-width="4"/>`,
  };
}

/* ------------------------- K24 (extended shape key) ------------------------- */

function rainbow(): PaintLayout {
  const regions: LayoutRegion[] = [];
  const angles = [205, 245, 290, 330, 260, 300];
  for (let i = 0; i < 6; i++) {
    const r1 = 370 - i * 40, r0 = r1 - 40;
    const pts = wedge(380, 410, r0, r1, 180, 360);
    const a = (angles[i] * Math.PI) / 180;
    const rm = (r0 + r1) / 2;
    regions.push(reg(`band${i}`, poly(pts), pt(380 + rm * Math.cos(a), 410 + rm * Math.sin(a))));
  }
  return {
    id: 'rainbow', name: 'rainbow', w: 760, h: 430, regions, celebrate: 'bounce',
    under: '',
    over: `<path d="M-10 420 q40 -50 90 -20 q30 -40 80 -10 q30 20 20 30Z M600 420 q30 -40 80 -16 q40 -30 90 6 v20Z" fill="#fff" stroke="${INK}" stroke-width="4"/>`,
  };
}

function kiteTails(): PaintLayout {
  const regions: LayoutRegion[] = [];
  const top = pt(130, 20), left = pt(40, 130), right = pt(220, 130), bottom = pt(130, 270);
  regions.push(reg('kl', poly([top, left, bottom]), pt(98, 140)));
  regions.push(reg('kr', poly([top, right, bottom]), pt(162, 140)));
  const bows = [pt(220, 330), pt(330, 280), pt(440, 340), pt(540, 270), pt(640, 330), pt(700, 190)];
  bows.forEach((p, i) => {
    regions.push(reg(`b${i}`, `M${p.x} ${p.y}L${p.x - 50} ${p.y - 36}L${p.x - 50} ${p.y + 36}ZM${p.x} ${p.y}L${p.x + 50} ${p.y - 36}L${p.x + 50} ${p.y + 36}Z`, pt(p.x - 28, p.y)));
  });
  return {
    id: 'kiteTails', name: 'kite tails', w: 760, h: 430, regions, celebrate: 'float',
    under: `<path d="M130 270 C170 330 200 330 220 330 S300 270 330 280 S410 350 440 340 S520 260 540 270 S620 340 640 330 S690 210 700 190" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>`,
    over: `<path d="M130 20V270M40 130H220" stroke="${INK}" stroke-width="4" opacity=".7"/>`,
  };
}

function bannerMosaic(): PaintLayout {
  const regions: LayoutRegion[] = [];
  let under = '';
  for (let r = 0; r < 2; r++) {
    const y = 30 + r * 210;
    under += `<path d="M10 ${y} Q380 ${y + 40} 750 ${y}" fill="none" stroke="${INK}" stroke-width="5"/>`;
    for (let c = 0; c < 5; c++) {
      const x = 25 + c * 145;
      const sag = 40 * (1 - (((x + 60 - 380) / 370) ** 2));
      const yy = y + sag * 0.9;
      regions.push(reg(`f${r}${c}`, poly([pt(x, yy), pt(x + 125, yy), pt(x + 62, yy + 160)]), pt(x + 62, yy + 58)));
    }
  }
  return { id: 'bannerMosaic', name: 'festival banner', w: 760, h: 430, regions, under, over: '', celebrate: 'float' };
}

function balloon(): PaintLayout {
  const regions: LayoutRegion[] = [];
  const env = (cx: number, top: number, R: number, H: number) => (y: number) => {
    const yc = top + R;
    if (y <= yc) return R * Math.sqrt(Math.max(0, 1 - ((y - yc) / R) ** 2));
    const t = (y - yc) / (H - R);
    return R * (1 - 0.72 * t * t) * (1 - 0.1 * t);
  };
  const big = env(300, 10, 170, 330);
  const cuts = [130, 205, 265, 300, 335, 395, 470];
  for (let k = 0; k < 6; k++) {
    const pts = band(300, 12, 336, big, cuts[k], cuts[k + 1]);
    regions.push(reg(`g${k}`, poly(pts), pt((cuts[k] + cuts[k + 1]) / 2 + (k < 3 ? 6 : -6), 160)));
  }
  const small = env(630, 70, 90, 180);
  [[540, 630], [630, 720]].forEach(([a, b], k) => {
    const pts = band(630, 72, 248, small, a, b);
    regions.push(reg(`s${k}`, poly(pts), pt((a + b) / 2 + (k ? -10 : 10), 150)));
  });
  return {
    id: 'balloon', name: 'hot-air balloon', w: 760, h: 430, regions, celebrate: 'float',
    under: `<path d="M245 330 L262 380 M355 330 L338 380 M600 245 L610 280 M660 245 L650 280" stroke="${INK}" stroke-width="4"/>
      <rect x="258" y="378" width="84" height="48" rx="8" fill="${WOOD}" stroke="${INK}" stroke-width="5"/>
      <rect x="604" y="278" width="52" height="32" rx="6" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>`,
    over: '',
  };
}

const BUILDERS: Record<PaintLayoutId, () => PaintLayout> = {
  shell, kitePanels, pinwheel, lanternPanels, bowling, cars, picnicMosaic, boats,
  shapeHouse, shapeTrain, gardenSign, puppetTheatre, rainbow, kiteTails, bannerMosaic, balloon,
};
const cache = new Map<PaintLayoutId, PaintLayout>();
export function paintLayout(id: PaintLayoutId): PaintLayout {
  let l = cache.get(id);
  if (!l) {
    l = BUILDERS[id]();
    cache.set(id, l);
  }
  return l;
}
export const PAINT_LAYOUT_IDS = Object.keys(BUILDERS) as PaintLayoutId[];