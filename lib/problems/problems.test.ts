import { describe, expect, it } from "vitest";
import { checkAnswer, normalizeAnswerForDisplay, normalizeRawAnswer } from "@/lib/problems/checker";
import { GENERATORS, generateProblem, generateProblemSet } from "@/lib/problems/generators";
import { problemKey } from "@/lib/merge";
import { AREAS, TOPICS } from "@/lib/curriculum/topics";
import { formatUserAnswer, josa, makeChoices, mixedNumberLabel } from "@/lib/problems/utils";
import type { Difficulty, Grade } from "@/types/problem";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/** 유형의 기본 모양만 만든다. 초3~6에 섞이는 추가 모양은 upper-shapes.test.ts에서 검사한다 */
const baseProblem = (topicId: string, grade: Grade, d: Difficulty) => GENERATORS[topicId](grade, d);

describe("normalizeRawAnswer", () => {
  it("strips spaces and converts full-width digits", () => {
    expect(normalizeRawAnswer(" １２ 3 ")).toBe("123");
  });
});

describe("checkAnswer", () => {
  it("grades whole numbers ignoring leading zeros noise via Number", () => {
    expect(checkAnswer("42", "42", "number")).toBe(true);
    expect(checkAnswer("042", "42", "number")).toBe(true);
    expect(checkAnswer("41", "42", "number")).toBe(false);
  });

  it("accepts equivalent simplified fractions", () => {
    expect(checkAnswer("1/2", "2/4", "fraction")).toBe(true);
    expect(checkAnswer("2/4", "1/2", "fraction")).toBe(true);
    expect(checkAnswer("3/4", "1/2", "fraction")).toBe(false);
    expect(checkAnswer("2", "2/1", "fraction")).toBe(true);
  });

  it("grades decimals", () => {
    expect(checkAnswer("1.5", "1.5", "number")).toBe(true);
    expect(checkAnswer("1.50", "1.5", "number")).toBe(true);
    expect(checkAnswer("1.4", "1.5", "number")).toBe(false);
  });
});

describe("generateProblem", () => {
  it("creates problems for every registered topic", () => {
    for (const topic of TOPICS) {
      const grade = topic.grades[0];
      const problem = generateProblem(topic.id, grade, "easy");
      expect(problem.topicId).toBe(topic.id);
      expect(problem.prompt.length).toBeGreaterThan(0);
      expect(problem.answer.length).toBeGreaterThan(0);
      expect(checkAnswer(problem.answer, problem.answer, problem.inputType)).toBe(
        true,
      );
    }
  });

  it("builds a set of requested size", () => {
    const set = generateProblemSet("addition", 2, "medium", 5);
    expect(set).toHaveLength(5);
  });

  it("does not repeat a problem within a 20-problem set", () => {
    for (const topic of TOPICS) {
      for (const grade of topic.grades) {
        for (const difficulty of DIFFICULTIES) {
          for (let i = 0; i < 5; i++) {
            const set = generateProblemSet(topic.id, grade, difficulty, 20);
            const prompts = set.map(problemKey); // 시계처럼 글은 같고 그림만 다른 문제도 있다
            expect(new Set(prompts).size, `${topic.id} ${grade}학년 ${difficulty}`).toBe(20);
          }
        }
      }
    }
  });

  it("keeps subtraction non-negative", () => {
    for (let i = 0; i < 30; i++) {
      const p = generateProblem("subtraction", 2, "hard");
      const match = p.prompt.match(/(\d+)\s*−\s*(\d+)/);
      expect(match).not.toBeNull();
      if (match) {
        expect(Number(match[1])).toBeGreaterThanOrEqual(Number(match[2]));
        expect(Number(p.answer)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("keeps division exact", () => {
    for (let i = 0; i < 20; i++) {
      const p = baseProblem("division", 4, "medium");
      const match = p.prompt.match(/(\d+)\s*÷\s*(\d+)/);
      expect(match).not.toBeNull();
      if (match) {
        expect(Number(match[1]) % Number(match[2])).toBe(0);
        expect(Number(p.answer)).toBe(Number(match[1]) / Number(match[2]));
      }
    }
  });

  it("uses story layout for geometry, units, and word problems", () => {
    const geometry = generateProblem("geometry", 3, "easy");
    const units = generateProblem("unit-conversion", 3, "easy");
    const word = generateProblem("word-problem", 2, "easy");
    expect(geometry.promptLayout).toBe("story");
    expect(units.promptLayout).toBe("story");
    expect(word.promptLayout).toBe("story");
  });

  it("keeps unit conversion answers consistent with prompts", () => {
    for (let i = 0; i < 20; i++) {
      const p = baseProblem("unit-conversion", 4, "medium");
      expect(Number(p.answer)).toBeGreaterThan(0);
      expect(checkAnswer(p.answer, p.answer, "number")).toBe(true);
    }
  });

  it("keeps rectangle perimeter non-negative integers", () => {
    for (let i = 0; i < 15; i++) {
      const p = generateProblem("geometry", 5, "medium");
      expect(Number.isInteger(Number(p.answer))).toBe(true);
      expect(Number(p.answer)).toBeGreaterThan(0);
    }
  });
});

describe("2022 개정 교육과정 커버리지", () => {
  it("covers all four content areas", () => {
    const areas = new Set(TOPICS.map((t) => t.area));
    for (const area of AREAS) {
      expect(areas.has(area.id)).toBe(true);
    }
  });

  it("every topic generates self-consistent problems across grades and difficulties", () => {
    for (const topic of TOPICS) {
      for (const grade of topic.grades) {
        for (const difficulty of DIFFICULTIES) {
          for (let i = 0; i < 8; i++) {
            const p = generateProblem(topic.id, grade, difficulty);
            expect(p.topicId).toBe(topic.id);
            expect(p.prompt.length).toBeGreaterThan(0);
            expect(p.answer.length).toBeGreaterThan(0);
            // answer must never be NaN/empty and must self-grade as correct
            if (p.inputType === "number") {
              expect(Number.isFinite(Number(p.answer))).toBe(true);
            }
            expect(checkAnswer(p.answer, p.answer, p.inputType)).toBe(true);
          }
        }
      }
    }
  });

  it("fraction operation results are proper fractions that grade correctly", () => {
    for (const id of [
      "fraction-add-unlike",
      "fraction-sub-unlike",
      "fraction-mul",
      "fraction-div",
    ]) {
      for (let i = 0; i < 20; i++) {
        const p = baseProblem(id, 5, "medium");
        expect(p.inputType).toBe("fraction");
        expect(p.answer).toMatch(/^\d+\/\d+$/);
        expect(checkAnswer(p.answer, p.answer, "fraction")).toBe(true);
      }
    }
  });

  it("triangle angle problems sum to 180", () => {
    for (let i = 0; i < 20; i++) {
      const p = generateProblem("angle", 4, "medium");
      const m = p.prompt.match(/두 각이 (\d+)°, (\d+)°/);
      if (m) {
        const remaining = 180 - Number(m[1]) - Number(m[2]);
        expect(Number(p.answer)).toBe(remaining);
        expect(remaining).toBeGreaterThan(0);
      }
    }
  });

  it("average equals sum divided by count and is exact", () => {
    for (let i = 0; i < 30; i++) {
      const p = baseProblem("average", 6, "medium");
      const list = p.prompt
        .split("의 평균")[0]
        .split(",")
        .map((s) => Number(s.trim()));
      expect(list.length).toBeGreaterThan(0);
      const mean = list.reduce((a, b) => a + b, 0) / list.length;
      expect(Number(p.answer)).toBe(mean);
      expect(Number.isInteger(mean)).toBe(true);
    }
  });

  it("mixed calculation respects operator precedence", () => {
    for (let i = 0; i < 30; i++) {
      const p = baseProblem("mixed-calc", 5, "medium");
      expect(Number.isInteger(Number(p.answer))).toBe(true);
      expect(Number(p.answer)).toBeGreaterThanOrEqual(0);
      // 해설은 계산 순서를 단계별로 보여 주고, 식에 없는 ( ) 안내를 붙이지 않는다
      expect(p.explanation).toMatch(/^(곱셈|나눗셈|\( \) 안)/);
      expect(p.explanation).not.toContain("( )가 있으면");
      expect(p.explanation).toContain(`= ${p.answer}`);
    }
  });

  it("gcd/lcm questions never use the same two numbers", () => {
    for (let i = 0; i < 300; i++) {
      const p = generateProblem("factors-multiples", 5, "easy");
      const m = p.prompt.match(/^(\d+)[과와] (\d+)의/);
      if (m) expect(m[1]).not.toBe(m[2]);
    }
  });

  it("symmetry answers need one step beyond the given number", () => {
    for (let i = 0; i < 300; i++) {
      const p = baseProblem("symmetry", 5, "medium");
      const given = [...p.prompt.matchAll(/(\d+)(cm|°)/g)].map((m) => Number(m[1]));
      const answer = Number(p.answer);
      expect(given).not.toContain(answer); // 주어진 수가 곧 답이 아니다
      if (p.prompt.includes("합동인 두 삼각형")) {
        expect(answer).toBe(given[0] + given[1] + given[2]);
        const [x, y, z] = given;
        expect(z).toBeGreaterThan(Math.abs(x - y)); // 삼각형이 된다
        expect(z).toBeLessThan(x + y);
      } else if (p.prompt.includes("이등변삼각형")) {
        expect(answer).toBe(180 - given[0] * 2);
        expect(answer).toBeGreaterThan(0);
      } else {
        expect(answer).toBe(given[0] * 2);
      }
    }
  });

  it("decimal topics expose the decimal keypad", () => {
    for (const id of ["decimal-add", "decimal-sub", "decimal-mul", "decimal-div"]) {
      for (const grade of TOPICS.find((t) => t.id === id)!.grades) for (let i = 0; i < 100; i++) {
        const p = generateProblem(id, grade, "medium");
        expect(p.allowDecimalInput, p.prompt).toBe(true); // 정답이 자연수여도 자판 모양으로 힌트를 주지 않는다
      }
    }
  });

  it("does not use 오각형/육각형 in grade 1~2 shape facts", () => {
    for (let i = 0; i < 40; i++) {
      const p = generateProblem("geometry", 2, "easy");
      expect(p.prompt).not.toMatch(/오각형|육각형/);
    }
  });

  it("factors: gcd/lcm/divisor answers are positive integers", () => {
    for (let i = 0; i < 20; i++) {
      const p = generateProblem("factors-multiples", 5, "medium");
      expect(Number.isInteger(Number(p.answer))).toBe(true);
      expect(Number(p.answer)).toBeGreaterThan(0);
    }
  });

  it("possibility answers are 0, 0.5, or 1", () => {
    for (let i = 0; i < 20; i++) {
      const p = baseProblem("possibility", 6, "easy");
      expect(["0", "0.5", "1"]).toContain(p.answer);
    }
  });
});

describe("answer format", () => {
  it("number answers have no floating-point noise (e.g. 56.00000000000001)", () => {
    for (const topic of TOPICS) {
      for (const grade of topic.grades) {
        for (const difficulty of DIFFICULTIES) {
          for (let i = 0; i < 100; i++) {
            const p = generateProblem(topic.id, grade, difficulty);
            if (p.inputType !== "number") continue;
            expect(p.answer, `${topic.id}: ${p.prompt}`).toMatch(p.allowNegativeInput ? /^-?\d+(\.\d{1,3})?$/ : /^\d+(\.\d{1,3})?$/);
            expect(p.displayAnswer).not.toMatch(/\d\.\d{4,}/);
          }
        }
      }
    }
  });
});

describe("checkAnswer strict parsing", () => {
  it("rejects non-decimal number notations", () => {
    expect(checkAnswer("0x10", "16", "number")).toBe(false);
    expect(checkAnswer("1e1", "10", "number")).toBe(false);
    expect(checkAnswer("Infinity", "1", "number")).toBe(false);
  });

  it("accepts keypad decimal forms", () => {
    expect(checkAnswer("5.", "5", "number")).toBe(true);
    expect(checkAnswer("0.50", "0.5", "number")).toBe(true);
  });

  it("rejects malformed fractions", () => {
    expect(checkAnswer("1/2/3", "1/2", "fraction")).toBe(false);
    expect(checkAnswer("0.5", "1/2", "fraction")).toBe(false);
    expect(checkAnswer("1/0", "1/2", "fraction")).toBe(false);
  });

  it("normalizes the sign of the denominator", () => {
    expect(checkAnswer("1/-2", "-1/2", "fraction")).toBe(true);
  });

  it("accepts a whole number typed in the numerator only", () => {
    expect(checkAnswer("1", "1", "fraction")).toBe(true);
    expect(checkAnswer("4/4", "1", "fraction")).toBe(true);
  });
});

describe("wording and units", () => {
  it("counts vehicles and animals with the right counter words", () => {
    for (let i = 0; i < 200; i++) {
      const p = generateProblem("correspondence", 6, "easy");
      expect(p.prompt).not.toMatch(/(자동차|자전거|거미) 한 개/);
      expect(p.prompt).not.toMatch(/(자동차|자전거|거미)가 \d+개이면/);
    }
  });

  it("names prisms and pyramids like the textbook and counts parts correctly", () => {
    const prefix = ["삼", "사", "오", "육", "칠", "팔"];
    for (let i = 0; i < 300; i++) {
      const p = generateProblem("solid", 6, "hard");
      expect(p.prompt).not.toMatch(/\d각형/);
      const m = p.prompt.match(/^(.)각(기둥|뿔)의 (면|모서리|꼭짓점)/);
      if (!m) continue;
      const n = prefix.indexOf(m[1]) + 3;
      const expected =
        m[2] === "기둥"
          ? { 면: n + 2, 모서리: n * 3, 꼭짓점: n * 2 }[m[3]]
          : { 면: n + 1, 모서리: n * 2, 꼭짓점: n + 1 }[m[3]];
      expect(Number(p.answer)).toBe(expected);
    }
  });

  it("shows units on word-problem and shape-count answers", () => {
    for (let i = 0; i < 200; i++) {
      for (const p of [baseProblem("word-problem", 4, "medium"), generateProblem("geometry", 2, "easy")]) {
        expect(p.displayAnswer, p.prompt).toMatch(/\d(개|장|쪽|원)$/);
      }
    }
  });
});

describe("fraction-decimal mixed numbers", () => {
  it("converts mixed numbers with the right particle and value", () => {
    let seen = 0;
    for (let i = 0; i < 300; i++) {
      const p = baseProblem("fraction-decimal", 5, "easy");
      const m = p.prompt.match(/^(\d+)(과|와) (\d+)\/(\d+)/);
      if (!m) continue;
      seen++;
      expect(m[2]).toBe(josa(m[1], "과/와").slice(m[1].length));
      expect(Number(p.answer)).toBeCloseTo(Number(m[1]) + Number(m[3]) / Number(m[4]));
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe("josa", () => {
  it("picks particles from the reading of numbers", () => {
    expect(josa(14, "은/는")).toBe("14는"); // 십사
    expect(josa(7, "은/는")).toBe("7은"); // 칠
    expect(josa(10, "을/를")).toBe("10을"); // 십
    expect(josa(2, "으로/로")).toBe("2로"); // 이
    expect(josa(3, "으로/로")).toBe("3으로"); // 삼
    expect(josa(8, "으로/로")).toBe("8로"); // 팔 (ㄹ 받침)
    expect(josa(12, "과/와")).toBe("12와"); // 십이
    expect(josa("3/4", "을/를")).toBe("3/4을"); // 사분의 삼
    expect(josa("−6", "이에요/예요")).toBe("−6이에요"); // 마이너스 육
    expect(josa("중1", "으로/로")).toBe("중1로"); // 중일
    expect(josa("중2", "으로/로")).toBe("중2로"); // 중이
    expect(josa("고3", "으로/로")).toBe("고3으로"); // 고삼
    expect(josa("Lv.5", "이/가")).toBe("Lv.5가"); // 레벨오
    expect(josa("-2", "을/를")).toBe("-2를"); // 마이너스 이
    expect(josa("2와 1/2", "을/를")).toBe("2와 1/2을"); // 이와 이분의 일
    expect(josa("0.25", "은/는")).toBe("0.25는"); // 영점이오
    expect(josa(24, "이에요/예요")).toBe("24예요"); // 이십사
    expect(josa(30, "이에요/예요")).toBe("30이에요"); // 삼십
  });

  it("picks particles from the final consonant of words", () => {
    expect(josa("사각형", "이/가")).toBe("사각형이");
    expect(josa("꼭짓점", "은/는")).toBe("꼭짓점은");
    expect(josa("변", "은/는")).toBe("변은");
    expect(josa("바퀴", "이/가")).toBe("바퀴가");
  });

  it("reads units after numbers", () => {
    expect(josa("2kg", "은/는")).toBe("2kg은"); // 킬로그램
    expect(josa("2000g", "이에요/예요")).toBe("2000g이에요"); // 그램
    expect(josa("3m", "은/는")).toBe("3m는"); // 미터
    expect(josa("5L", "을/를")).toBe("5L를"); // 리터
    expect(josa("12cm²", "이에요/예요")).toBe("12cm²예요"); // 제곱센티미터
  });

  it("falls back to the parenthesized form for unknown words", () => {
    expect(josa("cm", "은/는")).toBe("cm은(는)");
    expect(josa("Tom", "으로/로")).toBe("Tom(으)로");
    expect(josa("Tom", "이에요/예요")).toBe("Tom(이)에요");
  });

  it("picks 으로/로 for names", () => {
    expect(josa("민수", "으로/로")).toBe("민수로");
    expect(josa("지현", "으로/로")).toBe("지현으로");
    expect(josa("민철", "으로/로")).toBe("민철로"); // ㄹ 받침
  });

  it("generated texts use the right particles", () => {
    for (const topic of TOPICS) {
      for (const grade of topic.grades) {
        for (let i = 0; i < 50; i++) {
          const p = generateProblem(topic.id, grade, "medium");
          expect(`${p.prompt} ${p.explanation}`).not.toMatch(/(은\(는\)|이\(가\)|을\(를\)|\(으\)로|와\(과\))/);
          // 받침 없는 수(2·4·5·9로 끝남) 뒤에는 "예요", 받침 있는 수 뒤에는 "이에요".
          // 분수(a/b)는 분자로 읽으므로 검사에서 뺀다.
          expect(p.explanation).not.toMatch(/(?<![\d/.])[\d.]*[2459]이에요/);
          expect(p.explanation).not.toMatch(/(?<![\d/.])[\d.]*[013678]예요/);
          // 약분해도 같은 분수이면 "약분하면"을 쓰지 않는다
          expect(p.explanation).not.toMatch(/(\d+\/\d+)(이|가) 되고, 약분하면 \1(?![\d/])/);
          // 숫자·분수 뒤에 "이고"를 쓰지 않는다 ("~이/가 되고"로 쓴다)
          expect(p.explanation).not.toMatch(/\d이고/);
          // 분수 뒤 조사는 분자("b분의 a"의 a) 기준
          for (const m of p.explanation.matchAll(/(\d+\/\d+)(이에요|예요)/g)) {
            expect(m[0]).toBe(josa(m[1], "이에요/예요"));
          }
          for (const m of p.explanation.matchAll(/(\d+\/\d+)(이|가) 되고/g)) {
            expect(`${m[1]}${m[2]}`).toBe(josa(m[1], "이/가"));
          }
          // 단위 뒤 조사는 단위를 읽은 소리 기준 (킬로그램은, 미터는)
          const unitJosa =
            /(\d(?:kg|km|cm²|cm³|cm|mm|mL|g|m|L|°|%))(은|는|을|를|이에요|예요)(?![가-힣])/g;
          for (const m of `${p.prompt} ${p.explanation}`.matchAll(unitJosa)) {
            const pair = ["은", "는"].includes(m[2])
              ? "은/는"
              : ["을", "를"].includes(m[2])
                ? "을/를"
                : "이에요/예요";
            expect(m[0], p.prompt).toBe(josa(m[1], pair));
          }
        }
      }
    }
  });
});

describe("mixed numbers and steps", () => {
  it("grades mixed-number answers", () => {
    expect(checkAnswer("2 2/3", "8/3", "fraction")).toBe(true);
    expect(checkAnswer("２ ２/３", "8/3", "fraction")).toBe(true);
    expect(checkAnswer("2 1/3", "8/3", "fraction")).toBe(false);
    expect(checkAnswer("1 2/4", "3/2", "fraction")).toBe(true);
    expect(checkAnswer("1 / 2", "1/2", "fraction")).toBe(true); // 띄어 쓴 일반 분수는 그대로
    expect(normalizeAnswerForDisplay("2 2/3", "fraction")).toBe("8/3");
  });

  it("labels improper fractions and mixed user answers", () => {
    expect(mixedNumberLabel("8/3")).toBe("2와 2/3");
    expect(mixedNumberLabel("7/2")).toBe("3과 1/2");
    expect(mixedNumberLabel("95/84L")).toBe("1과 11/84L");
    expect(mixedNumberLabel("2/3")).toBeNull();
    expect(mixedNumberLabel("6/3")).toBeNull();
    expect(formatUserAnswer("1 2/5")).toBe("1과 2/5");
    expect(formatUserAnswer("12")).toBe("12");
  });

  it("gives numbered steps that end at the answer", () => {
    const topics = [
      "fraction-add", "fraction-sub", "fraction-add-unlike", "fraction-sub-unlike",
      "fraction-mul", "fraction-div", "mixed-calc", "equality",
    ];
    for (const topicId of topics) {
      for (const grade of TOPICS.find((t) => t.id === topicId)!.grades) for (let i = 0; i < 100; i++) {
        const p = generateProblem(topicId, grade, "medium");
        expect(p.steps?.length, topicId).toBeGreaterThanOrEqual(2);
        const last = p.steps![p.steps!.length - 1];
        if (p.inputType === "choice") {
          expect(last.endsWith(p.answer) || last.includes(`${p.answer}이`), last).toBe(true);
          continue;
        }
        const tail = last.split(/[ =→]+/).pop();
        if (p.inputType === "fraction") {
          expect(checkAnswer(tail!, p.answer, "fraction"), `${topicId}: ${last}`).toBe(true);
        } else {
          expect(tail, `${topicId}: ${last}`).toBe(p.answer);
        }
      }
    }
  });
});

describe("pictures and choices", () => {
  it("makes three sorted, distinct, non-negative choices including the answer", () => {
    for (const answer of [0, 1, 5, 19, 20, 56, 99, 100, 900]) {
      for (let i = 0; i < 30; i++) {
        const choices = makeChoices(answer).map(Number);
        expect(choices).toHaveLength(3);
        expect(new Set(choices).size).toBe(3);
        expect(choices).toContain(answer);
        expect(choices.every((n) => n >= 0)).toBe(true);
        expect([...choices].sort((a, b) => a - b)).toEqual(choices);
      }
    }
  });

  it("offers choices only to grades 1-2 with whole-number answers and to text answers", () => {
    for (const topic of TOPICS) {
      for (const grade of topic.grades) {
        for (let i = 0; i < 10; i++) {
          const p = generateProblem(topic.id, grade, "medium");
          if (p.inputType === "choice" || (grade <= 2 && p.inputType === "number" && /^\d+$/.test(p.answer))) {
            expect(p.choices, `${topic.id} g${grade}`).toContain(p.answer);
          } else {
            expect(p.choices, `${topic.id} g${grade}`).toBeUndefined();
          }
        }
      }
    }
  });

  it("draws pictures that match the problem", () => {
    for (let i = 0; i < 200; i++) {
      const add = generateProblem("addition", 1, "easy");
      expect(add.visual?.kind).toBe("objects");
      if (add.visual?.kind === "objects") expect(add.visual.a + add.visual.b).toBe(Number(add.answer));

      const sub = generateProblem("subtraction", 2, "easy");
      if (sub.visual?.kind === "objects") expect(sub.visual.a - sub.visual.b).toBe(Number(sub.answer));

      const mul = generateProblem("multiplication", 2, "easy");
      if (mul.visual?.kind === "array") expect(mul.visual.each * mul.visual.groups).toBe(Number(mul.answer));

      const frac = baseProblem("fraction-add", 3, "easy");
      expect(frac.visual?.kind).toBe("fractionBars");
    }
    // 고학년 큰 수는 그림 없이
    expect(baseProblem("addition", 3, "hard").visual).toBeUndefined();
  });
});

describe("난이도가 실제로 반영되는지", () => {
  const nums = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
  const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const sample = (topicId: string, grade: Grade, d: Difficulty, n = 300, make = baseProblem) =>
    Array.from({ length: n }, () => make(topicId, grade, d));

  it("각도: 쉬움 10°, 보통 5° 단위, 어려움은 1° 단위까지 쓰고 나머지 각은 30° 이상", () => {
    const degrees = (d: Difficulty) => sample("angle", 4, d).flatMap((p) => [...nums(p.prompt), Number(p.answer)]);
    expect(degrees("easy").every((v) => v % 10 === 0)).toBe(true);
    expect(degrees("medium").every((v) => v % 5 === 0)).toBe(true);
    expect(degrees("hard").some((v) => v % 5 !== 0)).toBe(true);
    for (const d of ["easy", "medium", "hard"] as const) {
      expect(sample("angle", 4, d).every((p) => Number(p.answer) >= 30)).toBe(true);
    }
  });

  it("비와 비율: 난이도마다 기준량이 달라지고, 답이 1(100%)인 문제는 없다", () => {
    const bases = (d: Difficulty) =>
      new Set(sample("ratio", 6, d).map((p) => Number(p.prompt.match(/(?:전체|기준량이) (\d+)/)![1])));
    expect([...bases("easy")].every((b) => [2, 4, 5, 10].includes(b))).toBe(true);
    expect([...bases("hard")].some((b) => b >= 125)).toBe(true);
    // 비교하는 양 = 기준량(비율 1, 100%)인 문제가 없다. ("500 중 5는 1%"처럼 답이 1인 백분율은 괜찮다)
    for (const d of ["easy", "medium", "hard"] as const) {
      for (const p of sample("ratio", 6, d)) {
        const [base, compare] = nums(p.prompt);
        expect(compare, p.prompt).not.toBe(base);
        expect(p.answer, p.prompt).not.toBe(p.prompt.includes("%") ? "100" : "1");
      }
    }
    // 소수 답(12.5% 등)이면 소수점 키가 있어야 답을 낼 수 있다
    for (const p of sample("ratio", 6, "hard")) {
      if (p.answer.includes(".")) expect(p.allowDecimalInput, p.prompt).toBe(true);
    }
  });

  it("시각과 시간: 어려움의 수가 쉬움보다 크고, 어려움 덧셈은 60분을 넘겨 받아올림이 생긴다", () => {
    const top = (d: Difficulty) => median(sample("time", 4, d).map((p) => Number(p.answer)));
    expect(top("hard")).toBeGreaterThan(top("medium"));
    expect(top("medium")).toBeGreaterThan(top("easy"));
    const carry = sample("time", 4, "hard").filter((p) => p.prompt.includes("모두 몇 분"));
    expect(carry.length).toBeGreaterThan(0);
    for (const p of carry) {
      const [h, m1, m2] = nums(p.prompt);
      expect(m1 + m2).toBeGreaterThanOrEqual(60);
      expect(Number(p.answer)).toBe(h * 60 + m1 + m2);
    }
  });

  it("뺄셈: 보통·어려움에서 빼는 수가 같아 답이 0인 문제를 내지 않는다", () => {
    for (const d of ["medium", "hard"] as const) {
      expect([...sample("subtraction", 3, d), ...sample("subtraction", 3, d, 300, generateProblem)].every((p) => Number(p.answer) >= 5)).toBe(true);
    }
  });
});

