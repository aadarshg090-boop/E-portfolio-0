# Aadarsh Gupta — Portfolio

## Deploy on Vercel

Import this repository into Vercel and deploy from the repository root. The site is static HTML; the portfolio assistant runs as a Vercel Node.js function at `/api/chat`.

To enable the assistant, add `OPENROUTER_API_KEY` under **Project → Settings → Environment Variables** in Vercel, for Preview and Production, then redeploy. Keep the key in Vercel only—never in `index.html` or a committed file. The function uses OpenRouter's `openrouter/free` model router; free-model availability and rate limits are controlled by OpenRouter.
