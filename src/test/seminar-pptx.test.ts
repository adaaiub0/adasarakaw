import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { createSeminarPptx, seminarFileName } from "@/lib/seminar-pptx";

const slides = [
  { title: "زانستی داتا", points: ["داتا کۆدەکرێتەوە", "داتا شیکاری دەکرێت"], notes: "پێشەکی", imagePrompt: "" },
  { title: "کۆتایی", points: ["سوپاس"], notes: "پرسیار", imagePrompt: "" },
];

describe("seminar PowerPoint export", () => {
  it("creates a real PowerPoint Open XML file with editable slides", async () => {
    const blob = await createSeminarPptx({ topic: "زانستی داتا", slides, theme: "paper", language: "ku", university: "AIUB" });
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) resolve(reader.result);
        else reject(new Error("Expected PowerPoint file bytes"));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    const bytes = new Uint8Array(buffer);
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.presentationml.presentation");
    expect(bytes.length).toBeGreaterThan(1000);
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const zip = await JSZip.loadAsync(bytes);
    const types = await zip.file("[Content_Types].xml")?.async("string");
    if (!types) throw new Error("Missing PowerPoint content types");
    for (const match of types.matchAll(/<Override PartName="\/([^"]+)"/g)) {
      expect(zip.file(match[1] ?? "")).not.toBeNull();
    }
    const presentation = await zip.file("ppt/presentation.xml")?.async("string");
    if (!presentation) throw new Error("Missing PowerPoint presentation");
    expect(presentation.indexOf("<p:notesMasterIdLst>")).toBeLessThan(presentation.indexOf("<p:sldIdLst>"));
    expect(await zip.file("ppt/slides/slide1.xml")?.async("string")).toContain("زانستی داتا");
    expect(await zip.file("ppt/notesSlides/notesSlide1.xml")?.async("string")).toContain("پێشەکی");
  });

  it("uses a safe PowerPoint filename and keeps Kurdish names", () => {
    expect(seminarFileName('  سیمیناری: زانکۆ/2026  ')).toBe("سیمیناری- زانکۆ-2026.pptx");
    expect(seminarFileName("   ")).toBe("seminar.pptx");
  });
});
