/** 초등 1~2학년 문제: 수 세기, 모으기와 가르기, 시계, 길이, 분류와 그래프 */
import type { Difficulty, Grade, Problem } from "@/types/problem";
import { createProblemId, josa, pickFrom, randomInt, shuffle } from "./utils";

type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

/** 서로 다른 수 count개 */
function distinctInts(count: number, min: number, max: number): number[] {
  const picked = new Set<number>();
  while (picked.size < count) picked.add(randomInt(min, max));
  return [...picked];
}

function ascending(values: number[]): string[] {
  return [...values].sort((a, b) => a - b).map(String);
}

// ── 수 세기와 비교 ────────────────────────────────────────────
function generateNumberSense(grade: Grade, difficulty: Difficulty): Problem {
  const max =
    grade === 1
      ? { easy: 30, medium: 60, hard: 99 }[difficulty]
      : { easy: 199, medium: 999, hard: 9999 }[difficulty];
  const base = {
    id: createProblemId("num"),
    topicId: "number-sense",
    inputType: "number" as const,
    promptLayout: "story" as const,
  };
  const kind = pickFrom(grade === 1 ? (["compose", "compare", "next"] as const) : (["compose", "compare", "next", "digit"] as const));

  if (kind === "compose") {
    const n = randomInt(grade === 1 ? 11 : 101, max);
    const [thousands, hundreds, tens, ones] = [1000, 100, 10, 1].map((unit) => Math.floor(n / unit) % 10);
    if (grade === 1) {
      return {
        ...base,
        prompt: `${ones ? `10개씩 ${tens}묶음과 낱개 ${ones}개는` : `10개씩 ${tens}묶음은`} 모두 몇 개일까요?`,
        answer: String(n),
        displayAnswer: `${n}개`,
        explanation: `10개씩 ${tens}묶음은 ${tens * 10}개${ones ? `, 낱개 ${ones}개를 더하면 ${n}개` : ""}예요.`,
        visual: { kind: "blocks", hundreds: 0, tens, ones },
      };
    }
    const parts = [
      [1000, thousands],
      [100, hundreds],
      [10, tens],
      [1, ones],
    ].filter(([, count]) => count > 0);
    return {
      ...base,
      prompt: `${parts.map(([unit, count]) => `${josa(unit, "이/가")} ${count}개`).join(", ")}인 수는 얼마일까요?`,
      answer: String(n),
      displayAnswer: String(n),
      explanation: `${parts.map(([unit, count]) => unit * count).join(" + ")} = ${josa(n, "이에요/예요")}.`,
      visual: thousands === 0 ? { kind: "blocks", hundreds, tens, ones } : undefined,
    };
  }

  if (kind === "compare") {
    const values = distinctInts(3, grade === 1 ? 1 : 100, max);
    const askMax = Math.random() < 0.5;
    const answer = askMax ? Math.max(...values) : Math.min(...values);
    return {
      ...base,
      prompt: `${values.join(", ")} 중에서 가장 ${askMax ? "큰" : "작은"} 수는?`,
      answer: String(answer),
      displayAnswer: String(answer),
      explanation: `작은 수부터 쓰면 ${ascending(values).join(", ")}이므로 가장 ${askMax ? "큰" : "작은"} 수는 ${josa(answer, "이에요/예요")}.`,
      choices: values.map(String),
    };
  }

  if (kind === "next") {
    const step = grade === 1 ? (difficulty === "easy" ? 1 : pickFrom([1, 10])) : pickFrom([1, 10, 100]);
    const up = Math.random() < 0.5;
    const n = up ? randomInt(1, max - step) : randomInt(step + 1, max);
    const answer = up ? n + step : n - step;
    return {
      ...base,
      prompt: `${n}보다 ${step}만큼 더 ${up ? "큰" : "작은"} 수는 얼마일까요?`,
      answer: String(answer),
      displayAnswer: String(answer),
      explanation: `${n} ${up ? "+" : "−"} ${step} = ${josa(answer, "이에요/예요")}.`,
    };
  }

  // 자릿값: 숫자가 서로 달라야 어느 자리를 묻는지 분명하다
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, difficulty === "hard" ? 4 : 3);
  const place = randomInt(0, digits.length - 1);
  const digit = digits[digits.length - 1 - place];
  const answer = digit * 10 ** place;
  return {
    ...base,
    prompt: `${digits.join("")}에서 숫자 ${josa(digit, "은/는")} 얼마를 나타낼까요?`,
    answer: String(answer),
    displayAnswer: String(answer),
    explanation: `숫자 ${josa(digit, "은/는")} ${["일", "십", "백", "천"][place]}의 자리에 있어서 ${josa(answer, "을/를")} 나타내요.`,
    choices: digits.length === 4 && place === 3 ? [digit * 10, digit * 100, answer].map(String) : [digit, digit * 10, digit * 100].map(String),
  };
}

// ── 모으기와 가르기 ───────────────────────────────────────────
function generateMakeTen(_grade: Grade, difficulty: Difficulty): Problem {
  const whole =
    difficulty === "easy" ? randomInt(4, 9) : difficulty === "medium" ? pickFrom([8, 9, 10, 10, 10]) : randomInt(11, 18);
  // 어려움은 두 수가 모두 9 이하 (10을 넘겨 모으기)
  const a = difficulty === "hard" ? randomInt(whole - 9, 9) : randomInt(1, whole - 1);
  const b = whole - a;
  const base = {
    id: createProblemId("mkt"),
    topicId: "make-ten",
    inputType: "number" as const,
    promptLayout: "story" as const,
  };
  const kind = pickFrom(["gather", "split", "blank"] as const);
  if (kind === "gather") {
    return {
      ...base,
      prompt: `${josa(a, "과/와")} ${josa(b, "을/를")} 모으면 얼마일까요?`,
      answer: String(whole),
      displayAnswer: String(whole),
      explanation: `${josa(a, "과/와")} ${josa(b, "을/를")} 모으면 ${josa(whole, "이에요/예요")}.`,
      visual: { kind: "objects", op: "+", a, b },
    };
  }
  return {
    ...base,
    prompt:
      kind === "split"
        ? `${josa(whole, "은/는")} ${josa(a, "과/와")} □로 가를 수 있어요. □에 알맞은 수는?`
        : `${a} + □ = ${whole} — □에 알맞은 수는?`,
    answer: String(b),
    displayAnswer: String(b),
    explanation: `${josa(a, "과/와")} ${josa(b, "을/를")} 모으면 ${josa(whole, "이/가")} 돼요. □는 ${josa(b, "이에요/예요")}.`,
  };
}

// ── 시계 보기 ─────────────────────────────────────────────────
const MINUTES_IN_HALF_DAY = 720;

/** 12시간 시계의 분(0~719)을 "3시 30분"으로 */
function clockLabel(total: number): string {
  const t = ((total % MINUTES_IN_HALF_DAY) + MINUTES_IN_HALF_DAY) % MINUTES_IN_HALF_DAY;
  const minute = t % 60;
  return `${Math.floor(t / 60) || 12}시${minute ? ` ${minute}분` : ""}`;
}

function generateClock(grade: Grade, difficulty: Difficulty): Problem {
  const hour = randomInt(1, 12);
  // 1학년은 "몇 시"와 "몇 시 30분", 2학년은 5분 단위(어려움은 1분 단위)
  const minute = grade === 1 ? pickFrom([0, 30]) : difficulty === "hard" ? randomInt(1, 59) : 5 * randomInt(1, 11);
  const now = (hour % 12) * 60 + minute;
  // 1학년 어려움은 1시간 뒤를 묻는다
  const later = grade === 1 && difficulty === "hard";
  const target = later ? now + 60 : now;
  const answer = clockLabel(target);

  // 헷갈리기 쉬운 보기: 1시간 차이, 긴바늘이 가리키는 숫자를 그대로 분으로 읽기
  const pool = [target - 60, target + 60];
  if (grade === 1 && difficulty !== "easy") pool.push(target + 30, target - 30);
  if (grade >= 2) pool.push(target - minute + Math.ceil(minute / 5), target + (minute <= 50 ? 5 : -5));
  const wrong = shuffle([...new Set(pool.map(clockLabel))].filter((label) => label !== answer)).slice(0, 2);

  const steps = [
    minute === 30 && grade === 1
      ? `짧은바늘이 ${josa(hour, "과/와")} ${(hour % 12) + 1} 사이, 긴바늘이 6을 가리키면 ${clockLabel(now)}이에요.`
      : minute === 0
        ? `짧은바늘이 ${hour}, 긴바늘이 12를 가리키면 ${clockLabel(now)}예요.`
        : `짧은바늘이 ${josa(hour, "을/를")} 지났으니 ${hour}시, 긴바늘은 작은 눈금 ${minute}칸이니 ${minute}분이에요.`,
    ...(later ? [`1시간 뒤는 ${josa(answer, "이에요/예요")}.`] : []),
  ];
  return {
    id: createProblemId("clk"),
    topicId: "clock",
    prompt: later ? "시계를 보고, 1시간 뒤의 시각을 골라 보세요." : "시계가 가리키는 시각은?",
    answer,
    displayAnswer: answer,
    explanation: steps.join(" "),
    inputType: "choice",
    choices: shuffle([answer, ...wrong]),
    promptLayout: "story",
    visual: { kind: "clock", hour, minute },
  };
}

// ── 길이 재기 ─────────────────────────────────────────────────
function generateLength(grade: Grade, difficulty: Difficulty): Problem {
  const base = { id: createProblemId("len"), topicId: "length", promptLayout: "story" as const };

  if (grade === 1) {
    const values = distinctInts(3, 2, difficulty === "easy" ? 8 : 12);
    const items = ["가", "나", "다"].map((label, i) => ({ label, value: values[i] }));
    const visual = { kind: "lengths" as const, items };
    if (difficulty === "easy" || Math.random() < 0.4) {
      const askLong = Math.random() < 0.5;
      const target = askLong ? Math.max(...values) : Math.min(...values);
      const answer = items.find((i) => i.value === target)!.label;
      return {
        ...base,
        prompt: `가장 ${askLong ? "긴" : "짧은"} 띠는 어느 것일까요?`,
        answer,
        displayAnswer: answer,
        explanation: `${items.map((i) => `${i.label} ${i.value}칸`).join(", ")}이라서 가장 ${askLong ? "긴" : "짧은"} 띠는 ${josa(answer, "이에요/예요")}.`,
        inputType: "choice",
        choices: items.map((i) => i.label),
        visual,
      };
    }
    const [long, short] = shuffle(items).slice(0, 2).sort((a, b) => b.value - a.value);
    const diff = long.value - short.value;
    return {
      ...base,
      prompt: `${long.label} 띠는 ${short.label} 띠보다 몇 칸 더 길까요?`,
      answer: String(diff),
      displayAnswer: `${diff}칸`,
      explanation: `${long.label} 띠는 ${long.value}칸, ${short.label} 띠는 ${short.value}칸이에요. ${long.value} − ${short.value} = ${diff}칸이에요.`,
      inputType: "number",
      visual,
    };
  }

  const kind = pickFrom(difficulty === "hard" ? (["ruler", "sum", "meter"] as const) : (["ruler", "sum"] as const));
  if (kind === "ruler") {
    const from = difficulty === "easy" ? 0 : randomInt(1, 5);
    const to = from + randomInt(3, 14 - from);
    const length = to - from;
    return {
      ...base,
      prompt: "연필의 길이는 몇 cm일까요?",
      answer: String(length),
      displayAnswer: `${length}cm`,
      explanation:
        from === 0
          ? `0부터 ${to}까지이므로 ${josa(`${length}cm`, "이에요/예요")}.`
          : `${from}부터 ${to}까지이므로 ${to} − ${from} = ${josa(`${length}cm`, "이에요/예요")}.`,
      inputType: "number",
      visual: { kind: "ruler", from, to },
      // 눈금 0에서 시작하지 않으면 끝 눈금을 그대로 읽는 실수를 보기로 넣는다
      choices: from === 0 ? undefined : ascending([length, to, from === 1 ? length - 1 : length + 1]),
    };
  }
  if (kind === "meter") {
    const m = randomInt(1, 9);
    const cm = randomInt(1, 99);
    const total = m * 100 + cm;
    return {
      ...base,
      prompt: `${m}m ${josa(`${cm}cm`, "은/는")} 몇 cm일까요?`,
      answer: String(total),
      displayAnswer: `${total}cm`,
      explanation: `${josa(`${m}m`, "은/는")} ${m * 100}cm이므로 ${m * 100} + ${cm} = ${josa(`${total}cm`, "이에요/예요")}.`,
      inputType: "number",
      // 0을 빠뜨리는 실수(3m 5cm → 35cm)를 보기로 넣는다
      choices: ascending([total, m * 10 + cm, m * 1000 + cm]),
    };
  }
  const hi = { easy: 20, medium: 50, hard: 90 }[difficulty];
  const a = randomInt(5, hi);
  const b = randomInt(3, hi);
  if (Math.random() < 0.5 || a === b) {
    return {
      ...base,
      prompt: `길이가 ${a}cm, ${b}cm인 끈을 겹치지 않게 이으면 몇 cm일까요?`,
      answer: String(a + b),
      displayAnswer: `${a + b}cm`,
      explanation: `${a} + ${b} = ${josa(`${a + b}cm`, "이에요/예요")}.`,
      inputType: "number",
    };
  }
  const [long, short] = [Math.max(a, b), Math.min(a, b)];
  return {
    ...base,
    prompt: `${josa(`${long}cm`, "은/는")} ${short}cm보다 몇 cm 더 길까요?`,
    answer: String(long - short),
    displayAnswer: `${long - short}cm`,
    explanation: `${long} − ${short} = ${josa(`${long - short}cm`, "이에요/예요")}.`,
    inputType: "number",
  };
}

// ── 분류와 그래프 ─────────────────────────────────────────────
const SURVEYS = [
  { title: "좋아하는 과일", items: ["사과", "포도", "귤", "딸기"] },
  { title: "기르고 싶은 동물", items: ["강아지", "고양이", "토끼", "햄스터"] },
  { title: "좋아하는 운동", items: ["축구", "수영", "줄넘기", "야구"] },
  { title: "좋아하는 색깔", items: ["빨강", "노랑", "파랑", "초록"] },
];

function generateClassifyGraph(_grade: Grade, difficulty: Difficulty): Problem {
  const survey = pickFrom(SURVEYS);
  const count = difficulty === "easy" ? 3 : 4;
  const values = distinctInts(count, 1, difficulty === "hard" ? 9 : 7);
  const items = survey.items.slice(0, count).map((label, i) => ({ label, value: values[i] }));
  const base = {
    id: createProblemId("cls"),
    topicId: "classify-graph",
    promptLayout: "story" as const,
    visual: { kind: "chart" as const, style: "dots" as const, items },
  };
  const title = `우리 반 친구들이 ${josa(survey.title, "을/를")} 조사했어요.`;
  const kind = pickFrom(
    difficulty === "easy" ? (["count", "most"] as const) : difficulty === "medium" ? (["most", "diff", "total"] as const) : (["diff", "total"] as const),
  );
  if (kind === "most") {
    const askMax = Math.random() < 0.5;
    const target = askMax ? Math.max(...values) : Math.min(...values);
    const answer = items.find((i) => i.value === target)!.label;
    return {
      ...base,
      prompt: `${title} 가장 ${askMax ? "많은" : "적은"} 친구가 고른 것은?`,
      answer,
      displayAnswer: answer,
      explanation: `○가 가장 ${askMax ? "많은" : "적은"} 것은 ${target}개인 ${josa(answer, "이에요/예요")}.`,
      inputType: "choice",
      choices: items.map((i) => i.label),
    };
  }
  const number = (prompt: string, answer: number, explanation: string): Problem => ({
    ...base,
    prompt: `${title} ${prompt}`,
    answer: String(answer),
    displayAnswer: `${answer}명`,
    explanation,
    inputType: "number",
  });
  if (kind === "count") {
    const item = pickFrom(items);
    return number(`${josa(item.label, "을/를")} 고른 친구는 몇 명일까요?`, item.value, `${item.label} 줄의 ○를 세면 ${item.value}명이에요.`);
  }
  if (kind === "diff") {
    const [more, less] = shuffle(items).slice(0, 2).sort((a, b) => b.value - a.value);
    return number(
      `${josa(more.label, "은/는")} ${less.label}보다 몇 명 더 많을까요?`,
      more.value - less.value,
      `${more.value} − ${less.value} = ${more.value - less.value}명이에요.`,
    );
  }
  const total = values.reduce((sum, v) => sum + v, 0);
  return number("조사한 친구는 모두 몇 명일까요?", total, `${values.join(" + ")} = ${total}명이에요.`);
}

export const EARLY_GENERATORS: Record<string, Generator> = {
  "number-sense": generateNumberSense,
  "make-ten": generateMakeTen,
  clock: generateClock,
  length: generateLength,
  "classify-graph": generateClassifyGraph,
};
