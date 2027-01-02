/** 고등 추가 문제 모양(generators-high-shapes.ts)에 붙이는 그림. 문제에 준 수와 이름만 적고, 구하는 것은 ?로 적는다 */
import { boxEdges, project, type SpaceFigure, type Spot } from "@/lib/figure";
import type { Graph, Point } from "@/lib/graph";
import { graph } from "./generators-high";
import { centerGraph } from "./generators-high3";

const P = (x: number, y: number, label: string) => ({ x, y, label });
const value = (c: number[], x: number) => c.reduce((acc, v) => acc * x + v, 0);

/** 다항함수의 그래프. from부터 to까지를 조금 넓혀 보여 준다 */
export function polyGraph(c: number[], from: number, to: number, more: Partial<Graph> = {}) {
  const wide = (to - from) * 0.3;
  return graph({ curve: { type: "poly", c }, x: [from - wide, to + wide], ...more });
}

/** 이차함수의 그래프와 점 P에서 기울기 slope로 접하는 직선. 꼭짓점까지 보여야 곡선이 직선처럼 보이지 않는다 */
export function tangentGraph(c: number[], x: number, slope: number) {
  const top = -c[1] / (2 * c[0]);
  return polyGraph(c, Math.min(x, top) - 1.2, Math.max(x, top) + 1.2, { guides: [{ through: { x, y: value(c, x) }, slope }], points: [P(x, value(c, x), "P")] });
}

/** 이름 붙은 점들을 지나는 직선 */
export function lineGraph([m, n]: [number, number], points: [string, number][]) {
  const xs = points.map(([, x]) => x);
  return polyGraph([m, n], Math.min(...xs), Math.max(...xs), { points: points.map(([label, x]) => P(x, m * x + n, label)) });
}

/** 곡선과 직선 y = mx + n으로 둘러싸인 부분. x축이 멀어도 칠한 곳이 보이게 높이를 맞춘다 */
export function between(curve: number[], line: [number, number], from: number, to: number) {
  const wide = (to - from) * 0.3;
  const ys = Array.from({ length: 41 }, (_, i) => from - wide + ((to - from + 2 * wide) * i) / 40).flatMap((x) => [value(curve, x), value(line, x)]);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const pad = (high - low) * 0.1;
  return polyGraph(curve, from, to, { y: [low - pad, high + pad], guides: [{ through: { x: 0, y: line[1] }, slope: line[0] }], shade: [from, to], shadeTo: line });
}

/** 직선과, 평행이동한 직선(점선). 두 직선이 모두 보이게 잡는다 */
export function movedLine([m, n]: number[], moved: number) {
  const reach = Math.max(Math.abs(n), Math.abs(moved), 2) / Math.abs(m) + 1;
  return graph({ curve: { type: "poly", c: [m, n] }, x: [-reach, reach], guides: [{ through: { x: 0, y: moved }, slope: m }] });
}

/** 평행한 두 직선 ax + by + c = 0, ax + by + d = 0과 그 사이의 거리 */
export function parallelLines(a: number, b: number, c: number, d: number) {
  const size = a * a + b * b;
  const foot = (k: number): Point => ({ x: (-a * k) / size, y: (-b * k) / size });
  const [u, v] = [foot(c), foot(d)];
  const reach = Math.max(2, (Math.abs(c - d) / Math.sqrt(size)) * 0.9);
  const center = { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };
  return graph({ curve: { type: "poly", c: [-a / b, -c / b] }, x: [center.x - reach, center.x + reach], y: [center.y - reach, center.y + reach], equal: true, guides: [{ through: v, slope: -a / b }], segments: [[u, v]] });
}

/** 원과 이름 붙은 점들. 모두 들어오게 잡는다 */
export function circleGraph(x: number, y: number, r: number, points: [string, number, number][], more: Partial<Graph> = {}) {
  const [xs, ys] = [[x - r, x + r, ...points.map((q) => q[1])], [y - r, y + r, ...points.map((q) => q[2])]];
  const pad = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.12;
  return graph({ curve: { type: "circle", x, y, r }, x: [Math.min(...xs) - pad, Math.max(...xs) + pad], y: [Math.min(...ys) - pad, Math.max(...ys) + pad], equal: true, points: points.map(([label, u, v]) => P(u, v, label)), ...more });
}
/** 원 밖의 점 P에서 그은 접선. T는 접점, C는 중심 */
export function tangentLength(x: number, y: number, r: number, px: number, py: number) {
  const far = Math.hypot(px - x, py - y);
  const turn = Math.atan2(py - y, px - x) + Math.acos(r / far);
  const [T, C, Q] = [{ x: x + r * Math.cos(turn), y: y + r * Math.sin(turn) }, { x, y }, { x: px, y: py }];
  return circleGraph(x, y, r, [["P", px, py], ["C", x, y], ["T", T.x, T.y]], { segments: [[Q, T], [C, T], [C, Q]] });
}
/** 원점이 중심인 원과 직선 mx + ny = k가 만나는 두 점 A, B */
export function chordGraph(r: number, m: number, n: number, k: number) {
  const size = m * m + n * n;
  const foot = { x: (m * k) / size, y: (n * k) / size };
  const half = Math.sqrt(r * r - (k * k) / size);
  const [u, v] = [(-n / Math.sqrt(size)) * half, (m / Math.sqrt(size)) * half];
  return circleGraph(0, 0, r, [["A", foot.x + u, foot.y + v], ["B", foot.x - u, foot.y - v]], { guides: [{ through: foot, slope: -m / n }] });
}

/** 두 축과 점근선이 모두 보이는 유리함수 y = k/(x − h) + v */
export function hyperbola(k: number, h: number, v: number, at?: number) {
  const s = Math.max(2.5 * Math.sqrt(Math.abs(k)), 1.25 * Math.abs(h), 1.25 * Math.abs(v), at === undefined ? 0 : 1.3 * Math.max(Math.abs(at - h), Math.abs(k / (at - h))));
  return graph({ curve: { type: "rational", k, p: h, q: v }, x: [h - s, h + s], y: [v - s, v + s], guides: [{ x: h }, { y: v }], points: at === undefined ? undefined : [P(at, k / (at - h) + v, "P")] });
}
/** y = √(ax + b)와 그 위의 점 P */
export function rootGraph(a: number, b: number, x: number, more: Partial<Graph> = {}) {
  const start = -b / a;
  const wide = Math.max(Math.abs(x - start), 1);
  return graph({ curve: { type: "root", a, b, c: 0 }, x: [Math.min(start, x) - wide * 0.4, Math.max(start, x) + wide * 0.4], points: [P(x, Math.sqrt(a * x + b), "P")], ...more });
}

/** 타원 위의 점 P와 두 초점을 이은 삼각형 */
export function focusTriangle(a: number, b: number) {
  const figure = centerGraph("ellipse", a, b, true);
  const c = Math.sqrt(a * a - b * b);
  return graph({ ...figure.visual, segments: [...(figure.visual.segments ?? []), [{ x: -c, y: 0 }, { x: c, y: 0 }]] });
}

/** 정규분포 곡선에서 평균보다 표준편차의 k배 넘게 떨어진 한쪽을 칠한다 */
export const bellTail = (k: number, above: boolean) => graph({ curve: { type: "bell", mean: 10 }, x: [6.6, 13.4], guides: [{ x: 10, label: "평균" }], shade: above ? [10 + k, 13.4] : [6.6, 10 - k], axes: ["X", "y"] });

const space = (figure: SpaceFigure) => ({ visual: { kind: "space" as const, ...figure } });
/** 종이 위에 그린 것처럼 보이는 평면 점 */
const flat = (x: number, y: number): Spot => [0, x, y];
type Edge = SpaceFigure["edges"][number];
const closed = (spots: Spot[], style?: Edge["style"]): Edge[] => spots.map((from, i) => ({ from, to: spots[(i + 1) % spots.length], style }));

/** 이웃한 두 변과 끼인각으로 그린 평행사변형 */
export function slantedBox(x: number, y: number, degree: number) {
  const [u, v] = [y * Math.cos((degree * Math.PI) / 180), y * Math.sin((degree * Math.PI) / 180)];
  const [O, A, B, C] = [flat(0, 0), flat(x, 0), flat(x + u, v), flat(u, v)];
  return space({ margin: 42, points: [{ at: O, label: `${degree}°`, down: degree > 90 }], edges: [{ from: O, to: A, label: `${x}cm` }, { from: A, to: B }, { from: B, to: C }, { from: O, to: C, label: `${y}cm` }] });
}

/** 네 귀퉁이를 잘라 낼 정사각형 종이. 자르는 길이는 답과 관계없이 늘 같은 비율로 그린다 */
export function cutPaper(side: number) {
  const cut = 2.2;
  const inner: Edge[] = [[cut, 0, cut, 10], [10 - cut, 0, 10 - cut, 10], [0, cut, 10, cut], [0, 10 - cut, 10, 10 - cut]].map(([a, b, c, d]) => ({ from: flat(a, b), to: flat(c, d), style: "dash" }));
  return space({ points: [], edges: [{ from: flat(0, 0), to: flat(10, 0), label: `${side}cm` }, ...closed([flat(0, 0), flat(10, 0), flat(10, 10), flat(0, 10)]).slice(1), ...inner] });
}

/** 각 변의 중점을 이어 가는 정사각형 */
export function nestedSquares(side: number) {
  let corners = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const edges: Edge[] = [{ from: flat(0, 0), to: flat(10, 0), label: `${side}cm` }];
  for (let i = 0; i < 5; i++) {
    edges.push(...closed(corners.map(([x, y]) => flat(x, y))));
    corners = corners.map(([x, y], j) => [(x + corners[(j + 1) % 4][0]) / 2, (y + corners[(j + 1) % 4][1]) / 2]);
  }
  return space({ points: [], edges });
}

/** P에서 Q를 거쳐 R까지 가는 바둑판 모양의 길 */
export function roads(a: number, b: number, c: number, e: number) {
  const grid = (x: number, y: number, w: number, h: number): Edge[] => [
    ...Array.from({ length: w + 1 }, (_, i) => ({ from: flat(x + i, y), to: flat(x + i, y + h) })),
    ...Array.from({ length: h + 1 }, (_, i) => ({ from: flat(x, y + i), to: flat(x + w, y + i) })),
  ];
  return space({ points: [{ at: flat(0, 0), label: "P" }, { at: flat(a, b), label: "Q", up: true }, { at: flat(a + c, b + e), label: "R" }], edges: [...grid(0, 0, a, b), ...grid(a, b, c, e)] });
}

/** 세 모서리의 길이를 적은 직육면체와 대각선 */
export function cuboid(edges: number[]) {
  // 가장 긴 모서리를 가로로, 가장 짧은 모서리를 앞뒤로 놓아야 대각선이 잘 보인다
  const [x, z, y] = [...edges].sort((a, b) => a - b);
  const far: Spot = [x, y, z];
  return space({
    points: [], margin: 42,
    edges: [
      ...boxEdges([0, 0, 0], far).map((e) => ({ from: e.from, to: e.to, ...([e.from, e.to].some((q) => q.every((v) => v === 0)) ? { style: "dash" as const } : {}) })),
      { from: [0, 0, 0], to: far, style: "main", label: "?" },
      { from: [x, 0, 0], to: [x, y, 0], label: `${y}cm` }, { from: [0, y, 0], to: [x, y, 0], label: `${x}cm` }, { from: [0, y, 0], to: [0, y, z], label: `${z}cm` },
    ],
  });
}

/** 점 P와 좌표축, 축에 내린 수선의 발 H */
export function axisDistance(at: Spot, axis: number) {
  const foot = at.map((v, i) => (i === axis ? v : 0)) as Spot;
  return space({ points: [{ at, label: "P" }, { at: foot, label: "H" }], edges: [{ from: at, to: foot, style: "main" }], axes: Math.max(...at.map(Math.abs)) * 1.2 });
}
/** 그림에서 두 점이 겹쳐 보이지 않는지 */
export const apart = (from: Spot, to: Spot, size: number) => {
  const [a, b] = [project(from), project(to)];
  return Math.hypot(a.x - b.x, a.y - b.y) > size;
};

/** 평면 α와 60°를 이루는 선분(또는 도형)과 그 정사영 */
export function shadow(size: number, length: boolean) {
  const [w, h] = [5, 5 * Math.sqrt(3)];
  const plane: Spot[] = [[3.5, -2, 0], [-3.5, -2, 0], [-3.5, 8, 0], [3.5, 8, 0]];
  if (length) return space({ points: [], edges: [{ from: [0, 0, 0], to: [0, w, h], label: `${size}cm` }, { from: [0, 0, 0], to: [0, w, 0], style: "main", label: "?" }, { from: [0, w, h], to: [0, w, 0], style: "dash" }], plane, planeLabel: "α" });
  const d = 2.2;
  return space({
    points: [],
    edges: [...closed([[d, 0, 0], [d, w, h], [-d, w, h], [-d, 0, 0]]), { from: [d, w, 0], to: [-d, w, 0], style: "main" }, { from: [d, 0, 0], to: [d, w, 0], style: "main", label: "?" }, { from: [-d, 0, 0], to: [-d, w, 0], style: "main" }, { from: [d, w, h], to: [d, w, 0], style: "dash" }, { from: [-d, w, h], to: [-d, w, 0], style: "dash" }],
    plane, planeLabel: "α",
  });
}

/** 중심이 C인 구를 평면으로 자른 원. 위치 관계만 보여 준다 */
export function slicedBall() {
  const [depth, radius] = [0.6, 0.8];
  // 구의 겉모양이 늘 원이므로, 자른 원도 구 안에 꼭 맞는 납작한 타원으로 그린다
  const ring = Array.from({ length: 40 }, (_, i) => flat(radius * Math.cos((i * Math.PI) / 20), radius * 0.3 * Math.sin((i * Math.PI) / 20) - depth));
  const H: Spot = [0, 0, -depth];
  return space({
    points: [{ at: [0, 0, 0], label: "C" }], sphere: 1,
    edges: [...closed(ring), { from: [0, 0, 0], to: H, style: "dash" }, { from: [0, 0, 0], to: [0, radius, -depth], style: "dash" }, { from: H, to: [0, radius, -depth], style: "main" }],
    // 자른 원 안은 좁아서 반지름이 끝나는 구 바깥쪽에 적는다
    asked: [0, radius + 0.16, -depth],
    plane: [[1.3, -1.3, -depth], [-1.3, -1.3, -depth], [-1.3, 1.3, -depth], [1.3, 1.3, -depth]],
  });
}
