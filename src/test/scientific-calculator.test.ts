import { describe, expect, it } from "vitest";
import { calculateExpression, editMathInput } from "@/lib/scientific-calculator";

describe("scientific calculator keyboard", () => {
  it("respects scientific operator precedence", () => {
    expect(calculateExpression("2+3×4", "DEG")).toBe("14");
    expect(calculateExpression("sqrt(81)+2^3+5!", "DEG")).toBe("137");
  });
  it("calculates trig in the selected angle mode", () => {
    expect(calculateExpression("sin(30)", "DEG")).toBe("0.5");
    expect(calculateExpression("sin(π/2)", "RAD")).toBe("1");
    expect(calculateExpression("asin(0.5)", "DEG")).toBe("30");
  });
  it("supports logarithms and percentages", () => {
    expect(calculateExpression("log(100)+ln(e)", "DEG")).toBe("3");
    expect(calculateExpression("200×10%", "DEG")).toBe("20");
  });
  it("rejects equations, invalid inputs and undefined real results", () => {
    for (const input of ["x=3", "1/0", "sqrt(-1)", "tan(90)", "2+", "import(3)"]) expect(() => calculateExpression(input, "DEG")).toThrow();
  });
  it("inserts at the cursor and replaces the selection", () => {
    expect(editMathInput("12+3", 3, 4, "sin(")).toEqual({ value: "12+sin(", cursor: 7 });
    expect(editMathInput("12+3", 2, 2, "×")).toEqual({ value: "12×+3", cursor: 3 });
  });
  it("backspaces selections or one character and clears input", () => {
    expect(editMathInput("123", 2, 2, "backspace")).toEqual({ value: "13", cursor: 1 });
    expect(editMathInput("123", 0, 2, "backspace")).toEqual({ value: "3", cursor: 0 });
    expect(editMathInput("123", 0, 0, "backspace")).toEqual({ value: "123", cursor: 0 });
    expect(editMathInput("123", 2, 2, "clear")).toEqual({ value: "", cursor: 0 });
  });
});