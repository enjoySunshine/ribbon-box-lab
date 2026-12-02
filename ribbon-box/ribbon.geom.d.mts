// ribbon.geom.d.mts —— ribbon.geom.mjs 的类型声明（该模块零依赖，供 TS/vitest 引用）。
export type Point = [number, number];

export interface RibbonPoints {
  start: Point;
  pullLeft: Point;
  pullRight: Point;
  end: Point;
}

export interface SpecConstants {
  left: number;
  right: number;
  bottom: number;
  top: number;
  width: number;
  height: number;
  area: number;
  touchLeft: Point;
  touchRight: Point;
  touchTop: Point;
  big: {
    left: number;
    right: number;
    bottom: number;
    top: number;
    width: number;
    height: number;
    area: number;
  };
  returned: number;
}

export interface ExtremaTouch {
  t: number;
  point: Point;
  deriv?: [number, number];
}

export interface RibbonBox {
  left: number;
  right: number;
  bottom: number;
  top: number;
  width: number;
  height: number;
  area: number;
}

export interface RibbonSolution {
  touches: {
    left: ExtremaTouch;
    right: ExtremaTouch;
    top: ExtremaTouch;
    start: ExtremaTouch;
  };
  box: RibbonBox;
  rounded: Record<
    "left" | "right" | "bottom" | "top" | "width" | "height" | "area",
    string
  >;
}

export interface StepPoint {
  k: number;
  t: number;
  point: Point;
}

export interface CheckItem {
  name: string;
  got: number;
  want: number;
  absError: number;
  ok: boolean;
}

export interface RibbonManifest {
  model: string;
  points: RibbonPoints;
  computed: {
    box: RibbonBox;
    rounded: RibbonSolution["rounded"];
    touches: Record<
      "left" | "right" | "top" | "start",
      { t: number; point: Point }
    >;
    stepPoints: StepPoint[];
  };
  checks: CheckItem[];
  bigBox: SpecConstants["big"];
}

export const POINTS: RibbonPoints;
export const SPEC: SpecConstants;

export function clamp01(t: number): number;
export function bezier(t: number, p?: RibbonPoints): Point;
export function xPoly(t: number): number;
export function yPoly(t: number): number;
export function xDeriv(t: number): number;
export function yDeriv(t: number): number;
export function solveRibbon(): RibbonSolution;
export function fmt4(v: number): string;
export function stepPoints(steps?: number): StepPoint[];
export function ribbonPathData(): string;
export function renderSvg(): string;
export function buildManifest(): RibbonManifest;
