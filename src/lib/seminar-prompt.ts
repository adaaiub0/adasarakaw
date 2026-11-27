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

export const wordsPerSlide = 70;

export function buildSeminarPrompt(d: SeminarInput) {
  return `Create a modern, professional seminar presentation in ${LANG[d.language]}.
Title: ${d.title}
${d.university ? `University/department: ${d.university}\n` : ""}Number of slides: exactly ${d.pages}.
${d.notes ? `Extra instructions: ${d.notes}\n` : ""}
Format each slide as:
## <slide number>. <slide title>
- 3 to 5 short bullet points
> Speaker note: one or two sentences for the presenter.

Separate slides with a line containing only ---
Slide 1 is the title slide, the last slide is "Thank you / Questions". Output only the slides.`;
}
