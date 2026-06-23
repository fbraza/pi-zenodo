# Zenodo Article Deposit Reference

This reference supports the `zenodo` skill. It summarizes the Zenodo API surface used by the bundled tools.

## Environments and Tokens

| Environment | Base URL | Token variable |
|---|---|---|
| Sandbox | `https://sandbox.zenodo.org/api` | `ZENODO_SANDBOX_TOKEN` |
| Production | `https://zenodo.org/api` | `ZENODO_TOKEN` |

Sandbox and production use separate accounts and tokens. Sandbox is the default test environment. Production is the real Zenodo service.

“Draft-only” is independent of environment: a draft is unpublished, but a production draft still belongs to the user's real Zenodo account.

Use bearer-token authentication only:

```http
Authorization: Bearer <token>
```

For v1 draft operations, the token needs `deposit:write`. Future publish actions require `deposit:actions`, but publishing is not available in v1.

## Tool-to-Endpoint Mapping

| Tool | Endpoint |
|---|---|
| `zenodo_create_draft` | `POST /deposit/depositions` |
| `zenodo_get_deposition` | `GET /deposit/depositions/:id` |
| `zenodo_list_depositions` | `GET /deposit/depositions` |
| `zenodo_list_licenses` | `GET /licenses/` |
| `zenodo_upload_file` | `GET /deposit/depositions/:id`, then `PUT {links.bucket}/{filename}` |
| `zenodo_update_metadata` | `GET /deposit/depositions/:id`, then `PUT /deposit/depositions/:id` |
| `zenodo_delete_draft` | `GET /deposit/depositions/:id`, then `DELETE /deposit/depositions/:id` |

The mutating tools check that `submitted === false` before upload, update, or delete.

## Journal Article Metadata Shape

Required fields:

```json
{
  "upload_type": "publication",
  "publication_type": "article",
  "title": "...",
  "publication_date": "YYYY-MM-DD",
  "creators": [{ "name": "Family, Given" }],
  "description": "Abstract text.",
  "access_right": "open"
}
```

Conditional fields:

- `license` for `open` or `embargoed` records.
- `embargo_date` for `embargoed` records.
- `access_conditions` for `restricted` records.

Useful optional fields:

- `doi`
- `journal_title`
- `journal_volume`
- `journal_issue`
- `journal_pages`
- `keywords`
- `language`
- `grants`

## File Upload Constraints

The upload tool uses Zenodo's bucket upload API from `deposition.links.bucket`.

Constraints enforced locally:

- local path must be a regular file
- remote filename must not contain path separators
- maximum 50 GB per file
- maximum 100 files per deposition
- bucket URL is derived from Zenodo, not supplied by the user

## Draft-only Safety

Published Zenodo records are difficult or impossible to modify in-place, especially files. v1 therefore intentionally stops at draft preparation.

Use the preflight summary in `SKILL.md` before any later publishing workflow is considered.
