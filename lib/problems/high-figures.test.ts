import { describe, expect, it } from "vitest";
import { fit, project, type SpaceFigure, type Spot, triangleCorners } from "@/lib/figure";
import { curveValue, GRAPH_SIZE, type Graph, graphLayout, isFunction, type Point, pointNameSpots, tracePoints } from "@/lib/graph";
import { valueOf } from "@/lib/problems/formula-reader";
import { fitsLevel, HIGH_SHAPES } from "@/lib/problems/generators-high-shapes";
import type { Difficulty, Problem } from "@/types/problem";

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const spot = (t: string, name: string) => t.match(new RegExp(`${name}\\(([^)]+)\\)`))?.[1].split(", ").map((v) => valueOf(v, { k: 0 }));
type Must = (ok: boolean, what: string) => void;

/** 단원별로 그림이 있는 모양의 수 */
const DRAWN: Record<string, number> = {
  matrix: 3, "quadratic-inequality": 4, "line-equation": 4, "circle-equation": 4, "rational-function": 4, "exp-log-equation": 3, "trig-function": 1, "sine-cosine-law": 4,
  derivative: 1, "derivative-use": 2, integral: 2, "repeated-permutation": 1, "normal-distribution": 1, "sequence-limit": 1, "transcendental-derivative": 1, "integration-technique": 1,
  conic: 4, vector: 3, "space-coordinate": 4,
};

function each(check: (p: Problem, must: Must) => void, ids = Object.keys(HIGH_SHAPES)) {
  for (const id of ids) for (const shape of HIGH_SHAPES[id]) for (const d of (["easy", "medium", "hard"] as Difficulty[]).filter((v) => fitsLevel(shape, v))) for (let n = 0; n < 150; n++) {
    const p = shape.make(id, d);
    check(p, (ok, what) => {
      if (!ok) throw new Error(`${what}: ${p.prompt} → ${p.answer} ${JSON.stringify(p.visual)}`);
    });
  }
}
const eachGraph = (check: (g: Graph, p: Problem, must: Must) => void, ids?: string[]) => each((p, must) => {
  if (p.visual?.kind === "graph") check(p.visual, p, must);
}, ids);
const named = (g: Graph, name: string) => g.points?.find((q) => q.label === name);

describe("고등 추가 문제 모양의 그림", () => {
  it("그림을 넣기로 한 모양에 모두 그림이 있고, 답이 보이는 문제에는 없다", () => {
    for (const [id, shapes] of Object.entries(HIGH_SHAPES)) {
      const drawn = shapes.filter((s) => Array.from({ length: 40 }, () => s.make(id, (["easy", "medium", "hard"] as Difficulty[]).find((d) => fitsLevel(s, d))!)).some((p) => p.visual));
      expect(drawn.length, id).toBe(DRAWN[id] ?? 0);
    }
    each((p, must) => must(!/이루는 각의 크기는 몇 도|사분면의 각일까요/.test(p.prompt) || !p.visual, "모양으로 답이 보인다"), ["vector", "trig-function"]);
  });

  it("그림에 적힌 수는 모두 문제에 준 수다", () => {
    each((p, must) => {
      const v = p.visual;
      if (!v || v.kind === "matrix") return;
      const labels = v.kind === "graph" ? [...(v.points ?? []), ...(v.guides ?? [])].map((q) => q.label)
        : v.kind === "triangle" ? Object.values(v.labels) : v.kind === "vectors" ? v.arrows.map((q) => q.label) : v.kind === "space" ? [...v.points, ...v.edges].map((q) => q.label) : ["99999"];
      for (const label of labels) for (const n of label?.match(/\d+/g) ?? []) must(new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p.prompt), `문제에 없는 수 ${n}`);
    });
  });

  it("그래프의 곡선·점·점선이 화면 안에 보인다", () => {
    eachGraph((g, _p, must) => {
      const { x, y, at } = graphLayout(g);
      const inside = (q: Point) => q.x >= 0 && q.x <= GRAPH_SIZE.width && q.y >= 0 && q.y <= GRAPH_SIZE.height;
      const parts = tracePoints(g.curve, x, y).map((part) => part.map(at));
      must(parts.flat().every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)), "그릴 수 없는 점");
      must(parts.every((part) => part.filter(inside).length >= 8), "곡선이 거의 보이지 않는다");
      must((g.points ?? []).every((q) => inside(at(q))), "점이 화면 밖");
      g.points?.forEach((a, i) => g.points!.slice(i + 1).forEach((b) => must(gap(at(a), at(b)) >= 12, "점이 겹쳐 보인다")));
      for (const guide of g.guides ?? []) {
        if ("x" in guide) must(guide.x > x[0] && guide.x < x[1], "세로선이 화면 밖");
        else if ("y" in guide) must(guide.y > y[0] && guide.y < y[1], "가로선이 화면 밖");
        else must(Array.from({ length: 61 }, (_, i) => x[0] + ((x[1] - x[0]) * i) / 60).filter((v) => inside(at({ x: v, y: guide.through.y + guide.slope * (v - guide.through.x) }))).length >= 5, "직선이 거의 보이지 않는다");
      }
    });
  });

  it("점의 이름은 화면 안에서 서로, 그리고 곡선과 겹치지 않는다", () => {
    let [names, touching] = [0, 0];
    eachGraph((g, _p, must) => {
      const { x, y, at } = graphLayout(g);
      const spots = pointNameSpots(g);
      const curve = tracePoints(g.curve, x, y).flat().map(at);
      spots.forEach((s, i) => {
        must(s.x >= 4 && s.x <= GRAPH_SIZE.width - 4 && s.y >= 4 && s.y <= GRAPH_SIZE.height - 4, "이름이 화면 밖");
        must(spots.slice(i + 1).every((n) => Math.abs(n.x - s.x) >= 9 || Math.abs(n.y - s.y) >= 11), "이름이 겹친다");
        names++;
        if (curve.some((q) => Math.abs(q.x - s.x) < 4 && Math.abs(q.y - s.y) < 5)) touching++;
      });
    });
    expect(names).toBeGreaterThan(1000);
    // 선이 몰린 곳에서는 드물게 스칠 수 있다
    expect(touching / names).toBeLessThan(0.02);
  });

  it("함수의 그래프는 문제에 적힌 식과 같다", () => {
    let checked = 0;
    eachGraph(({ curve, x: [from, to] }, p, must) => {
      if (!isFunction(curve) || curve.type === "bell") return;
      const t = p.prompt;
      const got = Number(p.answer);
      const moved = t.match(/유리함수 y = (.+)\/x의 그래프를 x축의 방향으로 (.+)만큼, y축의 방향으로 (.+)만큼/);
      const body = moved ? `${moved[1]}/(x − (${moved[2]})) + (${moved[3]})`
        : (t.match(/이차부등식 (.+) 0의 해/)?.[1].replace(" <", "") ?? t.match(/이차부등식 (x²) [<≤]/)?.[1] ?? t.match(/, (x².+) ≤ 0을/)?.[1] ?? t.match(/높이가 \((.+)\)m/)?.[1] ?? t.match(/방정식 (.+) = /)?.[1] ?? t.match(/부등식 (\(.+) > /)?.[1] ?? t.match(/∫ (.+) dx/)?.[1] ?? t.match(/(?:f\(x\)|y) = ([^가-힣,?]+)/)?.[1]);
      if (!body) return;
      const shift = Number(t.match(/이차부등식 x² [<≤] (\d+)/)?.[1] ?? 0);
      // 구하는 상수가 하나이면 답을 넣어 본다. 둘이면 건너뛴다
      if (/a.*b/.test(body) && /[ab]/.test(body)) return;
      checked++;
      for (const share of [0.07, 0.31, 0.58, 0.83, 0.97]) {
        const x = from + (to - from) * share;
        const [drawn, written] = [curveValue(curve, x), valueOf(body, { x, t: x, a: got }) - shift];
        must(near(drawn, written) || (!Number.isFinite(drawn) && !Number.isFinite(written)), `x = ${x}: 그림 ${drawn}, 식 ${written}`);
      }
    });
    expect(checked).toBeGreaterThan(3000);
  });

  it("직선·원·접선의 점들은 문제의 좌표와 같고, 잰 길이가 답과 맞는다", () => {
    eachGraph((g, p, must) => {
      const t = p.prompt;
      const got = Number(p.answer);
      for (const name of ["A", "B", "C", "P"]) {
        const [q, given] = [named(g, name), spot(t, name)];
        if (q && given) must(near(q.x, given[0]) && near(q.y, name === "C" ? got : given[1]), `${name}가 다르다`);
      }
      const length = g.segments?.[0] && gap(...g.segments[0]);
      if (t.includes("두 직선")) must(near(length!, got), "두 직선 사이의 거리가 다르다");
      if (g.curve.type !== "circle") return;
      const { r } = g.curve;
      if (t.includes("반지름의 길이는")) must(near(r, got), "반지름이 다르다");
      if (t.includes("사이의 거리의")) must(near(length! + (t.includes("최댓값") ? r : -r), got), "거리가 다르다");
      if (t.includes("접선의 길이")) must(near(length!, got) && near(gap(...g.segments![1]), r), "접선이 다르다");
      const line = g.guides?.[0];
      if (t.includes("선분 AB")) must(near(gap(named(g, "A")!, named(g, "B")!), got) && near(Math.hypot(named(g, "A")!.x, named(g, "A")!.y), r), "현이 다르다");
      if (t.includes("접선의 기울기")) must(line !== undefined && "slope" in line && near(line.slope, valueOf(p.answer)), "접선의 기울기가 다르다");
    }, ["line-equation", "circle-equation", "transcendental-derivative"]);
  });

  it("넓이를 칠한 그림은 두 곡선이 만나는 곳까지 칠한다", () => {
    eachGraph((g, p, must) => {
      if (!g.shadeTo || !isFunction(g.curve)) return;
      const c = g.curve;
      must(g.shade!.every((v) => near(curveValue(c, v), g.shadeTo![0] * v + g.shadeTo![1])), "만나는 점이 다르다");
      must(near((g.shade![1] - g.shade![0]) ** 3 / 6, valueOf(p.answer)), "넓이가 다르다");
    }, ["integral"]);
  });

  it("삼각형은 준 길이대로 그리고, 외접원이 꼭짓점을 지난다", () => {
    each((p, must) => {
      if (p.visual?.kind !== "triangle") return;
      const { A, B, C, O, radius } = triangleCorners(p.visual);
      const sides = [gap(B, C), gap(A, C), gap(A, B)];
      const R = p.prompt.match(/반지름이 (\d+)cm이고/);
      if (R) must(near(radius, Number(R[1])) && near(sides[0], Number(p.answer)) && [A, B, C].every((q) => near(gap(q, O), radius)), "외접원이 다르다");
      const lengths = p.prompt.match(/길이가 (\d+)cm, (\d+)cm, (\d+)cm/);
      if (lengths) must(sides.every((v, i) => near(v, Number(lengths[i + 1]))) && near((sides[0] * A.y) / 2, Number(p.answer)), "세 변이 다르다");
    }, ["sine-cosine-law"]);
  });

  it("이차곡선의 점들은 문제의 방정식을 만족시킨다", () => {
    eachGraph((g, p, must) => {
      const t = p.prompt;
      const [left, right] = (t.match(/(?:포물선|타원) ([^가-힣]+?) = ([^가-힣]+?)의/) ?? t.match(/(?:타원이|방정식은) ([^가-힣]+?) = ([^가-힣]+?)(?:일|예요)/))!.slice(1);
      const { x, y } = graphLayout(g);
      for (const q of tracePoints(g.curve, x, y).flat()) {
        const all = { ...q, k: Number(p.answer) };
        must(Math.abs(valueOf(left, all) - valueOf(right, all)) <= 1e-6 * Math.max(1, q.x * q.x, q.y * q.y), "곡선이 식과 다르다");
      }
      if (/초점의 [xy]좌표/.test(t)) must(near(named(g, "F")![t.includes("x좌표") ? "x" : "y"], Number(p.answer)), "초점이 다르다");
    }, ["conic"]);
  });

  it("벡터와 공간 그림은 문제의 위치·길이와 맞고, 점이 겹쳐 보이지 않는다", () => {
    each((p, must) => {
      const t = p.prompt;
      const v = p.visual;
      if (v?.kind === "vectors") {
        const [first, second] = v.arrows;
        if (t.includes("향하는")) must(near(t.includes("x성분") ? first.x : first.y, Number(p.answer)), "성분이 다르다");
        if (t.includes("평행한 직선")) {
          const end = v.dashes![0][1];
          must(near(end.y, Number(p.answer)) && near(end.x, valueOf(t.match(/점 \((.+), k\)/)![1])), "직선의 끝이 다르다");
        }
        if (t.includes("|a + b|")) must(near(first.x * second.x + first.y * second.y, Number(p.answer)), "내적이 다르다");
      }
      if (v?.kind !== "space") return;
      const figure: SpaceFigure = v;
      const all: Spot[] = [...figure.points.map((q) => q.at), ...figure.edges.flatMap((e) => [e.from, e.to]), ...(figure.plane ?? [])];
      must(all.flat().every(Number.isFinite), "그릴 수 없는 점");
      const axes = figure.axes ?? 0;
      const ends: Spot[] = axes ? [1, -0.35].flatMap((s): Spot[] => [[s * axes, 0, 0], [0, s * axes, 0], [0, 0, s * axes]]) : [];
      const { at } = fit([...all, ...ends].map(project), 300, 200, 20);
      const shown = figure.points.map((q) => at(project(q.at)));
      shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => must(gap(a, b) >= 12, "점이 겹쳐 보인다")));
      const main = figure.edges.find((e) => e.style === "main");
      const size = main && Math.hypot(...main.from.map((w, i) => w - main.to[i]));
      if (/대각선|축 사이/.test(t)) must(near(size!, Number(p.answer)), "구하는 길이가 다르다");
      if (main && /대각선/.test(t)) must(gap(at(project(main.from)), at(project(main.to))) >= 30, "대각선이 짧게 보인다");
    }, ["vector", "space-coordinate", "sine-cosine-law", "sequence-limit", "repeated-permutation", "derivative-use"]);
  });
});
