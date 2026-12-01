export interface SeminarSlide {
  title: string;
  points: string[];
  notes: string;
  imagePrompt: string;
}

export const DEFAULT_SLIDE_SECONDS = 8;

export function normalizeSlideSeconds(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) return DEFAULT_SLIDE_SECONDS;
  return Math.min(120, Math.max(3, Math.round(value)));
}

export function formatSlideTime(value: number) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function clean(text: string) {
  return text.replace(/\*\*|__/g, "").replace(/^#+\s*/, "").trim();
}

export function parseSeminarSlides(text: string): SeminarSlide[] {
  return text.split(/\n\s*---\s*\n|\n(?=##\s+\d+[.)])/).filter((block) => block.trim()).map((block) => {
    const lines = block.trim().split("\n").map((line) => line.trim()).filter(Boolean);
    const heading = lines.find((line) => /^#{1,3}\s/.test(line)) ?? lines[0] ?? "";
    const notes = lines.filter((line) => line.startsWith(">"));
    const imageLine = lines.find((line) => /^Image\s*:/i.test(line));
    return {
      title: clean(heading).replace(/^\d+[.)\-:]\s*/, ""),
      points: lines.filter((line) => line !== heading && !line.startsWith(">") && !/^#{1,3}\s/.test(line) && !/^Image\s*:/i.test(line))
        .map((line) => clean(line.replace(/^[-*•]\s+/, ""))),
      notes: notes.map((line) => clean(line.replace(/^>\s*/, "").replace(/^(Speaker note|Speaker notes|تێبینی|ملاحظات المتحدث)\s*:\s*/i, ""))).join("\n"),
      imagePrompt: imageLine?.replace(/^Image\s*:\s*/i, "").trim() ?? "",
    };
  });
}

// Keep Kurdish and Arabic wrapping inside the fixed 1920×1080 canvas.
export function layoutSeminarSlides(slides: SeminarSlide[]): SeminarSlide[] {
  return slides.flatMap((slide) => {
    const groups: string[][] = [[]];
    const pointLimit = slide.imagePrompt ? 3 : 4;
    const characterLimit = slide.imagePrompt ? 300 : 360;
    for (const point of slide.points) {
      const current = groups.at(-1);
      if (!current) continue;
      if (current.length >= pointLimit || (current.join(" ").length + point.length > characterLimit && current.length > 0)) groups.push([point]);
      else current.push(point);
    }
    return groups.map((points, index) => ({
      ...slide,
      title: index ? `${slide.title} (${index + 1})` : slide.title,
      points,
      imagePrompt: slide.imagePrompt,
    }));
  });
}

export function seminarImageTargets(slides: SeminarSlide[]) {
  return slides.map((item, i) => ({ item, i }));
}
