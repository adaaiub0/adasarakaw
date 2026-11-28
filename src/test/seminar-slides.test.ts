import { describe, expect, it } from "vitest";
import { layoutSeminarSlides, parseSeminarSlides } from "@/lib/seminar-slides";

describe("professional seminar slides", () => {
  it("turns generated markdown into headings, bullet content and separate presenter notes", () => {
    const slides = parseSeminarSlides("## 1. **Cybersecurity**\n- Protect accounts\n- Use strong passwords\n> Speaker note: Introduce security.\n\n---\n\n## 2. Questions\n- Thank you");
    expect(slides).toEqual([{ title: "Cybersecurity", points: ["Protect accounts", "Use strong passwords"], notes: "Introduce security." }, { title: "Questions", points: ["Thank you"], notes: "" }]);
  });
  it("preserves every point when splitting dense content into readable slides", () => {
    const points = ["One", "Two", "Three", "Four", "Five", "Six"];
    const slides = layoutSeminarSlides([{ title: "Topic", points, notes: "Notes" }]);
    expect(slides).toHaveLength(2);
    expect(slides.flatMap((slide) => slide.points)).toEqual(points);
    expect(slides[1]?.notes).toBe("Notes");
  });
  it("keeps the generator's five short bullets together on one slide", () => {
    expect(layoutSeminarSlides([{ title: "Topic", points: ["One", "Two", "Three", "Four", "Five"], notes: "" }])).toHaveLength(1);
  });
});