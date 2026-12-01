import { describe, expect, it } from "vitest";
import { DEFAULT_SLIDE_SECONDS, formatSlideTime, layoutSeminarSlides, normalizeSlideSeconds, parseSeminarSlides, seminarImageTargets, type SeminarSlide } from "@/lib/seminar-slides";

const slide = (points: string[], imagePrompt = ""): SeminarSlide => ({ title: "Topic", points, notes: "Notes", imagePrompt });

describe("professional seminar slides", () => {
  it("turns generated markdown into headings, concise content, notes and visual prompts", () => {
    const slides = parseSeminarSlides("## 1. **Cybersecurity**\n- Protect accounts\n- Use strong passwords\nImage: A student protecting a laptop account\n> Speaker note: Introduce security.\n\n---\n\n## 2. Questions\n- Thank you");
    expect(slides).toEqual([
      { title: "Cybersecurity", points: ["Protect accounts", "Use strong passwords"], notes: "Introduce security.", imagePrompt: "A student protecting a laptop account" },
      { title: "Questions", points: ["Thank you"], notes: "", imagePrompt: "" },
    ]);
  });

  it("preserves every point when splitting dense content into readable slides", () => {
    const points = ["One", "Two", "Three", "Four", "Five", "Six"];
    const slides = layoutSeminarSlides([slide(points)]);
    expect(slides).toHaveLength(2);
    expect(slides.flatMap((item) => item.points)).toEqual(points);
    expect(slides[1]?.notes).toBe("Notes");
  });

  it("limits illustrated slides to three points to leave room for Kurdish wrapping and a photo", () => {
    const slides = layoutSeminarSlides([slide(["یەک", "دوو", "سێ", "چوار"], "A classroom example")]);
    expect(slides).toHaveLength(2);
    expect(slides[0]?.points).toHaveLength(3);
    expect(slides[0]?.imagePrompt).toBe("A classroom example");
    expect(slides[1]?.imagePrompt).toBe("A classroom example");
  });

  it("splits long Kurdish bullets before they can overflow the slide", () => {
    const longPoint = "ئەم نموونەیە ڕووناکییەکی ورد دەدات دەربارەی بەکارهێنانی زیرەکی دەستکرد لە پڕۆژەی زانکۆیی و ژیانی ڕۆژانەدا";
    const slides = layoutSeminarSlides([slide([longPoint, longPoint, longPoint, longPoint])]);
    expect(slides.length).toBeGreaterThan(1);
    expect(slides.flatMap((item) => item.points)).toHaveLength(4);
  });
});

describe("seminar player timing", () => {
  it("uses eight seconds by default and keeps custom timings between 3 and 120 seconds", () => {
    expect(normalizeSlideSeconds(undefined)).toBe(DEFAULT_SLIDE_SECONDS);
    expect(normalizeSlideSeconds(1)).toBe(3);
    expect(normalizeSlideSeconds(180)).toBe(120);
  });

  it("formats elapsed and remaining presentation time as minutes and seconds", () => {
    expect(formatSlideTime(65)).toBe("01:05");
    expect(formatSlideTime(-2)).toBe("00:00");
  });
});

describe("photos on every seminar slide", () => {
  it("queues all 11 slides including the first, last and slides without image prompts", () => {
    const slides = Array.from({ length: 11 }, () => slide(["Example" ]));
    const targets = seminarImageTargets(slides);
    expect(targets.map((target) => target.i)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(targets.map((target) => target.item)).toEqual(slides);
  });
});
