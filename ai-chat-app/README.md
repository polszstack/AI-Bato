# AI Chat App

A Next.js chat application powered by Gemini.

## Local development

1. Copy `.env.example` to `.env.local`.
2. Add your Gemini API key to `.env.local`.
3. Run:

```bash
npm install
npm run dev
```

Open http://localhost:3000 to view the app.

## Recommended deployment: Vercel

1. Push the repository to GitHub.
2. Import it in Vercel.
3. Add the environment variable `GEMINI_API_KEY`.
4. Deploy.

## Alternative: Render

1. Create a new Web Service from this repository.
2. Use `npm run build` as the build command.
3. Use `npm run start` as the start command.
4. Add `GEMINI_API_KEY` in the environment settings.
