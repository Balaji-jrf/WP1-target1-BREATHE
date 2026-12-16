# jrf-task-main-application

ArchiveLens, the BREATHE WP1 main application: sign-in, document upload and OCR,
document library, entity schema and user access. Other apps are embedded as tabs
(microfrontends) and receive the signed-in session over `postMessage`.

| Tab | What it shows | Source |
|---|---|---|
| Upload & Digitize | Multi-document upload, OCR progress, OCR results | this repo |
| Document Library | Digitised documents, OCR viewer, compare | this repo |
| Knowledge Vault | Data extraction studio (themes, evidence, PDF reader, compare, ask) | `jrf-task-data-extract-repo` |
| Knowledge Atlas | Approved facts on a map | Atlas app |
| Research Assistant | Chat with the archive | LLM chat app |
| Entity Schema, Users | Taxonomy and access control | this repo |

## Run locally

```bash
npm install
npm start              # http://localhost:3000
```

In development the embedded tabs point at local apps:

- Knowledge Vault: `http://localhost:3001` (in `jrf-task-data-extract-repo/frontend` run `PORT=3001 npm start`)
- Knowledge Atlas: `http://localhost:5173`

A production build (`npm run build`, which Amplify runs) points them at the Amplify
deployments instead. Override any of them with the variables in `.env.example`
(put local overrides in `.env.local`).

## Deploy

`amplify.yml` builds from the repo root. Set the `REACT_APP_*` variables from
`.env.example` in the Amplify console if the defaults change.

## Embedding handshake

The embedded app posts `{type: '<APP>_READY'}` to the parent; the shell checks the
origin and frame, then answers `{type: '<APP>_AUTH', token, username}`. The token is
never put in a URL. See `src/microfrontends.js` and `src/components/MicroFrontend.js`.
