import { z } from "zod";

export const SeminarInput = z.object({
  title: z.string().trim().min(3).max(300),
  university: z.string().trim().max(200).optional(),
  pages: z.number().int().min(3).max(30),
  language: z.enum(["ku", "ar", "en"]),
  notes: z.string().trim().max(2000).optional(),
});
export type SeminarInput = z.infer<typeof SeminarInput>;

const LANG = { ku: "Kurdish Sorani", ar: "Arabic", en: "English" } as const;

export const wordsPerSlide = 75;

export function buildSeminarPrompt(d: SeminarInput) {
  return `Create a polished PowerPoint-style seminar in ${LANG[d.language]}.
Topic: ${d.title}
${d.university ? `University/department: ${d.university}\n` : ""}Number of slides: exactly ${d.pages}.
${d.notes ? `Extra instructions: ${d.notes}\n` : ""}
Writing rules:
- Sound like concise professional presentation slides, not an essay or report.
- One clear idea per slide and a specific title of at most 7 words.
- Use exactly 5 bullets on content slides. Each bullet is 5–10 words, with parallel wording.
- Include concrete, realistic examples on at least half of the content slides.
- Give practical takeaways; avoid filler, repetition, invented statistics, citations, and long paragraphs.
- Keep every bullet in ${LANG[d.language]}, including Kurdish Sorani when requested.
- Speaker notes may add useful spoken context in 1–2 sentences without repeating bullets verbatim.
- Slide 1 is a strong title slide with a subtitle and presenter/university line.
- The last slide is a brief thank-you and questions slide.

Format every slide exactly as:
## <slide number>. <short slide title>
- <concise bullet>
- <concise bullet>
- <concise bullet>
- <concise bullet>
- <concise bullet>
Image: <one specific English prompt for a realistic editorial photo illustrating this slide's example>
> Speaker note: <presenter context>

Separate slides with a line containing only ---.
Include an Image line on EVERY slide, including the title and final questions slides. Each photo must relate to the topic and that slide's content. Output only the slides.`;
}
