---
name: zenodo
description: Prepares, validates, uploads, and manages draft Zenodo journal article deposits from PDF files. Use when creating Zenodo draft records for publications or article PDFs.
allowed-tools: Read, WebFetch, WebSearch, zenodo_create_draft, zenodo_get_deposition, zenodo_list_depositions, zenodo_list_licenses, zenodo_upload_file, zenodo_update_metadata, zenodo_delete_draft
starting-prompt: Prepare a Zenodo journal article draft from provided PDF files, extract and confirm candidate metadata, upload to sandbox by default, and stop before publish.
---

# Zenodo Journal Article Drafts

Use this skill to prepare **unpublished draft Zenodo deposits for journal article PDFs**.

This skill is intentionally conservative: it can create and manage drafts, but it cannot publish records. Publishing is deferred to a later guarded workflow.

Draft-only and sandbox are separate concepts:

- `sandbox` is Zenodo's test environment and is the default.
- `production` is the real Zenodo service and must be explicitly requested.
- `draft-only` means the record remains unpublished. Draft-only operations can happen in sandbox or production.
- A production draft is still a real Zenodo account action, even though it is unpublished.

## Hard Rules

- Default to `environment: "sandbox"` unless the user explicitly requests production.
- If the user requests `environment: "production"`, state clearly that this creates or modifies a real unpublished Zenodo draft.
- Do not publish. No publish tool exists in v1.
- Do not write local files, receipts, manifests, or transformed metadata files.
- Use local files read-only, except for remote Zenodo API actions through the Zenodo tools.
- Never guess access rights, license, embargo date, access conditions, publication date, or grant IDs.
- Treat PDF extraction as candidate metadata, not truth.
- Confirm unresolved or policy-sensitive metadata with the user before calling `zenodo_update_metadata`.
- Use only Zenodo-native article metadata:
  - `upload_type: "publication"`
  - `publication_type: "article"`
- Do not use this v1 workflow for datasets, software, model artifacts, posters, or presentations.

## Available Zenodo Tools

- `zenodo_create_draft`: create an unpublished draft deposition.
- `zenodo_get_deposition`: retrieve a draft/deposition for verification and preflight.
- `zenodo_list_depositions`: find existing drafts or recover interrupted workflows.
- `zenodo_list_licenses`: inspect valid Zenodo license identifiers.
- `zenodo_upload_file`: upload a local file to a draft bucket, deriving the bucket from the deposition ID.
- `zenodo_update_metadata`: validate and update journal article metadata on an unpublished draft.
- `zenodo_delete_draft`: delete an unpublished draft after explicit user request.

All mutating tools are draft-only and fail closed unless Zenodo confirms the deposition is an unpublished draft.

## Standard Workflow

1. Read the user-provided article PDF(s).
2. Extract candidate metadata from visible article text and embedded metadata if available.
3. Present a concise confirmation table before updating Zenodo metadata.
4. Ask only for missing, ambiguous, or policy-sensitive fields.
5. Create or identify a Zenodo draft, defaulting to sandbox unless production was explicitly requested.
6. Upload the PDF file(s).
7. Update metadata.
8. Retrieve the deposition with `zenodo_get_deposition`.
9. Present a preflight summary and stop.

Do not combine these steps into an implicit publish workflow.

## Required Metadata for Journal Articles

Prepare this minimum metadata object:

```json
{
  "upload_type": "publication",
  "publication_type": "article",
  "title": "...",
  "publication_date": "YYYY-MM-DD",
  "creators": [
    {
      "name": "Family, Given",
      "affiliation": "optional",
      "orcid": "optional"
    }
  ],
  "description": "Article abstract.",
  "access_right": "open|embargoed|restricted|closed"
}
```

Conditional fields:

- `license` is required when `access_right` is `open` or `embargoed`.
- `embargo_date` is required when `access_right` is `embargoed`.
- `access_conditions` is required when `access_right` is `restricted`.

Optional article fields to include when confidently extracted or confirmed:

- `doi`: publisher DOI for the deposited article.
- `journal_title`
- `journal_volume`
- `journal_issue`
- `journal_pages`
- `keywords`
- `language`, e.g. `eng`
- `grants`, only as confirmed Zenodo/OpenAIRE IDs like `{ "id": "10.13039/501100000780::283595" }`

See `references/zenodo_article_deposit_reference.md` for endpoint and field details.

## PDF Extraction Guidance

Prefer visible article text over embedded PDF metadata. Embedded PDF metadata is often stale, incomplete, or produced by publisher systems.

When extracting:

- Preserve author order.
- Convert names to `Family, Given` only when clear.
- Ask when author inversion is ambiguous.
- Map affiliations to authors only when clearly indicated.
- Prefer the DOI from the first page, article header, or article information block.
- Avoid DOIs from the reference list.
- Prefer the article publication date or online publication date.
- Do not use received or accepted dates as `publication_date`.
- If only a publication year is available, ask whether to use `YYYY-01-01` or provide the exact date.
- Use the abstract as `description`; remove redundant “Abstract” headings and publisher boilerplate.

If the PDF appears scanned or `Read` cannot extract usable text, stop and ask the user for OCR text or the required metadata.

## Access Rights and License

Access rights and license are policy/legal choices. Do not infer them from a DOI or from the mere existence of a PDF.

If the PDF says it is open access, present that as a suggestion, not a decision. Use `zenodo_list_licenses` when the user needs a valid license identifier.

Common examples:

- `access_right: "open"` with `license: "cc-by-4.0"` when confirmed.
- `access_right: "closed"` when the PDF can be archived privately but files should not be public.
- `access_right: "embargoed"` only with a confirmed `license` and `embargo_date`.
- `access_right: "restricted"` only with confirmed `access_conditions`.

## Grants and Funding

Zenodo `grants` expects structured OpenAIRE grant IDs, not free-text funding statements.

Do:

- Extract funding statements as candidates.
- Add `grants` only when the exact Zenodo/OpenAIRE grant ID is confirmed.
- Ask the user to provide exact IDs or choose to omit grants.

Do not:

- Invent grant IDs.
- Guess funder DOI prefixes from acronyms.
- Add a free-text `awards` field.
- Put funding acknowledgements into `notes` automatically.

## Preflight Summary

After uploading files and updating metadata, always call `zenodo_get_deposition` and report:

- environment
- deposition ID
- draft URL if available
- title
- creators
- DOI
- publication date
- access right and license
- uploaded filenames, sizes, and checksums if available
- unresolved or omitted metadata, especially affiliations and grants

End by stating that the record is a draft and has not been published.
