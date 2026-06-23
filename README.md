# @fbraza/pi-zenodo

A [Pi](https://pi.dev) extension providing [Zenodo](https://zenodo.org) tools for
uploading and publishing research outputs (publications, datasets, model
artifacts, posters, software, etc.) via the Zenodo REST API.

> Scaffolding stage — tools and skill content are not yet implemented.

## Layout

```
pi-zenodo/
├── src/                  # Extension entry point + tool modules (TODO)
│   └── tools/            # One registerXxxTool(pi) per Zenodo action (TODO)
├── skills/zenodo/        # Bundled SKILL.md + references/ (TODO)
├── package.json          # pi-package manifest (extensions + skills)
└── tsconfig.json         # Editor / type-check support (runtime uses jiti)
```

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
