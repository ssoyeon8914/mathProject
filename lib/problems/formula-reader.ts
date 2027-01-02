/**
 * 테스트용 수식 계산기. 문제 글에 적힌 식(지수 글자·√·sin·ln·log₂·절댓값 포함)을 그대로 읽어 값을 구한다.
 * 생성기의 계산과 따로 답을 검산하려고 둔 것이라 생성기의 함수는 쓰지 않는다.
 */
type Vars = Record<string, number>;
type Calc = (v: Vars) => number;

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹ˣⁿ⁺⁻";
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const cache = new Map<string, Calc>();

export function formula(text: string): Calc {
  const found = cache.get(text);
  if (found) return found;
  const tokens = text.match(/\d+(?:\.\d+)?|log[₀-₉]+|sin|cos|ln|[⁰¹²³⁴⁵⁶⁷⁸⁹ˣⁿ⁺⁻]+|[a-zπ]|[+\-−×÷/^()|√°]/g) ?? [];
  if (tokens.join("") !== text.replace(/\s/g, "")) throw new Error(`읽을 수 없는 식: ${text}`);
  let at = 0;
  const eat = (...options: string[]) => (options.includes(tokens[at]) ? tokens[at++] : undefined);

  function expr(): Calc {
    const minus = eat("−", "-");
    let left = term();
    if (minus) left = ((f) => (v) => -f(v))(left);
    for (let op = eat("+", "−", "-"); op; op = eat("+", "−", "-")) {
      const [f, g, sign] = [left, term(), op === "+" ? 1 : -1];
      left = (v) => f(v) + sign * g(v);
    }
    return left;
  }
  function term(): Calc {
    let left = product();
    for (let op = eat("×", "÷", "/"); op; op = eat("×", "÷", "/")) {
      const [f, g, times] = [left, product(), op === "×"];
      left = times ? (v) => f(v) * g(v) : (v) => f(v) / g(v);
    }
    return left;
  }
  /** 곱셈 기호를 생략한 곱: 2x, 3(x + 1), x cos x */
  function product(stopAtName = false): Calc {
    let left = power();
    while (at < tokens.length && /^(\d|[a-zπ]|\(|√)/.test(tokens[at]) && !(stopAtName && /^(sin|cos|ln|log|\()/.test(tokens[at]))) {
      const [f, g] = [left, power()];
      left = (v) => f(v) * g(v);
    }
    return left;
  }
  function power(): Calc {
    let base = atom();
    for (;;) {
      const next = tokens[at];
      if (next && SUP.includes(next[0])) {
        at++;
        // 2ˣ⁺³ → x + 3, 4²ˣ → 2x
        const exponent = formula([...next].map((ch) => "0123456789xn+−"[SUP.indexOf(ch)]).join(""));
        base = ((f) => (v) => f(v) ** exponent(v))(base);
      } else if (eat("^")) {
        const exponent = atom();
        base = ((f) => (v) => f(v) ** exponent(v))(base);
      } else if (eat("°")) base = ((f) => (v) => (f(v) * Math.PI) / 180)(base);
      else return base;
    }
  }
  function atom(): Calc {
    const token = tokens[at++];
    if (token === "(" || token === "|") {
      const inner = expr();
      if (tokens[at++] !== (token === "(" ? ")" : "|")) throw new Error(`괄호가 맞지 않는다: ${text}`);
      return token === "(" ? inner : (v) => Math.abs(inner(v));
    }
    if (token === "√") return ((f) => (v: Vars) => Math.sqrt(f(v)))(atom());
    if (token === "sin" || token === "cos") return ((f) => (v: Vars) => Math[token](f(v)))(product(true));
    if (token === "ln") return ((f) => (v: Vars) => Math.log(f(v)))(product(true));
    if (token?.startsWith("log")) {
      const base = Number([...token.slice(3)].map((ch) => SUB.indexOf(ch)).join(""));
      return ((f) => (v: Vars) => Math.log(f(v)) / Math.log(base))(atom());
    }
    if (/^\d/.test(token ?? "")) return () => Number(token);
    if (token === "π") return () => Math.PI;
    if (/^[a-z]$/.test(token ?? "")) {
      return (v) => {
        if (token in v) return v[token];
        if (token === "e") return Math.E;
        throw new Error(`값을 모르는 문자 ${token}: ${text}`);
      };
    }
    throw new Error(`읽을 수 없는 식: ${text} (${token})`);
  }
  const result = expr();
  if (at !== tokens.length) throw new Error(`식이 남았다: ${text}`);
  if (cache.size > 20000) cache.clear();
  cache.set(text, result);
  return result;
}

export const valueOf = (text: string, vars: Vars = {}) => formula(text)(vars);

/** 심프슨 공식으로 구한 정적분 */
export function integrate(f: (x: number) => number, from: number, to: number, pieces = 2000): number {
  const h = (to - from) / pieces;
  let total = f(from) + f(to);
  for (let i = 1; i < pieces; i++) total += f(from + i * h) * (i % 2 ? 4 : 2);
  return (total * h) / 3;
}
