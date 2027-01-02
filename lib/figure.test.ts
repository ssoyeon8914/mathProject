import { describe, expect, it } from "vitest";
import { fit, project, type SpaceFigure, triangleCorners, type TriangleFigure, type VectorFigure } from "@/lib/figure";
import { HIGH2_GENERATORS } from "@/lib/problems/generators-high2";
import { HIGH3_GENERATORS } from "@/lib/problems/generators-high3";
import { valueOf } from "@/lib/problems/formula-reader";
import type { Difficulty, Problem } from "@/types/problem";

const ALL = { ...HIGH2_GENERATORS, ...HIGH3_GENERATORS };
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
const distance = (p: number[], q: number[]) => Math.hypot(...p.map((v, i) => v - q[i]));
const coordinates = (t: string, name: string) => t.match(new RegExp(`${name}(?: = )?\\(([^)]+)\\)`))?.[1].split(", ");

function each(id: string, check: (p: Problem, must: (ok: boolean, what: string) => void) => void) {
  for (const d of ["easy", "medium", "hard"] as Difficulty[]) for (let i = 0; i < 400; i++) {
    const p = ALL[id](12, d);
    check(p, (ok, what) => {
      if (!ok) throw new Error(`${what}: ${p.prompt} → ${p.answer} ${JSON.stringify(p.visual)}`);
    });
  }
}
/** 이름에 적힌 수는 모두 문제에 준 수여야 한다 (답을 적지 않는다) */
const givenOnly = (labels: (string | undefined)[], prompt: string) => labels.every((label) => (label?.match(/\d+/g) ?? []).every((n) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(prompt)));

describe("삼각형 그림", () => {
  it("문제에 준 변과 각대로 그리고, 답이 보이는 문제에는 넣지 않는다", () => {
    each("sine-cosine-law", (p, must) => {
      if (p.prompt.includes("몇 도")) return must(!p.visual, "모양으로 답이 보인다");
      must(p.visual?.kind === "triangle", "그림이 없다");
      const figure = p.visual as unknown as TriangleFigure;
      const { A, B, C, O, radius } = triangleCorners(figure);
      const sides: Record<string, number> = { a: Math.hypot(B.x - C.x, B.y - C.y), b: Math.hypot(A.x - C.x, A.y - C.y), c: Math.hypot(A.x - B.x, A.y - B.y) };
      const angle = (x: number, y: number, z: number) => (Math.acos((y * y + z * z - x * x) / (2 * y * z)) * 180) / Math.PI;
      const angles: Record<string, number> = { A: angle(sides.a, sides.b, sides.c), B: angle(sides.b, sides.a, sides.c) };
      for (const [, name, size] of p.prompt.matchAll(/([ABabc]) = (\d+)(?:°|cm)/g)) {
        must(near(sides[name] ?? angles[name], Number(size)), `${name}이 다르다`);
        must(figure.labels[name as "a"]?.startsWith(size) === true, `${name}의 이름이 없다`);
      }
      if (p.prompt.includes("a는 몇")) must(near(sides.a, Number(p.answer)), "구하는 변이 다르다");
      if (figure.circle) {
        must(near(radius, Number(p.answer)), "외접원의 반지름이 다르다");
        must([A, B, C].every((q) => near(Math.hypot(q.x - O.x, q.y - O.y), radius)), "외접원의 중심이 다르다");
      }
      must(givenOnly(Object.values(figure.labels), p.prompt), "문제에 없는 수가 적혀 있다");
    });
  });
});

describe("벡터 그림", () => {
  it("화살표는 문제의 벡터와 같고, 합은 두 화살표의 합이다", () => {
    let drawn = 0;
    each("vector", (p, must) => {
      if (p.visual?.kind !== "vectors") return;
      drawn++;
      const { arrows, angle } = p.visual as VectorFigure;
      const [first, second, total] = arrows;
      const answer = { k: Number(p.answer) };
      for (const arrow of arrows) {
        const given = coordinates(p.prompt, arrow.label);
        if (given && /^[ab]$/.test(arrow.label)) must(given.every((v, i) => near(valueOf(v, answer), [arrow.x, arrow.y][i])), `${arrow.label}가 다르다`);
      }
      if (total) must(near(first.x + second.x, total.x) && near(first.y + second.y, total.y), "합이 다르다");
      if (p.prompt.includes("|a + b|²")) must(near(total.x ** 2 + total.y ** 2, Number(p.answer)), "크기가 다르다");
      if (angle) {
        const cos = (first.x * second.x + first.y * second.y) / (Math.hypot(first.x, first.y) * Math.hypot(second.x, second.y));
        must(near((Math.acos(cos) * 180) / Math.PI, parseInt(angle)), "각이 다르다");
      }
      if (p.prompt.includes("성분은")) must(near(p.prompt.includes("x성분") ? total.x : total.y, Number(p.answer)), "성분이 다르다");
      const names = arrows.map((a) => a.label.replace(/^\d/, ""));
      must(names.every((n) => n.length > 0) && givenOnly(arrows.map((a) => a.label), p.prompt), "이름이 잘못됐다");
    });
    expect(drawn).toBeGreaterThan(900);
  });
});

describe("공간 그림", () => {
  it("점의 위치가 문제와 맞고, 점끼리 겹쳐 보이지 않는다", () => {
    each("space-coordinate", (p, must) => {
      must(p.visual?.kind === "space", "그림이 없다");
      const figure = p.visual as unknown as SpaceFigure;
      const at = (label: string) => figure.points.find((q) => q.label === label)!.at;
      const t = p.prompt;
      const main = figure.edges.find((e) => e.style === "main");
      if (/거리는/.test(t)) must(near(distance(main!.from, main!.to), Number(p.answer)), "구하는 거리가 다르다");
      const P = coordinates(t, "P")?.map((v) => valueOf(v));
      if (P) must(distance(P, at("P")) === 0, "P가 다르다");
      if (t.includes("대칭이동")) must(at("Q").reduce((s, v) => s + v, 0) === Number(p.answer), "옮긴 점이 다르다");
      const ratio = t.match(/(\d) : (\d)/);
      if (ratio) must(near(distance(at("A"), at("P")) * Number(ratio[2]), distance(at("P"), at("B")) * Number(ratio[1])), "비가 다르다");
      if (t.includes("무게중심")) must([0, 1, 2].every((i) => near(3 * at("G")[i], at("A")[i] + at("B")[i] + at("C")[i])), "무게중심이 다르다");
      must(givenOnly([...figure.points, ...figure.edges].map((q) => q.label), t), "문제에 없는 수가 적혀 있다");

      const axes = figure.axes ?? 0;
      const all = [...figure.points.map((q) => q.at), ...figure.edges.flatMap((e) => [e.from, e.to]), ...(figure.plane ?? []), [axes, 0, 0], [0, axes, 0], [0, 0, axes]] as [number, number, number][];
      const screen = fit(all.map(project), 300, 200, 20).at;
      const spots = figure.points.map((q) => screen(project(q.at)));
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => must(Math.hypot(a.x - b.x, a.y - b.y) >= 12, "점이 겹쳐 보인다")));
    });
  });
});
