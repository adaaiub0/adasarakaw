import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const Input = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) })).min(1).max(40),
});

const SYSTEM = "You are an expert math tutor. Solve the given math problem step by step: restate it, show each step with short explanations, and end with a clearly marked final answer line starting with \"✅\". Write math in plain readable text (use ^, √, ×, ÷, fractions like a/b), no LaTeX. Explain in the language the user writes in (default Kurdish Sorani). If the input is not a math question, politely ask for a math question.";

// Streams step-by-step math solutions as plain text for signed-in users.
export const Route = createFileRoute("/api/math")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response("Unauthorized", { status: 401 });
        const sb = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data: claims, error } = await sb.auth.getClaims(token);
        if (error || !claims?.claims?.sub) return new Response("Unauthorized", { status: 401 });
        const parsed = Input.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid input", { status: 400 });

        const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
        let stream;
        try {
          stream = await streamResponse({
            model: "openai/gpt-6.1-sol",
            instructions: SYSTEM,
            input: parsed.data.messages.map((m) => ({ role: m.role, content: m.content })),
            reasoning: { effort: "low" },
          });
        } catch (e) {
          if (e instanceof GatewayError) {
            console.error("math gateway error", e.code, e.httpStatus);
            return new Response("error", { status: e.httpStatus === 429 || e.httpStatus === 402 ? e.httpStatus : 502 });
          }
          throw e;
        }
        const enc = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(ctrl) {
            try {
              for await (const ev of stream) if (ev.type === "response.output_text.delta") ctrl.enqueue(enc.encode(ev.delta));
            } catch (e) {
              console.error("math stream error", e);
              ctrl.enqueue(enc.encode("\n\n[[ERROR]]"));
            }
            ctrl.close();
          },
        });
        return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-cache" } });
      },
    },
  },
});
