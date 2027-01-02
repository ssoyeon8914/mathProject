import { describe, expect, it } from "vitest";
import { type Graph, curveValue, GRAPH_SIZE, graphLayout, tracePoints } from "@/lib/graph";
import { formula, valueOf } from "@/lib/problems/formula-reader";
import { HIGH1_GENERATORS } from "@/lib/problems/generators-high";
import { HIGH2_GENERATORS } from "@/lib/problems/generators-high2";
import { HIGH3_GENERATORS } from "@/lib/problems/generators-high3";
import type { Difficulty } from "@/types/problem";

const ALL = { ...HIGH1_GENERATORS, ...HIGH2_GENERATORS, ...HIGH3_GENERATORS };
const TOPICS = ["quadratic-inequality", "rational-function", "exp-log-equation", "trig-function", "derivative", "derivative-use", "integral", "conic"];
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

function eachGraph(id: string, check: (graph: Graph, prompt: string) => void) {
  let count = 0;
  for (const d of ["easy", "medium", "hard"] as Difficulty[]) for (let i = 0; i < 300; i++) {
    const p = ALL[id](12, d);
    if (p.visual?.kind !== "graph") continue;
    count++;
    try {
      check(p.visual, p.prompt);
    } catch (error) {
      throw new Error(`${p.prompt} ${JSON.stringify(p.visual)}: ${(error as Error).message}`);
    }
  }
  expect(count, id).toBeGreaterThan(50);
}

describe("그래프 그림", () => {
  it("그림의 곡선은 문제에 적힌 식과 같다", () => {
    for (const id of TOPICS.filter((t) => t !== "conic")) {
      eachGraph(id, ({ curve, x: [from, to] }, t) => {
        const text = (t.match(/(?:이차부등식|부등식|방정식) (.+?) [<>≤=]/) ?? t.match(/(?:f\(x\)|y) = ([^가-힣,?]+)/) ?? t.match(/∫ \((.+)\) dx/) ?? t.match(/속도가 (.+?)(?:이에요|예요)/))![1];
        if (curve.type === "parabola" || curve.type === "ellipse" || curve.type === "hyperbola") throw new Error("함수가 아니다");
        for (const share of [0.07, 0.31, 0.58, 0.83, 0.99]) {
          const x = from + (to - from) * share;
          const [drawn, written] = [curveValue(curve, x), formula(text)({ x, t: x })];
          if (!near(drawn, written) && !(Number.isNaN(drawn) && Number.isNaN(written))) throw new Error(`x = ${x}: 그림 ${drawn}, 식 ${written}`);
        }
      });
    }
  });

  it("이차곡선의 점들은 문제의 방정식을 만족시키고, 초점과 P는 정의에 맞는다", () => {
    eachGraph("conic", (graph, t) => {
      const [left, right] = t.match(/(?:포물선|타원|쌍곡선) (.+?) = ([^가-힣]+?)(?:의| 위)/)!.slice(1);
      const on = (q: { x: number; y: number }) => Math.abs(valueOf(left, { ...q }) - valueOf(right, { ...q })) <= 1e-6 * Math.max(1, q.x * q.x, q.y * q.y);
      const view = graphLayout(graph);
      if (!tracePoints(graph.curve, view.x, view.y).flat().every(on)) throw new Error("곡선이 식과 다르다");
      const find = (label: string) => graph.points?.find((q) => q.label === label);
      const [P, F, G] = [find("P"), find("F"), find("F′")];
      if (P && !on(P)) throw new Error("P가 곡선 위에 없다");
      if (graph.curve.type === "parabola" && F) {
        const q = tracePoints(graph.curve, view.x, view.y)[0][20];
        const along = graph.curve.axis;
        if (!near(Math.hypot(q.x - F.x, q.y - F.y), Math.abs(q[along] + F[along]))) throw new Error("초점이 틀렸다");
      }
      if (graph.curve.type !== "parabola" && F && G) {
        const gaps = tracePoints(graph.curve, view.x, view.y)[0].map((q) => {
          const [a, b] = [Math.hypot(q.x - F.x, q.y - F.y), Math.hypot(q.x - G.x, q.y - G.y)];
          return graph.curve.type === "ellipse" ? a + b : Math.abs(a - b);
        });
        if (!gaps.every((v) => near(v, gaps[0]))) throw new Error("초점이 틀렸다");
      }
    });
  });

  it("곡선과 점·점선이 화면 안에 보이고, 이름에 답이 될 숫자가 없다", () => {
    for (const id of TOPICS) {
      eachGraph(id, (graph) => {
        const { x, y, at } = graphLayout(graph);
        const inside = (q: { x: number; y: number }) => q.x >= 0 && q.x <= GRAPH_SIZE.width && q.y >= 0 && q.y <= GRAPH_SIZE.height;
        const parts = tracePoints(graph.curve, x, y).map((part) => part.map(at));
        if (!parts.flat().every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) throw new Error("그릴 수 없는 점");
        if (!parts.every((part) => part.filter(inside).length >= 8)) throw new Error("곡선이 거의 보이지 않는다");
        for (const q of graph.points ?? []) if (!inside(at(q))) throw new Error(`${q.label}이 화면 밖`);
        for (const g of graph.guides ?? []) {
          if ("x" in g && (g.x < x[0] || g.x > x[1])) throw new Error("세로선이 화면 밖");
          if ("y" in g && (g.y < y[0] || g.y > y[1])) throw new Error("가로선이 화면 밖");
        }
        if ([...(graph.points ?? []), ...(graph.guides ?? [])].some((q) => /\d/.test(q.label ?? ""))) throw new Error("이름에 숫자가 있다");
      });
    }
  });

  it("그림이 곧 답이 되는 문제에는 그래프를 넣지 않는다", () => {
    for (let i = 0; i < 300; i++) {
      const p = ALL["derivative-use"](11, "hard");
      if (p.prompt.includes("실근")) expect(p.visual).toBeUndefined();
    }
  });
});
