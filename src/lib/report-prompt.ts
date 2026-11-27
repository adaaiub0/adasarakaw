import { z } from "zod";

export const ReportInput = z.object({
  title: z.string().trim().min(3).max(300),
  university: z.string().trim().max(200).optional(),
  pages: z.number().int().min(1).max(20),
  language: z.enum(["ku", "ar", "en"]),
  notes: z.string().trim().max(2000).optional(),
});
export type ReportInput = z.infer<typeof ReportInput>;

const LANG = { ku: "Kurdish Sorani", ar: "Arabic", en: "English" } as const;

export const wordsPerPage = 350;

export function buildReportPrompt(d: ReportInput) {
  return `Write a complete university academic report in ${LANG[d.language]}.
Title: ${d.title}
${d.university ? `University/department: ${d.university}\n` : ""}Target length: about ${d.pages} pages (~${d.pages * wordsPerPage} words).
${d.notes ? `Extra instructions: ${d.notes}\n` : ""}
Structure: Introduction, main sections with headings, Conclusion, References.
Use Markdown headings (#, ##) and paragraphs. Output only the report.`;
}
