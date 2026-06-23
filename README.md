# @fbraza/pi-zenodo

A [Pi](https://pi.dev) extension providing [Zenodo](https://zenodo.org) draft
tools for journal article deposits via the Zenodo REST API.

Current v1 scope is draft-only: create Zenodo drafts, retrieve/list depositions,
list licenses, upload article PDFs/files to draft buckets, update validated
journal article metadata, and delete unpublished drafts. Publishing is
intentionally deferred to a later guarded workflow.

Draft-only does not mean sandbox-only. Sandbox is the default test environment;
production can be selected explicitly, but records remain unpublished drafts.

## Layout

```
pi-zenodo/
├── src/                  # Extension entry point + Zenodo tool modules
│   └── tools/            # One registerXxxTool(pi) per Zenodo action
├── skills/zenodo/        # Bundled skill instructions + references
├── package.json          # pi-package manifest (extensions + skills)
└── tsconfig.json         # Editor / type-check support (runtime uses jiti)
```

## Bundled skill

The `zenodo` skill guides the agent through draft-only journal article deposits:

1. read article PDFs,
2. extract candidate metadata,
3. confirm ambiguous or policy-sensitive fields,
4. create/update/upload to a Zenodo draft,
5. retrieve the draft and stop before publish.

## Environments

- **Sandbox:** `https://sandbox.zenodo.org/api/` (default during development)
- **Production:** `https://zenodo.org/api/` (opt-in only)

## Install

```bash
pi install npm:@fbraza/pi-zenodo
# or
pi install git:github.com/fbraza/pi-zenodo
```

## Develop

```bash
npm install
npm test
npm run pack:check
```

## Environment variables

| Variable | Purpose |
|---|---|
| `ZENODO_SANDBOX_TOKEN` | Sandbox access token (default environment) |
| `ZENODO_TOKEN` | Production access token |
