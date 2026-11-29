# Lumina — Student Intelligence Dashboard

A local-first student productivity app: notes, attendance & bunk calculator,
expenses, focus timer, calendar, tasks and an AI study assistant.

## Setup

```bash
npm install
npm run dev        # http://localhost:3000
```

Data is stored as JSON files in `.lumina-data/` (created automatically).

## AI assistant (optional)

Uses [Ollama](https://ollama.com) locally:

```bash
ollama serve
ollama pull llama3
```

Override the endpoint/model with `OLLAMA_URL` / `OLLAMA_MODEL` (see `.env.example`).

## Notes

- Storage is the local filesystem, so this will **not** persist on read-only /
  serverless hosts such as Vercel. Run it locally or on a VPS, or swap
  `lib/storage.ts` for a database.
- The Google Font (Outfit) is fetched at build time, so the first build needs internet.
