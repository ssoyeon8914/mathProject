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
  /** y = base^(x + shift) + up */
  | { type: "exp"; base: number; shift: number; up?: number }
  /** y = log_base (x + shift) + up */
  | { type: "log"; base: number; shift: number; up?: number }
  /** 평균 mean, 표준편차 1인 정규분포 곡선 */
  | { type: "bell"; mean: number }
  /** axis가 x이면 y² = 4px, y이면 x² = 4py. at은 꼭짓점 */
  | { type: "parabola"; axis: "x" | "y"; p: number; at?: Point }
  /** 중심이 (x, y)이고 반지름이 r인 원 */
  | { type: "circle"; x: number; y: number; r: number }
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
  /** 칠하는 부분의 다른 쪽 경계(높은 차수부터 적은 계수). 비우면 x축 */
  shadeTo?: number[];
  axes?: [string, string];
};

export type FunctionCurve = Exclude<GraphCurve, { type: "parabola" | "ellipse" | "hyperbola" | "circle" }>;
export const isFunction = (curve: GraphCurve): curve is FunctionCurve => !["parabola", "ellipse", "hyperbola", "circle"].includes(curve.type);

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
      return curve.base ** (x + curve.shift) + (curve.up ?? 0);
    case "log":
      return Math.log(x + curve.shift) / Math.log(curve.base) + (curve.up ?? 0);
    case "bell":
      return Math.exp(-((x - curve.mean) ** 2) / 2);
  }
}

const SAMPLES = 160;
const steps = (from: number, to: number) => Array.from({ length: SAMPLES + 1 }, (_, i) => from + ((to - from) * i) / SAMPLES);

/** 곡선을 이어진 조각들로 나눈 점들 */
export function tracePoints(curve: GraphCurve, [from, to]: [number, number], [low, high]: [number, number]): Point[][] {
  if (curve.type === "ellipse") return [steps(0, 2 * Math.PI).map((t) => ({ x: curve.a * Math.cos(t), y: curve.b * Math.sin(t) }))];
  if (curve.type === "circle") return [steps(0, 2 * Math.PI).map((t) => ({ x: curve.x + curve.r * Math.cos(t), y: curve.y + curve.r * Math.sin(t) }))];
  if (curve.type === "parabola") {
    const { x: h, y: k } = curve.at ?? { x: 0, y: 0 };
    const reach = curve.axis === "x" ? Math.max(k - low, high - k) : Math.max(h - from, to - h);
    const side = (s: number) => (s * s) / (4 * curve.p);
    return [steps(-reach, reach).map((s) => (curve.axis === "x" ? { x: h + side(s), y: k + s } : { x: h + s, y: k + side(s) }))];
  }
  if (curve.type === "hyperbola") {
    const reach = Math.asinh(Math.max(-low, high) / curve.b);
    return [1, -1].map((side) => steps(-reach, reach).map((t) => ({ x: side * curve.a * Math.cosh(t), y: curve.b * Math.sinh(t) })));
  }
  // 정의역이 시작하는 곳을 꼭 넣어 곡선이 잘려 보이지 않게 한다
  const start = curve.type === "root" && curve.a > 0 ? Math.max(from, -curve.b / curve.a) : curve.type === "log" ? Math.max(from, -curve.shift + (to + curve.shift) * 1e-4) : from;
  const end = curve.type === "root" && curve.a < 0 ? Math.min(to, -curve.b / curve.a) : to;
  const parts = curve.type === "rational" ? [[start, curve.p - 1e-3], [curve.p + 1e-3, to]] : [[start, end]];
  return parts.filter(([a, b]) => a < b).map(([a, b]) => steps(a, b).map((x) => {
    const y = curveValue(curve, x);
    // 정의역의 끝에서는 반올림 오차로 근호 안이 음수가 될 수 있다
    return { x, y: curve.type === "root" && Number.isNaN(y) ? curve.c : y };
  }));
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

/** 이름을 적어 볼 자리. 앞에 있을수록 먼저 고른다 */
const AROUND: [number, number][] = [[0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0]];

/** 점의 이름 자리(그림 위의 위치). 곡선·축·선과 다른 이름에 가장 덜 걸리는 쪽을 고른다 */
export function pointNameSpots(graph: Graph): Point[] {
  if (!graph.points?.length) return [];
  const { x, y, at } = graphLayout(graph);
  const { width, height } = GRAPH_SIZE;
  /** 선을 count칸으로 나눈 점들 */
  const line = (a: Point, b: Point, count = 100) => Array.from({ length: count + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / count, y: a.y + ((b.y - a.y) * i) / count }));
  const origin = at({ x: 0, y: 0 });
  const ink = [
    ...tracePoints(graph.curve, x, y).flatMap((part) => part.map(at).flatMap((q, i, all) => (i ? line(all[i - 1], q, 4) : [q]))),
    ...line({ x: 0, y: origin.y }, { x: width, y: origin.y }), ...line({ x: origin.x, y: 0 }, { x: origin.x, y: height }),
    ...(graph.segments ?? []).flatMap(([a, b]) => line(at(a), at(b))),
    ...(graph.guides ?? []).flatMap((guide) => {
      if ("x" in guide) return line(at({ x: guide.x, y: y[0] }), at({ x: guide.x, y: y[1] }));
      const [slope, through] = "slope" in guide ? [guide.slope, guide.through] : [0, { x: 0, y: guide.y }];
      const [a, b] = x.map((v) => at({ x: v, y: through.y + slope * (v - through.x) }));
      return line(a, b);
    }),
    ...graph.points.map(at),
  ];
  // 축의 이름과 원점 O도 피한다 (자리는 components/GraphVisual.tsx와 같다)
  const taken: Point[] = [{ x: origin.x + 9, y: 8 }, { x: width - 6, y: origin.y + (origin.y > height - 16 ? -10 : 10) }, { x: origin.x - 8, y: origin.y + 9 }];
  const names: Point[] = [];
  for (const point of graph.points) {
    const q = at(point);
    const order = point.y > 0 ? AROUND.map(([u, v]) => [u, -v]) : AROUND;
    const spots = order.map(([u, v]) => ({ x: q.x + u * 12, y: q.y + v * (u ? 11 : 14) }));
    const near = ink.filter((p) => Math.abs(p.x - q.x) < 20 && Math.abs(p.y - q.y) < 24);
    const cost = (s: Point) =>
      near.filter((p) => Math.abs(p.x - s.x) < 7 && Math.abs(p.y - s.y) < 8).length
      + [...taken, ...names].filter((n) => Math.abs(n.x - s.x) < 13 && Math.abs(n.y - s.y) < 14).length * 1000
      + (s.x < 8 || s.x > width - 8 || s.y < 8 || s.y > height - 8 ? 500 : 0);
    const costs = spots.map(cost);
    names.push(spots[costs.indexOf(Math.min(...costs))]);
  }
  return names;
}
