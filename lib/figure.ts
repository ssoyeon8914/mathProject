/** 삼각형·벡터·공간 그림의 자료와 좌표 계산 (그리기는 components/GeometryVisuals.tsx) */
import type { Point } from "@/lib/graph";

/** 세 변의 길이대로 그린 삼각형. 이름은 문제에 준 것만 적는다 */
export type TriangleFigure = {
  a: number;
  b: number;
  c: number;
  labels: Partial<Record<"A" | "B" | "a" | "b" | "c", string>>;
  /** 외접원과 반지름 R */
  circle?: boolean;
};

export type Arrow = { x: number; y: number; label: string; from?: Point; result?: boolean };
export type VectorFigure = {
  arrows: Arrow[];
  dashes?: [Point, Point][];
  /** 앞의 두 화살표가 이루는 각: 글 또는 직각 표시 */
  angle?: string;
  axes?: boolean;
  /** 이름을 적는 점 */
  spots?: (Point & { label: string })[];
};

export type Spot = [number, number, number];
export type SpaceFigure = {
  /** up: 이름을 점 위에 적는다 (선 위의 점), down: 바로 아래에 적는다 */
  points: { at: Spot; label: string; up?: boolean; down?: boolean }[];
  /** main: 구하는 길이, dash: 보조선 */
  edges: { from: Spot; to: Spot; style?: "main" | "dash"; label?: string }[];
  /** 옅게 칠한 평면 */
  plane?: Spot[];
  planeLabel?: string;
  /** 구하는 길이의 ?를 변 옆이 아니라 여기에 적는다 */
  asked?: Spot;
  /** 좌표축의 길이 */
  axes?: number;
  /** 그림 둘레의 여백(기본 20). 바깥쪽에 길이를 적을 때 넓힌다 */
  margin?: number;
  /** 원점을 중심으로 하는 구의 반지름 */
  sphere?: number;
};

/** x축은 왼쪽 아래(앞), y축은 오른쪽, z축은 위쪽으로 보이게 옮긴다 */
export const project = ([x, y, z]: Spot): Point => ({ x: y - 0.45 * x, y: z - 0.35 * x });

/** 점들이 모두 들어오게 크기를 맞추고(side: 좌우 여백), 위쪽이 +인 좌표를 그림 위의 위치로 바꾸는 함수를 만든다 */
export function fit(points: Point[], width: number, height: number, margin: number, side = margin) {
  const [xs, ys] = [points.map((q) => q.x), points.map((q) => q.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((width - 2 * side) / (x1 - x0 || 1), (height - 2 * margin) / (y1 - y0 || 1));
  const at = (q: Point): Point => ({ x: width / 2 + (q.x - (x0 + x1) / 2) * scale, y: height / 2 - (q.y - (y0 + y1) / 2) * scale });
  return { at, scale };
}

/** B를 원점, C를 x축 위에 놓은 세 꼭짓점 */
export function triangleCorners({ a, b, c }: Pick<TriangleFigure, "a" | "b" | "c">) {
  const x = (a * a + c * c - b * b) / (2 * a);
  const A = { x, y: Math.sqrt(Math.max(0, c * c - x * x)) };
  const radius = (a * b * c) / (2 * a * A.y);
  const up = Math.sign(b * b + c * c - a * a) || 0;
  const O = { x: a / 2, y: up * Math.sqrt(Math.max(0, radius * radius - (a * a) / 4)) };
  return { A, B: { x: 0, y: 0 }, C: { x: a, y: 0 }, O, radius };
}

/** 모서리가 좌표축과 나란한 상자의 열두 모서리 (a와 b는 마주 보는 꼭짓점) */
export function boxEdges(a: Spot, b: Spot): { from: Spot; to: Spot; style: "dash" }[] {
  const corner = (bits: number): Spot => [bits & 1 ? b[0] : a[0], bits & 2 ? b[1] : a[1], bits & 4 ? b[2] : a[2]];
  return [0, 1, 2, 3, 4, 5, 6, 7].flatMap((bits) => [1, 2, 4].filter((axis) => !(bits & axis)).map((axis) => ({ from: corner(bits), to: corner(bits | axis), style: "dash" as const })));
}
