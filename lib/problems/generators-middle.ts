/** 중1·중2 문제: 소인수분해·좌표·도형·통계 / 순환소수·식의 계산·부등식·닮음·피타고라스·확률 */
import type { Difficulty, Grade, Problem } from "@/types/problem";
import { createProblemId, formatFraction, gcd, josa, lcm, pickFrom, randomInt, shuffle, simplifyFraction } from "./utils";
import { coef, joinTerm, nonZero, num, p, paren } from "./generators-secondary";

type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

/** 지수를 위첨자로: 12 → ¹² */
function sup(n: number): string {
  return [...String(n)].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");
}

/** 거듭제곱: 지수 1은 쓰지 않는다 */
function power(base: string | number, exp: number): string {
  return exp === 1 ? String(base) : `${base}${sup(exp)}`;
}

/** 이 파일의 문제는 모두 글 배치이고 풀이 단계를 설명으로도 쓴다 */
function make(
  topicId: string,
  fields: Pick<Problem, "prompt" | "answer"> & Partial<Problem> & { steps: string[] },
): Problem {
  return {
    id: createProblemId(topicId),
    topicId,
    displayAnswer: fields.answer,
    explanation: fields.steps.join(" "),
    inputType: "number",
    promptLayout: "story",
    ...fields,
  };
}

/** 난이도에 맞는 각도: 쉬움 10°, 보통 5°, 어려움 1° 단위 */
function degrees(min: number, max: number, difficulty: Difficulty): number {
  const unit = { easy: 10, medium: 5, hard: 1 }[difficulty];
  return unit * randomInt(Math.ceil(min / unit), Math.floor(max / unit));
}

// ═══ 중1 ═════════════════════════════════════════════════════

// ── 소인수분해 ────────────────────────────────────────────────
/** 1000 이하의 수와 소인수분해 [소수, 지수][] (소인수 2~3개) */
function factored(difficulty: Difficulty): { n: number; factors: [number, number][]; text: string } {
  const primes = shuffle(difficulty === "easy" ? [2, 3, 5] : [2, 3, 5, 7])
    .slice(0, difficulty === "hard" ? 3 : 2)
    .sort((a, b) => a - b);
  let factors: [number, number][];
  let n: number;
  do {
    factors = primes.map((prime) => [prime, randomInt(1, prime === 2 ? 4 : prime === 3 ? 3 : 2)]);
    n = factors.reduce((product, [prime, exp]) => product * prime ** exp, 1);
  } while (n > (difficulty === "easy" ? 200 : 1000));
  return { n, factors, text: factors.map(([prime, exp]) => power(prime, exp)).join(" × ") };
}

function generatePrimeFactor(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(["exponent", "divisors", "gcd", "lcm"] as const);
  const { n, factors, text } = factored(difficulty);
  if (kind === "exponent") {
    const [prime, exp] = pickFrom(factors);
    return make("prime-factor", {
      prompt: `${josa(n, "을/를")} 소인수분해했을 때, 소인수 ${prime}의 지수는?`,
      answer: String(exp),
      steps: ["작은 소수부터 차례로 나누어요.", `${n} = ${text}`, `${prime}의 지수는 ${josa(exp, "이에요/예요")}.`],
    });
  }
  if (kind === "divisors") {
    const count = factors.reduce((product, [, exp]) => product * (exp + 1), 1);
    return make("prime-factor", {
      prompt: `${n}의 약수는 모두 몇 개일까요?`,
      answer: String(count),
      displayAnswer: `${count}개`,
      steps: [
        `소인수분해하면 ${n} = ${text}`,
        "각 지수에 1을 더해서 곱해요.",
        `${factors.map(([, exp]) => `(${exp} + 1)`).join(" × ")} = ${count}개`,
      ],
    });
  }
  // 공통인 수 g에 서로소인 두 수를 곱해 만든다
  const g = pickFrom(difficulty === "easy" ? [4, 6, 9, 10, 12] : [6, 12, 15, 18, 20, 24]);
  const [x, y] = pickFrom(
    difficulty === "hard" ? [[3, 4], [4, 5], [5, 6], [3, 5], [5, 7]] : [[2, 3], [3, 4], [2, 5], [3, 5], [1, 2]],
  );
  const [a, b] = shuffle([g * x, g * y]);
  const isGcd = kind === "gcd";
  const answer = isGcd ? gcd(a, b) : lcm(a, b);
  return make("prime-factor", {
    prompt: `${josa(a, "과/와")} ${b}의 ${isGcd ? "최대공약수" : "최소공배수"}는?`,
    answer: String(answer),
    steps: [
      `두 수를 최대공약수 ${josa(g, "으로/로")} 나누면 ${a / g}, ${josa(b / g, "이에요/예요")}.`,
      isGcd ? `남은 두 수는 서로소이므로 최대공약수는 ${josa(answer, "이에요/예요")}.` : `최소공배수는 ${g} × ${a / g} × ${b / g} = ${josa(answer, "이에요/예요")}.`,
    ],
  });
}

// ── 좌표평면 ──────────────────────────────────────────────────
const QUADRANTS = ["제1사분면", "제2사분면", "제3사분면", "제4사분면"];

function generateCoordinate(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(difficulty === "easy" ? (["read", "quadrant"] as const) : (["read", "quadrant", "reflect"] as const));
  const x = nonZero(-6, 6);
  const y = nonZero(-6, 6);
  if (kind === "read") {
    const askX = Math.random() < 0.5;
    const answer = askX ? x : y;
    return make("coordinate", {
      prompt: `좌표평면 위의 점 A의 ${askX ? "x" : "y"}좌표는?`,
      answer: String(answer),
      displayAnswer: num(answer),
      steps: [`점 A에서 ${askX ? "x축" : "y축"}에 수직인 선을 긋고 만나는 눈금을 읽어요.`, `A(${num(x)}, ${num(y)})이므로 ${askX ? "x" : "y"}좌표는 ${josa(num(answer), "이에요/예요")}.`],
      allowNegativeInput: true,
      visual: { kind: "plane", x, y, label: "A" },
    });
  }
  if (kind === "quadrant") {
    const [qx, qy] = [nonZero(-12, 12), nonZero(-12, 12)];
    const answer = QUADRANTS[qy > 0 ? (qx > 0 ? 0 : 1) : qx < 0 ? 2 : 3];
    return make("coordinate", {
      prompt: `점 (${num(qx)}, ${num(qy)})${p(qy, "은/는")} 어느 사분면 위의 점일까요?`,
      answer,
      steps: [`x좌표는 ${qx > 0 ? "양수" : "음수"}, y좌표는 ${qy > 0 ? "양수" : "음수"}예요.`, `부호가 (${qx > 0 ? "+" : "−"}, ${qy > 0 ? "+" : "−"})인 점은 ${answer} 위에 있어요.`],
      inputType: "choice",
      choices: QUADRANTS,
    });
  }
  const axis = pickFrom(["x축", "y축", "원점"] as const);
  const image = { x: axis === "x축" ? x : -x, y: axis === "y축" ? y : -y };
  const askX = Math.random() < 0.5;
  const answer = askX ? image.x : image.y;
  return make("coordinate", {
    prompt: `점 (${num(x)}, ${num(y)})${p(y, "과/와")} ${axis}에 대하여 대칭인 점의 ${askX ? "x" : "y"}좌표는?`,
    answer: String(answer),
    displayAnswer: num(answer),
    steps: [
      axis === "원점" ? "원점 대칭은 두 좌표의 부호가 모두 바뀌어요." : `${axis} 대칭은 ${axis === "x축" ? "y" : "x"}좌표의 부호만 바뀌어요.`,
      `대칭인 점은 (${num(image.x)}, ${num(image.y)})이므로 ${askX ? "x" : "y"}좌표는 ${josa(num(answer), "이에요/예요")}.`,
    ],
    allowNegativeInput: true,
  });
}

// ── 정비례와 반비례 ───────────────────────────────────────────
function generateProportional(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(difficulty === "easy" ? (["direct", "formula"] as const) : (["direct", "inverse", "graph"] as const));
  if (kind === "graph") {
    // 점이 좌표평면(−6~6) 안에 들어오는 기울기
    const x = nonZero(-3, 3);
    const a = nonZero(-Math.floor(6 / Math.abs(x)), Math.floor(6 / Math.abs(x)));
    return make("proportional", {
      prompt: "정비례 관계 y = ax의 그래프가 점 P를 지나요. a의 값은?",
      answer: String(a),
      displayAnswer: num(a),
      steps: [`점 P의 좌표는 (${num(x)}, ${num(a * x)})${p(a * x, "이에요/예요")}.`, `${num(a * x)} = a × ${paren(x)}이므로 a = ${num(a)}`],
      allowNegativeInput: true,
      visual: { kind: "plane", x, y: a * x, label: "P", slope: a },
    });
  }
  const a = difficulty === "easy" ? randomInt(2, 9) : nonZero(-9, 9);
  const x1 = difficulty === "hard" ? nonZero(-6, 6) : randomInt(1, 6);
  if (kind === "inverse") {
    // xy = k. x2는 k의 약수에서 고른다
    const k = x1 * a;
    const divisors = Array.from({ length: Math.abs(k) }, (_, i) => i + 1).filter((d) => k % d === 0 && d !== Math.abs(x1));
    if (divisors.length > 0) {
      const x2 = pickFrom(divisors) * (difficulty === "hard" && Math.random() < 0.5 ? -1 : 1);
      const y2 = k / x2;
      return make("proportional", {
        prompt: `y가 x에 반비례하고, x = ${num(x1)}일 때 y = ${num(a)}${p(a, "이에요/예요")}. x = ${num(x2)}일 때 y의 값은?`,
        answer: String(y2),
        displayAnswer: num(y2),
        steps: [`반비례하면 x × y의 값이 일정해요: ${paren(x1)} × ${paren(a)} = ${num(k)}`, `y = ${num(k)} ÷ ${paren(x2)} = ${num(y2)}`],
        allowNegativeInput: true,
      });
    }
  }
  const given = `y가 x에 정비례하고, x = ${num(x1)}일 때 y = ${num(a * x1)}${p(a * x1, "이에요/예요")}.`;
  const findA = `y = ax에 넣으면 a = ${num(a * x1)} ÷ ${paren(x1)} = ${num(a)}`;
  if (kind === "formula") {
    return make("proportional", {
      prompt: `${given} x와 y 사이의 관계식은?\ny = ?`,
      answer: a === 1 ? "x" : a === -1 ? "-x" : `${a}x`,
      displayAnswer: `y = ${coef(a, "x")}`,
      steps: [findA, `관계식은 y = ${coef(a, "x")}`],
      inputType: "expression",
    });
  }
  let x2 = x1;
  while (x2 === x1) x2 = difficulty === "hard" ? nonZero(-9, 9) : randomInt(1, 9);
  return make("proportional", {
    prompt: `${given} x = ${num(x2)}일 때 y의 값은?`,
    answer: String(a * x2),
    displayAnswer: num(a * x2),
    steps: [findA, `y = ${num(a)} × ${paren(x2)} = ${num(a * x2)}`],
    allowNegativeInput: true,
  });
}

// ── 평행선과 각 ───────────────────────────────────────────────
function generateParallelAngles(_grade: Grade, difficulty: Difficulty): Problem {
  const degree = (n: number) => ({ answer: String(n), displayAnswer: `${n}°` });
  if (difficulty !== "easy" && Math.random() < (difficulty === "hard" ? 0.6 : 0.3)) {
    const a = degrees(30, 65, difficulty);
    const b = degrees(30, 65, difficulty);
    return make("parallel-angles", {
      prompt: `두 직선 l, m이 평행하고 그 사이의 선이 꺾여 있어요. 표시된 각이 ${a}°, ${b}°일 때 ∠x는 몇 도일까요?`,
      ...degree(a + b),
      steps: ["꺾인 점을 지나고 l, m에 평행한 선을 그어요.", `엇각의 크기가 같으므로 ∠x = ${a}° + ${b}° = ${a + b}°`],
      visual: { kind: "zigzag", a, b },
    });
  }
  const x = pickFrom(["corresponding", "alternate", "interior"] as const);
  let given = 90;
  while (given === 90) given = degrees(40, 140, difficulty);
  const answer = x === "interior" ? 180 - given : given;
  const name = { corresponding: "동위각", alternate: "엇각", interior: "같은 쪽의 안쪽 각" }[x];
  return make("parallel-angles", {
    prompt: `평행한 두 직선 l, m이 다른 한 직선과 만나요. 표시된 각이 ${given}°일 때 ∠x는 몇 도일까요?`,
    ...degree(answer),
    steps:
      x === "interior"
        ? [`두 각은 ${name}이에요. 평행선에서 두 각의 합은 180°예요.`, `∠x = 180° − ${given}° = ${answer}°`]
        : [`두 각은 ${name}이에요.`, `평행선에서 ${name}의 크기는 같으므로 ∠x = ${answer}°`],
    visual: { kind: "parallel", given, x },
  });
}

// ── 다각형과 부채꼴 ───────────────────────────────────────────
const POLYGONS: Record<number, string> = {
  4: "사각형", 5: "오각형", 6: "육각형", 7: "칠각형", 8: "팔각형", 9: "구각형", 10: "십각형", 11: "십일각형", 12: "십이각형",
};

function generatePolygonSector(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(
    difficulty === "easy" ? (["sum", "diagonals", "arc"] as const) : (["sum", "diagonals", "regular", "arc", "area"] as const),
  );
  if (kind === "arc" || kind === "area") {
    let r: number;
    let angle: number;
    let answer: number;
    do {
      r = randomInt(2, difficulty === "hard" ? 24 : 12);
      angle = pickFrom([30, 45, 60, 90, 120, 135, 150, 180, 240, 270]);
      answer = kind === "arc" ? (2 * r * angle) / 360 : (r * r * angle) / 360;
    } while (!Number.isInteger(answer));
    const unit = kind === "arc" ? "cm" : "cm²";
    return make("polygon-sector", {
      prompt: `반지름이 ${r}cm, 중심각이 ${angle}°인 부채꼴의 ${kind === "arc" ? "호의 길이" : "넓이"}는 □π ${unit}예요. □에 알맞은 수는?`,
      answer: String(answer),
      displayAnswer: `${answer}π ${unit}`,
      steps: [
        kind === "arc" ? "호의 길이 = 2π × 반지름 × 중심각/360" : "부채꼴의 넓이 = π × 반지름 × 반지름 × 중심각/360",
        kind === "arc" ? `2π × ${r} × ${angle}/360 = ${answer}π` : `π × ${r} × ${r} × ${angle}/360 = ${answer}π`,
      ],
    });
  }
  const n = kind === "regular" ? pickFrom([5, 6, 8, 9, 10, 12]) : randomInt(4, 12);
  const name = POLYGONS[n];
  if (kind === "diagonals") {
    const answer = (n * (n - 3)) / 2;
    return make("polygon-sector", {
      prompt: `${name}의 대각선은 모두 몇 개일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}개`,
      steps: [`한 꼭짓점에서 그을 수 있는 대각선은 ${n} − 3 = ${n - 3}개예요.`, `두 번씩 세었으므로 ${n} × ${n - 3} ÷ 2 = ${answer}개`],
    });
  }
  const sum = 180 * (n - 2);
  if (kind === "sum") {
    return make("polygon-sector", {
      prompt: `${name}의 내각의 크기의 합은 몇 도일까요?`,
      answer: String(sum),
      displayAnswer: `${sum}°`,
      steps: [`한 꼭짓점에서 대각선을 그으면 삼각형 ${n - 2}개로 나뉘어요.`, `180° × ${n - 2} = ${sum}°`],
    });
  }
  const inner = Math.random() < 0.5;
  const answer = inner ? sum / n : 360 / n;
  return make("polygon-sector", {
    prompt: `정${name}의 한 ${inner ? "내각" : "외각"}의 크기는 몇 도일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}°`,
    steps: inner
      ? [`내각의 크기의 합은 180° × ${n - 2} = ${sum}°예요.`, `${sum}° ÷ ${n} = ${answer}°`]
      : ["다각형의 외각의 크기의 합은 항상 360°예요.", `360° ÷ ${n} = ${answer}°`],
  });
}

// ── 기둥·뿔·구 ────────────────────────────────────────────────
function generateSolidMeasure(_grade: Grade, difficulty: Difficulty): Problem {
  const result = (figure: string, what: "부피" | "겉넓이", value: number, rule: string, work: string) => {
    const unit = what === "부피" ? "cm³" : "cm²";
    return make("solid-measure", {
      prompt: `${figure}의 ${what}는 □π ${unit}예요. □에 알맞은 수는?`,
      answer: String(value),
      displayAnswer: `${value}π ${unit}`,
      steps: [rule, `${work} = ${value}π`],
    });
  };
  const kind = pickFrom(
    difficulty === "easy"
      ? (["cylinder"] as const)
      : difficulty === "medium"
        ? (["cylinder", "cone", "sphere"] as const)
        : (["cylinderSurface", "cone", "coneSurface", "sphere"] as const),
  );
  const r = randomInt(2, difficulty === "easy" ? 6 : 9);
  const h = randomInt(3, 12);
  if (kind === "cylinder" || kind === "cylinderSurface") {
    const figure = `밑면의 반지름이 ${r}cm, 높이가 ${h}cm인 원기둥`;
    if (kind === "cylinderSurface" || Math.random() < 0.3) {
      return result(figure, "겉넓이", 2 * r * r + 2 * r * h, "겉넓이 = 밑넓이 × 2 + 옆넓이(2π × 반지름 × 높이)", `${r * r}π × 2 + ${2 * r * h}π`);
    }
    return result(figure, "부피", r * r * h, "원기둥의 부피 = 밑넓이 × 높이", `${r * r}π × ${h}`);
  }
  if (kind === "cone") {
    const height = r % 3 === 0 ? h : 3 * randomInt(1, 4);
    return result(`밑면의 반지름이 ${r}cm, 높이가 ${height}cm인 원뿔`, "부피", (r * r * height) / 3, "원뿔의 부피 = 밑넓이 × 높이 ÷ 3", `${r * r}π × ${height} ÷ 3`);
  }
  if (kind === "coneSurface") {
    const slant = r + randomInt(1, 8);
    return result(`밑면의 반지름이 ${r}cm, 모선의 길이가 ${slant}cm인 원뿔`, "겉넓이", r * r + r * slant, "원뿔의 겉넓이 = 밑넓이 + 옆넓이(π × 반지름 × 모선)", `${r * r}π + ${r * slant}π`);
  }
  if (Math.random() < 0.5) {
    const radius = 3 * randomInt(1, 4);
    return result(`반지름이 ${radius}cm인 구`, "부피", (4 * radius ** 3) / 3, "구의 부피 = 4/3 × π × 반지름³", `4/3 × π × ${radius}³`);
  }
  return result(`반지름이 ${r}cm인 구`, "겉넓이", 4 * r * r, "구의 겉넓이 = 4π × 반지름²", `4π × ${r}²`);
}

// ── 대푯값 ────────────────────────────────────────────────────
function generateRepresentative(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(["mean", "median", "mode"] as const);
  const hi = { easy: 12, medium: 30, hard: 60 }[difficulty];
  const size = difficulty === "easy" ? 5 : difficulty === "medium" ? pickFrom([5, 6]) : pickFrom([6, 7, 8]);
  const values = Array.from({ length: size }, () => randomInt(1, hi));
  const ask = (name: string, answer: number, steps: string[]) =>
    make("representative", {
      prompt: `다음 자료의 ${josa(name, "은/는")}?\n${values.join(", ")}`,
      answer: String(answer),
      steps,
      allowDecimalInput: true,
    });

  if (kind === "mean") {
    // 마지막 값을 올려 평균이 자연수가 되게 한다
    const rest = values.reduce((sum, v) => sum + v, 0) % size;
    if (rest) values[size - 1] += size - rest;
    const sum = values.reduce((total, v) => total + v, 0);
    return ask("평균", sum / size, ["평균 = (자료의 합) ÷ (자료의 개수)", `${sum} ÷ ${size} = ${sum / size}`]);
  }
  if (kind === "mode") {
    // 한 값만 세 번, 나머지는 한 번씩 나오게 한다
    const distinct = shuffle(Array.from({ length: hi }, (_, i) => i + 1)).slice(0, size - 2);
    const mode = distinct[0];
    values.splice(0, size, ...shuffle([...distinct, mode, mode]));
    return ask("최빈값", mode, ["최빈값은 가장 많이 나오는 값이에요.", `3번으로 가장 많이 나온 값은 ${josa(mode, "이에요/예요")}.`]);
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(size / 2);
  const order = `작은 값부터 늘어놓아요: ${sorted.join(", ")}`;
  if (size % 2) return ask("중앙값", sorted[mid], [order, `한가운데 값은 ${josa(sorted[mid], "이에요/예요")}.`]);
  const answer = (sorted[mid - 1] + sorted[mid]) / 2;
  return ask("중앙값", answer, [order, `가운데 두 값의 평균이에요: (${sorted[mid - 1]} + ${sorted[mid]}) ÷ 2 = ${answer}`]);
}

// ── 도수분포와 상대도수 ───────────────────────────────────────
function generateFrequency(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(difficulty === "easy" ? (["total", "class"] as const) : (["total", "above", "relative", "inverse"] as const));
  if (kind === "relative" || kind === "inverse") {
    const total = pickFrom(difficulty === "hard" ? [20, 25, 40, 50] : [10, 20, 25, 50]);
    const count = randomInt(1, total - 1);
    const relative = count / total;
    if (kind === "inverse") {
      return make("frequency", {
        prompt: `전체 학생이 ${total}명인 도수분포표에서 어떤 계급의 상대도수가 ${josa(relative, "이에요/예요")}. 이 계급의 도수는 몇 명일까요?`,
        answer: String(count),
        displayAnswer: `${count}명`,
        steps: ["도수 = 전체 도수 × 상대도수", `${total} × ${relative} = ${count}명`],
      });
    }
    return make("frequency", {
      prompt: `전체 학생이 ${total}명인 도수분포표에서 어떤 계급의 도수가 ${count}명이에요. 이 계급의 상대도수는?`,
      answer: String(relative),
      steps: ["상대도수 = (계급의 도수) ÷ (전체 도수)", `${count} ÷ ${total} = ${relative}`],
      allowDecimalInput: true,
    });
  }
  const start = pickFrom([40, 50]);
  const items = Array.from({ length: 5 }, (_, i) => ({ label: String(start + i * 10), value: randomInt(1, difficulty === "hard" ? 12 : 9) }));
  const values = items.map((i) => i.value);
  const sum = (list: number[]) => list.reduce((total, v) => total + v, 0);
  const ask = (question: string, answer: number, steps: string[]) =>
    make("frequency", {
      prompt: `수학 점수를 나타낸 히스토그램이에요. ${question}`,
      answer: String(answer),
      displayAnswer: `${answer}명`,
      steps,
      visual: { kind: "chart", style: "histogram", items },
    });
  if (kind === "total") return ask("전체 학생은 몇 명일까요?", sum(values), ["모든 계급의 도수를 더해요.", `${values.join(" + ")} = ${sum(values)}명`]);
  const i = randomInt(1, 3);
  const from = start + i * 10;
  if (kind === "class") {
    return ask(`${from}점 이상 ${from + 10}점 미만인 학생은 몇 명일까요?`, values[i], [
      `가로축에서 ${from}부터 ${from + 10}까지인 막대를 찾아요.`,
      `막대의 높이가 도수이므로 ${values[i]}명`,
    ]);
  }
  const above = values.slice(i);
  return ask(`${from}점 이상인 학생은 몇 명일까요?`, sum(above), [`${from}점부터 오른쪽 막대의 도수를 모두 더해요.`, `${above.join(" + ")} = ${sum(above)}명`]);
}

// ═══ 중2 ═════════════════════════════════════════════════════

// ── 유리수와 순환소수 ─────────────────────────────────────────
function generateRepeatingDecimal(_grade: Grade, difficulty: Difficulty): Problem {
  if (Math.random() < 0.5) {
    // 유한소수 판정: 기약분수의 분모에 2, 5 말고 다른 소인수가 있는지
    const den = pickFrom(difficulty === "easy" ? [4, 5, 6, 8, 9, 11, 12] : [12, 14, 15, 20, 24, 25, 28, 30, 35, 40, 45, 60]);
    const numerator = randomInt(1, den - 1);
    const reduced = simplifyFraction(numerator, den);
    let rest = reduced.den;
    while (rest % 2 === 0) rest /= 2;
    while (rest % 5 === 0) rest /= 5;
    const answer = rest === 1 ? "유한소수" : "순환소수";
    return make("repeating-decimal", {
      prompt: `${numerator}/${den} — 소수로 나타내면 유한소수일까요, 순환소수일까요?`,
      answer,
      steps: [
        reduced.den === den ? `${josa(`${numerator}/${den}`, "은/는")} 기약분수예요.` : `약분하면 ${formatFraction(reduced.num, reduced.den)}`,
        rest === 1 ? "분모의 소인수가 2나 5뿐이므로 유한소수예요." : `분모 ${reduced.den}에 2나 5가 아닌 소인수가 있으므로 순환소수예요.`,
      ],
      inputType: "choice",
      choices: ["유한소수", "순환소수"],
    });
  }
  // 순환소수 → 기약분수
  const ask = (decimal: string, top: number, bottom: number, steps: string[]) => {
    const f = simplifyFraction(top, bottom);
    const answer = formatFraction(f.num, f.den);
    return make("repeating-decimal", {
      prompt: `순환소수 ${decimal}… — 기약분수로 나타내면?`,
      answer,
      steps: f.den === bottom ? steps : [...steps, `약분하면 ${answer}`],
      inputType: "fraction",
    });
  };
  if (difficulty === "easy") {
    const whole = randomInt(0, 2);
    const d = randomInt(1, 8);
    const top = whole * 9 + d;
    return ask(`${whole}.${String(d).repeat(3)}`, top, 9, ["x로 놓고 10배 한 식에서 원래 식을 빼요.", `9x = ${top} → x = ${top}/9`]);
  }
  if (difficulty === "medium" || Math.random() < 0.4) {
    let d = 11;
    while (d % 11 === 0) d = randomInt(1, 98);
    const block = String(d).padStart(2, "0");
    return ask(`0.${block.repeat(3)}`, d, 99, ["x로 놓고 100배 한 식에서 원래 식을 빼요.", `99x = ${d} → x = ${d}/99`]);
  }
  const a = randomInt(1, 9);
  let b = a;
  while (b === a) b = randomInt(1, 8);
  const top = a * 10 + b - a;
  return ask(`0.${a}${String(b).repeat(3)}`, top, 90, ["x로 놓고 100배 한 식에서 10배 한 식을 빼요.", `90x = ${a * 10 + b} − ${a} = ${top} → x = ${top}/90`]);
}

// ── 지수법칙 ──────────────────────────────────────────────────
function generateExponentLaws(_grade: Grade, difficulty: Difficulty): Problem {
  const v = pickFrom(["x", "y", "a"]);
  const m = randomInt(2, 7);
  const n = randomInt(2, 5);
  const ask = (expression: string, exp: number, steps: string[]) =>
    make("exponent-laws", {
      prompt: `다음 식을 간단히 하면 ${v}의 지수는?\n${expression}`,
      answer: String(exp),
      steps: [...steps, `${expression} = ${power(v, exp)}`],
    });
  const kind = pickFrom(
    difficulty === "easy" ? (["mul", "div", "pow"] as const) : difficulty === "medium" ? (["pow", "powMul", "mulDiv"] as const) : (["powMul", "powDiv", "mulDiv"] as const),
  );
  if (kind === "mul") return ask(`${power(v, m)} × ${power(v, n)}`, m + n, [`곱하면 지수끼리 더해요: ${m} + ${n} = ${m + n}`]);
  if (kind === "div") return ask(`${power(v, m + n)} ÷ ${power(v, n)}`, m, [`나누면 지수끼리 빼요: ${m + n} − ${n} = ${m}`]);
  if (kind === "pow") return ask(`(${power(v, m)})${sup(n)}`, m * n, [`거듭제곱의 거듭제곱은 지수끼리 곱해요: ${m} × ${n} = ${m * n}`]);
  const k = randomInt(2, 6);
  if (kind === "powMul") return ask(`(${power(v, m)})${sup(n)} × ${power(v, k)}`, m * n + k, [`거듭제곱부터 풀어요: ${m} × ${n} = ${m * n}`, `곱하면 지수끼리 더해요: ${m * n} + ${k} = ${m * n + k}`]);
  if (kind === "powDiv") {
    const d = randomInt(2, m * n - 1);
    return ask(`(${power(v, m)})${sup(n)} ÷ ${power(v, d)}`, m * n - d, [`거듭제곱부터 풀어요: ${m} × ${n} = ${m * n}`, `나누면 지수끼리 빼요: ${m * n} − ${d} = ${m * n - d}`]);
  }
  const d = randomInt(2, m + n - 1);
  return ask(`${power(v, m)} × ${power(v, n)} ÷ ${power(v, d)}`, m + n - d, [`곱하면 더하고 나누면 빼요: ${m} + ${n} − ${d} = ${m + n - d}`]);
}

// ── 다항식의 계산 ─────────────────────────────────────────────
/** [계수, 문자] 항들을 화면용 식으로. 계수 0인 항은 뺀다 */
function polynomial(terms: [number, string][]): string {
  const shown = terms.filter(([c]) => c !== 0);
  if (shown.length === 0) return "0";
  return shown.map(([c, v], i) => (i === 0 ? (v ? coef(c, v) : num(c)) : joinTerm(c, v))).join("");
}

function generatePolynomial(_grade: Grade, difficulty: Difficulty): Problem {
  const hi = difficulty === "easy" ? 5 : 9;
  const ask = (expression: string, terms: [number, string][], steps: string[]) => {
    const shown = polynomial(terms);
    return make("polynomial", {
      prompt: `다음 식을 간단히 하세요.\n${expression}`,
      answer: shown.replace(/−/g, "-").replace(/ /g, "").replace(/²/g, "^2"),
      displayAnswer: shown,
      steps: [...steps, shown],
      inputType: "expression",
    });
  };
  if (difficulty !== "easy" && Math.random() < 0.5) {
    // 단항식 × 다항식: kx(ax + b)
    const [k, a, b] = [nonZero(difficulty === "hard" ? -6 : 2, 6), nonZero(1, 6), nonZero(-hi, hi)];
    return ask(`${coef(k, "x")}(${polynomial([[a, "x"], [b, ""]])})`, [[k * a, "x²"], [k * b, "x"]], [
      `괄호 안의 각 항에 ${coef(k, "x")}를 곱해요.`,
    ]);
  }
  const [a, b, c, d] = [nonZero(1, hi), nonZero(-hi, hi), nonZero(1, hi), nonZero(-hi, hi)];
  const minus = difficulty !== "easy" || Math.random() < 0.4;
  // 어려움은 뒤 괄호 앞에 수를 곱한다
  const k = difficulty === "hard" ? randomInt(2, 4) : 1;
  const s = (minus ? -1 : 1) * k;
  return ask(
    `(${polynomial([[a, "x"], [b, "y"]])}) ${minus ? "−" : "+"} ${k === 1 ? "" : k}(${polynomial([[c, "x"], [d, "y"]])})`,
    [[a + s * c, "x"], [b + s * d, "y"]],
    [
      `괄호를 풀어요: ${polynomial([[a, "x"], [b, "y"], [s * c, "x"], [s * d, "y"]])}`,
      "x는 x끼리, y는 y끼리 모아요.",
    ],
  );
}

// ── 일차부등식 ────────────────────────────────────────────────
const FLIP = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" } as const;

function generateInequality(_grade: Grade, difficulty: Difficulty): Problem {
  const a = difficulty === "easy" ? randomInt(2, 5) : difficulty === "medium" ? nonZero(-5, 6) : nonZero(-9, 9);
  const b = nonZero(-9, 9);
  const k = difficulty === "easy" ? randomInt(1, 9) : nonZero(-9, 9);
  const sign = pickFrom([">", "<", "≥", "≤"] as const);
  const solved = a < 0 ? FLIP[sign] : sign;
  const c = a * k + b;
  const problem = `${coef(a, "x")}${joinTerm(b)} ${sign} ${num(c)}`;
  const steps = [
    `${num(b)}${p(b, "을/를")} 오른쪽으로 옮겨요: ${coef(a, "x")} ${sign} ${num(c - b)}`,
    a === 1
      ? `해는 x ${solved} ${num(k)}`
      : `양쪽을 ${paren(a)}${p(a, "으로/로")} 나눠요${a < 0 ? " (음수로 나누면 부등호 방향이 바뀌어요)" : ""}: x ${solved} ${num(k)}`,
  ];
  if (Math.random() < 0.5) {
    const option = (s: string, n: number) => `x ${s} ${num(n)}`;
    return make("inequality", {
      prompt: `일차부등식 ${problem} 의 해는?`,
      answer: option(solved, k),
      steps,
      inputType: "choice",
      choices: [option(solved, k), option(FLIP[solved], k), option(solved, -k), option(FLIP[solved], -k)].sort(),
    });
  }
  const smallest = solved === ">" || solved === "≥";
  const answer = solved === ">" ? k + 1 : solved === "<" ? k - 1 : k;
  return make("inequality", {
    prompt: `${problem}${p(c, "을/를")} 만족하는 가장 ${smallest ? "작은" : "큰"} 정수 x의 값은?`,
    answer: String(answer),
    displayAnswer: num(answer),
    steps: [...steps, `가장 ${smallest ? "작은" : "큰"} 정수는 ${josa(num(answer), "이에요/예요")}.`],
    allowNegativeInput: true,
  });
}

// ── 삼각형과 사각형의 성질 ────────────────────────────────────
function generateTriangleQuad(_grade: Grade, difficulty: Difficulty): Problem {
  const ask = (prompt: string, answer: number, steps: string[], visual?: Problem["visual"]) =>
    make("triangle-quad", { prompt, answer: String(answer), displayAnswer: `${answer}°`, steps, visual });
  const kind = pickFrom(
    difficulty === "easy" ? (["isosceles", "parallelogram"] as const) : (["isosceles", "parallelogram", "circumcenter", "incenter"] as const),
  );
  const unit = difficulty === "hard" ? 1 : 5;
  if (kind === "isosceles") {
    const base = unit * randomInt(Math.ceil(30 / unit), Math.floor(75 / unit));
    const apex = 180 - base * 2;
    const askApex = Math.random() < 0.5;
    return ask(
      askApex
        ? `AB = AC인 이등변삼각형 ABC에서 ∠B = ${base}°일 때 ∠A는 몇 도일까요?`
        : `AB = AC인 이등변삼각형 ABC에서 ∠A = ${apex}°일 때 ∠B는 몇 도일까요?`,
      askApex ? apex : base,
      ["이등변삼각형의 두 밑각의 크기는 같아요.", askApex ? `∠A = 180° − ${base}° × 2 = ${apex}°` : `∠B = (180° − ${apex}°) ÷ 2 = ${base}°`],
      { kind: "isosceles", apexAngle: apex, apex: askApex ? "?" : `${apex}°`, base: askApex ? `${base}°` : "?" },
    );
  }
  if (kind === "parallelogram") {
    let a = 90;
    while (a === 90) a = unit * randomInt(Math.ceil(40 / unit), Math.floor(140 / unit));
    const target = pickFrom(["B", "C"] as const);
    return ask(
      `평행사변형 ABCD에서 ∠A = ${a}°일 때 ∠${target}는 몇 도일까요?`,
      target === "B" ? 180 - a : a,
      target === "B" ? ["평행사변형에서 이웃한 두 각의 합은 180°예요.", `∠B = 180° − ${a}° = ${180 - a}°`] : ["평행사변형에서 마주 보는 두 각의 크기는 같아요.", `∠C = ∠A = ${a}°`],
    );
  }
  if (kind === "circumcenter") {
    const a = unit * randomInt(Math.ceil(30 / unit), Math.floor(85 / unit));
    return ask(`점 O가 예각삼각형 ABC의 외심이고 ∠A = ${a}°일 때 ∠BOC는 몇 도일까요?`, a * 2, ["외심에서는 ∠BOC = 2 × ∠A예요.", `∠BOC = 2 × ${a}° = ${a * 2}°`]);
  }
  const a = 2 * randomInt(15, 60);
  return ask(`점 I가 삼각형 ABC의 내심이고 ∠A = ${a}°일 때 ∠BIC는 몇 도일까요?`, 90 + a / 2, ["내심에서는 ∠BIC = 90° + ∠A ÷ 2예요.", `∠BIC = 90° + ${a / 2}° = ${90 + a / 2}°`]);
}

// ── 도형의 닮음 ───────────────────────────────────────────────
function generateSimilarity(_grade: Grade, difficulty: Difficulty): Problem {
  const [m, n] = pickFrom(difficulty === "easy" ? [[1, 2], [1, 3], [2, 3]] : [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]]);
  const kind = pickFrom(difficulty === "easy" ? (["length"] as const) : difficulty === "medium" ? (["length", "area"] as const) : (["length", "area", "volume"] as const));
  const [exp, unit] = kind === "length" ? [1, "cm"] : kind === "area" ? [2, "cm²"] : [3, "cm³"];
  const scale = randomInt(kind === "length" ? 2 : 1, kind === "length" ? 12 : 6);
  const [small, large] = [m ** exp * scale, n ** exp * scale];
  const askLarge = Math.random() < 0.5;
  const [given, answer] = askLarge ? [small, large] : [large, small];
  const ratio = `${m ** exp} : ${n ** exp}`;
  const prompt =
    kind === "length"
      ? `삼각형 ABC와 삼각형 DEF의 닮음비가 ${m} : ${josa(n, "이에요/예요")}. 변 ${askLarge ? "AB" : "DE"}가 ${given}cm일 때, 대응하는 변 ${askLarge ? "DE" : "AB"}는 몇 cm일까요?`
      : `닮은 두 ${kind === "area" ? "도형" : "입체도형"} 가, 나의 닮음비가 ${m} : ${josa(n, "이에요/예요")}. ${askLarge ? "가" : "나"}의 ${kind === "area" ? "넓이" : "부피"}가 ${given}${unit}일 때, ${askLarge ? "나" : "가"}의 ${kind === "area" ? "넓이" : "부피"}는 몇 ${unit}일까요?`;
  return make("similarity", {
    prompt,
    answer: String(answer),
    displayAnswer: `${answer}${unit}`,
    steps: [
      kind === "length" ? "대응하는 변의 길이의 비는 닮음비와 같아요." : `${kind === "area" ? "넓이의 비는 닮음비의 제곱" : "부피의 비는 닮음비의 세제곱"}이므로 ${ratio}`,
      askLarge ? `${ratio} = ${given} : □ → □ = ${answer}${unit}` : `${ratio} = □ : ${given} → □ = ${answer}${unit}`,
    ],
  });
}

// ── 피타고라스 정리 ───────────────────────────────────────────
const TRIPLES = [
  [3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [10, 24, 26], [15, 20, 25], [7, 24, 25], [20, 21, 29], [12, 35, 37], [9, 40, 41],
];

function generatePythagoras(_grade: Grade, difficulty: Difficulty): Problem {
  if (difficulty !== "easy" && Math.random() < 0.3) {
    const a = randomInt(4, 40);
    const b = randomInt(4, 40);
    return make("pythagoras", {
      prompt: `직각삼각형의 직각을 낀 두 변을 각각 한 변으로 하는 정사각형의 넓이가 ${a}cm², ${b}cm²예요. 빗변을 한 변으로 하는 정사각형의 넓이는 몇 cm²일까요?`,
      answer: String(a + b),
      displayAnswer: `${a + b}cm²`,
      steps: ["빗변 위의 정사각형 넓이는 나머지 두 정사각형 넓이의 합이에요.", `${a} + ${b} = ${a + b}cm²`],
    });
  }
  const [x, y, hypotenuse] = pickFrom(TRIPLES.slice(0, difficulty === "easy" ? 8 : TRIPLES.length));
  const [width, height] = shuffle([x, y]);
  const visual = (w: string, h: string, c: string) => ({ kind: "rightTriangle" as const, width, height, labels: { width: w, height: h, hypotenuse: c } });
  if (Math.random() < 0.5) {
    return make("pythagoras", {
      prompt: `직각을 낀 두 변이 ${width}cm, ${height}cm인 직각삼각형의 빗변은 몇 cm일까요?`,
      answer: String(hypotenuse),
      displayAnswer: `${hypotenuse}cm`,
      steps: [`(빗변)² = ${width}² + ${height}² = ${hypotenuse ** 2}`, `${hypotenuse}² = ${hypotenuse ** 2}이므로 빗변은 ${hypotenuse}cm`],
      visual: visual(`${width}cm`, `${height}cm`, "?"),
    });
  }
  return make("pythagoras", {
    prompt: `빗변이 ${hypotenuse}cm, 다른 한 변이 ${width}cm인 직각삼각형의 나머지 한 변은 몇 cm일까요?`,
    answer: String(height),
    displayAnswer: `${height}cm`,
    steps: [`(나머지 변)² = ${hypotenuse}² − ${width}² = ${height ** 2}`, `${height}² = ${height ** 2}이므로 나머지 변은 ${height}cm`],
    visual: visual(`${width}cm`, "?", `${hypotenuse}cm`),
  });
}

// ── 경우의 수 ─────────────────────────────────────────────────
function generateCounting(_grade: Grade, difficulty: Difficulty): Problem {
  const ask = (prompt: string, answer: number, steps: string[]) =>
    make("counting", { prompt: `${prompt} 경우의 수는?`, answer: String(answer), displayAnswer: `${answer}가지`, steps: [...steps.slice(0, -1), `${steps[steps.length - 1]} = ${answer}가지`] });
  const kind = pickFrom(
    difficulty === "easy" ? (["sum", "product"] as const) : difficulty === "medium" ? (["product", "line", "officers"] as const) : (["line", "officers", "pair", "digits"] as const),
  );
  const a = randomInt(2, 9);
  const b = randomInt(2, 9);
  if (kind === "sum") return ask(`빵 ${a}종류와 음료수 ${b}종류 중에서 한 가지만 고르는`, a + b, ["동시에 일어나지 않으므로 더해요.", `${a} + ${b}`]);
  if (kind === "product") return ask(`티셔츠 ${a}벌과 바지 ${b}벌 중에서 각각 한 벌씩 골라 입는`, a * b, ["동시에 일어나므로 곱해요.", `${a} × ${b}`]);
  const n = randomInt(4, difficulty === "hard" ? 12 : 8);
  if (kind === "officers") return ask(`학생 ${n}명 중에서 회장 1명과 부회장 1명을 뽑는`, n * (n - 1), ["회장을 뽑고, 남은 사람 중에서 부회장을 뽑아요.", `${n} × ${n - 1}`]);
  if (kind === "pair") return ask(`학생 ${n}명 중에서 대표 2명을 뽑는`, (n * (n - 1)) / 2, ["두 대표는 순서가 없으므로 2로 나눠요.", `${n} × ${n - 1} ÷ 2`]);
  if (kind === "digits") {
    const size = randomInt(3, 9);
    const digits = pickFrom([2, 3]);
    const factors = Array.from({ length: digits }, (_, i) => size - i);
    return ask(
      `1부터 ${size}까지의 자연수가 하나씩 적힌 카드 ${size}장 중 ${digits}장을 뽑아 ${digits === 2 ? "두" : "세"} 자리 자연수를 만드는`,
      factors.reduce((product, v) => product * v, 1),
      ["앞자리부터 차례로 고르고, 쓴 카드는 빼요.", factors.join(" × ")],
    );
  }
  // 한 줄로 세우기: 전체에서 몇 명만 세우는 경우까지
  const people = randomInt(3, 6);
  const seats = randomInt(2, people);
  const factors = Array.from({ length: seats }, (_, i) => people - i);
  return ask(
    seats === people ? `학생 ${people}명을 한 줄로 세우는` : `학생 ${people}명 중 ${seats}명을 뽑아 한 줄로 세우는`,
    factors.reduce((product, v) => product * v, 1),
    ["앞자리부터 차례로 한 명씩 정해요.", factors.join(" × ")],
  );
}

// ── 확률 ──────────────────────────────────────────────────────
function generateProbability(_grade: Grade, difficulty: Difficulty): Problem {
  const ask = (prompt: string, top: number, bottom: number, steps: string[]) => {
    const f = simplifyFraction(top, bottom);
    const answer = formatFraction(f.num, f.den);
    return make("probability", {
      prompt: `${prompt} 확률은?`,
      answer,
      steps: f.den === bottom ? steps : [...steps, `약분하면 ${answer}`],
      inputType: "fraction",
    });
  };
  const kind = pickFrom(
    difficulty === "easy" ? (["ball"] as const) : difficulty === "medium" ? (["ball", "dice", "not"] as const) : (["dice", "not", "twice"] as const),
  );
  if (kind === "dice") {
    const sum = randomInt(2, 12);
    const count = 6 - Math.abs(7 - sum);
    return ask(`서로 다른 주사위 두 개를 던질 때, 두 눈의 수의 합이 ${sum}일`, count, 36, ["모든 경우의 수는 6 × 6 = 36가지예요.", `합이 ${sum}인 경우는 ${count}가지이므로 ${count}/36`]);
  }
  const red = randomInt(1, 7);
  const blue = randomInt(1, 7);
  const total = red + blue;
  const bag = `빨간 공 ${red}개와 파란 공 ${blue}개가 든 주머니에서`;
  if (kind === "not") {
    const size = randomInt(10, 30);
    const divisor = randomInt(3, 9);
    const count = Math.floor(size / divisor);
    return ask(`1부터 ${size}까지의 수가 적힌 카드 중 한 장을 뽑을 때, ${divisor}의 배수가 아닐`, size - count, size, [
      `${divisor}의 배수는 ${count}장이므로 배수일 확률은 ${count}/${size}`,
      `1 − ${count}/${size} = ${size - count}/${size}`,
    ]);
  }
  if (kind === "twice") {
    return ask(`${bag} 한 개를 꺼내 확인하고 다시 넣은 뒤 또 한 개를 꺼낼 때, 두 번 모두 빨간 공일`, red * red, total * total, [
      `한 번 꺼낼 때 빨간 공일 확률은 ${red}/${total}`,
      `두 번 모두이므로 곱해요: ${red}/${total} × ${red}/${total} = ${red * red}/${total * total}`,
    ]);
  }
  return ask(`${bag} 한 개를 꺼낼 때, 빨간 공일`, red, total, [`모든 경우는 ${red} + ${blue} = ${total}가지예요.`, `빨간 공은 ${red}가지이므로 ${red}/${total}`]);
}

export const MIDDLE_GENERATORS: Record<string, Generator> = {
  "prime-factor": generatePrimeFactor,
  coordinate: generateCoordinate,
  proportional: generateProportional,
  "parallel-angles": generateParallelAngles,
  "polygon-sector": generatePolygonSector,
  "solid-measure": generateSolidMeasure,
  representative: generateRepresentative,
  frequency: generateFrequency,
  "repeating-decimal": generateRepeatingDecimal,
  "exponent-laws": generateExponentLaws,
  polynomial: generatePolynomial,
  inequality: generateInequality,
  "triangle-quad": generateTriangleQuad,
  similarity: generateSimilarity,
  pythagoras: generatePythagoras,
  counting: generateCounting,
  probability: generateProbability,
};
