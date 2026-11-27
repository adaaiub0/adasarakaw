import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { SeminarInput, buildSeminarPrompt } from "@/lib/seminar-prompt";

// Streams the seminar as plain text so the page can show it while it is written.
export const Route = createFileRoute("/api/seminar")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response("Unauthorized", { status: 401 });
        const url = process.env["SUPABASE_URL"]!;
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data: claims, error } = await sb.auth.getClaims(token);
        if (error || !claims?.claims?.sub) return new Response("Unauthorized", { status: 401 });

        const parsed = SeminarInput.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid input", { status: 400 });

        const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
        let stream;
        try {
          stream = await streamResponse({
            model: "openai/gpt-6.1-sol",
            input: buildSeminarPrompt(parsed.data),
            reasoning: { effort: "low" },
          });
        } catch (e) {
          if (e instanceof GatewayError) {
            console.error("seminar gateway error", e.code, e.httpStatus);
            return new Response(String(e.httpStatus ?? 500), { status: e.httpStatus === 429 || e.httpStatus === 402 ? e.httpStatus : 502 });
          }
          throw e;
        }
        const enc = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(ctrl) {
            try {
              for await (const ev of stream) {
                if (ev.type === "response.output_text.delta") ctrl.enqueue(enc.encode(ev.delta));
              }
            } catch (e) {
              console.error("seminar stream error", e);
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
