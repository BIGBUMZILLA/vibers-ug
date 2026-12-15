<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Load the global AI dialog on demand so normal navigation does not download AI rendering libraries.
- Cache conversation lists by signed-in user and coalesce realtime invalidations; presence-only changes must not reload message history.
- Derive seasonal presentation from the Africa/Kampala calendar after hydration; keep it independent of saved dark/light preferences.
- Use the shared publicUsername helper for public identity labels: show the person's chosen name (display_name) with no "@", never an email; the user sees email-derived handles as emails.
- Keep phone installation manifest-only and capture browser install prompts once in the root provider; installed windows reuse the same routes and Cloud data without a service worker or separate app bundle.
