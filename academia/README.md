# Batu's Academia

This is a static, separate library. `batu-academia` remains the source of academic files. No changes to that repository or to GitHub Pages settings are required for browser refreshes.

## Publishing and rights

`publishing-policy.json` is an allowlist applied after discovery. An item is shown only if it is an exact `approvedFiles` entry or within an `approvedPrefixes` directory. `excludedPrefixes` wins over either. The initial exact entries are three files bearing Batu's name in their filenames and three study guides whose title pages identify him as author. Check their authorship and redistribution rights before deployment. Other study guides and third-party materials are intentionally withheld until their rights have been established. Known commercial books and the named instructor manual are explicitly excluded; the exclusions are not a substitute for reviewing every approved collection. Instructor solution manuals and filenames containing textbook are additionally blocked by a conservative filter.

To automatically publish future files, add the exact repository path of a directory containing only materials that may be redistributed to `approvedPrefixes`. Its descendants will appear after the next successful refresh. Never approve a mixed-rights directory. When moving or renaming an approved prefix or individual file, update the policy; permissions do not automatically follow a renamed path. To keep an old document link working, add its previous path as a key and the new approved path as its value in `pathAliases`. Aliases only resolve to documents that are currently approved and present in the catalog. To replace an existing repository file with a legitimate external source, add an object such as `{ "path": "Subject/Course/file.pdf", "url": "https://publisher.example/resource" }` to `externalLinks`. The file must exist in the discovered tree. The entry links to the HTTPS URL and does not expose a raw download in the library.

A public GitHub repository is not proof of permission to republish its contents. Original works retain Batu's rights; other works retain their respective owners' rights. Errata links to the repository issues page.

## Synchronization

The checked-in catalog is a complete point-in-time tree snapshot, containing paths and Git object hashes, not file contents. The browser loads it immediately, optionally restores a newer validated local snapshot, and checks GitHub in the background at most once per hour after a successful check. The browser fetches the current commit and its recursive tree, filters that tree through the local publishing policy, and caches a complete valid response. It retains the previous snapshot on failure, rate limit, timeout, malformed response, or a truncated tree. There is no scheduled server-side update: a visitor must have API access for newer content to be discovered. Fresh browsers can still see the checked-in snapshot if the API is unavailable. No update changes the policy. Git does not track empty directories.

The snapshot can be refreshed manually with `node academia/scripts/sync-academia.mjs` from the website repository. Commit the resulting catalog only when you decide to deploy it. No GitHub Actions workflow is installed because the existing Pages deployment configuration could not be verified, and `GITHUB_TOKEN` commits do not automatically trigger a Pages build. Browser refresh does not require a token or deployment configuration.

## Reading and navigation

Query-string links work on GitHub Pages and can be shared. Search runs locally as you type over visible path and classification metadata, not PDF text. It does not save search terms or put them into URLs. Search fields request that browsers disable form history; previously saved browser entries are outside the library’s control. PDF.js 4.10.38 is vendored under its Apache-2.0 license and loaded only for a PDF; reading progress and one bookmark per path are stored locally. Text and Markdown are shown as plain text, without evaluating HTML. PDF availability depends on the browser reaching GitHub's raw content domain. Use the source or download link if rendering fails.

Run locally with `python3 -m http.server 8765` and open `http://127.0.0.1:8765/academia/`. Run the fixture checks with `node --test academia/tests/*.test.mjs`.
