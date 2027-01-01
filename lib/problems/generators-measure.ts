import type { Difficulty, Grade, Problem } from "@/types/problem";
import { createProblemId, formatDecimal, josa, pickFrom, randomInt } from "./utils";

type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

// ── 각도 ──────────────────────────────────────────────────────
/** 난이도별 각의 단위: 쉬움은 10°, 보통은 5°, 어려움은 1° 단위 (암산 난이도가 달라진다) */
const ANGLE_STEP: Record<Difficulty, number> = { easy: 10, medium: 5, hard: 1 };

/** min~max 사이에서 step의 배수 */
function randomStep(min: number, max: number, step: number): number {
  return randomInt(Math.ceil(min / step), Math.floor(max / step)) * step;
}

function generateAngle(_grade: Grade, difficulty: Difficulty): Problem {
  const step = ANGLE_STEP[difficulty];
  if (Math.random() < 0.5) {
    // 삼각형 내각의 합 = 180 (나머지 각도 30° 이상)
    const a = randomStep(30, 100, step);
    const b = randomStep(20, 150 - a, step);
    const answer = 180 - a - b;
    return {
      id: createProblemId("ang"),
      topicId: "angle",
      prompt: `삼각형의 두 각이 ${a}°, ${b}°일 때 나머지 한 각의 크기는 몇 도일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}°`,
      explanation: `삼각형 세 각의 합은 180°예요. 180 − ${a} − ${b} = ${answer}°예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  // 사각형 내각의 합 = 360 (나머지 각도 30° 이상)
  const a = randomStep(50, 110, step);
  const b = randomStep(50, 110, step);
  const c = randomStep(50, 280 - a - b, step);
  const answer = 360 - a - b - c;
  return {
    id: createProblemId("ang"),
    topicId: "angle",
    prompt: `사각형의 세 각이 ${a}°, ${b}°, ${c}°일 때 나머지 한 각의 크기는 몇 도일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}°`,
    explanation: `사각형 네 각의 합은 360°예요. 360 − ${a} − ${b} − ${c} = ${answer}°예요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

// ── 다각형의 넓이 ─────────────────────────────────────────────
function generatePolygonArea(_grade: Grade, difficulty: Difficulty): Problem {
  const hi = difficulty === "easy" ? 10 : difficulty === "medium" ? 16 : 24;
  const kind = pickFrom(["parallelogram", "triangle", "trapezoid", "rhombus"] as const);
  if (kind === "parallelogram") {
    const base = randomInt(3, hi);
    const height = randomInt(3, hi);
    const answer = base * height;
    return {
      id: createProblemId("pa"),
      topicId: "polygon-area",
      prompt: `밑변이 ${base}cm, 높이가 ${height}cm인 평행사변형의 넓이는 몇 cm²일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm²`,
      explanation: `평행사변형 넓이 = 밑변 × 높이 = ${base} × ${height} = ${answer}cm²예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "triangle") {
    const base = randomInt(2, hi) * 2; // 짝수로 정수 넓이 보장
    const height = randomInt(3, hi);
    const answer = (base * height) / 2;
    return {
      id: createProblemId("pa"),
      topicId: "polygon-area",
      prompt: `밑변이 ${base}cm, 높이가 ${height}cm인 삼각형의 넓이는 몇 cm²일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm²`,
      explanation: `삼각형 넓이 = 밑변 × 높이 ÷ 2 = ${base} × ${height} ÷ 2 = ${answer}cm²예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "trapezoid") {
    const top = randomInt(2, hi);
    let bottom = randomInt(2, hi);
    const height = randomInt(2, hi);
    if ((top + bottom) % 2 !== 0) bottom += 1; // 합을 짝수로
    const answer = ((top + bottom) * height) / 2;
    return {
      id: createProblemId("pa"),
      topicId: "polygon-area",
      prompt: `윗변 ${top}cm, 아랫변 ${bottom}cm, 높이 ${height}cm인 사다리꼴의 넓이는 몇 cm²일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm²`,
      explanation: `사다리꼴 넓이 = (윗변 + 아랫변) × 높이 ÷ 2 = (${top} + ${bottom}) × ${height} ÷ 2 = ${answer}cm²예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  // 마름모
  let d1 = randomInt(2, hi);
  const d2 = randomInt(2, hi);
  if ((d1 * d2) % 2 !== 0) d1 += 1;
  const answer = (d1 * d2) / 2;
  return {
    id: createProblemId("pa"),
    topicId: "polygon-area",
    prompt: `두 대각선이 ${d1}cm, ${d2}cm인 마름모의 넓이는 몇 cm²일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}cm²`,
    explanation: `마름모 넓이 = 한 대각선 × 다른 대각선 ÷ 2 = ${d1} × ${d2} ÷ 2 = ${answer}cm²예요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

// ── 원주와 원의 넓이 (원주율 3.14) ────────────────────────────
function generateCircle(_grade: Grade, difficulty: Difficulty): Problem {
  const PI = 3.14;
  if (Math.random() < 0.5) {
    // 반지름 또는 지름을 주고 원주를 묻는다
    const givenDiameter = Math.random() < 0.5;
    const radius = randomInt(1, difficulty === "hard" ? 20 : 10);
    const diameter = givenDiameter ? randomInt(3, difficulty === "hard" ? 30 : 15) : radius * 2;
    const answer = diameter * PI;
    const given = givenDiameter ? `지름이 ${diameter}cm` : `반지름이 ${radius}cm`;
    return {
      id: createProblemId("cir"),
      topicId: "circle",
      prompt: `${given}인 원의 원주는 몇 cm일까요? (원주율 3.14)`,
      answer: formatDecimal(answer, 2),
      displayAnswer: `${formatDecimal(answer, 2)}cm`,
      explanation: `원주 = 지름 × 원주율 = ${diameter} × 3.14 = ${formatDecimal(answer, 2)}cm예요.`,
      inputType: "number",
      allowDecimalInput: true,
      promptLayout: "story",
    };
  }
  const radius = randomInt(1, difficulty === "hard" ? 15 : 8);
  const answer = radius * radius * PI;
  return {
    id: createProblemId("cir"),
    topicId: "circle",
    prompt: `반지름이 ${radius}cm인 원의 넓이는 몇 cm²일까요? (원주율 3.14)`,
    answer: formatDecimal(answer, 2),
    displayAnswer: `${formatDecimal(answer, 2)}cm²`,
    explanation: `원의 넓이 = 반지름 × 반지름 × 원주율 = ${radius} × ${radius} × 3.14 = ${formatDecimal(answer, 2)}cm²예요.`,
    inputType: "number",
    allowDecimalInput: true,
    promptLayout: "story",
  };
}

// ── 합동과 대칭 ───────────────────────────────────────────────
function generateSymmetry(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(["congruent", "line", "point"] as const);

  if (kind === "congruent") {
    // 합동: 대응변의 길이가 같으므로 다른 삼각형의 둘레 = 세 변의 합
    const hi = difficulty === "hard" ? 20 : 12;
    const x = randomInt(3, hi);
    const y = randomInt(3, hi);
    const z = randomInt(Math.abs(x - y) + 1, x + y - 1); // 삼각형이 되는 길이
    const answer = x + y + z;
    return {
      id: createProblemId("sym"),
      topicId: "symmetry",
      prompt: `합동인 두 삼각형이 있어요. 한 삼각형의 세 변이 ${x}cm, ${y}cm, ${z}cm일 때 다른 삼각형의 둘레는 몇 cm일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm`,
      explanation: `합동인 도형은 대응변의 길이가 같아요. 그래서 다른 삼각형의 세 변도 ${x}cm, ${y}cm, ${z}cm이고, 둘레는 ${x} + ${y} + ${z} = ${answer}cm예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }

  if (kind === "line") {
    // 선대칭인 이등변삼각형: 대칭축 양쪽의 밑각이 같으므로 꼭지각 = 180 − 밑각 × 2
    let base = 60;
    // 60°이면 꼭지각도 60°(정삼각형)라 주어진 수가 곧 답이 되므로 뺀다.
    while (base === 60) {
      base = randomInt(difficulty === "easy" ? 4 : 2, difficulty === "easy" ? 8 : 17) * 5;
    }
    const answer = 180 - base * 2;
    return {
      id: createProblemId("sym"),
      topicId: "symmetry",
      prompt: `선대칭도형인 이등변삼각형에서 대칭축 양쪽의 두 각 중 한 각이 ${base}°예요. 대칭축이 지나는 나머지 한 각은 몇 도일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}°`,
      explanation: `대칭축 양쪽의 대응각은 크기가 같으므로 두 각은 모두 ${base}°예요. 삼각형 세 각의 합은 180°이므로 180 − ${base} × 2 = ${answer}°예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }

  // 점대칭: 대칭의 중심은 대응점을 이은 선분을 둘로 똑같이 나눈다
  const half = randomInt(2, difficulty === "hard" ? 25 : 12);
  const answer = half * 2;
  return {
    id: createProblemId("sym"),
    topicId: "symmetry",
    prompt: `점대칭도형에서 한 점과 대칭의 중심 사이의 거리가 ${half}cm예요. 이 점과 대응점을 이은 선분의 길이는 몇 cm일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}cm`,
    explanation: `대칭의 중심은 대응점을 이은 선분을 둘로 똑같이 나눠요. 그래서 ${half} × 2 = ${answer}cm예요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

// ── 입체도형의 구성 요소 ──────────────────────────────────────
const POLYGON_PREFIX = ["", "", "", "삼", "사", "오", "육", "칠", "팔"];

function generateSolid(_grade: Grade, difficulty: Difficulty): Problem {
  const kind = pickFrom(["cuboid", "prism", "pyramid"] as const);
  const part = pickFrom(["면", "모서리", "꼭짓점"] as const);
  if (kind === "cuboid") {
    const counts = { 면: 6, 모서리: 12, 꼭짓점: 8 };
    return {
      id: createProblemId("sol"),
      topicId: "solid",
      prompt: `직육면체의 ${part}의 수는 몇 개일까요?`,
      answer: String(counts[part]),
      displayAnswer: `${counts[part]}개`,
      explanation: `직육면체는 면 6개, 모서리 12개, 꼭짓점 8개예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  // 교과서처럼 "육각기둥", "오각뿔"로 부르고, 해설은 밑면의 변 수로 세는 방법을 보여 준다.
  const n = randomInt(3, difficulty === "hard" ? 8 : 6);
  const prism = kind === "prism";
  const name = `${POLYGON_PREFIX[n]}${prism ? "각기둥" : "각뿔"}`;
  const rules = prism
    ? { 면: [n + 2, `밑면 2개 + 옆면 ${n}개`], 모서리: [n * 3, `${n} × 3`], 꼭짓점: [n * 2, `${n} × 2`] }
    : { 면: [n + 1, `밑면 1개 + 옆면 ${n}개`], 모서리: [n * 2, `${n} × 2`], 꼭짓점: [n + 1, `${n} + 1`] };
  const [answer, how] = rules[part] as [number, string];
  return {
    id: createProblemId("sol"),
    topicId: "solid",
    prompt: `${name}의 ${part}의 수는 몇 개일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}개`,
    explanation: `${name}의 밑면은 ${POLYGON_PREFIX[n]}각형이라 변이 ${n}개예요. ${josa(part, "은/는")} ${how} = ${answer}개예요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

// ── 겉넓이와 부피 ─────────────────────────────────────────────
function generateVolume(_grade: Grade, difficulty: Difficulty): Problem {
  const hi = difficulty === "easy" ? 6 : difficulty === "medium" ? 10 : 15;
  const kind = pickFrom(["cuboidVolume", "cubeVolume", "cubeSurface", "cuboidSurface"] as const);
  if (kind === "cubeVolume") {
    const a = randomInt(2, hi);
    const answer = a * a * a;
    return {
      id: createProblemId("vol"),
      topicId: "volume",
      prompt: `한 모서리가 ${a}cm인 정육면체의 부피는 몇 cm³일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm³`,
      explanation: `정육면체 부피 = 한 모서리 × 한 모서리 × 한 모서리 = ${a} × ${a} × ${a} = ${answer}cm³예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "cubeSurface") {
    const a = randomInt(2, hi);
    const answer = 6 * a * a;
    return {
      id: createProblemId("vol"),
      topicId: "volume",
      prompt: `한 모서리가 ${a}cm인 정육면체의 겉넓이는 몇 cm²일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm²`,
      explanation: `정육면체 겉넓이 = 한 면의 넓이 × 6 = ${a} × ${a} × 6 = ${answer}cm²예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  const a = randomInt(2, hi);
  const b = randomInt(2, hi);
  const c = randomInt(2, hi);
  if (kind === "cuboidSurface") {
    const answer = 2 * (a * b + b * c + c * a);
    return {
      id: createProblemId("vol"),
      topicId: "volume",
      prompt: `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 겉넓이는 몇 cm²일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}cm²`,
      explanation: `직육면체 겉넓이 = (가로×세로 + 세로×높이 + 높이×가로) × 2 = (${a * b} + ${b * c} + ${c * a}) × 2 = ${answer}cm²예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  const answer = a * b * c;
  return {
    id: createProblemId("vol"),
    topicId: "volume",
    prompt: `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 부피는 몇 cm³일까요?`,
    answer: String(answer),
    displayAnswer: `${answer}cm³`,
    explanation: `직육면체 부피 = 가로 × 세로 × 높이 = ${a} × ${b} × ${c} = ${answer}cm³예요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

// ── 시각과 시간 ───────────────────────────────────────────────
/** 난이도별 수의 범위: 쉬움은 작은 시간·5분 단위, 어려움은 큰 시간·받아올림 */
const TIME_RANGE: Record<Difficulty, { hours: [number, number]; minutes: [number, number] }> = {
  easy: { hours: [1, 3], minutes: [1, 3] },
  medium: { hours: [2, 6], minutes: [2, 5] },
  hard: { hours: [5, 12], minutes: [5, 15] },
};

function generateTime(_grade: Grade, difficulty: Difficulty): Problem {
  const range = TIME_RANGE[difficulty];
  const kind = pickFrom(["hourToMin", "hmToMin", "minToHour", "minToSec", "addMin"] as const);
  if (kind === "hourToMin") {
    const h = randomInt(...range.hours);
    return {
      id: createProblemId("time"),
      topicId: "time",
      prompt: `${h}시간은 몇 분일까요?`,
      answer: String(h * 60),
      displayAnswer: `${h * 60}분`,
      explanation: `1시간은 60분이에요. ${h} × 60 = ${h * 60}분이에요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "hmToMin") {
    // 쉬움: 1시간 ○분(5분 단위) · 보통: 1~4시간 · 어려움: 2~9시간
    const h = difficulty === "easy" ? 1 : difficulty === "medium" ? randomInt(1, 4) : randomInt(2, 9);
    const m = difficulty === "easy" ? randomInt(1, 11) * 5 : randomInt(1, 59);
    const answer = h * 60 + m;
    return {
      id: createProblemId("time"),
      topicId: "time",
      prompt: `${h}시간 ${m}분은 몇 분일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}분`,
      explanation: `${h}시간은 ${h * 60}분이고, ${h * 60} + ${m} = ${answer}분이에요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "minToHour") {
    const h = randomInt(...range.hours);
    return {
      id: createProblemId("time"),
      topicId: "time",
      prompt: `${h * 60}분은 몇 시간일까요?`,
      answer: String(h),
      displayAnswer: `${h}시간`,
      explanation: `60분이 1시간이에요. ${h * 60} ÷ 60 = ${h}시간이에요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (kind === "minToSec") {
    const m = randomInt(...range.minutes);
    return {
      id: createProblemId("time"),
      topicId: "time",
      prompt: `${m}분은 몇 초일까요?`,
      answer: String(m * 60),
      displayAnswer: `${m * 60}초`,
      explanation: `1분은 60초예요. ${m} × 60 = ${m * 60}초예요.`,
      inputType: "number",
      promptLayout: "story",
    };
  }
  if (difficulty === "hard") {
    // 어려움: 시간과 분이 섞인 덧셈 (60분이 넘으면 받아올림)
    const h = randomInt(1, 3);
    const m1 = randomInt(20, 55);
    const m2 = randomInt(65 - m1, 59);
    const answer = h * 60 + m1 + m2;
    return {
      id: createProblemId("time"),
      topicId: "time",
      prompt: `${h}시간 ${m1}분 + ${m2}분은 모두 몇 분일까요?`,
      answer: String(answer),
      displayAnswer: `${answer}분`,
      explanation: `${h}시간은 ${h * 60}분이에요. ${h * 60} + ${m1} + ${m2} = ${answer}분이에요.`,
      steps: [`${h}시간 = ${h * 60}분`, `${h * 60} + ${m1} = ${h * 60 + m1}`, `${h * 60 + m1} + ${m2} = ${answer}분`],
      inputType: "number",
      promptLayout: "story",
    };
  }
  // 쉬움: 5분 단위로 합이 60분 미만 · 보통: 10~40분
  const a = difficulty === "easy" ? randomInt(2, 6) * 5 : randomInt(10, 40);
  const b = difficulty === "easy" ? randomInt(2, 11 - a / 5) * 5 : randomInt(10, 40);
  return {
    id: createProblemId("time"),
    topicId: "time",
    prompt: `${a}분 + ${b}분은 몇 분일까요?`,
    answer: String(a + b),
    displayAnswer: `${a + b}분`,
    explanation: `${a} + ${b} = ${a + b}분이에요.`,
    inputType: "number",
    promptLayout: "story",
  };
}

export const MEASURE_GENERATORS: Record<string, Generator> = {
  angle: generateAngle,
  "polygon-area": generatePolygonArea,
  circle: generateCircle,
  symmetry: generateSymmetry,
  solid: generateSolid,
  volume: generateVolume,
  time: generateTime,
};
