# NEXORA AI

A beginner-friendly all-in-one AI website starter built with HTML, CSS, JavaScript and a Cloudflare Pages Function.

## Files

- `index.html` — page structure
- `style.css` — responsive purple/blue interface
- `app.js` — chat UI and tool modes
- `functions/api/chat.js` — server-side AI endpoint

## Deploy using GitHub + Cloudflare Pages

1. Create a GitHub repository named `Nexora-AI`.
2. Upload the contents of this folder to the repository root. Make sure `index.html` is at the root and the `functions` folder is also at the root.
3. In Cloudflare, go to Workers & Pages → Create application → Pages → Connect to Git.
4. Select the `Nexora-AI` repository.
5. For a plain HTML site, use no build command. Set the build output directory to `.` if the dashboard requires one.
6. Deploy the project.
7. In the Pages project settings, open Functions → Settings / Variables and Secrets / Bindings (the dashboard wording may change).
8. Add a Workers AI binding named exactly `AI`, then save and redeploy if requested.
9. Open your deployed site and test the chat.

## Important

- The AI backend expects a Cloudflare Workers AI binding named `AI`.
- Never put private API keys in `app.js`, `index.html`, or any other browser-side file.
- Free services have usage limits and terms that can change. Check the provider's current pricing before public launch.
- This starter does not include user accounts, persistent chat history, billing, rate limiting or abuse protection. Add these before offering paid access or opening it to large-scale public use.
- The product name NEXORA is provisional; check trademarks and domain availability before launch.
