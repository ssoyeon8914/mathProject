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

const PLANE_TICKS = Array.from({ length: 13 }, (_, i) => i - 6);
/** 좌표평면(−6~6)의 점을 그림 위의 위치로 */
const planeAt = (px: number, py: number): Point => ({ x: 120 + px * 17, y: 120 - py * 17 });

function PlaneGrid({ children }: { children: ReactNode }) {
  const at = planeAt;
  return (
    <Figure label="좌표평면" viewBox="0 0 240 240">
      {PLANE_TICKS.map((t) => (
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
      {PLANE_TICKS.filter((t) => t !== 0 && t % 2 === 0).map((t) => (
        <g key={t}>
          <Label at={at(t, -0.5)} size={9}>{t < 0 ? `−${-t}` : t}</Label>
          <Label at={at(-0.5, t)} size={9}>{t < 0 ? `−${-t}` : t}</Label>
        </g>
      ))}
      {children}
    </Figure>
  );
}

export function Plane({ x, y, label, slope }: { x: number; y: number; label: string; slope?: number }) {
  const point = planeAt(x, y);
  // 직선은 좌표평면 안쪽까지만
  const reach = slope === undefined ? 0 : Math.min(6.4, 6.4 / Math.abs(slope));
  return (
    <PlaneGrid>
      {slope !== undefined && <Segment from={planeAt(-reach, -reach * slope)} to={planeAt(reach, reach * slope)} color="#1971c2" width={2.5} />}
      <circle cx={point.x} cy={point.y} r="4.5" fill={MARK} />
      <Label at={{ x: point.x + (x > 0 ? 11 : -11), y: point.y - 10 }} color={MARK}>{label}</Label>
    </PlaneGrid>
  );
}

export function Parabola({ a, h, k, mark }: { a: number; h: number; k: number; mark?: Point }) {
  // 좌표평면 안에 들어오는 x만 그린다
  const edge = a > 0 ? 6.4 : -6.4;
  const reach = Math.sqrt((edge - k) / a);
  const points = Array.from({ length: 41 }, (_, i) => h - reach + (reach * i) / 20)
    .filter((x) => Math.abs(x) <= 6.4)
    .map((x) => planeAt(x, a * (x - h) ** 2 + k));
  const at = mark && planeAt(mark.x, mark.y);
  return (
    <PlaneGrid>
      <polyline points={points.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#1971c2" strokeWidth="2.5" strokeLinejoin="round" />
      {mark && at && (
        <>
          <circle cx={at.x} cy={at.y} r="4.5" fill={MARK} />
          <Label at={{ x: at.x + (mark.x > h ? 13 : -13), y: at.y }} color={MARK}>P</Label>
        </>
      )}
    </PlaneGrid>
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

export function RightTriangle({ width, height, labels, corners }: {
  corners?: { right: string; acute: string; top: string };
  width: number; height: number; labels: { width: string; height: string; hypotenuse: string } }) {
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
      {corners && (
        <>
          <Label at={{ x: corner.x - 11, y: corner.y + 9 }}>{corners.right}</Label>
          <Label at={{ x: corner.x + w + 8 + corners.acute.length * 4, y: corner.y + 9 }}>{corners.acute}</Label>
          <Label at={{ x: corner.x, y: corner.y - h - 11 }}>{corners.top}</Label>
        </>
      )}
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

/** 원의 현 AB와 중심 O에서 내린 수선 */
export function Chord({ half, gap, labels }: { half: number; gap: number; labels: { radius: string; gap: string; chord: string } }) {
  const scale = 78 / Math.hypot(half, gap);
  const center = { x: 110, y: 92 };
  const foot = { x: center.x, y: center.y + gap * scale };
  const [a, b] = [{ x: center.x - half * scale, y: foot.y }, { x: center.x + half * scale, y: foot.y }];
  const color = (text: string) => (text === "?" ? MARK : INK);
  return (
    <Figure label="원과 현" viewBox="0 0 220 200">
      <circle cx={center.x} cy={center.y} r="78" fill="none" stroke={INK} strokeWidth="2" />
      <Segment from={a} to={b} />
      <Segment from={center} to={foot} />
      <Segment from={center} to={b} />
      <path d={`M${foot.x - 8} ${foot.y} v-8 h8`} fill="none" stroke={INK} />
      <circle cx={center.x} cy={center.y} r="3" fill={INK} />
      <Label at={{ x: center.x - 4, y: center.y - 11 }}>O</Label>
      <Label at={{ x: a.x - 10, y: a.y + 6 }}>A</Label>
      <Label at={{ x: b.x + 10, y: b.y + 6 }}>B</Label>
      <Label at={{ x: (center.x + b.x) / 2 + 16, y: (center.y + b.y) / 2 - 9 }} size={12} color={color(labels.radius)}>{labels.radius}</Label>
      <Label at={{ x: center.x - 18, y: (center.y + foot.y) / 2 }} size={12} color={color(labels.gap)}>{labels.gap}</Label>
      <Label at={{ x: center.x, y: 188 }} size={12} color={color(labels.chord)}>{`AB = ${labels.chord}`}</Label>
    </Figure>
  );
}

/** 호 AB(아래쪽)에 대한 중심각과 원주각 */
export function Inscribed({ angle, labels }: { angle: number; labels: { center: string; edge: string } }) {
  const center = { x: 110, y: 100 };
  const [a, b] = [toward(center, 270 - angle, 80), toward(center, 270 + angle, 80)];
  const top = toward(center, 90, 80);
  return (
    <Figure label="원주각과 중심각" viewBox="0 0 220 205">
      <circle cx={center.x} cy={center.y} r="80" fill="none" stroke={INK} strokeWidth="2" />
      {[a, b].map((q, i) => (
        <g key={i}>
          <Segment from={top} to={q} />
          <Segment from={center} to={q} color="#1971c2" />
          <Label at={toward(center, i ? 270 + angle : 270 - angle, 92)}>{i ? "B" : "A"}</Label>
        </g>
      ))}
      {/* 중심각을 적지 않은 그림은 이등변삼각형 OAB의 밑각을 묻는다 */}
      {!labels.center && <Segment from={a} to={b} color="#1971c2" />}
      <circle cx={center.x} cy={center.y} r="3" fill={INK} />
      <Label at={{ x: center.x, y: center.y - 11 }}>O</Label>
      <Label at={{ x: top.x, y: top.y - 11 }}>P</Label>
      <AngleMark at={top} start={270 - angle / 2} end={270 + angle / 2} text={labels.edge} />
      {labels.center && <AngleMark at={center} start={270 - angle} end={270 + angle} text={labels.center} />}
    </Figure>
  );
}

/** 상자그림: 0~20 눈금 위에 최솟값·사분위수·최댓값 */
export function BoxPlot({ min, q1, median, q3, max }: { min: number; q1: number; median: number; q3: number; max: number }) {
  const x = (v: number) => 20 + v * 14;
  return (
    <Figure label="상자그림" viewBox="0 0 320 130">
      {Array.from({ length: 21 }, (_, v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1="15" y2="100" stroke="#dde2ee" />
          {v % 2 === 0 && <Label at={{ x: x(v), y: 114 }} size={11}>{v}</Label>}
        </g>
      ))}
      <Segment from={{ x: x(0), y: 100 }} to={{ x: x(20), y: 100 }} width={1.5} />
      <Segment from={{ x: x(min), y: 55 }} to={{ x: x(q1), y: 55 }} />
      <Segment from={{ x: x(q3), y: 55 }} to={{ x: x(max), y: 55 }} />
      <rect x={x(q1)} y="33" width={x(q3) - x(q1)} height="44" fill="#d0ebff" stroke={INK} strokeWidth="2" />
      <Segment from={{ x: x(median), y: 33 }} to={{ x: x(median), y: 77 }} color={MARK} width={3} />
      {[min, max].map((v) => (
        <Segment key={v} from={{ x: x(v), y: 45 }} to={{ x: x(v), y: 65 }} />
      ))}
    </Figure>
  );
}

/** 산점도: 국어(가로)·영어(세로) 1~10점 */
export function Scatter({ dots }: { dots: Point[] }) {
  const at = (x: number, y: number): Point => ({ x: 34 + x * 20, y: 224 - y * 20 });
  const marks = Array.from({ length: 11 }, (_, i) => i);
  return (
    <Figure label="산점도" viewBox="0 0 250 262">
      {marks.map((v) => (
        <g key={v}>
          <Segment from={at(v, 0)} to={at(v, 10)} color={v ? "#dde2ee" : INK} width={1} />
          <Segment from={at(0, v)} to={at(10, v)} color={v ? "#dde2ee" : INK} width={1} />
          <Label at={{ x: at(v, 0).x, y: 236 }} size={10}>{v}</Label>
          {v > 0 && <Label at={{ x: 23, y: at(0, v).y }} size={10}>{v}</Label>}
        </g>
      ))}
      <Label at={{ x: 134, y: 252 }} size={11}>국어(점)</Label>
      <Label at={{ x: 28, y: 9 }} size={11}>영어(점)</Label>
      {dots.map((q) => (
        <circle key={`${q.x},${q.y}`} cx={at(q.x, q.y).x} cy={at(q.x, q.y).y} r="5" fill="#1971c2" />
      ))}
    </Figure>
  );
}

/** 행렬: 이름 = [수의 배열] */
export function Matrices({ items }: { items: { name: string; rows: number[][] }[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
      {items.map(({ name, rows }) => (
        <div key={name} className="flex items-center gap-2 text-lg font-bold" role="img" aria-label={`행렬 ${name}: ${rows.map((row) => row.join(", ")).join(" / ")}`}>
          <span>{name} =</span>
          <div className="relative px-3 py-1">
            <span className="absolute inset-y-0 left-0 w-1.5 border-2 border-r-0 border-ink" />
            <span className="absolute inset-y-0 right-0 w-1.5 border-2 border-l-0 border-ink" />
            <div className="grid gap-x-4 gap-y-1 text-center tabular-nums" style={{ gridTemplateColumns: `repeat(${rows[0].length}, auto)` }}>
              {rows.flat().map((v, i) => (
                <span key={i}>{v < 0 ? `−${-v}` : v}</span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
