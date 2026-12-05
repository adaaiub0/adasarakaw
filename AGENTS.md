<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- AI calls go through server functions in src/lib/*.functions.ts (never src/server/, which is blocked from client bundles) using @lovable.dev/ai-gateway — keeps prompts and keys server-side.
- Math photo questions use an authenticated streaming server function; validate and resize photos locally, and send inline image data without storing uploads publicly to keep handwritten work private.
- The scientific calculator is a nonmodal right-side popup with independent expression state and explicit insertion into the math question; local evaluation uses mathjs with an allowlisted numeric grammar so equations still go to the math tutor.
- Seminar presentation views use one 1920×1080 ScaledSlide and shared CSS palette tokens for canvas, overview, fullscreen and print; parse Markdown into slide data so presenter notes stay outside audience content.
- Seminar templates are independent of background themes and content; pass the selected template through all slide views and PowerPoint export without regenerating text or photos.
- Keep the PptxGenJS dependency patch for schema-ordered notes masters and only existing slide-master declarations; strict PowerPoint and phone readers require a valid package.
- Queue seminar photos from the final laid-out slide list, not prompt presence; continuation and bookend slides must not be skipped.
