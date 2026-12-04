import type { SeminarSlide } from "@/lib/seminar-slides";
import type { SeminarTemplate } from "@/lib/seminar-templates";

export type SeminarPptxTheme = "paper" | "charcoal" | "forest" | "cherry" | "ocean" | "rose";

interface SeminarPptxOptions {
  topic: string;
  slides: SeminarSlide[];
  theme: SeminarPptxTheme;
  language: string;
  university: string;
  notes?: Record<number, string | undefined>;
  images?: Record<number, string | undefined>;
  template?: SeminarTemplate;
}

const POWERPOINT_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const FONT = "Arial";
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

// PptxGenJS requires literal six-digit RGB values, without a leading #.
const palettes: Record<SeminarPptxTheme, { bg: string; ink: string; accent: string; panel: string; muted: string }> = {
  paper: { bg: "F8FAFB", ink: "172D35", accent: "007E87", panel: "E7EFF1", muted: "566C74" },
  charcoal: { bg: "202426", ink: "F4F5F2", accent: "D0ED73", panel: "303638", muted: "B5BDB9" },
  forest: { bg: "123C34", ink: "F4FAF4", accent: "CDEA81", panel: "204D43", muted: "B5D2C5" },
  cherry: { bg: "721F35", ink: "FFF7F6", accent: "FFD887", panel: "883148", muted: "F0C3CD" },
  ocean: { bg: "E8F4F6", ink: "173E4D", accent: "00788B", panel: "D1E8ED", muted: "466875" },
  rose: { bg: "F9EAEE", ink: "4B2738", accent: "A82754", panel: "F0D8E1", muted: "805569" },
};

export function seminarFileName(topic: string) {
  const cleaned = topic.trim().replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").replace(/\s+/g, " ").slice(0, 80).trim();
  return `${cleaned || "seminar"}.pptx`;
}

async function photoForPowerPoint(source: string) {
  const image = new Image();
  if (!source.startsWith("data:")) image.crossOrigin = "anonymous";
  image.src = source;
  await image.decode();

  const width = 1000;
  const height = 1150;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
  return canvas.toDataURL("image/jpeg", 0.88).replace(/^data:/, "");
}

export async function createSeminarPptx({ topic, slides, theme, language, university, notes = {}, images = {}, template = "classic" }: SeminarPptxOptions) {
  if (slides.length === 0) throw new Error("There are no slides to export");
  const { default: PptxGenJS } = await import("pptxgenjs");
  const presentation = new PptxGenJS();
  presentation.layout = "LAYOUT_WIDE";
  presentation.author = "Sarakaw Dev";
  presentation.company = "Sarakaw Dev";
  presentation.subject = topic || "Seminar";
  presentation.title = topic || slides[0]?.title || "Seminar";
  const textLanguage = language === "en" ? "en-US" : language === "ar" ? "ar-IQ" : "ku-Arab-IQ";
  presentation.theme = { headFontFace: FONT, bodyFontFace: FONT };
  presentation.defineLayout({ name: "SEMINAR_WIDE", width: SLIDE_W, height: SLIDE_H });
  presentation.layout = "SEMINAR_WIDE";

  const palette = palettes[theme];
  const rtl = language !== "en";
  const align = rtl ? "right" : "left";

  for (const [index, item] of slides.entries()) {
    let photo: string | undefined;
    const source = images[index];
    if (source) {
      try {
        photo = await photoForPowerPoint(source);
      } catch {
        // A photo must never prevent the editable text deck from downloading.
      }
    }

    const slide = presentation.addSlide();
    slide.background = { color: palette.bg };
    slide.addNotes(notes[index] ?? item.notes ?? "");

    if (template === "classic") {
    slide.addShape(presentation.ShapeType.ellipse, {
      x: -1.1, y: 5.25, w: 4.1, h: 4.1,
      fill: { color: palette.accent, transparency: 88 }, line: { color: palette.accent, transparency: 100 },
    });
    slide.addShape(presentation.ShapeType.ellipse, {
      x: 11.45, y: -1.3, w: 3.4, h: 3.4,
      fill: { color: palette.accent, transparency: 91 }, line: { color: palette.accent, transparency: 100 },
    });
    }
    if (template === "editorial") slide.addShape(presentation.ShapeType.rect, {
      x: 0, y: 0, w: SLIDE_W, h: 0.08,
      fill: { color: palette.accent }, line: { color: palette.accent, transparency: 100 },
    });
    slide.addText(university || "Sarakaw Dev", {
      x: 0.65, y: 0.25, w: 5.7, h: 0.28, margin: 0, fontFace: FONT, fontSize: 9,
      color: palette.muted, align: "left", rtlMode: rtl, breakLine: false, fit: "shrink",
    });
    slide.addText(`SEMINAR / ${String(index + 1).padStart(2, "0")}`, {
      x: 7.0, y: 0.25, w: 5.68, h: 0.28, margin: 0, fontFace: FONT, fontSize: 9,
      color: palette.muted, align: "right", charSpacing: 1.2,
    });

    const bookend = index === 0 || index === slides.length - 1;
    const hasPhoto = Boolean(photo);
    const photoFirst = template === "editorial";
    const copyOnRight = photoFirst ? !rtl : rtl;
    const copyX = hasPhoto && copyOnRight ? 5.25 : 0.65;
    const copyW = hasPhoto ? 7.43 : 12.03;
    const photoX = hasPhoto && copyOnRight ? 0.65 : 8.25;
    const titleSize = bookend ? (item.title.length > 55 ? 30 : 40) : item.title.length > 55 ? 25 : 31;

    slide.addText(`${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`, {
      x: copyX, y: 0.88, w: copyW, h: 0.28, margin: 0, fontFace: FONT, fontSize: 10,
      bold: true, color: palette.accent, align, rtlMode: rtl, charSpacing: 1,
    });
    slide.addText(item.title, {
      x: copyX, y: bookend && !hasPhoto ? 1.35 : 1.2, w: copyW, h: bookend && !hasPhoto ? 1.45 : 1.05,
      margin: 0, fontFace: template === "editorial" && !rtl ? "Georgia" : FONT, fontSize: titleSize, bold: true, color: palette.ink,
      align, rtlMode: rtl, lang: textLanguage, valign: "middle", fit: "shrink", breakLine: false,
    });

    if (photo) {
      slide.addImage({ data: photo, x: photoX, y: 1.08, w: 4.43, h: 5.35, altText: item.imagePrompt || item.title });
    }

    const points = item.points.filter(Boolean);
    const pointsY = bookend && !hasPhoto ? 3.15 : hasPhoto ? 2.5 : 2.55;
    const pointsBottom = 6.55;
    const gap = 0.13;
    const rowHeight = points.length ? (pointsBottom - pointsY - gap * (points.length - 1)) / points.length : 0;
    const longest = Math.max(0, ...points.map((point) => point.length));
    const bodySize = points.length >= 5 ? (longest > 110 ? 13 : 15) : longest > 170 ? 14 : longest > 110 ? 16 : hasPhoto ? 17 : 19;

    points.forEach((point, pointIndex) => {
      const y = pointsY + pointIndex * (rowHeight + gap);
      const accentW = 0.045;
      const numberW = 0.48;
      const accentX = rtl ? copyX + copyW - accentW : copyX;
      const numberX = rtl ? copyX + copyW - accentW - numberW - 0.14 : copyX + 0.19;
      const textX = rtl ? copyX + 0.22 : copyX + accentW + numberW + 0.24;
      const textW = copyW - numberW - 0.65;
      if (template === "classic") slide.addShape(presentation.ShapeType.roundRect, {
        x: copyX, y, w: copyW, h: rowHeight, rectRadius: 0.07,
        fill: { color: palette.panel }, line: { color: palette.panel },
      });
      if (template === "classic") slide.addShape(presentation.ShapeType.rect, {
        x: accentX, y, w: accentW, h: rowHeight,
        fill: { color: palette.accent }, line: { color: palette.accent, transparency: 100 },
      });
      if (template !== "classic") slide.addShape(presentation.ShapeType.line, {
        x: copyX, y: y + rowHeight, w: copyW, h: 0,
        line: { color: palette.muted, width: 0.6, transparency: 55 },
      });
      slide.addText(String(pointIndex + 1).padStart(2, "0"), {
        x: numberX, y: y + 0.13, w: numberW, h: Math.max(0.25, rowHeight - 0.26), margin: 0,
        fontFace: FONT, fontSize: 13, bold: true, color: palette.accent,
        align: "center", valign: "middle", fit: "shrink",
      });
      slide.addText(point, {
        x: textX, y: y + 0.1, w: textW, h: Math.max(0.3, rowHeight - 0.2), margin: 0,
        fontFace: FONT, fontSize: bodySize, color: palette.ink, align, rtlMode: rtl, lang: textLanguage,
        valign: "middle", fit: "shrink", breakLine: false,
      });
    });

    slide.addShape(presentation.ShapeType.line, {
      x: 0.65, y: 6.87, w: 12.03, h: 0,
      line: { color: palette.muted, width: 0.6, transparency: 45 },
    });
    slide.addText(item.title, {
      x: 0.65, y: 7.02, w: 9.8, h: 0.2, margin: 0, fontFace: FONT, fontSize: 8,
      color: palette.muted, align: "left", rtlMode: rtl, fit: "shrink",
    });
    slide.addText(`${index + 1} / ${slides.length}`, {
      x: 11.0, y: 7.02, w: 1.68, h: 0.2, margin: 0, fontFace: FONT, fontSize: 8,
      color: palette.muted, align: "right",
    });
  }

  const output = await presentation.write({ outputType: "arraybuffer" });
  if (!(output instanceof ArrayBuffer)) throw new Error("PowerPoint export did not produce a file");
  return new Blob([output], { type: POWERPOINT_MIME });
}
