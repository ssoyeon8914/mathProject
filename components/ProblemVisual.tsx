"use client";

import { useState } from "react";
import type { LabeledValue, ProblemVisual as Visual } from "@/types/problem";
import { BoxPlot, Chord, Clock, Inscribed, Isosceles, LShape, Matrices, Parabola, Parallel, Plane, RightTriangle, Scatter, Spinner, Zigzag } from "@/components/FigureVisuals";
import { Space, Triangle, Vectors } from "@/components/GeometryVisuals";
import { GraphFigure } from "@/components/GraphVisual";

/** 그림이 있어야 풀 수 있는 문제인지 (나머지 그림은 풀이를 돕는 것) */
export function needsPicture(visual: Visual): boolean {
  return ["clock", "lengths", "ruler", "chart", "plane", "spinner", "lShape", "parabola", "boxPlot", "scatter", "matrix"].includes(visual.kind);
}

/** 사과 하나. 누르면 몇 번째로 셌는지 숫자가 뜬다. */
function Apple({ label, crossed = false, onTap }: { label?: number; crossed?: boolean; onTap?: () => void }) {
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={!onTap}
      className={`relative h-9 w-9 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff8787,#e03131)] transition active:scale-95 ${
        crossed ? "opacity-35" : ""
      }`}
      aria-label={crossed ? "지운 사과" : label ? `${label}번째 사과` : "사과"}
    >
      <span className="absolute -top-1.5 left-[15px] h-2.5 w-1 rounded bg-[#7a4a1c]" aria-hidden />
      <span className="absolute -top-2 left-[18px] h-2 w-2.5 rounded-[0_8px_0_8px] bg-[#51cf66]" aria-hidden />
      {label !== undefined && (
        <span className="absolute inset-0 flex items-center justify-center font-[family-name:var(--font-display)] text-base text-white">
          {label}
        </span>
      )}
      {crossed && <span className="absolute inset-x-0 top-1/2 h-1 -rotate-45 rounded bg-ink" aria-hidden />}
    </button>
  );
}

/** 사과 그림: 눌러서 하나씩 세어 볼 수 있다 */
function Objects({ op, a, b }: { op: "+" | "−"; a: number; b: number }) {
  // 누른 사과의 순서(1, 2, 3…)
  const [counted, setCounted] = useState<number[]>([]);
  const tap = (i: number) =>
    setCounted((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  const labelOf = (i: number) => (counted.includes(i) ? counted.indexOf(i) + 1 : undefined);

  // 5개씩 한 줄(10칸 틀처럼)로 놓아 세기 쉽게 한다
  const group = "grid justify-items-center gap-1.5 rounded-2xl bg-oops-soft p-2.5";
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${Math.min(Math.max(n, 1), 5)}, auto)` });
  if (op === "+") {
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className={group} style={cols(a)}>
          {Array.from({ length: a }, (_, i) => (
            <Apple key={i} label={labelOf(i)} onTap={() => tap(i)} />
          ))}
        </div>
        <span className="font-[family-name:var(--font-display)] text-2xl leading-none text-ink/65">+</span>
        <div className={group} style={cols(b)}>
          {Array.from({ length: b }, (_, i) => (
            <Apple key={i} label={labelOf(a + i)} onTap={() => tap(a + i)} />
          ))}
        </div>
        <p className="text-xs font-bold text-ink/70">사과를 누르면 하나씩 셀 수 있어요</p>
      </div>
    );
  }
  // 빼기: a개 중 뒤의 b개를 지운 모습
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={group} style={cols(a)}>
        {Array.from({ length: a }, (_, i) =>
          i >= a - b ? <Apple key={i} crossed /> : <Apple key={i} label={labelOf(i)} onTap={() => tap(i)} />,
        )}
      </div>
      <p className="text-xs font-bold text-ink/70">
        {a}개 중 {b}개를 지웠어요. 남은 사과를 세어 봐요
      </p>
    </div>
  );
}

/** 곱셈: each개씩 groups묶음 */
function ArrayGroups({ each, groups }: { each: number; groups: number }) {
  return (
    // 묶음이 많으면 작은 휴대폰에서는 두 줄로 놓는다 (app/globals.css의 quiz-kid-figure)
    <div className={`flex flex-col items-center gap-1.5 ${groups > 4 ? "many-groups" : ""}`}>
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} className="flex gap-1 rounded-full bg-brand-soft px-2 py-1">
          {Array.from({ length: each }, (_, i) => (
            <span key={i} className="h-4 w-4 rounded-full bg-brand-bright" />
          ))}
        </div>
      ))}
      <p className="mt-1 text-xs font-bold text-ink/70">
        {each}개씩 {groups}묶음
      </p>
    </div>
  );
}

/** 분수 막대: 두 분수와 결과를 칸으로 */
function FractionBars({ op, den, a, b }: { op: "+" | "−"; den: number; a: number; b: number }) {
  const bar = (filled: (i: number) => string, label: string) => (
    <div className="flex items-center gap-2">
      <span className="w-12 text-right font-[family-name:var(--font-display)] text-lg text-ink">{label}</span>
      <div className="flex h-8 flex-1 overflow-hidden rounded-lg border-2 border-ink">
        {Array.from({ length: den }, (_, i) => (
          <span key={i} className={`flex-1 border-r-2 border-ink last:border-r-0 ${filled(i)}`} />
        ))}
      </div>
    </div>
  );
  const A = "bg-[#4dabf7]";
  const B = "bg-[#ffd43b]";
  return (
    <div className="flex w-full flex-col gap-2">
      {bar((i) => (i < a ? A : ""), `${a}/${den}`)}
      {bar((i) => (i < b ? B : ""), `${b}/${den}`)}
      {op === "+"
        ? bar((i) => (i < a ? A : i < a + b ? B : ""), "?")
        : bar((i) => (i < a - b ? A : i < a ? "bg-[repeating-linear-gradient(45deg,#fff,#fff_4px,#e5e7eb_4px,#e5e7eb_8px)]" : ""), "?")}
      <p className="text-xs font-bold text-ink/70">
        {op === "+" ? "색칠된 칸을 모두 세어 봐요" : `${a}칸에서 ${b}칸을 빼면 몇 칸이 남을까요?`} (한 칸 = 1/{den})
      </p>
    </div>
  );
}

/** 일차방정식 저울: 양쪽 무게가 같다 */
function Balance({ xCount, ones, right }: { xCount: number; ones: number; right: number }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex w-full items-end justify-between px-1">
        <div className="flex flex-wrap justify-center gap-1">
          {Array.from({ length: xCount }, (_, i) => (
            <span key={`x${i}`} className="flex h-8 w-9 items-center justify-center rounded-lg bg-[#7048e8] text-sm font-black text-white">
              x
            </span>
          ))}
          {Array.from({ length: ones }, (_, i) => (
            <span key={`o${i}`} className="flex h-8 w-5 items-center justify-center rounded-md bg-amber-400 text-xs font-black text-ink">
              1
            </span>
          ))}
        </div>
        <span className="flex h-8 min-w-12 items-center justify-center rounded-lg bg-ink/10 px-2 font-black text-ink">{right}</span>
      </div>
      <div className="mt-1 h-2 w-full rounded bg-ink" />
      <div className="h-10 w-2 bg-ink" />
      <div className="h-2 w-24 rounded bg-ink" />
      <p className="mt-2 text-xs font-bold text-ink/70">양쪽 무게가 같아요. 양쪽에서 똑같이 빼거나 나눠 봐요.</p>
    </div>
  );
}

/** 수 모형: 백 모형(10×10 판)·십 모형(10칸 막대)·낱개 */
function Blocks({ hundreds, tens, ones }: { hundreds: number; tens: number; ones: number }) {
  const cell = "border border-white bg-brand-bright";
  return (
    <div className="flex flex-wrap items-end justify-center gap-4">
      {hundreds > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: hundreds }, (_, i) => (
            <span
              key={i}
              className="h-12 w-12 bg-brand-bright bg-[linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] bg-[size:10%_10%] ring-1 ring-brand"
            />
          ))}
        </div>
      )}
      {tens > 0 && (
        <div className="flex gap-1.5">
          {Array.from({ length: tens }, (_, i) => (
            <span key={i} className="flex flex-col ring-1 ring-brand">
              {Array.from({ length: 10 }, (_, j) => (
                <span key={j} className={`h-2.5 w-2.5 ${cell}`} />
              ))}
            </span>
          ))}
        </div>
      )}
      {ones > 0 && (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: ones }, (_, i) => (
            <span key={i} className={`h-3 w-3 ring-1 ring-brand ${cell}`} />
          ))}
        </div>
      )}
    </div>
  );
}

const BAR_COLORS = ["bg-[#4dabf7]", "bg-[#ffd43b]", "bg-[#63e6be]"];

/** 길이 비교: 왼쪽 끝을 맞춘 칸 띠 */
function Lengths({ items }: { items: LabeledValue[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, i) => (
        <div key={item.label} className="flex items-center gap-2">
          <span className="w-6 font-[family-name:var(--font-display)] text-xl text-ink">{item.label}</span>
          <div className="grid h-8 flex-1 grid-cols-12">
            {Array.from({ length: item.value }, (_, j) => (
              <span key={j} className={`border border-ink/60 ${BAR_COLORS[i % BAR_COLORS.length]}`} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** 자(0~15cm) 위에 놓인 연필 */
function Ruler({ from, to }: { from: number; to: number }) {
  const x = (cm: number) => 10 + cm * 20;
  return (
    <svg viewBox="0 0 320 80" className="w-full" role="img" aria-label="자 위에 놓인 연필">
      <path d={`M${x(from)} 8 H${x(to) - 14} L${x(to)} 17 L${x(to) - 14} 26 H${x(from)} Z`} fill="#ffd43b" stroke="#26283b" strokeWidth="1.5" />
      <path d={`M${x(to) - 5} 13.8 L${x(to)} 17 L${x(to) - 5} 20.2 Z`} fill="#26283b" />
      {[from, to].map((cm) => (
        <line key={cm} x1={x(cm)} x2={x(cm)} y1={8} y2={36} stroke="#e03131" strokeDasharray="3 2" />
      ))}
      <rect x="2" y="36" width="316" height="40" rx="4" fill="#e7f5ff" stroke="#26283b" strokeWidth="1.5" />
      {Array.from({ length: 16 }, (_, cm) => (
        <g key={cm}>
          <line x1={x(cm)} x2={x(cm)} y1={36} y2={50} stroke="#26283b" strokeWidth="1.5" />
          <text x={x(cm)} y={65} textAnchor="middle" fontSize="12" fontWeight="700" fill="#26283b">
            {cm}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** ○ 그래프: 항목마다 ○를 한 줄로 */
function DotChart({ items }: { items: LabeledValue[] }) {
  return (
    <div className="flex flex-col divide-y divide-surface-line">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2 py-1.5">
          <span className="w-16 shrink-0 text-right text-sm font-bold text-ink">{item.label}</span>
          <div className="flex gap-1.5">
            {Array.from({ length: item.value }, (_, i) => (
              <span key={i} className="h-5 w-5 rounded-full border-[3px] border-brand" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** 그림그래프: 큰 그림은 10, 작은 그림은 1 */
function Pictograph({ items, unit }: { items: LabeledValue[]; unit: string }) {
  const big = "h-6 w-6 rounded-full bg-brand";
  const small = "h-3 w-3 rounded-full bg-brand-bright";
  return (
    <div>
      <div className="flex flex-col divide-y divide-surface-line">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2 py-2">
            <span className="w-16 shrink-0 text-right text-sm font-bold text-ink">{item.label}</span>
            <div className="flex flex-wrap items-center gap-1">
              {Array.from({ length: Math.floor(item.value / 10) }, (_, i) => (
                <span key={`b${i}`} className={big} />
              ))}
              {Array.from({ length: item.value % 10 }, (_, i) => (
                <span key={`s${i}`} className={small} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 flex items-center justify-end gap-1.5 text-xs font-bold text-ink/70">
        <span className={big} /> 10{unit} <span className={`ml-2 ${small}`} /> 1{unit}
      </p>
    </div>
  );
}

/** 막대그래프·꺾은선그래프: 눈금 한 칸은 step */
function AxisChart({ style, items, unit, step }: { style: "bars" | "line"; items: LabeledValue[]; unit: string; step: number }) {
  const rows = Math.max(...items.map((i) => i.value)) / step + 1;
  const slot = 270 / items.length;
  const x = (i: number) => 40 + slot * (i + 0.5);
  const y = (v: number) => 165 - (v / step / rows) * 140;
  return (
    <svg viewBox="0 0 320 190" className="w-full" role="img" aria-label={style === "bars" ? "막대그래프" : "꺾은선그래프"}>
      {Array.from({ length: rows + 1 }, (_, r) => (
        <g key={r}>
          <line x1="40" x2="310" y1={y(r * step)} y2={y(r * step)} stroke={r ? "#dde2ee" : "#26283b"} />
          <text x="34" y={y(r * step) + 4} textAnchor="end" fontSize="10" fill="#26283b">
            {r * step}
          </text>
        </g>
      ))}
      {style === "bars" ? (
        items.map((item, i) => (
          <rect key={item.label} x={x(i) - 15} y={y(item.value)} width="30" height={y(0) - y(item.value)} className="fill-brand-bright" />
        ))
      ) : (
        <>
          <polyline points={items.map((item, i) => `${x(i)},${y(item.value)}`).join(" ")} fill="none" className="stroke-brand" strokeWidth="2.5" />
          {items.map((item, i) => (
            <circle key={item.label} cx={x(i)} cy={y(item.value)} r="4" className="fill-brand" />
          ))}
        </>
      )}
      {items.map((item, i) => (
        <text key={item.label} x={x(i)} y="182" textAnchor="middle" fontSize="12" fontWeight="700" fill="#26283b">
          {item.label}
        </text>
      ))}
      <text x="4" y="12" fontSize="10" fill="#26283b">({unit})</text>
    </svg>
  );
}

/** 띠그래프: 전체 100%를 항목 비율대로 나눈 띠 */
function Band({ items }: { items: LabeledValue[] }) {
  const colors = ["#a5d8ff", "#ffec99", "#b2f2bb", "#ffc9c9"];
  return (
    <div className="flex h-16 w-full overflow-hidden rounded-lg border-2 border-ink" role="img" aria-label="띠그래프">
      {items.map((item, i) => (
        <div
          key={item.label}
          className="flex flex-col items-center justify-center border-r-2 border-ink text-xs leading-tight font-bold text-ink last:border-r-0"
          style={{ width: `${item.value}%`, background: colors[i % colors.length] }}
        >
          <span>{item.label}</span>
          <span>{item.value}%</span>
        </div>
      ))}
    </div>
  );
}

function Chart({ visual }: { visual: Extract<Visual, { kind: "chart" }> }) {
  const { style, items, unit = "", step = 1 } = visual;
  if (style === "dots") return <DotChart items={items} />;
  if (style === "histogram") return <Histogram items={items} />;
  if (style === "pictograph") return <Pictograph items={items} unit={unit} />;
  if (style === "band") return <Band items={items} />;
  return <AxisChart style={style} items={items} unit={unit} step={step} />;
}

/** 히스토그램: label은 계급의 시작 값, 계급의 크기는 모두 같다 */
function Histogram({ items }: { items: LabeledValue[] }) {
  const top = Math.max(...items.map((i) => i.value));
  const width = Number(items[1].label) - Number(items[0].label);
  const edges = [...items.map((i) => Number(i.label)), Number(items[items.length - 1].label) + width];
  const x = (i: number) => 34 + i * 52;
  const y = (v: number) => 20 + (1 - v / top) * 140;
  return (
    <svg viewBox="0 0 320 190" className="w-full" role="img" aria-label="히스토그램">
      {Array.from({ length: top + 1 }, (_, v) => (
        <g key={v}>
          <line x1={x(0)} x2={x(items.length)} y1={y(v)} y2={y(v)} stroke="#dde2ee" />
          <text x={x(0) - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#26283b">
            {v}
          </text>
        </g>
      ))}
      {items.map((item, i) => (
        <rect key={item.label} x={x(i)} y={y(item.value)} width={52} height={y(0) - y(item.value)} className="fill-brand-bright stroke-ink" fillOpacity="0.75" />
      ))}
      {edges.map((edge, i) => (
        <text key={edge} x={x(i)} y={175} textAnchor="middle" fontSize="11" fontWeight="700" fill="#26283b">
          {edge}
        </text>
      ))}
      <text x="4" y="12" fontSize="10" fill="#26283b">(명)</text>
      <text x="316" y="188" textAnchor="end" fontSize="10" fill="#26283b">(점)</text>
    </svg>
  );
}

const DRAWN_KINDS = ["graph", "triangle", "vectors", "space"];
/** 눈금 숫자를 읽어야 해서 덜 줄이는 그림 */
const TICKED_KINDS = ["scatter", "plane", "parabola"];

/** compact: 휴대폰에서 문제와 자판이 한 화면에 들어오게 낮게 그린다 */
export function ProblemVisual({ visual, compact = false }: { visual: Visual; compact?: boolean }) {
  const size = DRAWN_KINDS.includes(visual.kind) ? "max-sm:[&>svg]:max-w-[16rem]" : TICKED_KINDS.includes(visual.kind) ? "max-sm:[&_svg]:max-h-[15rem]" : "max-sm:[&_svg]:max-h-[12rem]";
  const small = compact ? `max-sm:p-2 ${size}` : "";
  return (
    <div className={`rounded-3xl bg-white p-4 shadow-[0_3px_0_var(--color-surface-line)] ${small}`} aria-label="그림으로 보기">
      {visual.kind === "objects" && <Objects op={visual.op} a={visual.a} b={visual.b} />}
      {visual.kind === "array" && <ArrayGroups each={visual.each} groups={visual.groups} />}
      {visual.kind === "balance" && <Balance xCount={visual.xCount} ones={visual.ones} right={visual.right} />}
      {visual.kind === "clock" && <Clock hour={visual.hour} minute={visual.minute} />}
      {visual.kind === "blocks" && <Blocks hundreds={visual.hundreds} tens={visual.tens} ones={visual.ones} />}
      {visual.kind === "lengths" && <Lengths items={visual.items} />}
      {visual.kind === "ruler" && <Ruler from={visual.from} to={visual.to} />}
      {visual.kind === "chart" && <Chart visual={visual} />}
      {visual.kind === "spinner" && <Spinner sectors={visual.sectors} />}
      {visual.kind === "lShape" && (
        <LShape width={visual.width} height={visual.height} cutWidth={visual.cutWidth} cutHeight={visual.cutHeight} />
      )}
      {visual.kind === "plane" && <Plane x={visual.x} y={visual.y} label={visual.label} slope={visual.slope} />}
      {visual.kind === "parallel" && <Parallel given={visual.given} x={visual.x} />}
      {visual.kind === "zigzag" && <Zigzag a={visual.a} b={visual.b} />}
      {visual.kind === "isosceles" && <Isosceles apexAngle={visual.apexAngle} apex={visual.apex} base={visual.base} />}
      {visual.kind === "rightTriangle" && <RightTriangle width={visual.width} height={visual.height} labels={visual.labels} corners={visual.corners} />}
      {visual.kind === "parabola" && <Parabola a={visual.a} h={visual.h} k={visual.k} mark={visual.mark} />}
      {visual.kind === "chord" && <Chord half={visual.half} gap={visual.gap} labels={visual.labels} />}
      {visual.kind === "inscribed" && <Inscribed angle={visual.angle} labels={visual.labels} />}
      {visual.kind === "boxPlot" && <BoxPlot min={visual.min} q1={visual.q1} median={visual.median} q3={visual.q3} max={visual.max} />}
      {visual.kind === "triangle" && <Triangle figure={visual} />}
      {visual.kind === "vectors" && <Vectors figure={visual} />}
      {visual.kind === "space" && <Space figure={visual} />}
      {visual.kind === "graph" && <GraphFigure graph={visual} />}
      {visual.kind === "matrix" && <Matrices items={visual.items} />}
      {visual.kind === "scatter" && <Scatter dots={visual.dots} />}
      {visual.kind === "fractionBars" && (
        <FractionBars op={visual.op} den={visual.den} a={visual.a} b={visual.b} />
      )}
    </div>
  );
}
