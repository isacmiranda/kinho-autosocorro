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

## Application rules
- Keep vehicle photos in private storage; staff photo signing and AI generation must verify admin or assigned-mechanic access before privileged operations, because customer visibility alone is not staff authorization.
- Use the generated AI Gateway SDK contracts for streamed multimodal summaries and persist only validated results, because incomplete responses must not appear as diagnoses.
- Keep installability manifest-only and unlock call sounds through an explicit user gesture, because installation does not imply offline caching or background notifications.
- Emit engagement events through the built-in Lovable tracking global at successful existing actions; use order and mechanic records for operational dashboard aggregates, because visitor telemetry and business totals are separate sources.
- Keep mechanic account provisioning in authenticated server functions with a caller-role check before the privileged Auth client; never reset an existing user's password from this flow, because registration must not become account takeover.
- Keep OS signatures as staff-scoped order data and validate normalized strokes server-side; generate download blobs in the browser and deliver only after preparation, because signatures are private and mobile downloads need an explicit gesture.
