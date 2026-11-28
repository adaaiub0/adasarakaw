export interface SeminarSlide {
  title: string;
  points: string[];
  notes: string;
}

function clean(text: string) {
  return text.replace(/\*\*|__/g, "").replace(/^#+\s*/, "").trim();
}

export function parseSeminarSlides(text: string): SeminarSlide[] {
  return text.split(/\n\s*---\s*\n|\n(?=##\s+\d+[.)])/).filter((block) => block.trim()).map((block) => {
    const lines = block.trim().split("\n").map((line) => line.trim()).filter(Boolean);
    const heading = lines.find((line) => /^#{1,3}\s/.test(line)) ?? lines[0] ?? "";
    const notes = lines.filter((line) => line.startsWith(">"));
    return {
      title: clean(heading).replace(/^\d+[.)\-:]\s*/, ""),
      points: lines.filter((line) => line !== heading && !line.startsWith(">") && !/^#{1,3}\s/.test(line))
        .map((line) => clean(line.replace(/^[-*•]\s+/, ""))),
      notes: notes.map((line) => clean(line.replace(/^>\s*/, "").replace(/^(Speaker note|Speaker notes|تێبینی|ملاحظات المتحدث)\s*:\s*/i, ""))).join("\n"),
    };
  });
}

// Preserve all generated content while keeping each designed slide readable.
export function layoutSeminarSlides(slides: SeminarSlide[]): SeminarSlide[] {
  return slides.flatMap((slide) => {
    const groups: string[][] = [[]];
    for (const point of slide.points) {
      const current = groups.at(-1);
      if (!current) continue;
      if (current.length >= 5 || (current.join(" ").length + point.length > 600 && current.length > 0)) groups.push([point]);
      else current.push(point);
    }
    return groups.map((points, index) => ({ ...slide, title: index ? `${slide.title} (${index + 1})` : slide.title, points }));
  });
}