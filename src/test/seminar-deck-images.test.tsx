import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } } }));
import { SeminarDeck } from "@/components/seminar-deck";

const text = Array.from({ length: 6 }, (_, i) => `## ${i + 1}. Slide ${i + 1}\n- a\n- b\n- c\n- d\n- e\nImage: photo ${i}\n> Speaker note: n`).join("\n---\n");

describe("seminar deck photos", () => {
  it("shows a generated photo on every slide", async () => {
    globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ image: "data:image/png;base64,AA" }), { status: 200 })) as never;
    render(<SeminarDeck text={text} theme="paper" onThemeChange={() => {}} language="en" university="" busy={false} autoImages topic="Topic" />);
    await waitFor(() => expect(screen.getByLabelText("image-progress").textContent).toContain("6 / 6"));
    const list = screen.getByRole("complementary", { name: "Slide list, timing and notes" });
    expect(list.querySelectorAll(".deck-list-preview img")).toHaveLength(6);
  });
});
