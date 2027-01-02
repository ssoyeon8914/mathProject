import type { ReactNode } from "react";
import { fit, project, type SpaceFigure, type Spot, triangleCorners, type TriangleFigure, type VectorFigure } from "@/lib/figure";
import type { Point } from "@/lib/graph";

const INK = "#26283b";
const LINE = "#1971c2";
const MARK = "#e03131";
const GUIDE = "#868e96";
const WIDTH = 300;
const HEIGHT = 200;

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mx-auto w-full max-w-sm" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

function Line({ from, to, color = INK, width = 2, dash = false }: { from: Point; to: Point; color?: string; width?: number; dash?: boolean }) {
  return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash ? "4 4" : undefined} />;
}

/** 선과 겹쳐도 읽히게 둘레를 희게 하고, 그림 밖으로 잘리지 않게 안쪽으로 당긴다 */
function Name({ at, children, color = INK, size = 13 }: { at: Point; children: string; color?: string; size?: number }) {
  const half = 3 + children.length * size * 0.32;
  const x = Math.min(WIDTH - half, Math.max(half, at.x));
  const y = Math.min(HEIGHT - 9, Math.max(9, at.y));
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fill={color} stroke="white" strokeWidth="3.5" paintOrder="stroke">
      {children}
    </text>
  );
}

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** q를 center에서 먼 쪽으로 distance만큼 옮긴 점 */
function away(q: Point, center: Point, distance: number): Point {
  const size = Math.hypot(q.x - center.x, q.y - center.y) || 1;
  return { x: q.x + ((q.x - center.x) / size) * distance, y: q.y + ((q.y - center.y) / size) * distance };
}
/** 글자의 가로 반 길이 */
const halfWidth = (text: string) => text.length * 4;
/** 꼭짓점 이름 자리: 옆으로 갈수록 글자 길이만큼 더 띄운다 */
function nameAt(q: Point, center: Point, text: string): Point {
  const size = Math.hypot(q.x - center.x, q.y - center.y) || 1;
  return away(q, center, 11 + (Math.abs(q.x - center.x) / size) * (halfWidth(text) - 3));
}
/** 변의 이름 자리: 변에 수직인 방향으로, center의 반대쪽 */
function beside(a: Point, b: Point, center: Point, text: string): Point {
  const m = middle(a, b);
  const size = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [nx, ny] = [-(b.y - a.y) / size, (b.x - a.x) / size];
  const side = nx * (m.x - center.x) + ny * (m.y - center.y) < 0 ? -1 : 1;
  const distance = 11 + Math.abs(nx) * (halfWidth(text) - 2);
  return { x: m.x + nx * side * distance, y: m.y + ny * side * distance };
}
const toward = (from: Point, to: Point, distance: number) => away(from, to, -distance);
const path = (points: Point[]) => points.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");

/** 꼭짓점 at에서 두 점을 향한 각의 표시: 직각이면 네모, 아니면 호 */
function Corner({ at, to, and, square, color = INK, size = 16 }: { at: Point; to: Point; and: Point; square: boolean; color?: string; size?: number }) {
  const [p, q] = [toward(at, to, size), toward(at, and, size)];
  if (square) return <polyline points={path([p, { x: p.x + q.x - at.x, y: p.y + q.y - at.y }, q])} fill="none" stroke={color} strokeWidth="1.5" />;
  const turn = (to.x - at.x) * (and.y - at.y) - (to.y - at.y) * (and.x - at.x) > 0 ? 1 : 0;
  return <path d={`M${p.x} ${p.y} A${size} ${size} 0 0 ${turn} ${q.x} ${q.y}`} fill="none" stroke={color} strokeWidth="1.5" />;
}

export function Triangle({ figure }: { figure: TriangleFigure }) {
  const corners = triangleCorners(figure);
  const { O, radius } = corners;
  const around = figure.circle ? [{ x: O.x - radius, y: O.y - radius }, { x: O.x + radius, y: O.y + radius }] : [];
  // 기운 변의 길이가 그림 밖으로 밀리지 않게 글자 길이만큼 좌우를 비운다
  const side = Math.max(26, ...[figure.labels.b, figure.labels.c].map((text) => 2 * halfWidth(text ?? "") + 12));
  const { at, scale } = fit([corners.A, corners.B, corners.C, ...around], WIDTH, HEIGHT, 26, side);
  const [A, B, C, center] = [corners.A, corners.B, corners.C, O].map(at);
  const inside = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
  const { labels } = figure;
  const mark = Math.min(16, 0.5 * scale * Math.min(figure.a, figure.b, figure.c), 0.7 * (Math.max(B.y, C.y) - A.y));
  const nameOf = (corner: string, angle?: string) => (angle ? `${corner} ${angle}` : corner);
  const color = (text: string) => (text.includes("?") || text.includes("□") ? MARK : INK);
  return (
    <Frame label="삼각형">
      {figure.circle && (
        <>
          <circle cx={center.x} cy={center.y} r={radius * scale} fill="none" stroke={GUIDE} strokeWidth="1.6" />
          <Line from={center} to={B} color={MARK} dash />
          <circle cx={center.x} cy={center.y} r="3" fill={MARK} />
        </>
      )}
      <polygon points={path([A, B, C])} fill={LINE} fillOpacity="0.1" stroke={LINE} strokeWidth="2.5" strokeLinejoin="round" />
      {labels.A && <Corner at={A} to={B} and={C} square={labels.A === "90°"} size={mark} />}
      {labels.B && <Corner at={B} to={A} and={C} square={labels.B === "90°"} size={mark} />}
      {figure.circle && <Name at={beside(center, B, inside, "R")} color={MARK}>R</Name>}
      <Name at={nameAt(A, inside, nameOf("A", labels.A))}>{nameOf("A", labels.A)}</Name>
      <Name at={nameAt(B, inside, nameOf("B", labels.B))}>{nameOf("B", labels.B)}</Name>
      <Name at={away(C, inside, 13)}>C</Name>
      {labels.a && <Name at={beside(B, C, inside, labels.a)} color={color(labels.a)}>{labels.a}</Name>}
      {labels.b && <Name at={beside(A, C, inside, labels.b)} color={color(labels.b)}>{labels.b}</Name>}
      {labels.c && <Name at={beside(A, B, inside, labels.c)} color={color(labels.c)}>{labels.c}</Name>}
    </Frame>
  );
}

function ArrowLine({ from, to, color }: { from: Point; to: Point; color: string }) {
  const size = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [ux, uy] = [(to.x - from.x) / size, (to.y - from.y) / size];
  const head = Math.min(10, size * 0.5);
  const base = { x: to.x - ux * head, y: to.y - uy * head };
  return (
    <>
      <Line from={from} to={base} color={color} width={2.4} />
      <polygon points={path([to, { x: base.x - uy * head * 0.45, y: base.y + ux * head * 0.45 }, { x: base.x + uy * head * 0.45, y: base.y - ux * head * 0.45 }])} fill={color} />
    </>
  );
}

export function Vectors({ figure }: { figure: VectorFigure }) {
  const zero = { x: 0, y: 0 };
  const ends = figure.arrows.map((arrow) => ({ from: arrow.from ?? zero, to: { x: (arrow.from?.x ?? 0) + arrow.x, y: (arrow.from?.y ?? 0) + arrow.y } }));
  // 화살표 끝의 이름이 길면 그만큼 옆으로 띄우고 좌우를 비운다
  const side = Math.max(26, ...figure.arrows.map((arrow) => (arrow.label.length > 2 ? 2 * halfWidth(arrow.label) + 12 : 0)));
  const { at } = fit([zero, ...ends.flatMap((e) => [e.from, e.to]), ...(figure.spots ?? []), ...(figure.dashes ?? []).flat()], WIDTH, HEIGHT, 26, side);
  const origin = at(zero);
  const [first, second] = ends.map((e) => at(e.to));
  return (
    <Frame label="벡터">
      {figure.axes && (
        <>
          <Line from={{ x: 6, y: origin.y }} to={{ x: WIDTH - 6, y: origin.y }} color={GUIDE} width={1.2} />
          <Line from={{ x: origin.x, y: 6 }} to={{ x: origin.x, y: HEIGHT - 6 }} color={GUIDE} width={1.2} />
          <Name at={{ x: WIDTH - 8, y: origin.y + 11 }} size={12}>x</Name>
          <Name at={{ x: origin.x + 10, y: 9 }} size={12}>y</Name>
        </>
      )}
      {figure.dashes?.map(([from, to], i) => <Line key={i} from={at(from)} to={at(to)} color={GUIDE} width={1.6} dash />)}
      {figure.angle && <Corner at={origin} to={first} and={second} square={figure.angle === "90°"} size={figure.angle === "90°" ? 12 : 20} />}
      {ends.map(({ from, to }, i) => (
        <ArrowLine key={i} from={at(from)} to={at(to)} color={figure.arrows[i].result ? MARK : LINE} />
      ))}
      {figure.angle && figure.angle !== "90°" && <Name at={toward(origin, middle(toward(origin, first, 10), toward(origin, second, 10)), 36)}>{figure.angle}</Name>}
      {figure.spots?.map((spot) => (
        <g key={spot.label}>
          <circle cx={at(spot).x} cy={at(spot).y} r="3.5" fill={INK} />
          <Name at={away(at(spot), origin, 13)}>{spot.label}</Name>
        </g>
      ))}
      <Name at={figure.axes ? { x: origin.x - 9, y: origin.y + 10 } : away(origin, middle(toward(origin, first, 10), toward(origin, second ?? first, 10)), 11)} size={12}>O</Name>
      {ends.map(({ from, to }, i) => (
        <Name key={i} at={nameAt(at(to), at(from), figure.arrows[i].label)} color={figure.arrows[i].result ? MARK : LINE} size={14}>{figure.arrows[i].label}</Name>
      ))}
    </Frame>
  );
}

const AXES: [string, Spot][] = [["x", [1, 0, 0]], ["y", [0, 1, 0]], ["z", [0, 0, 1]]];

export function Space({ figure }: { figure: SpaceFigure }) {
  const { points, edges, plane = [], axes = 0, sphere = 0 } = figure;
  const ends = axes ? AXES.flatMap(([, way]) => [1, -0.35].map((s) => way.map((v) => v * s * axes) as Spot)) : [];
  const ball = [{ x: -sphere, y: -sphere }, { x: sphere, y: sphere }];
  const { at, scale } = fit([...[...points.map((q) => q.at), ...edges.flatMap((e) => [e.from, e.to]), ...plane, ...ends].map(project), ...(sphere ? ball : [])], WIDTH, HEIGHT, figure.margin ?? 20);
  const show = (spot: Spot) => at(project(spot));
  const spots = points.map((q) => show(q.at));
  const around = spots.length > 1 || sphere > 0 ? spots : edges.flatMap((e) => [show(e.from), show(e.to)]);
  const center = { x: around.reduce((s, q) => s + q.x, 0) / around.length, y: around.reduce((s, q) => s + q.y, 0) / around.length };
  const origin = show([0, 0, 0]);
  // 한 직선 위의 그림에서도 변의 이름이 늘 아래쪽에 오게 기준점을 조금 올린다
  const above = { x: center.x, y: center.y - 1 };
  return (
    <Frame label="공간 그림">
      {plane.length > 0 && <polygon points={path(plane.map(show))} fill={LINE} fillOpacity="0.12" stroke={LINE} strokeOpacity="0.4" />}
      {figure.planeLabel && <Name at={toward(show(plane[0]), show(plane[2]), 16)} color={LINE}>{figure.planeLabel}</Name>}
      {ends.length > 0 && AXES.map(([name], i) => (
        <g key={name}>
          <Line from={show(ends[2 * i + 1])} to={show(ends[2 * i])} color={GUIDE} width={1.2} />
          <Name at={away(show(ends[2 * i]), origin, 8)} size={12}>{name}</Name>
        </g>
      ))}
      {sphere > 0 && (
        <>
          <circle cx={origin.x} cy={origin.y} r={sphere * scale} fill={LINE} fillOpacity="0.08" stroke={LINE} strokeWidth="2.2" />
          <ellipse cx={origin.x} cy={origin.y} rx={sphere * scale} ry={sphere * scale * 0.3} fill="none" stroke={GUIDE} strokeWidth="1.4" strokeDasharray="4 4" />
        </>
      )}
      {edges.map((edge, i) => (
        <Line key={i} from={show(edge.from)} to={show(edge.to)} color={edge.style === "main" ? MARK : edge.style === "dash" ? GUIDE : LINE} width={edge.style === "dash" ? 1.4 : 2.4} dash={edge.style === "dash"} />
      ))}
      {edges.map((edge, i) => edge.label && <Name key={i} at={beside(show(edge.from), show(edge.to), above, edge.label)} color={edge.style === "main" ? MARK : INK}>{edge.label}</Name>)}
      {figure.asked && <Name at={show(figure.asked)} color={MARK}>?</Name>}
      {points.map((point, i) => (
        <g key={point.label}>
          <circle cx={spots[i].x} cy={spots[i].y} r="3.5" fill={INK} />
          <Name at={point.up ? { x: spots[i].x - 4, y: spots[i].y - 13 } : point.down ? { x: spots[i].x, y: spots[i].y + 13 } : away(spots[i], spots.length > 1 ? center : above, 13)}>{point.label}</Name>
        </g>
      ))}
    </Frame>
  );
}
