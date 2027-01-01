/**
 * 중고등 "식" 답 채점. 외부 라이브러리 없이 작은 파서로 식을 읽고,
 * 여러 값(x, y)을 넣어 두 식의 값이 모두 같으면 같은 식으로 본다.
 *
 * 받는 것: 수(소수 포함), x, y, + − × ÷ * / ^ ², 괄호, 곱셈 기호 생략(2x, 3(x+1), (x+1)(x−1))
 */

type Token =
  | { t: "num"; v: number }
  | { t: "var"; v: "x" | "y" }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" }
  | { t: "(" }
  | { t: ")" };

type Node =
  | { k: "num"; v: number }
  | { k: "var"; v: "x" | "y" }
  | { k: "neg"; a: Node }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node };

/** 보기 좋은 기호를 계산용 기호로 바꾼다 */
function normalize(raw: string): string {
  return raw
    .replace(/[−–—]/g, "-")
    .replace(/×|·/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/Ｘ|ｘ|X/g, "x")
    .replace(/Ｙ|ｙ|Y/g, "y")
    .replace(/\s+/g, "");
}

function tokenize(src: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/[0-9.]/.test(ch)) {
      const m = src.slice(i).match(/^\d+(\.\d+)?|^\.\d+/);
      if (!m) return null;
      tokens.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if (ch === "x" || ch === "y") {
      tokens.push({ t: "var", v: ch });
      i++;
    } else if ("+-*/^".includes(ch)) {
      tokens.push({ t: "op", v: ch as "+" | "-" | "*" | "/" | "^" });
      i++;
    } else if (ch === "(" || ch === ")") {
      tokens.push({ t: ch });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

/** 재귀 하강 파서. 곱셈 기호 생략을 곱셈으로 읽는다. */
function parse(tokens: Token[]): Node | null {
  let pos = 0;
  const peek = () => tokens[pos];

  function expr(): Node | null {
    let left = term();
    while (left && peek()?.t === "op" && (peek() as { v: string }).v.match(/[+-]/)) {
      const op = (tokens[pos++] as { v: "+" | "-" }).v;
      const right = term();
      if (!right) return null;
      left = { k: "bin", op, a: left, b: right };
    }
    return left;
  }

  function startsFactor(tok: Token | undefined): boolean {
    return !!tok && (tok.t === "num" || tok.t === "var" || tok.t === "(");
  }

  function term(): Node | null {
    let left = unary();
    while (left) {
      const tok = peek();
      if (tok?.t === "op" && (tok.v === "*" || tok.v === "/")) {
        pos++;
        const right = unary();
        if (!right) return null;
        left = { k: "bin", op: tok.v, a: left, b: right };
      } else if (startsFactor(tok)) {
        // 2x, 3(x+1), (x+1)(x-1)
        const right = power();
        if (!right) return null;
        left = { k: "bin", op: "*", a: left, b: right };
      } else break;
    }
    return left;
  }

  function unary(): Node | null {
    const tok = peek();
    if (tok?.t === "op" && (tok.v === "-" || tok.v === "+")) {
      pos++;
      const a = unary();
      if (!a) return null;
      return tok.v === "-" ? { k: "neg", a } : a;
    }
    return power();
  }

  function power(): Node | null {
    const base = primary();
    if (!base) return null;
    const tok = peek();
    if (tok?.t === "op" && tok.v === "^") {
      pos++;
      const exp = unary();
      if (!exp) return null;
      return { k: "bin", op: "^", a: base, b: exp };
    }
    return base;
  }

  function primary(): Node | null {
    const tok = tokens[pos++];
    if (!tok) return null;
    if (tok.t === "num") return { k: "num", v: tok.v };
    if (tok.t === "var") return { k: "var", v: tok.v };
    if (tok.t === "(") {
      const inner = expr();
      if (!inner || tokens[pos++]?.t !== ")") return null;
      return inner;
    }
    return null;
  }

  const tree = expr();
  return tree && pos === tokens.length ? tree : null;
}

function evaluate(node: Node, x: number, y: number): number {
  switch (node.k) {
    case "num":
      return node.v;
    case "var":
      return node.v === "x" ? x : y;
    case "neg":
      return -evaluate(node.a, x, y);
    case "bin": {
      const a = evaluate(node.a, x, y);
      const b = evaluate(node.b, x, y);
      if (node.op === "+") return a + b;
      if (node.op === "-") return a - b;
      if (node.op === "*") return a * b;
      if (node.op === "/") return a / b;
      return a ** b;
    }
  }
}

/** 식을 읽는다. 앞의 "y=" 는 떼고 읽는다(예: y = 2x − 1). 읽을 수 없으면 null */
export function parseExpression(raw: string): Node | null {
  const src = normalize(raw).replace(/^y=/, "");
  if (!src) return null;
  const tokens = tokenize(src);
  return tokens ? parse(tokens) : null;
}

/** 정수가 아닌 값들을 넣어 본다 (우연히 같아지는 경우를 줄이려고) */
const SAMPLES: [number, number][] = [
  [0.37, 1.91],
  [-2.13, 0.58],
  [3.71, -1.26],
  [1.05, 2.77],
  [-0.83, -3.19],
];

export function expressionsEquivalent(a: string, b: string): boolean {
  const left = parseExpression(a);
  const right = parseExpression(b);
  if (!left || !right) return false;
  return SAMPLES.every(([x, y]) => {
    const p = evaluate(left, x, y);
    const q = evaluate(right, x, y);
    if (!Number.isFinite(p) || !Number.isFinite(q)) return false;
    return Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q));
  });
}

/**
 * 화면에 보여 줄 때: 계산용 기호를 보기 좋은 기호로 바꾼다.
 * 두 수 사이의 +·−·×·÷는 앞뒤를 띄우고, 음수 부호(맨 앞·여는 괄호·다른 연산 기호 바로 뒤의 −)는 붙여 쓴다.
 * 예: 2x-1 → 2x − 1, (-3)(x-2) → (−3)(x − 2), x+-3 → x + −3, x^2 → x²
 */
export function prettyExpression(raw: string): string {
  const src = raw.replace(/\s+/g, "").replace(/[−–—]/g, "-").replace(/\^2/g, "²").replace(/\^3/g, "³");
  let out = "";
  let prev = ""; // 바로 앞 글자 (음수 부호인지 판단용)
  for (const ch of src) {
    const unary = ch === "-" && (prev === "" || prev === "(" || "+-*/^".includes(prev));
    if (unary) out += "−";
    else if (ch === "+" || ch === "-") out += ch === "+" ? " + " : " − ";
    else if (ch === "*") out += " × ";
    else if (ch === "/") out += " ÷ ";
    else out += ch;
    prev = ch;
  }
  return out;
}
