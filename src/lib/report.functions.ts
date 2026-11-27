import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  title: z.string().trim().min(3).max(300),
  university: z.string().trim().max(200).optional(),
  pages: z.number().int().min(1).max(20),
  language: z.enum(["ku", "ar", "en"]),
  notes: z.string().trim().max(2000).optional(),
});

const LANG = { ku: "Kurdish Sorani", ar: "Arabic", en: "English" } as const;

export const generateReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const prompt = `Write a complete university academic report in ${LANG[data.language]}.
Title: ${data.title}
${data.university ? `University/department: ${data.university}\n` : ""}Target length: about ${data.pages} pages (~${data.pages * 350} words).
${data.notes ? `Extra instructions: ${data.notes}\n` : ""}
Structure: Introduction, main sections with headings, Conclusion, References.
Use Markdown headings (#, ##) and paragraphs. Output only the report.`;
    try {
      const res = await generateResponse({ model: "openai/gpt-6.1-sol", input: prompt });
      let text = "";
      for (const item of res.output ?? []) {
        if (item.type === "message") {
          for (const c of item.content) if (c.type === "output_text") text += c.text;
        }
      }
      if (!text.trim()) return { ok: false as const, error: "هیچ دەقێک دروست نەبوو، دووبارە هەوڵ بدەرەوە." };
      return { ok: true as const, text };
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("report gateway error", e.code, e.httpStatus);
        if (e.httpStatus === 429) return { ok: false as const, error: "داواکاری زۆرە، کەمێکی تر هەوڵ بدەرەوە." };
        if (e.httpStatus === 402) return { ok: false as const, error: "باڵانسی AI تەواو بووە." };
        return { ok: false as const, error: "هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە." };
      }
      throw e;
    }
  });
