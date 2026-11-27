import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { safeRedirectPath } from "@/lib/safe-redirect";

// Where someone is sent after signing in comes from the URL, so it must not be
// able to point the browser at another site.
describe("post-sign-in redirect target", () => {
  it("keeps a same-origin path", () => {
    expect(safeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/reports/42?tab=edit")).toBe("/reports/42?tab=edit");
  });

  it("drops anything that could leave the app", () => {
    expect(safeRedirectPath("https://evil.example/steal")).toBeUndefined();
    expect(safeRedirectPath("//evil.example/steal")).toBeUndefined();
    expect(safeRedirectPath("/\\evil.example/steal")).toBeUndefined();
    expect(safeRedirectPath("evil.example/steal")).toBeUndefined();
  });

  it("drops missing and empty values", () => {
    expect(safeRedirectPath(undefined)).toBeUndefined();
    expect(safeRedirectPath("")).toBeUndefined();
    expect(safeRedirectPath("/")).toBeUndefined();
    expect(safeRedirectPath(42)).toBeUndefined();
  });
});

// Match routes without running loaders or rendering: the auth pages talk to the
// backend, and jsdom never loads the stylesheets React waits on.
describe("Auth routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each(["/auth", "/reset-password"])("matches a page for %s", (path) => {
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
