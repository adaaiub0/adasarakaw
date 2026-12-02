import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const SeminarImageInput = z.object({
  topic: z.string().trim().min(3).max(300),
  slideTitle: z.string().trim().min(1).max(300),
  points: z.array(z.string().trim().min(1).max(500)).max(5),
  imagePrompt: z.string().trim().max(1200).optional(),
});

export const Route = createFileRoute("/api/seminar-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response("Unauthorized", { status: 401 });
        const sb = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: claims, error } = await sb.auth.getClaims(token);
        if (error || !claims?.claims?.sub) return new Response("Unauthorized", { status: 401 });

        const parsed = SeminarImageInput.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid input", { status: 400 });
        const { topic, slideTitle, points, imagePrompt } = parsed.data;
        const prompt = `Create a realistic, high-quality editorial photograph for a university presentation. Seminar topic: ${topic}. Slide: ${slideTitle}. Example: ${imagePrompt || points.join("; ")}. Wide cinematic composition, natural light, clear subject, culturally appropriate, Absolutely no text anywhere in the image: no words, letters, numbers, captions, signs, labels, screens with writing, book titles, logos, watermarks or collage. Any boards, screens or papers must be blank.`;

        const { generateImage, GatewayError } = await import("@lovable.dev/ai-gateway");
        try {
          const response = await generateImage({
            model: "openai/gpt-image-2.5-sunburst",
            prompt,
            size: "1536x1024",
            quality: "low",
            output_format: "webp",
          });
          const image = response.data?.[0];
          const source = image?.b64_json
            ? `data:image/${response.output_format ?? "webp"};base64,${image.b64_json}`
            : image?.url;
          if (!source) return new Response("No image returned", { status: 502 });
          return Response.json({ image: source });
        } catch (e) {
          if (e instanceof GatewayError) {
            console.error("seminar image gateway error", e.code, e.httpStatus);
            return new Response("Image generation failed", { status: e.httpStatus === 429 || e.httpStatus === 402 ? e.httpStatus : 502 });
          }
          throw e;
        }
      },
    },
  },
});
