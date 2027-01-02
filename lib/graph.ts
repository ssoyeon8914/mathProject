/** 함수의 그래프와 이차곡선 그림의 좌표 계산 (그리기는 components/GraphVisual.tsx) */

export type Point = { x: number; y: number };

export type GraphCurve =
  /** 높은 차수부터 적은 계수 */
  | { type: "poly"; c: number[] }
  /** y = k/(x − p) + q */
  | { type: "rational"; k: number; p: number; q: number }
  /** y = √(ax + b) + c */
  | { type: "root"; a: number; b: number; c: number }
  /** y = a sin bx + c 또는 y = a cos bx + c */
  | { type: "wave"; fn: "sin" | "cos"; a: number; b: number; c: number }
  /** y = base^(x + shift) */
  | { type: "exp"; base: number; shift: number }
  /** y = log_base (x + shift) */
  | { type: "log"; base: number; shift: number }
  /** axis가 x이면 y² = 4px, y이면 x² = 4py */
  | { type: "parabola"; axis: "x" | "y"; p: number }
  /** x²/a² + y²/b² = 1 */
  | { type: "ellipse"; a: number; b: number }
  /** x²/a² − y²/b² = 1 */
  | { type: "hyperbola"; a: number; b: number };

/** 점선: 세로선 x, 가로선 y, 점을 지나는 기울기 slope인 직선 */
export type GraphGuide = ({ x: number } | { y: number } | { through: Point; slope: number }) & { label?: string };

/**
 * 눈금 숫자는 그리지 않는다. 그림만 보고 답을 읽는 것을 막으려고 이름(F, P, a, b)만 적는다.
 * y를 비우면 곡선과 x축이 보이게 정하고, equal이면 가로·세로 비율을 같게 한다.
 */
export type Graph = {
  curve: GraphCurve;
  x: [number, number];
  y?: [number, number];
  equal?: boolean;
  points?: (Point & { label: string })[];
  guides?: GraphGuide[];
  segments?: [Point, Point][];
  /** 이 구간에서 곡선과 x축 사이를 칠한다 */
  shade?: [number, number];
  axes?: [string, string];
};

type FunctionCurve = Exclude<GraphCurve, { type: "parabola" | "ellipse" | "hyperbola" }>;

/** 함수의 값. 정의되지 않은 곳은 NaN이나 무한대 */
export function curveValue(curve: FunctionCurve, x: number): number {
  switch (curve.type) {
    case "poly":
      return curve.c.reduce((acc, c) => acc * x + c, 0);
    case "rational":
      return curve.k / (x - curve.p) + curve.q;
    case "root":
      return Math.sqrt(curve.a * x + curve.b) + curve.c;
    case "wave":
      return curve.a * Math[curve.fn](curve.b * x) + curve.c;
    case "exp":
      return curve.base ** (x + curve.shift);
    case "log":
      return Math.log(x + curve.shift) / Math.log(curve.base);
  }
}

const SAMPLES = 160;
const steps = (from: number, to: number) => Array.from({ length: SAMPLES + 1 }, (_, i) => from + ((to - from) * i) / SAMPLES);

/** 곡선을 이어진 조각들로 나눈 점들 */
export function tracePoints(curve: GraphCurve, [from, to]: [number, number], [low, high]: [number, number]): Point[][] {
  if (curve.type === "ellipse") return [steps(0, 2 * Math.PI).map((t) => ({ x: curve.a * Math.cos(t), y: curve.b * Math.sin(t) }))];
  if (curve.type === "parabola") {
    const reach = curve.axis === "x" ? Math.max(-low, high) : Math.max(-from, to);
    const side = (s: number) => (s * s) / (4 * curve.p);
    return [steps(-reach, reach).map((s) => (curve.axis === "x" ? { x: side(s), y: s } : { x: s, y: side(s) }))];
  }
  if (curve.type === "hyperbola") {
    const reach = Math.asinh(Math.max(-low, high) / curve.b);
    return [1, -1].map((side) => steps(-reach, reach).map((t) => ({ x: side * curve.a * Math.cosh(t), y: curve.b * Math.sinh(t) })));
  }
  // 정의역이 시작하는 곳을 꼭 넣어 곡선이 잘려 보이지 않게 한다
  const start = curve.type === "root" ? Math.max(from, -curve.b / curve.a) : curve.type === "log" ? Math.max(from, -curve.shift + (to + curve.shift) * 1e-4) : from;
  const parts = curve.type === "rational" ? [[start, curve.p - 1e-3], [curve.p + 1e-3, to]] : [[start, to]];
  return parts.filter(([a, b]) => a < b).map(([a, b]) => steps(a, b).map((x) => ({ x, y: curveValue(curve, x) })));
}

export const GRAPH_SIZE = { width: 300, height: 210 };

/** 화면에 보일 범위와, 좌표를 그림 위의 위치로 바꾸는 함수 */
export function graphLayout(graph: Graph) {
  let [x0, x1] = graph.x;
  let [y0, y1] = graph.y ?? [0, 0];
  if (!graph.y) {
    const ys = tracePoints(graph.curve, graph.x, [0, 0]).flat().map((q) => q.y);
    const [low, high] = [Math.min(0, ...ys), Math.max(0, ...ys)];
    const pad = (high - low) * 0.12 || 1;
    [y0, y1] = [low - pad, high + pad];
  }
  if (graph.equal) {
    const { width, height } = GRAPH_SIZE;
    const scale = Math.min(width / (x1 - x0), height / (y1 - y0));
    const [moreX, moreY] = [(width / scale - (x1 - x0)) / 2, (height / scale - (y1 - y0)) / 2];
    [x0, x1, y0, y1] = [x0 - moreX, x1 + moreX, y0 - moreY, y1 + moreY];
  }
  const at = ({ x, y }: Point): Point => ({ x: ((x - x0) / (x1 - x0)) * GRAPH_SIZE.width, y: ((y1 - y) / (y1 - y0)) * GRAPH_SIZE.height });
  return { x: [x0, x1] as [number, number], y: [y0, y1] as [number, number], at };
}
