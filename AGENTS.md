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
- Capture browser install prompts once in the root provider; installed windows reuse the web routes and Cloud data. Explicit offline support uses vite-plugin-pwa generateSW with one preview-safe registrar and NetworkFirst HTML; never cache APIs, auth callbacks or Cloud responses.
- Offline IndexedDB contains bounded, user-scoped read copies only; clear it on logout/account changes and never queue writes or treat it as the authoritative Cloud data. Offline reading must not bypass the managed route gate or server authorization.
