import { describe, expect, it } from "vitest";
import { createSeminarPptx, seminarFileName } from "@/lib/seminar-pptx";

const slides = [
  { title: "زانستی داتا", points: ["داتا کۆدەکرێتەوە", "داتا شیکاری دەکرێت"], notes: "پێشەکی", imagePrompt: "" },
  { title: "کۆتایی", points: ["سوپاس"], notes: "پرسیار", imagePrompt: "" },
];

describe("seminar PowerPoint export", () => {
  it("creates a real PowerPoint Open XML file with editable slides", async () => {
    const blob = await createSeminarPptx({ topic: "زانستی داتا", slides, theme: "paper", language: "ku", university: "AIUB" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.presentationml.presentation");
    expect(bytes.length).toBeGreaterThan(1000);
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0x50, 0x4b, 0x03, 0x04]);
  });

  it("uses a safe PowerPoint filename and keeps Kurdish names", () => {
    expect(seminarFileName('  سیمیناری: زانکۆ/2026  ')).toBe("سیمیناری- زانکۆ-2026.pptx");
    expect(seminarFileName("   ")).toBe("seminar.pptx");
  });
});
