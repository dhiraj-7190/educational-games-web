import type { Pt } from '../core/geom';
import type { ShapeId } from './shapes';

export type Token = number | ShapeId;
export type ZoneId = 'garden' | 'lane' | 'pond' | 'workshop' | 'hill' | 'square';
export type ModuleId = 'identify' | 'count' | 'match' | 'connect' | 'create' | 'paint' | 'trace' | 'countSides';
export type SupportLevel = 0 | 1 | 2; // 0 supported, 1 practise, 2 confident
export type ChapterId = `K${string}`;

export type HolderKind =
  | 'sign' | 'pot' | 'balloon' | 'carriage' | 'lantern' | 'plaque' | 'ticket' | 'flag' | 'plate'
  | 'boat' | 'stall' | 'button' | 'stone' | 'tile' | 'cutter' | 'kite' | 'sticker' | 'board';

export type ObjectKind =
  | 'apple' | 'pear' | 'duck' | 'block' | 'leaf' | 'acorn' | 'bird' | 'stone' | 'frog' | 'lilypad' | 'fish'
  | 'flower' | 'parcel' | 'shell' | 'chick' | 'beetle' | 'ladybird' | 'bee';

export type ContainerKind = 'basket' | 'tray' | 'mat' | 'wagon';
export type CountLayout = 'scatter' | 'row' | 'tworow' | 'stones' | 'fence' | 'shelf' | 'windows' | 'table';

export type CreateInput = 'draw' | 'stamp' | 'place';
export type CreateScene =
  | 'flowers' | 'pond' | 'toyboard' | 'satchel' | 'bunting' | 'roofs' | 'tiles' | 'pennants'
  | 'signboard' | 'kiteboard' | 'badge' | 'canvas'
  | 'cat' | 'pipHat' | 'pot' | 'door' | 'face' | 'bicycle' | 'pipBoots' | 'branch'
  | 'house' | 'poster' | 'pondEdge' | 'banner' | 'horse' | 'wagon' | 'cake' | 'shopfront'
  | 'nest' | 'ladybird' | 'basket' | 'flagBanner';

export type DotPathId =
  | 'lantern' | 'kite' | 'sailboat' | 'flowerpot' | 'heart' | 'fish' | 'butterfly' | 'moon';

export type PaintLayoutId =
  | 'shell' | 'kitePanels' | 'pinwheel' | 'lanternPanels'
  | 'bowling' | 'cars' | 'picnicMosaic' | 'boats'
  | 'shapeHouse' | 'shapeTrain' | 'gardenSign' | 'puppetTheatre'
  | 'rainbow' | 'kiteTails' | 'bannerMosaic' | 'balloon';

/* ---------- authored step templates ---------- */

export type StepTemplate =
  | { module: 'identify'; holder: HolderKind; scene?: string; fixed?: boolean }
  | { module: 'count'; object: ObjectKind; mode: 'tap' | 'move'; container?: ContainerKind; layout: CountLayout }
  | { module: 'paint'; mode: 'free'; subject: 'target' | 'matched' | 'reveal'; holder?: HolderKind }
  | { module: 'paint'; mode: 'keyed'; layout: PaintLayoutId }
  | { module: 'trace'; subject: 'target' | 'pair'; mode: 'trace' | 'write' }
  | { module: 'match'; kind: 'quantity' | 'shape' | 'sides'; input: 'line' | 'drag' | 'taptap'; object?: ObjectKind; style?: 'scaled' | 'silhouette' | 'socket' | 'stamp' | 'sign' }
  | { module: 'connect'; path: DotPathId }
  | { module: 'create'; scene: CreateScene; shape?: ShapeId | 'target'; inputs: CreateInput[]; item?: string }
  | { module: 'countSides'; mode: 'tap' | 'strip' | 'trace' };

export interface VariantConfig {
  id: string; // e.g. K02-A
  title: string; // short adult-facing description
  scene: string; // flavour id used for prompts and props
  /** optional narrower target domain for this variant */
  targets?: Token[];
  steps: StepTemplate[];
}

export interface ChapterConfig {
  id: ChapterId;
  sourcePage: number;
  zone: ZoneId;
  title: string;
  source: string;
  status: 'verified_source' | 'provisional';
  skill: string;
  allowedTargets: Token[];
  coverageTargets: Token[];
  /** fixed number focus (K26-K30) that may never mutate */
  fixedTarget?: number;
  /** target is a set used together (e.g. match {3,4,5}); no single target */
  setTargets?: Token[];
  /** keyed paint chapters carry the exact source key */
  key?: Record<string, string>;
  variants: VariantConfig[];
  reward: { id: string; label: string };
}

/* ---------- runtime instances ---------- */

export interface Placed {
  id: string;
  x: number;
  y: number;
  rot?: number;
  scale?: number;
}

export interface IdentifyStep {
  module: 'identify';
  holder: HolderKind;
  target: Token;
  choices: (Placed & { token: Token })[];
  fixed: boolean;
}
export interface CountStep {
  module: 'count';
  object: ObjectKind;
  mode: 'tap' | 'move';
  container?: ContainerKind;
  layout: CountLayout;
  target: number;
  objects: Placed[];
  choices: number[];
}
export interface PaintRegion {
  id: string;
  d: string; // svg path
  symbol?: Token; // keyed marker
  marker?: Pt;
  token?: Token; // free-paint glyph region rendered from token
  x?: number;
  y?: number;
  size?: number;
}
export interface PaintStep {
  module: 'paint';
  mode: 'free' | 'keyed';
  layout?: PaintLayoutId;
  subject?: 'target' | 'matched' | 'reveal';
  holder?: HolderKind;
  regions: PaintRegion[];
  key?: { symbol: Token; colour: string; name: string }[];
  palette?: { colour: string; name: string }[];
  reveal?: DotPathId;
  mirror?: boolean;
}
export interface TraceStep {
  module: 'trace';
  mode: 'trace' | 'write';
  token: Token;
}
export interface MatchStep {
  module: 'match';
  kind: 'quantity' | 'shape' | 'sides';
  input: 'line' | 'drag' | 'taptap';
  object?: ObjectKind;
  style?: string;
  sources: (Placed & { value: Token })[];
  dests: (Placed & { value: Token; objects?: Placed[]; fill?: string; scale?: number })[];
  pairMap: Record<string, string>;
  rounds: string[][]; // source ids grouped per round (fewer pairs shown at once)
}
export interface ConnectStep {
  module: 'connect';
  path: DotPathId;
  mirror: boolean;
  dots: (Pt & { id: string; n: number })[];
}
export interface CreateStep {
  module: 'create';
  scene: CreateScene;
  shape?: ShapeId;
  item?: string;
  inputs: CreateInput[];
  target: number;
  guides: Placed[];
  slots: Placed[];
}
export interface CountSidesStep {
  module: 'countSides';
  mode: 'tap' | 'strip' | 'trace';
  shape: ShapeId;
  sides: number;
  choices: number[];
  rotation: number;
}

export type StepInstance =
  | IdentifyStep | CountStep | PaintStep | TraceStep | MatchStep | ConnectStep | CreateStep | CountSidesStep;

export interface ActivityInstance {
  instanceId: string;
  chapterId: ChapterId;
  variantId: string;
  seed: number;
  target: Token | null;
  support: SupportLevel;
  scene: string;
  zone: ZoneId;
  steps: StepInstance[];
  signature: string;
  fallback?: boolean;
}

export type Evidence = 'independent' | 'hinted' | 'guided' | 'skipped' | 'attempt' | 'stamp';
