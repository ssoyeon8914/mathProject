import type { ReactNode } from "react";

/** 시계·좌표평면·도형 그림 (SVG). 각도와 변의 비율은 문제의 수에 맞춰 그린다. */

const INK = "#26283b";
const MARK = "#e03131";

type Point = { x: number; y: number };

const radians = (degree: number) => (degree * Math.PI) / 180;

/** 중심에서 방향(도, 오른쪽이 0°·위쪽이 90°)으로 distance만큼 떨어진 점 */
function toward(center: Point, degree: number, distance: number): Point {
  return { x: center.x + Math.cos(radians(degree)) * distance, y: center.y - Math.sin(radians(degree)) * distance };
}

function Figure({ label, viewBox, children, narrow = false }: { label: string; viewBox: string; children: ReactNode; narrow?: boolean }) {
  return (
    <svg viewBox={viewBox} className={`mx-auto w-full ${narrow ? "max-w-[220px]" : "max-w-sm"}`} role="img" aria-label={label}>
      {children}
    </svg>
  );
}

function Segment({ from, to, color = INK, width = 2 }: { from: Point; to: Point; color?: string; width?: number }) {
  return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

function Label({ at, children, color = INK, size = 14 }: { at: Point; children: ReactNode; color?: string; size?: number }) {
  return (
    <text x={at.x} y={at.y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fill={color}>
      {children}
    </text>
  );
}

/** 각 표시: start°에서 end°까지의 호와 글자. 각이 좁으면 글자를 멀리 둔다 */
function AngleMark({ at, start, end, text }: { at: Point; start: number; end: number; text: string }) {
  const color = text === "x" || text === "?" ? MARK : INK;
  const from = toward(at, start, 16);
  const to = toward(at, end, 16);
  const size = end - start;
  return (
    <>
      <path d={`M${from.x} ${from.y} A16 16 0 ${size > 180 ? 1 : 0} 0 ${to.x} ${to.y}`} fill="none" stroke={color} strokeWidth="2" />
      <Label at={toward(at, (start + end) / 2, size < 50 ? 44 : 33)} color={color}>
        {text}
      </Label>
    </>
  );
}

export function Clock({ hour, minute }: { hour: number; minute: number }) {
  const center = { x: 100, y: 100 };
  // 12시가 위쪽(90°), 시계 방향으로 돈다
  const at = (turn: number, distance: number) => toward(center, 90 - turn * 360, distance);
  return (
    <Figure label="시계" viewBox="0 0 200 200" narrow>
      <circle cx="100" cy="100" r="95" fill="white" stroke={INK} strokeWidth="5" />
      {Array.from({ length: 60 }, (_, i) => (
        <Segment key={i} from={at(i / 60, 91)} to={at(i / 60, i % 5 ? 87 : 83)} width={i % 5 ? 1 : 2.5} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <Label key={i} at={at((i + 1) / 12, 70)} size={18}>
          {i + 1}
        </Label>
      ))}
      <Segment from={center} to={at(((hour % 12) + minute / 60) / 12, 36)} width={8} />
      <Segment from={center} to={at(minute / 60, 58)} color="#1971c2" width={4} />
      <circle cx="100" cy="100" r="6" fill={INK} />
    </Figure>
  );
}

export function Plane({ x, y, label, slope }: { x: number; y: number; label: string; slope?: number }) {
  const at = (px: number, py: number): Point => ({ x: 120 + px * 17, y: 120 - py * 17 });
  const ticks = Array.from({ length: 13 }, (_, i) => i - 6);
  const point = at(x, y);
  // 직선은 좌표평면 안쪽까지만
  const reach = slope === undefined ? 0 : Math.min(6.4, 6.4 / Math.abs(slope));
  return (
    <Figure label="좌표평면" viewBox="0 0 240 240">
      {ticks.map((t) => (
        <g key={t}>
          <Segment from={at(t, -6)} to={at(t, 6)} color="#dde2ee" width={1} />
          <Segment from={at(-6, t)} to={at(6, t)} color="#dde2ee" width={1} />
        </g>
      ))}
      <Segment from={at(-6.5, 0)} to={at(6.5, 0)} width={1.5} />
      <Segment from={at(0, -6.5)} to={at(0, 6.5)} width={1.5} />
      <Label at={at(6.7, -0.6)} size={11}>x</Label>
      <Label at={at(0.6, 6.5)} size={11}>y</Label>
      <Label at={at(-0.4, -0.5)} size={9}>O</Label>
      {ticks.filter((t) => t !== 0 && t % 2 === 0).map((t) => (
        <g key={t}>
          <Label at={at(t, -0.5)} size={9}>{t < 0 ? `−${-t}` : t}</Label>
          <Label at={at(-0.5, t)} size={9}>{t < 0 ? `−${-t}` : t}</Label>
        </g>
      ))}
      {slope !== undefined && <Segment from={at(-reach, -reach * slope)} to={at(reach, reach * slope)} color="#1971c2" width={2.5} />}
      <circle cx={point.x} cy={point.y} r="4.5" fill={MARK} />
      <Label at={{ x: point.x + (x > 0 ? 11 : -11), y: point.y - 10 }} color={MARK}>{label}</Label>
    </Figure>
  );
}

export function Parallel({ given, x }: { given: number; x: "corresponding" | "alternate" | "interior" }) {
  // 오른쪽 위로 뻗는 쪽이 l, m과 이루는 각
  const angle = x === "interior" ? 180 - given : given;
  const shift = 40 / Math.tan(radians(angle));
  const upper = { x: 160 + shift, y: 55 };
  const lower = { x: 160 - shift, y: 135 };
  const mark = { corresponding: [0, angle], alternate: [180, 180 + angle], interior: [180 + angle, 360] }[x];
  return (
    <Figure label="평행한 두 직선과 한 직선" viewBox="0 0 320 190">
      <Segment from={{ x: 15, y: 55 }} to={{ x: 290, y: 55 }} />
      <Segment from={{ x: 15, y: 135 }} to={{ x: 290, y: 135 }} />
      <Label at={{ x: 304, y: 55 }}>l</Label>
      <Label at={{ x: 304, y: 135 }}>m</Label>
      <Segment from={toward(upper, angle, 45 / Math.sin(radians(angle)))} to={toward(lower, angle + 180, 45 / Math.sin(radians(angle)))} />
      <AngleMark at={upper} start={mark[0]} end={mark[1]} text={`${given}°`} />
      <AngleMark at={lower} start={0} end={angle} text="x" />
    </Figure>
  );
}

export function Zigzag({ a, b }: { a: number; b: number }) {
  const bend = { x: 90, y: 95 };
  const upper = { x: bend.x + 65 / Math.tan(radians(a)), y: 30 };
  const lower = { x: bend.x + 65 / Math.tan(radians(b)), y: 160 };
  return (
    <Figure label="평행한 두 직선 사이에서 꺾인 선" viewBox="0 0 320 190">
      <Segment from={{ x: 15, y: 30 }} to={{ x: 290, y: 30 }} />
      <Segment from={{ x: 15, y: 160 }} to={{ x: 290, y: 160 }} />
      <Label at={{ x: 304, y: 30 }}>l</Label>
      <Label at={{ x: 304, y: 160 }}>m</Label>
      <Segment from={upper} to={bend} />
      <Segment from={bend} to={lower} />
      <AngleMark at={upper} start={180} end={180 + a} text={`${a}°`} />
      <AngleMark at={lower} start={180 - b} end={180} text={`${b}°`} />
      <AngleMark at={bend} start={-b} end={a} text="x" />
    </Figure>
  );
}

export function Isosceles({ apexAngle, apex, base }: { apexAngle: number; apex: string; base: string }) {
  // 200×130 안에 들어오게 맞춘다
  const slope = Math.tan(radians(apexAngle / 2));
  const height = Math.min(130, 110 / slope);
  const half = height * slope;
  const top = { x: 150, y: 25 };
  const left = { x: 150 - half, y: 25 + height };
  const right = { x: 150 + half, y: 25 + height };
  const baseAngle = (180 - apexAngle) / 2;
  return (
    <Figure label="이등변삼각형 ABC" viewBox="0 0 300 180">
      <path d={`M${top.x} ${top.y} L${left.x} ${left.y} L${right.x} ${right.y} Z`} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <Label at={{ x: top.x, y: top.y - 13 }}>A</Label>
      <Label at={{ x: left.x - 12, y: left.y + 6 }}>B</Label>
      <Label at={{ x: right.x + 12, y: right.y + 6 }}>C</Label>
      <AngleMark at={top} start={270 - apexAngle / 2} end={270 + apexAngle / 2} text={apex} />
      <AngleMark at={left} start={0} end={baseAngle} text={base} />
    </Figure>
  );
}

export function RightTriangle({ width, height, labels }: { width: number; height: number; labels: { width: string; height: string; hypotenuse: string } }) {
  const scale = Math.min(190 / width, 130 / height);
  const [w, h] = [width * scale, height * scale];
  const corner = { x: 150 - w / 2, y: 150 };
  const color = (text: string) => (text === "?" ? MARK : INK);
  return (
    <Figure label="직각삼각형" viewBox="0 0 300 180">
      <path d={`M${corner.x} ${corner.y} H${corner.x + w} L${corner.x} ${corner.y - h} Z`} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${corner.x + 10} ${corner.y} V${corner.y - 10} H${corner.x}`} fill="none" stroke={INK} />
      <Label at={{ x: corner.x + w / 2, y: corner.y + 16 }} color={color(labels.width)}>{labels.width}</Label>
      <Label at={{ x: corner.x - 26, y: corner.y - h / 2 }} color={color(labels.height)}>{labels.height}</Label>
      <Label at={{ x: corner.x + w / 2 + 24, y: corner.y - h / 2 - 12 }} color={color(labels.hypotenuse)}>{labels.hypotenuse}</Label>
    </Figure>
  );
}

const SPINNER_COLORS: Record<string, string> = { 빨강: "#ff8787", 파랑: "#74c0fc", 노랑: "#ffe066" };

/** 똑같이 나눈 회전판. 색을 구별하기 어려워도 풀 수 있게 칸마다 색 이름 첫 글자를 쓴다 */
export function Spinner({ sectors }: { sectors: string[] }) {
  const center = { x: 100, y: 105 };
  const size = 360 / sectors.length;
  return (
    <Figure label={`회전판: ${sectors.join(", ")}`} viewBox="0 0 200 200" narrow>
      {sectors.map((color, i) => {
        const from = toward(center, i * size, 88);
        const to = toward(center, (i + 1) * size, 88);
        return (
          <g key={i}>
            <path d={`M${center.x} ${center.y} L${from.x} ${from.y} A88 88 0 0 0 ${to.x} ${to.y} Z`} fill={SPINNER_COLORS[color]} stroke={INK} strokeWidth="2" />
            <Label at={toward(center, (i + 0.5) * size, 62)}>{color[0]}</Label>
          </g>
        );
      })}
      <circle cx={center.x} cy={center.y} r="6" fill={INK} />
      <path d="M100 30 L90 6 H110 Z" fill={INK} />
    </Figure>
  );
}

/** ㄱ자 도형: 길이를 적은 변으로 넓이를 구할 수 있게 큰 직사각형과 잘라 낸 부분의 길이를 모두 적는다 */
export function LShape({ width, height, cutWidth, cutHeight }: { width: number; height: number; cutWidth: number; cutHeight: number }) {
  const scale = Math.min(200 / width, 130 / height);
  const [w, h, cw, ch] = [width, height, cutWidth, cutHeight].map((n) => n * scale);
  const [left, top] = [150 - w / 2, 22];
  return (
    <Figure label="직사각형의 한쪽 모퉁이를 잘라 낸 도형" viewBox="0 0 300 180">
      <path d={`M${left} ${top} h${w - cw} v${ch} h${cw} v${h - ch} h${-w} Z`} fill="#e7f5ff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${left + w - cw} ${top} h${cw} v${ch}`} fill="none" stroke={INK} strokeDasharray="4 3" />
      <Label at={{ x: left + w / 2, y: top + h + 14 }} size={12}>{width}cm</Label>
      <Label at={{ x: left - 22, y: top + h / 2 }} size={12}>{height}cm</Label>
      <Label at={{ x: left + w - cw / 2, y: top - 11 }} size={12}>{cutWidth}cm</Label>
      <Label at={{ x: left + w + 22, y: top + ch / 2 }} size={12}>{cutHeight}cm</Label>
    </Figure>
  );
}
