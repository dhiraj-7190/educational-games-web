import { capital, numberWord } from './numerals';
import { ALL_SHAPES, BASIC_SHAPES, isShape, type ShapeId } from './shapes';
import type { ContainerKind, CreateScene, DotPathId, ObjectKind, PaintLayoutId, Token } from './types';
import { CHAPTERS, KEYS } from './chapters';

/**
 * Every line Pip says is produced here, so the complete set can be enumerated and pre-recorded.
 * Child prompts stay short (3-8 words), sentence case.
 */

const OBJ: Record<ObjectKind, [string, string]> = {
  apple: ['apple', 'apples'], pear: ['pear', 'pears'], duck: ['duck', 'ducks'], block: ['block', 'blocks'],
  leaf: ['leaf', 'leaves'], acorn: ['acorn', 'acorns'], bird: ['bird', 'birds'], stone: ['stone', 'stones'],
  frog: ['frog', 'frogs'], lilypad: ['lily pad', 'lily pads'], fish: ['fish', 'fish'], flower: ['flower', 'flowers'],
  parcel: ['parcel', 'parcels'], shell: ['shell', 'shells'], chick: ['chick', 'chicks'], beetle: ['beetle', 'beetles'],
  ladybird: ['ladybird', 'ladybirds'], bee: ['bee', 'bees'],
};
const CONTAINER: Record<ContainerKind, string> = { basket: 'basket', tray: 'tray', mat: 'mat', wagon: 'wagon' };

export const objName = (o: ObjectKind, n: number) => (n === 1 ? OBJ[o][0] : OBJ[o][1]);
const tokName = (t: Token) => (isShape(t) ? `the ${t}` : numberWord(t as number));
const a = (s: string) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
const plural = (s: ShapeId) => `${s}s`;

export const L = {
  hello: () => "Hello! I'm Pip.",
  festival: () => "Let's get the town ready for the festival!",
  welcomeBack: () => 'Welcome back, friend!',
  whereToPlay: () => 'Where shall we play?',
  playHere: () => "Let's play here!",
  sleeping: () => 'Follow the path to get here.',
  newPlace: () => 'A new place is open!',
  playAgain: () => "Let's play a mix!",
  tryAnother: () => "Let's try another one.",
  watchMe: () => 'Watch me.',
  yourTurn: () => 'Your turn!',
  together: () => "Let's do it together.",
  countTogether: () => "Let's count together.",
  listen: () => 'Listen.',
  praise: (i: number) => ['Well done!', 'Great job!', 'You did it!', 'Lovely!', 'Brilliant!', 'Super!'][i % 6],
  madeForTown: () => 'Look what we made for the town!',
  playMoreOrHome: () => 'Shall we play more, or go home?',
  picnicRest: () => 'Time for a little picnic rest.',
  seeYou: () => 'See you soon!',
  tapArrow: () => 'Tap the arrow for more.',
  scrapbook: () => 'Your sticker book!',
  newSticker: () => 'A new sticker!',
  skipOk: () => "That's okay. Let's try something else.",
  doodle: () => 'Draw anything you like!',
  toolCrayon: () => 'Crayon!',
  toolPencil: () => 'Pencil!',
  toolRainbow: () => 'Rainbow crayon!',
  toolStamp: () => 'Stamps!',
  toolEraser: () => 'Eraser!',
  newPage: () => 'A fresh new page!',
  lovelyPicture: () => 'What a lovely picture!',
  keepDrawing: () => 'Ooh, keep drawing!',

  /* identify */
  find: (t: Token) => (isShape(t) ? `Find the ${t}.` : `Find ${numberWord(t as number)}.`),
  bang: (t: Token) => (isShape(t) ? `${capital(a(t as string))}!` : `${capital(numberWord(t as number))}!`),
  thisIs: (t: Token) => (isShape(t) ? `This is ${a(t as string)}.` : `This is number ${numberWord(t as number)}.`),
  sayWithMe: (t: Token) => `Say it with me: ${isShape(t) ? t : numberWord(t as number)}!`,
  tapIt: (t: Token) => `Tap ${tokName(t)}.`,
  paintIt: (t: Token) => `Now paint ${tokName(t)}.`,
  painted: (t: Token) => `You painted ${tokName(t)}!`,
  thatIs: (t: Token) => (isShape(t) ? `That's ${a(t as string)}.` : `That's ${numberWord(t as number)}.`),

  /* count */
  countTap: (o: ObjectKind) => `Tap each ${objName(o, 1)} to count.`,
  countMove: (o: ObjectKind, c: ContainerKind) => `Put the ${objName(o, 2)} ${c === 'basket' || c === 'wagon' ? 'in' : 'on'} the ${CONTAINER[c]}.`,
  howMany: (o: ObjectKind) => `How many ${objName(o, 2)}?`,
  result: (n: number, o: ObjectKind) => `${capital(numberWord(n))} ${objName(o, n)}!`,
  countWord: (n: number) => capital(numberWord(n)),
  countAgain: () => "Let's count again.",
  onceEach: () => 'Count each one once.',
  pickNumber: () => 'Tap the right number.',

  /* trace & write */
  trace: (t: Token) => (isShape(t) ? `Trace the ${t}.` : `Trace the number ${numberWord(t as number)}.`),
  startGreen: () => 'Start at the green dot.',
  keepGoing: () => 'Keep going!',
  write: (n: Token) => `Now write ${tokName(n)} on the line.`,
  writeDone: () => 'Tap the tick when you are done.',
  showMe: () => "Here's how it looks.",
  lovelyWriting: () => 'Lovely writing!',

  /* match */
  matchQuantity: () => 'Match each number to its group.',
  matchShapes: () => 'Match the shapes that are the same.',
  matchSides: () => 'Match each shape to its sides.',
  paintNumbers: () => 'Now paint the numbers.',
  hasSides: (s: ShapeId) => `${capital(a(s))} has ${numberWord(sidesOf(s))} sides!`,

  /* connect */
  joinDots: (n: number) => `Join the dots from one to ${numberWord(n)}.`,
  startAtOne: () => 'Start at one.',
  made: (p: DotPathId) => `You made ${a(PATH_NAMES[p])}!`,
  paintYour: (p: DotPathId) => `Now paint your ${PATH_NAMES[p]}.`,

  /* create */
  drawN: (n: number, s: ShapeId) => `Draw ${numberWord(n)} ${n === 1 ? s : plural(s)}.`,
  stampN: (n: number, s: ShapeId) => `Stamp ${numberWord(n)} ${n === 1 ? s : plural(s)}.`,
  drawShape: (s: ShapeId) => `Draw ${a(s)}.`,
  nShapes: (n: number, s: ShapeId) => `${capital(numberWord(n))} ${n === 1 ? s : plural(s)}!`,
  item: (scene: CreateScene) => ITEM_PROMPTS[scene] ?? 'Add them here.',
  tapDone: () => 'Tap the tick when you are done.',
  needMore: (n: number) => `We need ${numberWord(n)}. Add some more.`,
  tooMany: (n: number) => `We only need ${numberWord(n)}. Tap undo.`,
  closeLoop: () => 'Try to close the circle.',
  threeSides: () => 'Try three straight sides.',
  alreadyThere: () => 'That one is already there.',
  nowTrace: (s: Token) => (isShape(s) ? `Now trace the ${s}.` : `Now trace ${tokName(s)}.`),

  /* paint */
  pickColour: () => 'Pick a crayon and colour it in!',
  paintByNumber: () => 'Paint by number. Look at the key.',
  paintByShape: () => 'Paint by shape. Look at the key.',
  keyLine: (t: Token, colour: string) => (isShape(t) ? `The ${t} is ${colour}.` : `${capital(numberWord(t as number))} is ${colour}.`),
  colour: (c: string) => `${capital(c)}!`,
  allPainted: (l: PaintLayoutId) => `What a beautiful ${LAYOUT_NAMES[l]}!`,
  paintRest: () => 'Paint all the pieces.',

  /* count sides */
  tapSides: () => 'Tap each side to count.',
  stripSides: () => 'Add a strip to each side.',
  traceSides: () => 'Trace each straight side.',
  howManySides: () => 'How many sides?',

  intro: (variantId: string) => INTROS[variantId] ?? '',
};

const PATH_NAMES: Record<DotPathId, string> = {
  lantern: 'lantern', kite: 'kite', sailboat: 'sailboat', flowerpot: 'flowerpot', heart: 'heart', fish: 'fish', butterfly: 'butterfly', moon: 'moon',
};
const LAYOUT_NAMES: Record<PaintLayoutId, string> = {
  shell: 'shell', kitePanels: 'kite', pinwheel: 'pinwheel', lanternPanels: 'lantern', bowling: 'bowling set', cars: 'car',
  picnicMosaic: 'picnic', boats: 'boat', shapeHouse: 'house', shapeTrain: 'train', gardenSign: 'sign', puppetTheatre: 'theatre',
  rainbow: 'rainbow', kiteTails: 'kite', bannerMosaic: 'banner', balloon: 'balloon',
};
function sidesOf(s: ShapeId) {
  return s === 'pentagon' ? 5 : s === 'hexagon' ? 6 : s === 'octagon' ? 8 : 0;
}

const ITEM_PROMPTS: Partial<Record<CreateScene, string>> = {
  cat: 'Add one collar to the cat.',
  pipHat: 'Put one hat on Pip.',
  pot: 'Add one flower to the pot.',
  door: 'Stamp one bell on the door.',
  face: 'Add two eyes to the face.',
  bicycle: 'Add two wheels to the bicycle.',
  pipBoots: 'Put two boots by Pip.',
  branch: 'Stamp two leaves on the branch.',
  house: 'Put three people in the house.',
  poster: 'Add three balloons to the poster.',
  pondEdge: 'Put three ducklings by the pond.',
  banner: 'Stamp three flowers on the banner.',
  horse: 'Give the horse four legs.',
  wagon: 'Put four wheels on the wagon.',
  cake: 'Add four candles to the cake.',
  shopfront: 'Stamp four windows on the shop.',
  nest: 'Put five eggs in the nest.',
  ladybird: 'Add five spots to the ladybird.',
  basket: 'Put five apples in the basket.',
  flagBanner: 'Stamp five flags on the banner.',
};

const INTROS: Record<string, string> = {
  'K01-A': "Pip's garden signs need paint!", 'K01-B': "Pip's flowerpot needs a number.", 'K01-C': 'Look at all the balloons!', 'K01-D': 'Toot toot! The toy train is here.',
  'K02-A': "Let's count apples for the basket.", 'K02-B': 'Help me fill the fruit basket!', 'K02-C': 'Ducks are hopping on the stones.', 'K02-D': 'Look at the blocks on the shelf.',
  'K03-A': "Let's deliver the flower baskets.", 'K03-B': 'The wagons need address tiles.', 'K03-C': "Let's sort the shells.", 'K03-D': 'The chicks are waiting for tags.',
  'K04-A': "Let's make a lantern for the path.", 'K04-B': "Let's make a kite!", 'K04-C': "Let's finish the little boat.", 'K04-D': "Let's finish the flowerpot.",
  'K05-A': 'These flowers need round middles.', 'K05-B': "Let's blow bubbles in the pond!", 'K05-C': 'The toy board needs round wheels.', 'K05-D': "Pip's satchel needs round badges.",
  'K06-A': "Let's light the lanterns!", 'K06-B': 'Which door opens the shop?', 'K06-C': 'Pip needs a ticket for the trolley.', 'K06-D': 'Look at the festival flags!',
  'K07-A': 'Leaves fell on the table.', 'K07-B': "Let's collect acorns on the tray.", 'K07-C': 'Birds are sitting on the fence.', 'K07-D': "Let's count the shiny stones.",
  'K08-A': "Let's make a heart decoration.", 'K08-B': 'A fish is hiding in the dots!', 'K08-C': "Let's find the butterfly.", 'K08-D': "Let's make a moon lantern.",
  'K09-A': 'Welcome to the shell paint shop!', 'K09-B': "Let's paint the kite panels.", 'K09-C': "Let's colour the pinwheel.", 'K09-D': 'The lanterns need bright panels.',
  'K10-A': "Let's make triangle bunting!", 'K10-B': 'These little houses need roofs.', 'K10-C': "Let's make triangle tiles.", 'K10-D': "Let's stamp triangle pennants.",
  'K11-A': 'Picnic plates with numbers!', 'K11-B': "Pip's basket needs a sticker.", 'K11-C': 'Little boats on the pond.', 'K11-D': "Let's visit the wooden signs.",
  'K12-A': "Ribbit! Let's count the frogs.", 'K12-B': 'The frogs want to sit on the mat.', 'K12-C': "Let's count the lily pads.", 'K12-D': 'Fish are peeking from the windows.',
  'K13-A': "Let's paint the bowling set!", 'K13-B': "Let's paint the toy cars.", 'K13-C': "Let's paint the picnic mosaic.", 'K13-D': 'The boats need bright sails.',
  'K14-A': 'Look at the busy beetles!', 'K14-B': 'The bugs need house numbers.', 'K14-C': "Let's sort the leaves.", 'K14-D': 'Toy bugs are ready to deliver.',
  'K15-A': 'The parade is starting!', 'K15-B': "Let's visit the market stalls.", 'K15-C': 'The puppet needs buttons.', 'K15-D': "Let's hop across the stones.",
  'K16-A': 'Hedgehog has some wooden tiles.', 'K16-B': "Let's build a toy house.", 'K16-C': "Let's bake shape cookies!", 'K16-D': 'Look at the shape flags.',
  'K17-A': "Let's make a toy wheel.", 'K17-B': "Let's make a decoration.", 'K17-C': "Let's cut a window panel.", 'K17-D': "Let's trace on the chalkboard.",
  'K18-A': "Let's paint the shape house.", 'K18-B': "Let's paint the shape train.", 'K18-C': "Let's paint the garden sign.", 'K18-D': "Let's paint the puppet theatre.",
  'K19-A': "Find each shape's shadow.", 'K19-B': 'Put the shapes in their holes.', 'K19-C': 'Find the shape partners.', 'K19-D': 'Big and small shape partners!',
  'K20-A': "Let's make a sign.", 'K20-B': "Let's decorate a kite.", 'K20-C': "Let's make a badge.", 'K20-D': "Let's draw on the canvas.",
  'K21-A': 'Look at the kites!', 'K21-B': 'Shape stones on the hill.', 'K21-C': "Let's find the right sign.", 'K21-D': 'Find the shape tile.',
  'K22-A': "Let's trace a kite.", 'K22-B': "Let's make a shape tile.", 'K22-C': "Let's make a sign.", 'K22-D': 'The wind is blowing shapes!',
  'K23-A': "Let's count the sides.", 'K23-B': "Let's add wooden strips.", 'K23-C': 'Match the signs to their numbers.', 'K23-D': "Let's trace the sides.",
  'K24-A': "Let's paint a rainbow!", 'K24-B': "Let's paint the kite tails.", 'K24-C': "Let's paint the festival banner.", 'K24-D': "Let's paint the hot-air balloons.",
  'K25-A': "Let's match the shape stamps.", 'K25-B': 'Parcels for the post office!', 'K25-C': 'Find the shape partners.', 'K25-D': "Let's match the festival signs.",
};
for (let n = 1; n <= 5; n++) for (const v of 'ABCD') INTROS[`K${25 + n}-${v}`] = `Let's meet number ${numberWord(n)}!`;

/** Enumerate all lines for pre-recording. */
export function allLines(): string[] {
  const out = new Set<string>();
  const add = (s: string) => s && out.add(s);
  const tokens: Token[] = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ...ALL_SHAPES];
  const objs = Object.keys(OBJ) as ObjectKind[];
  for (const k of Object.keys(L) as (keyof typeof L)[]) {
    const f = L[k] as (...a: any[]) => string;
    if (f.length === 0) add(f());
  }
  for (let i = 0; i < 6; i++) add(L.praise(i));
  for (const t of tokens) {
    add(L.find(t)); add(L.bang(t)); add(L.thisIs(t)); add(L.sayWithMe(t)); add(L.tapIt(t)); add(L.paintIt(t));
    add(L.painted(t)); add(L.thatIs(t)); add(L.trace(t)); add(L.write(t)); add(L.nowTrace(t));
  }
  for (let n = 1; n <= 10; n++) {
    add(L.countWord(n));
    for (const o of objs) add(L.result(n, o));
    for (const s of ['circle', 'triangle'] as ShapeId[]) {
      add(L.drawN(n, s)); add(L.stampN(n, s)); add(L.nShapes(n, s));
    }
    add(L.needMore(n)); add(L.tooMany(n)); add(L.joinDots(n));
  }
  for (const o of objs) {
    add(L.countTap(o)); add(L.howMany(o));
    for (const c of Object.keys(CONTAINER) as ContainerKind[]) add(L.countMove(o, c));
  }
  for (const s of BASIC_SHAPES) add(L.drawShape(s));
  for (const s of ['pentagon', 'hexagon', 'octagon'] as ShapeId[]) add(L.hasSides(s));
  for (const p of Object.keys(PATH_NAMES) as DotPathId[]) { add(L.made(p)); add(L.paintYour(p)); }
  for (const l of Object.keys(LAYOUT_NAMES) as PaintLayoutId[]) add(L.allPainted(l));
  for (const s of Object.keys(ITEM_PROMPTS) as CreateScene[]) add(L.item(s));
  for (const c of ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black']) add(L.colour(c));
  for (const key of Object.values(KEYS)) for (const [t, c] of Object.entries(key)) add(L.keyLine(isNaN(+t) ? (t as ShapeId) : +t, c));
  for (const ch of CHAPTERS) for (const v of ch.variants) add(L.intro(v.id));
  return [...out];
}
