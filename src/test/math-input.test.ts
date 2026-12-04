import { describe, expect, it } from "vitest";
import { MathInputSchema, mathModelInput, validateMathPhoto, MAX_MATH_PHOTO_BYTES } from "@/lib/math-input";

const image = "data:image/jpeg;base64,YWJj";
describe("math photo questions", () => {
  it("accepts a handwritten photo without typed text", () => {
    expect(MathInputSchema.safeParse({ messages: [{ role: "user", content: "", image }] }).success).toBe(true);
    expect(mathModelInput([{ role: "user", content: "", image }])[0]?.content).toEqual([
      { type: "input_text", text: "Solve the handwritten math problem in this photo." },
      { type: "input_image", image_url: image, detail: "high" },
    ]);
  });
  it("preserves the photo and typed question for follow-ups", () => {
    const input = mathModelInput([{ role: "user", content: "Solve for x", image }, { role: "assistant", content: "x = 6" }, { role: "user", content: "Check it" }]);
    expect(input[0]?.content).toContainEqual({ type: "input_text", text: "Solve for x" });
    expect(input[0]?.content).toContainEqual({ type: "input_image", image_url: image, detail: "high" });
    expect(input[2]?.content).toBe("Check it");
  });
  it("rejects empty questions and remote or malformed photo data", () => {
    for (const m of [{ role: "user", content: "" }, { role: "user", content: "Solve", image: "https://example.com/photo.jpg" }, { role: "assistant", content: "Answer", image }]) {
      expect(MathInputSchema.safeParse({ messages: [m] }).success).toBe(false);
    }
  });
  it("accepts supported photos and rejects files exceeding 10 MB", () => {
    expect(MAX_MATH_PHOTO_BYTES).toBe(10485760);
    expect(validateMathPhoto({ type: "image/jpeg", size: 10485760 })).toBe("");
    expect(validateMathPhoto({ type: "image/jpeg", size: 10485761 })).not.toBe("");
    expect(validateMathPhoto({ type: "image/svg+xml", size: 100 })).not.toBe("");
    expect(validateMathPhoto({ type: "image/png", size: 0 })).not.toBe("");
  });
});