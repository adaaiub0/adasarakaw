import { evaluate, format } from "mathjs";

export type AngleMode = "DEG" | "RAD";

export function calculateExpression(input: string, mode: AngleMode): string {
  if (!input.trim() || input.length > 500) throw new Error("Invalid expression");
  const expression = input.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi").replace(/%/g, "/100");
  if (!/^[\d\s.+\-*/^()!a-z]+$/.test(expression)) throw new Error("Invalid expression");
  const names = expression.match(/[a-z]+/g) ?? [];
  if (names.some((name) => !["sin", "cos", "tan", "asin", "acos", "atan", "sqrt", "ln", "log", "pi", "e"].includes(name))) throw new Error("Invalid expression");
  const toRadians = (n: number) => mode === "DEG" ? n * Math.PI / 180 : n;
  const fromRadians = (n: number) => mode === "DEG" ? n * 180 / Math.PI : n;
  const result: unknown = evaluate(expression, {
    sin: (n: number) => Math.sin(toRadians(n)),
    cos: (n: number) => Math.cos(toRadians(n)),
    tan: (n: number) => {
      if (Math.abs(Math.cos(toRadians(n))) < 1e-14) throw new Error("Undefined tangent");
      return Math.tan(toRadians(n));
    },
    asin: (n: number) => fromRadians(Math.asin(n)),
    acos: (n: number) => fromRadians(Math.acos(n)),
    atan: (n: number) => fromRadians(Math.atan(n)),
    ln: Math.log,
    log: Math.log10,
  });
  if (typeof result !== "number" || !Number.isFinite(result)) throw new Error("Undefined result");
  return format(Math.abs(result) < 1e-14 ? 0 : result, { precision: 12 });
}

export function editMathInput(value: string, start: number, end: number, key: string) {
  if (key === "clear") return { value: "", cursor: 0 };
  const left = key === "backspace" && start === end ? Math.max(0, start - 1) : start;
  const insert = key === "backspace" ? "" : key;
  return { value: value.slice(0, left) + insert + value.slice(end), cursor: left + insert.length };
}