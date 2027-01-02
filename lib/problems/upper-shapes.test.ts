import { describe, expect, it } from "vitest";
import { TOPICS } from "@/lib/curriculum/topics";
import { checkAnswer } from "@/lib/problems/checker";
import { generateProblem } from "@/lib/problems/generators";
import { UPPER_SHAPES } from "@/lib/problems/generators-upper";
import { toSpeechText } from "@/lib/speech";
import type { Difficulty, Problem } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const REGULAR: Record<string, number> = { 정삼각형: 3, 정사각형: 4, 정오각형: 5, 정육각형: 6, 정칠각형: 7, 정팔각형: 8 };
/** 큰 단위 하나가 작은 단위 몇 개인지. 나머지(km·kg·L)는 1000 */
const FACTOR: Record<string, number> = { m: 100, cm: 10 };
const SIDES = "삼사오육칠팔구십";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0);

/** 문제에 적힌 식을 그대로 계산한다. 대분수 "2와 1/3"과 분수는 괄호로 묶는다 */
function evaluate(expression: string): number {
  const js = expression
    .replace(/(\d+)[과와] (\d+)\/(\d+)/g, "($1+$2/$3)")
    .replace(/(^|[^+\d])(\d+)\/(\d+)/g, "$1($2/$3)")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");
  if (!/^[\d\s.+\-*/()]+$/.test(js)) throw new Error(`계산할 수 없는 식: ${expression}`);
  return Number(new Function(`return ${js}`)());
}
const clock = (h: string, m?: string) => (Number(h) % 12) * 60 + Number(m ?? 0);

type Rule = [RegExp, (n: number[], p: Problem, m: RegExpMatchArray) => number | string];

/** 문제 글·그림만 보고 답을 따로 계산하는 규칙. n은 글에 나온 수(차례대로) */
const RULES: Record<string, Rule[]> = {
  addition: [[/^도서관/, ([a, b]) => a + b]],
  subtraction: [[/^줄넘기/, ([a, b]) => a - b]],
  multiplication: [[/의 합과 같아요/, ([a, , tens]) => a - tens]],
  division: [
    [/의 몫은/, ([a, b]) => Math.floor(a / b)],
    [/의 나머지는/, ([a, b]) => a % b],
    [/^어떤 수를/, ([d, q, r]) => d * q + r],
    [/^달걀/, ([a, b]) => Math.ceil(a / b)],
  ],
  "fraction-add": [[/^피자/, ([a, b, c, d]) => a / b + c / d]],
  "decimal-add": [[/^길이가/, ([a, b]) => a + b]],
  "decimal-sub": [[/^물이/, ([a, b]) => a - b]],
  "mixed-calc": [[/원짜리 연필/, ([price, count, paid]) => paid - price * count]],
  rounding: [
    [/^(\d+) (이상|초과) (\d+) (이하|미만)/, (_n, _p, m) => {
      const [a, b] = [Number(m[1]), Number(m[3])];
      let count = 0;
      for (let i = a; i <= b; i++) if ((i > a || m[2] === "이상") && (i < b || m[4] === "이하")) count++;
      return count;
    }],
    [/^반올림하여 (십|백|천)의 자리까지 나타내면 (\d+).*가장 (큰|작은)/, (_n, _p, m) => {
      const unit = { 십: 10, 백: 100, 천: 1000 }[m[1] as "십"];
      const target = Number(m[2]);
      const hits = Array.from({ length: unit * 2 }, (_, i) => target - unit + i).filter((v) => Math.round(v / unit) * unit === target);
      return m[3] === "큰" ? Math.max(...hits) : Math.min(...hits);
    }],
    [/적어도/, ([a, b]) => Math.ceil(a / b)],
    [/최대/, ([a, b]) => Math.floor(a / b)],
  ],
  "factors-multiples": [
    [/^1부터 .*배수는 모두/, ([, n, k]) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => i % k === 0).length],
    [/공약수는 모두/, ([a, b]) => divisors(a).filter((i) => b % i === 0).length],
    [/^사과/, ([a, b]) => Math.max(...divisors(a).filter((i) => b % i === 0))],
    [/버스/, ([a, b]) => { let t = a; while (t % b) t += a; return t; }],
  ],
  "fraction-add-unlike": [[/^우유/, ([a, b, c, d]) => a / b + c / d]],
  "fraction-sub-unlike": [
    [/더 큰 분수/, ([a, b, c, d]) => (a * d > c * b ? `${a}/${b}` : `${c}/${d}`)],
    [/^끈/, ([a, b, c, d]) => a / b - c / d],
  ],
  "fraction-mul": [[/^\d+의/, ([a, b, c]) => (a * b) / c]],
  "fraction-div": [
    [/^색 테이프/, ([a, b, c]) => a / b / c],
    [/^주스/, ([a, b, c, d]) => a / b / (c / d)],
  ],
  "decimal-mul": [
    [/이용하면 (.+)의 값은/, (_n, _p, m) => evaluate(m[1])],
    [/텃밭/, ([a, b]) => a * b],
  ],
  "decimal-div": [[/^리본/, ([a, b]) => a / b]],
  "fraction-decimal": [
    [/기약분수/, ([a]) => a],
    [/^(\S+?)[과와] (\S+) 중에서 더 (큰|작은)/, (_n, _p, m) => {
      const first = evaluate(m[1]) > evaluate(m[2]);
      return first === (m[3] === "큰") ? m[1] : m[2];
    }],
  ],
  pattern: [
    [/줄어드는 규칙/, ([a, b, , d]) => d - (a - b)],
    [/점점 늘어나요/, (n) => { const last = n[4] - n[3]; return n[4] + last + (last - (n[3] - n[2])); }],
    [/□, |, □/, (_n, p) => {
      const xs = p.prompt.split(" — ")[0].split(", ").map(Number);
      const hole = xs.findIndex(Number.isNaN);
      const at = [0, 1, 2, 3, 4].filter((i) => i !== hole);
      const gap = (xs[at[3]] - xs[at[0]]) / (at[3] - at[0]);
      for (const i of at) expect(xs[i]).toBe(xs[at[0]] + gap * (i - at[0]));
      return xs[at[0]] + gap * (hole - at[0]);
    }],
    [/^바둑돌/, ([a, b, , k]) => a + (b - a) * (k - 1)],
  ],
  correspondence: [
    [/일 때 △는 얼마/, (n) => n[8] * n[4]],
    [/^동생/, ([a, b, c]) => c + b - a],
    [/나타낸 식은/, (n, p) => {
      const ok = p.choices!.filter((c) => [0, 1, 2].every((i) => evaluate(c.split("= ")[1].replace("□", String(n[i]))) === n[i + 3]));
      expect(ok, p.prompt).toHaveLength(1);
      return ok[0];
    }],
  ],
  ratio: [
    [/^동전/, ([a, b]) => b / a],
    [/의 비율을/, ([a, b]) => a / b],
    [/안경/, ([a, b]) => (a * b) / 100],
    [/할인/, ([a, b]) => a - (a * b) / 100],
  ],
  proportion: [
    [/간단한 자연수의 비/, ([a, b, c]) => { expect(gcd(a, b)).toBe(a / c); return (b * c) / a; }],
    [/^요구르트/, ([a, b, c]) => (b / a) * c],
    [/^구슬/, ([a, b, c], p) => (a * (p.prompt.includes("적게") ? Math.min(b, c) : Math.max(b, c))) / (b + c)],
  ],
  geometry: [
    [/^둘레가/, ([a, b]) => a / 2 - b],
    [/^반지름이/, ([a]) => a * 2],
    [/^지름이/, ([a]) => a / 2],
    [/^철사/, ([a]) => a / 4],
    [/인 (정.각형)의 둘레/, ([a], _p, m) => a * REGULAR[m[1]]],
    [/이등변삼각형/, ([a, b]) => {
      const leg = (a - b) / 2;
      expect(leg).not.toBe(b);
      expect(leg * 2).toBeGreaterThan(b);
      return leg;
    }],
    [/^넓이가/, ([a, b]) => a / b],
    [/^그림과 같은/, (_n, p) => {
      if (p.visual?.kind !== "lShape") throw new Error("그림이 없다");
      const { width, height, cutWidth, cutHeight } = p.visual;
      expect(cutWidth).toBeLessThan(width);
      expect(cutHeight).toBeLessThan(height);
      return width * (height - cutHeight) + (width - cutWidth) * cutHeight;
    }],
  ],
  angle: [
    [/^직각을/, ([a]) => 90 - a],
    [/^직선이/, ([, a]) => 180 - a],
    [/예각, 직각, 둔각/, ([a]) => (a < 90 ? "예각" : a === 90 ? "직각" : "둔각")],
    [/^시계가/, ([h]) => Math.min(h * 30, 360 - h * 30)],
  ],
  "polygon-area": [
    [/평행사변형의 높이/, ([a, b]) => a / b],
    [/삼각형의 높이/, ([a, b]) => (a * 2) / b],
    [/마름모/, ([a, b]) => (a * b) / 2],
  ],
  circle: [
    [/^원주가/, ([a]) => a / 3.14],
    [/반원의 넓이/, ([a]) => (a * a * 3.14) / 2],
    [/굴렁쇠/, ([a, b]) => a * b * 3.14],
  ],
  symmetry: [
    [/합동/, ([a, b]) => 180 - a - b],
    [/^(정.각형)은 선대칭/, (_n, _p, m) => REGULAR[m[1]]],
    [/^선대칭도형인 사각형/, ([a, b]) => (a + b) * 2],
  ],
  solid: [
    [/^(면|모서리|꼭짓점)[이가] .*각(기둥|뿔)의 이름/, ([count], _p, m) => {
      const parts = (n: number) => (m[2] === "기둥" ? { 면: n + 2, 모서리: n * 3, 꼭짓점: n * 2 } : { 면: n + 1, 모서리: n * 2, 꼭짓점: n + 1 })[m[1] as "면"];
      const n = [3, 4, 5, 6, 7, 8, 9, 10].find((k) => parts(k) === count)!;
      return `${SIDES[n - 3]}각${m[2]}`;
    }],
    [/직육면체의 모든 모서리/, (n) => sum(n) * 4],
    [/^정육면체의 모든/, ([a]) => a / 12],
  ],
  volume: [
    [/^부피가/, ([a, b, c]) => a / b / c],
    [/쌓으면/, ([a, b, c, e]) => { for (const x of [a, b, c]) expect(x % e).toBe(0); return (a * b * c) / e ** 3; }],
    [/몇 cm³일까요/, ([a]) => a * 1e6],
    [/몇 m³일까요/, ([a]) => a / 1e6],
    [/^겉넓이가/, ([a]) => Math.sqrt(a / 6)],
  ],
  time: [
    [/(\d+)분 (뒤|전)[은는]/, (_n, p, m) => {
      if (p.visual?.kind !== "clock") throw new Error("시계가 없다");
      const t = (clock(String(p.visual.hour), String(p.visual.minute)) + (m[2] === "뒤" ? 1 : -1) * Number(m[1]) + 720) % 720;
      return `${Math.floor(t / 60) || 12}시${t % 60 ? ` ${t % 60}분` : ""}`;
    }],
    [/^영화가 (\d+)시(?: (\d+)분)?에 시작해서 (\d+)시(?: (\d+)분)?에/, (_n, _p, m) => (clock(m[3], m[4]) - clock(m[1], m[2]) + 720) % 720],
    [/^\d+분 \d+초는/, ([a, b]) => a * 60 + b],
    [/^\d+초는/, ([a, b]) => a - b * 60],
  ],
  "unit-conversion": [
    [/^(\d+)(km|kg|L|m|cm) (\d+)(m|g|mL|cm|mm) ○ (\d+)/, (_n, _p, m) => {
      const left = Number(m[1]) * (FACTOR[m[2]] ?? 1000) + Number(m[3]);
      return left > Number(m[5]) ? ">" : left < Number(m[5]) ? "<" : "=";
    }],
    [/^\d+(km|kg|L|m|cm) \d+(m|g|mL|cm|mm)[은는]/, ([a, b], _p, m) => a * (FACTOR[m[1]] ?? 1000) + b],
    [/^[\d.]+m² ?는 몇 cm²/, ([a]) => a * 10000],
    [/^\d+cm²는 몇 m²/, ([a]) => a / 10000],
    [/^[\d.]+(km|kg|L|m|cm)[은는] 몇 (m|g|mL|cm|mm)일까요\?$/, ([a], _p, m) => a * (FACTOR[m[1]] ?? 1000)],
    [/^\d+(m|g|mL|cm|mm)[은는] 몇 (km|kg|L|m|cm)일까요/, ([a], _p, m) => a / (FACTOR[m[2]] ?? 1000)],
  ],
  average: [
    [/의 평균이 \d+/, (n) => n[n.length - 1] * n[0] - sum(n.slice(1, -1))],
    [/^학생/, ([a, b]) => a * b],
    [/^수학 시험/, ([a, b, c]) => (a * b + c) / (a + 1)],
  ],
  possibility: [
    [/^주머니/, (_n, p) => {
      const red = Number(p.prompt.match(/빨간 공 (\d+)개/)?.[1] ?? 0);
      const share = red / (red + Number(p.prompt.match(/파란 공 (\d+)개/)?.[1] ?? 0));
      return share === 0 ? "불가능하다" : share < 0.5 ? "~아닐 것 같다" : share === 0.5 ? "반반이다" : share < 1 ? "~일 것 같다" : "확실하다";
    }],
    [/가능성이 더 (높은|낮은) 색/, (_n, p, m) => {
      const sectors = p.visual?.kind === "spinner" ? p.visual.sectors : [];
      const count = (c: string) => sectors.filter((s) => s === c).length;
      const [a, b] = p.choices!;
      expect(count(a)).not.toBe(count(b));
      expect(count(a) + count(b)).toBe(sectors.length);
      return count(a) > count(b) === (m[1] === "높은") ? a : b;
    }],
    [/화살이 (\S+)에 멈출 가능성을 수로/, (_n, p, m) => {
      const sectors = p.visual?.kind === "spinner" ? p.visual.sectors : [];
      return sectors.filter((s) => s === m[1]).length / sectors.length;
    }],
  ],
  "graph-reading": [
    [/가장 많이 늘어난/, (_n, p) => {
      const items = chartItems(p);
      const gaps = items.slice(1).map((item, i) => item.value - items[i].value);
      const top = Math.max(...gaps);
      expect(gaps.filter((g) => g === top)).toHaveLength(1);
      const i = gaps.indexOf(top);
      return `${items[i].label}~${items[i + 1].label}`;
    }],
    [/가장 많은 것/, (_n, p) => {
      const items = chartItems(p);
      const top = Math.max(...items.map((i) => i.value));
      expect(items.filter((i) => i.value === top)).toHaveLength(1);
      return items.find((i) => i.value === top)!.label;
    }],
    [/모두 합하면/, (_n, p) => sum(chartItems(p).map((i) => i.value))],
    [/(\S+)부터 (\S+)까지/, (_n, p, m) => valueOf(p, m[2]) - valueOf(p, m[1])],
    [/전체가 (\d+)명이면 (\S+?)[을를] /, (_n, p, m) => (Number(m[1]) * valueOf(p, m[2])) / 100],
    [/예요\. (\S+?)[과와] (\S+?)[을를] .*몇 %/, (_n, p, m) => valueOf(p, m[1]) + valueOf(p, m[2])],
    [/예요\. (.+?)[은는] (.+?)보다/, (_n, p, m) => valueOf(p, m[1]) - valueOf(p, m[2])],
    [/예요\. (.+?)[은는] 몇/, (_n, p, m) => valueOf(p, m[1])],
  ],
  "word-problem": [
    [/^귤/, ([a, b, c]) => a * b - c],
    [/공책과/, ([a, b, c]) => c - a - b],
    [/나무를 심어요/, ([a, b]) => { expect(a % b).toBe(0); return a / b + 1; }],
    [/^어떤 수에/, ([a, b]) => (b - a) * a],
    [/^색종이/, ([a, b, c]) => a - (a * b) / c],
    [/시간 동안 가면/, ([a, b]) => a * b],
    [/시간이 걸릴까요/, ([a, b]) => b / a],
    [/^두 수의 합/, ([a, b], p) => (p.prompt.includes("더 큰") ? (a + b) / 2 : (a - b) / 2)],
  ],
};

function chartItems(p: Problem) {
  if (p.visual?.kind !== "chart") throw new Error("그래프가 없다");
  return p.visual.items;
}
const valueOf = (p: Problem, label: string) => {
  const item = chartItems(p).find((i) => i.label === label);
  if (!item) throw new Error(`그래프에 없는 항목: ${label}`);
  return item.value;
};

/** 식만 있는 문제(… = ?, □가 있는 등식, ○ 비교)는 식을 그대로 계산한다 */
function checkEquation(p: Problem): boolean {
  const plain = p.prompt.match(/^([^가-힣□]*(?:\d[과와] [^가-힣□]*)*) = \?/);
  if (plain) {
    expect(evaluate(p.answer), p.prompt).toBeCloseTo(evaluate(plain[1]), 9);
    return true;
  }
  const blank = p.prompt.match(/^([^,가-힣]+) = ([^,가-힣]+) — □에/);
  if (blank) {
    const [left, right] = [blank[1], blank[2]].map((s) => evaluate(s.replace("□", s.includes("□/") ? p.answer : ` ${p.answer} `)));
    expect(left, p.prompt).toBeCloseTo(right, 9);
    return true;
  }
  const compare = p.prompt.match(/^([^가-힣]+) ○ ([^가-힣]+) — ○에/);
  if (compare && !/[a-zA-Z]/.test(compare[0])) {
    const diff = evaluate(compare[1]) - evaluate(compare[2]);
    expect(p.answer, p.prompt).toBe(diff > 0 ? ">" : diff < 0 ? "<" : "=");
    return true;
  }
  return false;
}

/** 모양마다 학년·난이도별로 200문제씩. 문제 수가 많아 공통 검사는 expect 대신 조건문으로 가볍게 한다 */
function eachShape(check: (p: Problem, where: string) => void) {
  for (const [id, shapes] of Object.entries(UPPER_SHAPES)) {
    shapes.forEach((shape, index) => {
      for (const grade of shape.grades) {
        for (const d of DIFFS) for (let i = 0; i < 200; i++) check(shape.make(grade, d), `${id}#${index}`);
      }
    });
  }
}

describe("초3~6 추가 문제 모양", () => {
  it("유형마다 2가지 이상이고, 유형이 나오는 학년에서만 쓴다", () => {
    for (const [id, shapes] of Object.entries(UPPER_SHAPES)) {
      const topic = TOPICS.find((t) => t.id === id);
      expect(topic, id).toBeDefined();
      for (const shape of shapes) for (const g of shape.grades) expect(topic!.grades, id).toContain(g);
      for (const g of topic!.grades.filter((g) => g >= 3 && g <= 6)) {
        expect(shapes.filter((s) => s.grades.includes(g)).length, `${id} ${g}학년`).toBeGreaterThanOrEqual(id === "graph-reading" ? 1 : 2); // 그래프는 한 모양이 값·차·합·가장 많은 것을 나누어 묻는다
      }
    }
  });

  it("정답이 문제 글과 그림에서 따로 계산한 값과 같다", () => {
    eachShape((p, where) => {
      if (checkEquation(p)) return;
      const rule = (RULES[p.topicId] ?? []).find(([pattern]) => pattern.test(p.prompt));
      if (!rule) throw new Error(`검산 규칙이 없다 (${where}): ${p.prompt}`);
      const numbers = (p.prompt.match(/\d+(\.\d+)?/g) ?? []).map(Number);
      const expected = rule[1](numbers, p, p.prompt.match(rule[0])!);
      const message = `${p.prompt} ${JSON.stringify(p.visual ?? "")}`;
      if (typeof expected === "string") expect(p.answer, message).toBe(expected);
      else expect(evaluate(p.answer), message).toBeCloseTo(expected, 9);
    });
  }, 20_000); // 느린 CI 서버에서도 넉넉하게

  it("답은 자판이나 보기로 낼 수 있고, 분수는 기약분수이고, 물은 단위로 답을 보여 준다", () => {
    eachShape((p, where) => {
      const must = (ok: boolean, what: string) => {
        if (!ok) throw new Error(`${what} (${where}): ${p.prompt} → ${p.displayAnswer}`);
      };
      must(p.topicId === where.split("#")[0], "유형이 다르다");
      must(!/NaN|undefined|Infinity|\d\.\d{4,}/.test(`${p.prompt} ${p.explanation} ${p.displayAnswer}`), "글에 잘못된 값이 있다");
      must(checkAnswer(p.answer, p.answer, p.inputType), "정답이 채점되지 않는다");
      if (p.choices) {
        must(new Set(p.choices).size === p.choices.length, "보기가 겹친다");
        must(p.choices.includes(p.answer), "보기에 정답이 없다");
      } else if (p.inputType === "number") {
        must(/^\d+(\.\d{1,3})?$/.test(p.answer), "입력할 수 없는 수다");
        must(!p.answer.includes(".") || p.allowDecimalInput === true, "소수점 키가 없다");
      } else {
        const [top, bottom = 1] = p.answer.split("/").map(Number);
        must(gcd(top, bottom) === 1, "기약분수가 아니다");
      }
      const unit = p.prompt.match(/몇 (cm[²³]?|km|mm|mL|kg|m[²³]?|g|L|%|명|개|그루|권|장|점|초|분|번|컵|살|시간)(?![a-z²³가-힣]*간)/);
      must(!unit || !!p.choices || p.displayAnswer.endsWith(unit[1]), "답에 단위가 없다");
      must(p.steps!.length >= 2, "풀이가 한 단계뿐이다");
      must(!/[+−×÷=□○△²³]/.test(toSpeechText(p.prompt)), "소리로 읽을 수 없는 기호가 있다");
    });
  });

  it("그래프의 값은 눈금에 맞고, 띠그래프는 모두 더하면 100%다", () => {
    eachShape((p) => {
      if (p.visual?.kind !== "chart") return;
      const { style, items, step = 1 } = p.visual;
      for (const item of items) expect(item.value % step).toBe(0);
      if (style === "band") expect(sum(items.map((i) => i.value))).toBe(100);
    });
  });

  it("기본 모양과 추가 모양이 섞여 나온다", () => {
    const stories = Array.from({ length: 400 }, () => generateProblem("division", 4, "medium").prompt);
    expect(stories.some((s) => s.startsWith("달걀"))).toBe(true);
    expect(stories.some((s) => /^\d+ ÷ \d+ = \?$/.test(s))).toBe(true);
  });
});
