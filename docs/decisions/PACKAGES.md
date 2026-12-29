# Package names

Nothing is published yet. All names returned 404 (free) on the registries on 2026-12-29.

| Package | Registry | Folder |
| --- | --- | --- |
| `weatherwarden` | npm | `clients/typescript` |
| `weatherwarden` | PyPI | `clients/python` |
| `weatherwarden-mcp` | npm | `mcp/server` |

Unscoped npm names, because a `@weatherwarden/` scope needs an npm organisation first.
A free name can be taken by anyone until it is published.

## Before the first publish

- npm: remove `"private": true`, then `npm publish` from the folder.
- PyPI: remove the `Private :: Do Not Upload` classifier, then `python -m build` and upload.

CI runs the dry runs (`npm pack --dry-run`, `python -m build`) on every pull request.
