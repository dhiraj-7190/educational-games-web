import { BASIC_SHAPES, EXTENDED_SHAPES, type ShapeId } from './shapes';
import type { ChapterConfig, HolderKind, StepTemplate, Token, VariantConfig, ZoneId } from './types';

const N15 = [1, 2, 3, 4, 5];
const N610 = [6, 7, 8, 9, 10];
const BASIC: ShapeId[] = [...BASIC_SHAPES];
const EXT: ShapeId[] = [...EXTENDED_SHAPES];

const v = (id: string, title: string, scene: string, steps: StepTemplate[], targets?: Token[]): VariantConfig => ({ id, title, scene, steps, targets });

const idPaint = (holder: HolderKind): StepTemplate[] => [
  { module: 'identify', holder },
  { module: 'paint', mode: 'free', subject: 'target', holder },
];
const countPaintTrace = (object: any, mode: 'tap' | 'move', layout: any, container?: any): StepTemplate[] => [
  { module: 'count', object, mode, layout, container },
  { module: 'paint', mode: 'free', subject: 'target', holder: 'sign' },
  { module: 'trace', subject: 'target', mode: 'trace' },
];
const matchPaint = (input: 'line' | 'drag' | 'taptap', object: any): StepTemplate[] => [
  { module: 'match', kind: 'quantity', input, object },
  { module: 'paint', mode: 'free', subject: 'matched' },
];
const connectPaint = (path: any): StepTemplate[] => [
  { module: 'connect', path },
  { module: 'paint', mode: 'free', subject: 'reveal' },
];
const focus = (scene: any, inputs: any[], item: string): StepTemplate[] => [
  { module: 'identify', holder: 'board', fixed: true },
  { module: 'paint', mode: 'free', subject: 'target', holder: 'board' },
  { module: 'create', scene, inputs, item },
  { module: 'trace', subject: 'target', mode: 'trace' },
  { module: 'trace', subject: 'target', mode: 'write' },
];

function ch(
  n: number,
  zone: ZoneId,
  title: string,
  source: string,
  skill: string,
  allowed: Token[],
  variants: VariantConfig[],
  reward: [string, string],
  extra: Partial<ChapterConfig> = {},
): ChapterConfig {
  const id = `K${String(n).padStart(2, '0')}` as const;
  return {
    id,
    sourcePage: n,
    zone,
    title,
    source,
    status: 'verified_source',
    skill,
    allowedTargets: allowed,
    coverageTargets: allowed,
    variants,
    reward: { id: reward[0], label: reward[1] },
    ...extra,
  };
}

export const KEYS = {
  K09: { 6: 'green', 7: 'yellow', 8: 'blue', 9: 'pink', 10: 'purple' },
  K13: { 9: 'green', 7: 'blue', 5: 'red', 3: 'yellow' },
  K18: { rectangle: 'brown', triangle: 'orange', square: 'blue', circle: 'red', oval: 'green', star: 'purple' },
  K24: { heart: 'red', diamond: 'orange', pentagon: 'yellow', parallelogram: 'green', octagon: 'blue', hexagon: 'purple' },
} as const;

export const CHAPTERS: ChapterConfig[] = [
  /* ---------------- Number Garden ---------------- */
  ch(1, 'garden', 'Number paint garden', 'Name and colour numerals 1-5.', 'numeral-id', N15, [
    v('K01-A', 'Paint the numbered garden signs', 'garden-signs', idPaint('sign')),
    v('K01-B', "Choose the wooden numeral for Pip's flowerpot", 'flowerpot', idPaint('pot')),
    v('K01-C', 'Tap the matching numbered balloon', 'balloons', idPaint('balloon')),
    v('K01-D', 'Find the number on a toy train carriage', 'train', idPaint('carriage')),
  ], ['garden-sign', 'Painted garden sign']),

  ch(2, 'garden', 'Apple basket', 'Count fruit, colour the correct number (1-5), trace numerals 1-5.', 'count', N15, [
    v('K02-A', 'Tap each apple to count, paint and trace', 'apples', countPaintTrace('apple', 'tap', 'table')),
    v('K02-B', 'Move fruit into a basket, paint and trace', 'basket', countPaintTrace('pear', 'move', 'scatter', 'basket')),
    v('K02-C', 'Count ducks on stepping stones', 'ducks', countPaintTrace('duck', 'tap', 'stones')),
    v('K02-D', 'Count toy blocks on a shelf', 'blocks', countPaintTrace('block', 'tap', 'shelf')),
  ], ['apple-tree', 'Apple tree']),

  ch(3, 'garden', 'Deliver the numbers', 'Match numerals 3, 5, 4 to picture groups; colour numerals.', 'match-quantity', [3, 4, 5], [
    v('K03-A', 'Connect wooden numbers to flower baskets', 'flower-baskets', matchPaint('line', 'flower')),
    v('K03-B', 'Drag address tiles onto parcel wagons', 'wagons', matchPaint('drag', 'parcel')),
    v('K03-C', 'Select a numeral, then tap the shells', 'shells', matchPaint('taptap', 'shell')),
    v('K03-D', 'Match numeral tags to animal groups', 'delivery-yard', matchPaint('drag', 'chick')),
  ], ['wagon', 'Delivery wagon'], { setTargets: [3, 4, 5] }),

  ch(4, 'garden', 'Light the path', 'Connect dots 1-5 in order and colour the picture.', 'sequence-5', N15, [
    v('K04-A', 'Finish a lantern outline and paint it', 'lantern', connectPaint('lantern')),
    v('K04-B', 'Finish a kite outline and colour it', 'kite', connectPaint('kite')),
    v('K04-C', 'Complete a sailboat outline', 'sailboat', connectPaint('sailboat')),
    v('K04-D', 'Join the edge of a flowerpot', 'flowerpot', connectPaint('flowerpot')),
  ], ['garden-lantern', 'Garden lantern'], { setTargets: N15 }),

  ch(5, 'garden', 'Circle garden', 'Draw 5, 4, 3 and 2 circles.', 'draw-circles', [2, 3, 4, 5], [
    v('K05-A', 'Draw circular flower centres', 'flowers', [{ module: 'create', scene: 'flowers', shape: 'circle', inputs: ['draw', 'stamp'] }]),
    v('K05-B', 'Draw circle bubbles in the pond', 'pond', [{ module: 'create', scene: 'pond', shape: 'circle', inputs: ['draw', 'stamp'] }]),
    v('K05-C', 'Stamp circular wheels onto a toy board', 'toyboard', [{ module: 'create', scene: 'toyboard', shape: 'circle', inputs: ['stamp', 'draw'] }]),
    v('K05-D', "Draw circle badges for Pip's satchel", 'satchel', [{ module: 'create', scene: 'satchel', shape: 'circle', inputs: ['draw', 'stamp'] }]),
  ], ['circle-flowers', 'Circle flowers']),

  /* ---------------- Lantern Lane ---------------- */
  ch(6, 'lane', 'High-number lanterns', 'Name and colour 6-10.', 'numeral-id', N610, [
    v('K06-A', 'Find the lantern number and paint it', 'lanterns', idPaint('lantern')),
    v('K06-B', 'Choose a numbered door plaque', 'doors', idPaint('plaque')),
    v('K06-C', "Pick a numeral ticket for Pip's trolley", 'tickets', idPaint('ticket')),
    v('K06-D', 'Tap the number on festival flags', 'flags', idPaint('flag')),
  ], ['lantern-string', 'Number lanterns']),

  ch(7, 'lane', 'Leaf collector', 'Count leaves, colour correct numeral 6-10, trace 6-10.', 'count', N610, [
    v('K07-A', 'Count leaves on a table', 'leaves', countPaintTrace('leaf', 'tap', 'table')),
    v('K07-B', 'Move acorns to a tray', 'acorns', countPaintTrace('acorn', 'move', 'scatter', 'tray')),
    v('K07-C', 'Count birds on a fence', 'birds', countPaintTrace('bird', 'tap', 'fence')),
    v('K07-D', 'Count stones in two rows', 'stones', countPaintTrace('stone', 'tap', 'tworow')),
  ], ['leaf-garland', 'Leaf garland']),

  ch(8, 'lane', 'Picture path', 'Connect dots 1-10 to complete a picture and colour it.', 'sequence-10', N610, [
    v('K08-A', 'Complete a heart decoration', 'heart', connectPaint('heart')),
    v('K08-B', "Follow ten dots around a fish", 'fish', connectPaint('fish')),
    v('K08-C', 'Join ten dots on a butterfly', 'butterfly', connectPaint('butterfly')),
    v('K08-D', 'Finish a moon lantern', 'moon', connectPaint('moon')),
  ], ['heart-decoration', 'Heart decoration'], { setTargets: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }),

  ch(9, 'lane', 'Shell paint shop', 'Colour by number: 6 green, 7 yellow, 8 blue, 9 pink, 10 purple.', 'key-numbers', N610, [
    v('K09-A', 'Paint a spiral seashell', 'shell', [{ module: 'paint', mode: 'keyed', layout: 'shell' }]),
    v('K09-B', 'Paint numbered kite panels', 'kite', [{ module: 'paint', mode: 'keyed', layout: 'kitePanels' }]),
    v('K09-C', 'Fill a pinwheel', 'pinwheel', [{ module: 'paint', mode: 'keyed', layout: 'pinwheel' }]),
    v('K09-D', 'Paint lantern panels', 'lantern', [{ module: 'paint', mode: 'keyed', layout: 'lanternPanels' }]),
  ], ['painted-shell', 'Painted shell'], { key: KEYS.K09, setTargets: N610 }),

  ch(10, 'lane', 'Triangle bunting', 'Draw 5, 2, 8 and 4 triangles.', 'draw-triangles', [2, 4, 5, 8], [
    v('K10-A', 'Draw triangle flags for bunting', 'bunting', [{ module: 'create', scene: 'bunting', shape: 'triangle', inputs: ['draw', 'stamp'] }]),
    v('K10-B', 'Construct triangular roofs', 'roofs', [{ module: 'create', scene: 'roofs', shape: 'triangle', inputs: ['draw', 'stamp'] }]),
    v('K10-C', 'Draw triangle tiles', 'tiles', [{ module: 'create', scene: 'tiles', shape: 'triangle', inputs: ['draw', 'stamp'] }]),
    v('K10-D', 'Stamp triangle pennants', 'pennants', [{ module: 'create', scene: 'pennants', shape: 'triangle', inputs: ['stamp', 'draw'] }]),
  ], ['triangle-bunting', 'Triangle bunting']),

  /* ---------------- Pond Picnic ---------------- */
  ch(11, 'pond', 'Number garden revisit', 'PROVISIONAL: K11.pdf repeats the Lesson 1 page (numbers 1-5). Original Lesson 11 is missing.', 'numeral-id', N15, [
    v('K11-A', 'Find the numeral on picnic plates', 'plates', idPaint('plate')),
    v('K11-B', "Colour a sticker for Pip's basket", 'stickers', idPaint('sticker')),
    v('K11-C', 'Choose a numeral on a boat', 'boats', idPaint('boat')),
    v('K11-D', 'Match a spoken numeral to a wooden sign', 'signs', idPaint('sign')),
  ], ['picnic-plate', 'Picnic plate'], { status: 'provisional' }),

  ch(12, 'pond', 'Frog pond', 'Count frogs, colour correct numeral 6-10, trace 6-10.', 'count', N610, [
    v('K12-A', 'Tap each frog once', 'frogs', countPaintTrace('frog', 'tap', 'scatter')),
    v('K12-B', 'Move frogs onto a picnic mat', 'mat', countPaintTrace('frog', 'move', 'scatter', 'mat')),
    v('K12-C', 'Count lily pads', 'lilypads', countPaintTrace('lilypad', 'tap', 'scatter')),
    v('K12-D', 'Count fish in pond windows', 'fish', countPaintTrace('fish', 'tap', 'windows')),
  ], ['frog-pad', 'Frog on a lily pad']),

  ch(13, 'pond', 'Bowling paint', 'Colour by number: 9 green, 7 blue, 5 red, 3 yellow.', 'key-numbers', [3, 5, 7, 9], [
    v('K13-A', 'Paint bowling pins and ball', 'bowling', [{ module: 'paint', mode: 'keyed', layout: 'bowling' }]),
    v('K13-B', 'Fill toy cars', 'cars', [{ module: 'paint', mode: 'keyed', layout: 'cars' }]),
    v('K13-C', 'Paint a picnic mosaic', 'mosaic', [{ module: 'paint', mode: 'keyed', layout: 'picnicMosaic' }]),
    v('K13-D', 'Fill numbered sails', 'boats', [{ module: 'paint', mode: 'keyed', layout: 'boats' }]),
  ], ['bowling-pins', 'Bowling pins'], { key: KEYS.K13, setTargets: [3, 5, 7, 9] }),

  ch(14, 'pond', 'Bug delivery', 'Match 6, 7, 8 to insect groups; colour numerals.', 'match-quantity', [6, 7, 8], [
    v('K14-A', 'Connect numerals to beetle groups', 'beetles', matchPaint('line', 'beetle')),
    v('K14-B', 'Drag tags to bug houses', 'bug-houses', matchPaint('drag', 'ladybird')),
    v('K14-C', 'Tap the number, then its leaves', 'leaves', matchPaint('taptap', 'leaf')),
    v('K14-D', 'Match crate numbers to toy bugs', 'crates', matchPaint('drag', 'bee')),
  ], ['bug-house', 'Bug house'], { setTargets: [6, 7, 8] }),

  ch(15, 'pond', 'Number parade', 'Name and colour numerals 1-9.', 'numeral-id', [1, 2, 3, 4, 5, 6, 7, 8, 9], [
    v('K15-A', 'Find and paint parade flags', 'parade', idPaint('flag')),
    v('K15-B', 'Tap the matching stall sign', 'stalls', idPaint('stall')),
    v('K15-C', 'Choose buttons for a puppet costume', 'buttons', idPaint('button')),
    v('K15-D', 'Find the right stepping stone', 'stones', idPaint('stone')),
  ], ['parade-flag', 'Parade flag']),

  /* ---------------- Shape Workshop ---------------- */
  ch(16, 'workshop', 'Find and paint shapes', 'Colour and name the six basic shapes.', 'shape-id', BASIC, [
    v('K16-A', 'Tap the named wooden tile', 'tiles', idPaint('tile')),
    v('K16-B', "Find a shape among the toy house's pieces", 'house-pieces', idPaint('board')),
    v('K16-C', 'Pick the named cookie cutter', 'cutters', idPaint('cutter')),
    v('K16-D', 'Select a shape flag', 'flags', idPaint('flag')),
  ], ['shape-tiles', 'Shape tiles']),

  ch(17, 'workshop', 'Trace the workshop', 'Trace and name all six basic shapes.', 'shape-trace', BASIC, [
    v('K17-A', 'Trace a circle or oval wheel', 'wheel', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['circle', 'oval']),
    v('K17-B', 'Trace a triangle or star', 'decoration', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['triangle', 'star']),
    v('K17-C', 'Trace a square or rectangle window', 'window', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['square', 'rectangle']),
    v('K17-D', 'Trace a shape on the chalkboard', 'chalkboard', [{ module: 'trace', subject: 'target', mode: 'trace' }]),
  ], ['window-panel', 'Window panel']),

  ch(18, 'workshop', 'Paint the shape house', 'Rectangle brown, triangle orange, square blue, circle red, oval green, star purple.', 'key-shapes', BASIC, [
    v('K18-A', 'Paint a house and tree', 'house', [{ module: 'paint', mode: 'keyed', layout: 'shapeHouse' }]),
    v('K18-B', 'Colour a toy train', 'train', [{ module: 'paint', mode: 'keyed', layout: 'shapeTrain' }]),
    v('K18-C', 'Paint a mosaic garden sign', 'sign', [{ module: 'paint', mode: 'keyed', layout: 'gardenSign' }]),
    v('K18-D', 'Fill a puppet theatre', 'theatre', [{ module: 'paint', mode: 'keyed', layout: 'puppetTheatre' }]),
  ], ['shape-house', 'Shape house'], { key: KEYS.K18, setTargets: BASIC }),

  ch(19, 'workshop', 'Shape partners', 'Match and name the six basic shapes.', 'shape-match', BASIC, [
    v('K19-A', 'Connect shape tiles to silhouettes', 'silhouettes', [{ module: 'match', kind: 'shape', input: 'line', style: 'silhouette' }]),
    v('K19-B', 'Drag toy shapes into sockets', 'sockets', [{ module: 'match', kind: 'shape', input: 'drag', style: 'socket' }]),
    v('K19-C', 'Tap a shape, then its partner', 'shelf', [{ module: 'match', kind: 'shape', input: 'taptap' }]),
    v('K19-D', 'Pair coloured and scaled shapes', 'rows', [{ module: 'match', kind: 'shape', input: 'taptap', style: 'scaled' }]),
  ], ['shape-shelf', 'Shape shelf'], { setTargets: BASIC }),

  ch(20, 'workshop', 'Draw a shape', 'Draw square, triangle, rectangle, oval, circle and star.', 'shape-draw', BASIC, [
    v('K20-A', 'Draw a square or rectangle sign', 'signboard', [{ module: 'create', scene: 'signboard', shape: 'target', inputs: ['draw'] }, { module: 'trace', subject: 'target', mode: 'trace' }], ['square', 'rectangle']),
    v('K20-B', 'Draw a triangle or star kite decoration', 'kiteboard', [{ module: 'create', scene: 'kiteboard', shape: 'target', inputs: ['draw'] }, { module: 'trace', subject: 'target', mode: 'trace' }], ['triangle', 'star']),
    v('K20-C', 'Draw a circle or oval badge', 'badge', [{ module: 'create', scene: 'badge', shape: 'target', inputs: ['draw'] }, { module: 'trace', subject: 'target', mode: 'trace' }], ['circle', 'oval']),
    v('K20-D', 'Draw any requested shape', 'canvas', [{ module: 'create', scene: 'canvas', shape: 'target', inputs: ['draw'] }, { module: 'trace', subject: 'target', mode: 'trace' }]),
  ], ['sketch-sign', 'Sketch sign']),

  /* ---------------- Kite Hill ---------------- */
  ch(21, 'hill', 'Kite shape discovery', 'Colour and name six extended shapes.', 'shape-id', EXT, [
    v('K21-A', 'Choose a heart or diamond kite', 'kites', idPaint('kite'), ['heart', 'diamond']),
    v('K21-B', 'Select polygon stepping stones', 'stones', idPaint('stone'), ['pentagon', 'hexagon']),
    v('K21-C', 'Find an octagon or parallelogram sign', 'signs', idPaint('sign'), ['octagon', 'parallelogram']),
    v('K21-D', 'Find the named shape from all six', 'tiles', idPaint('tile')),
  ], ['heart-kite', 'Heart kite']),

  ch(22, 'hill', 'Trace the wind', 'Trace and name all six extended shapes.', 'shape-trace', EXT, [
    v('K22-A', 'Trace heart and diamond kites', 'kites', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['heart', 'diamond']),
    v('K22-B', 'Trace pentagon and hexagon tiles', 'tiles', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['pentagon', 'hexagon']),
    v('K22-C', 'Trace an octagon or parallelogram', 'signs', [{ module: 'trace', subject: 'target', mode: 'trace' }], ['octagon', 'parallelogram']),
    v('K22-D', 'Follow a random outline', 'wind', [{ module: 'trace', subject: 'target', mode: 'trace' }]),
  ], ['pinwheel', 'Wind pinwheel']),

  ch(23, 'hill', 'Count the edges', 'Name shapes, count sides, match pentagon 5, octagon 8, hexagon 6.', 'count-sides', ['pentagon', 'hexagon', 'octagon'], [
    v('K23-A', 'Tap each side to light it', 'tap', [{ module: 'countSides', mode: 'tap' }]),
    v('K23-B', 'Add a wooden strip to each edge', 'strips', [{ module: 'countSides', mode: 'strip' }]),
    v('K23-C', 'Connect polygon signs to side numbers', 'signs', [{ module: 'match', kind: 'sides', input: 'line' }]),
    v('K23-D', 'Trace each straight side', 'trace', [{ module: 'countSides', mode: 'trace' }]),
  ], ['hexagon-tile', 'Hexagon tile']),

  ch(24, 'hill', 'Rainbow paint', 'Heart red, diamond orange, pentagon yellow, parallelogram green, octagon blue, hexagon purple.', 'key-shapes', EXT, [
    v('K24-A', 'Colour rainbow bands', 'rainbow', [{ module: 'paint', mode: 'keyed', layout: 'rainbow' }]),
    v('K24-B', 'Paint kite tails', 'kite-tails', [{ module: 'paint', mode: 'keyed', layout: 'kiteTails' }]),
    v('K24-C', 'Fill a festival banner mosaic', 'banner', [{ module: 'paint', mode: 'keyed', layout: 'bannerMosaic' }]),
    v('K24-D', 'Paint hot-air balloon panels', 'balloon', [{ module: 'paint', mode: 'keyed', layout: 'balloon' }]),
  ], ['rainbow', 'Rainbow'], { key: KEYS.K24, setTargets: EXT }),

  ch(25, 'hill', 'Shape post office', 'Match and name all six extended shapes.', 'shape-match', EXT, [
    v('K25-A', 'Draw lines between shape stamps', 'stamps', [{ module: 'match', kind: 'shape', input: 'line', style: 'stamp' }]),
    v('K25-B', 'Drag parcels into mail slots', 'mail', [{ module: 'match', kind: 'shape', input: 'drag', style: 'socket' }]),
    v('K25-C', 'Tap a tile and its partner', 'tiles', [{ module: 'match', kind: 'shape', input: 'taptap' }]),
    v('K25-D', 'Match small symbols to festival signs', 'signs', [{ module: 'match', kind: 'shape', input: 'drag', style: 'sign' }]),
  ], ['post-box', 'Post box'], { setTargets: EXT }),

  /* ---------------- Festival Square ---------------- */
  ch(26, 'square', 'Number 1', 'Name and colour 1; draw one collar on the cat; trace and write 1.', 'number-focus', [1], [
    v('K26-A', 'Draw one collar on the cat', 'cat', focus('cat', ['draw', 'stamp'], 'collar')),
    v('K26-B', 'Put one hat on Pip', 'pip-hat', focus('pipHat', ['place'], 'hat')),
    v('K26-C', 'Draw one flower in a pot', 'pot', focus('pot', ['draw', 'stamp'], 'flower')),
    v('K26-D', 'Stamp one bell onto a door', 'door', focus('door', ['stamp'], 'bell')),
  ], ['cat', 'Cat with a collar'], { fixedTarget: 1 }),

  ch(27, 'square', 'Number 2', 'Name and colour 2; draw two eyes on a face; trace and write 2.', 'number-focus', [2], [
    v('K27-A', 'Place two eyes on a puppet face', 'face', focus('face', ['place', 'draw'], 'eye')),
    v('K27-B', 'Draw two wheels for a bicycle', 'bicycle', focus('bicycle', ['draw', 'stamp'], 'wheel')),
    v('K27-C', 'Place two boots beside Pip', 'pip-boots', focus('pipBoots', ['place'], 'boot')),
    v('K27-D', 'Stamp two leaves on a branch', 'branch', focus('branch', ['stamp'], 'leaf')),
  ], ['puppet', 'Puppet']),

  ch(28, 'square', 'Number 3', 'Name and colour 3; draw three people in the house; trace and write 3.', 'number-focus', [3], [
    v('K28-A', 'Place three people inside a toy house', 'house', focus('house', ['place', 'draw'], 'person')),
    v('K28-B', 'Draw three balloons on a poster', 'poster', focus('poster', ['draw', 'stamp'], 'balloon')),
    v('K28-C', 'Place three ducklings by a pond', 'pond-edge', focus('pondEdge', ['place'], 'duckling')),
    v('K28-D', 'Stamp three flowers on a banner', 'banner', focus('banner', ['stamp'], 'flower')),
  ], ['people-house', 'House with friends']),

  ch(29, 'square', 'Number 4', 'Name and colour 4; draw four legs on the horse; trace and write 4.', 'number-focus', [4], [
    v('K29-A', 'Add four legs to a toy horse', 'horse', focus('horse', ['place', 'draw'], 'leg')),
    v('K29-B', 'Add four wheels to a wagon', 'wagon', focus('wagon', ['place'], 'wheel')),
    v('K29-C', 'Draw four candles on a cake', 'cake', focus('cake', ['draw', 'stamp'], 'candle')),
    v('K29-D', 'Stamp four windows on a shopfront', 'shopfront', focus('shopfront', ['stamp'], 'window')),
  ], ['toy-horse', 'Toy horse']),

  ch(30, 'square', 'Number 5', 'Name and colour 5; draw five eggs in a nest; trace and write 5.', 'number-focus', [5], [
    v('K30-A', 'Place five eggs inside a nest', 'nest', focus('nest', ['place', 'draw'], 'egg')),
    v('K30-B', 'Draw five spots on a ladybird', 'ladybird', focus('ladybird', ['draw', 'stamp'], 'spot')),
    v('K30-C', 'Place five apples in a basket', 'basket', focus('basket', ['place'], 'apple')),
    v('K30-D', 'Stamp five flags onto the banner', 'flag-banner', focus('flagBanner', ['stamp'], 'flag')),
  ], ['nest', 'Nest with eggs']),
];

// Fixed number focus for K26-K30 (never mutates).
for (let i = 26; i <= 30; i++) {
  const c = CHAPTERS[i - 1];
  c.fixedTarget = i - 25;
  c.allowedTargets = [i - 25];
  c.coverageTargets = [i - 25];
}

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id)!;
export const variantById = (id: string) => {
  const c = chapterById(id.slice(0, 3));
  return c.variants.find((v) => v.id === id)!;
};

export const ZONES: { id: ZoneId; name: string; chapters: string[] }[] = [
  { id: 'garden', name: 'Number Garden', chapters: ['K01', 'K02', 'K03', 'K04', 'K05'] },
  { id: 'lane', name: 'Lantern Lane', chapters: ['K06', 'K07', 'K08', 'K09', 'K10'] },
  { id: 'pond', name: 'Pond Picnic', chapters: ['K11', 'K12', 'K13', 'K14', 'K15'] },
  { id: 'workshop', name: 'Shape Workshop', chapters: ['K16', 'K17', 'K18', 'K19', 'K20'] },
  { id: 'hill', name: 'Kite Hill', chapters: ['K21', 'K22', 'K23', 'K24', 'K25'] },
  { id: 'square', name: 'Festival Square', chapters: ['K26', 'K27', 'K28', 'K29', 'K30'] },
];
