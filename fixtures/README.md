# Synthetic evidence fixtures

These 24 cases are original, fully synthetic offline data. The owner, repository, titles, responses, and item numbers are invented; no real maintainer data, live API responses, or bounty status is included. Every observation is fixed at `2026-12-19T00:00:00Z`.

`cases.json` is a top-level array of `{ name, input, expect }`. Each `input` is a GitHub REST list-evidence envelope. Each `expect` is a partial assertion: consumers should compare only its listed fields and may retain additional explanatory output. Reasons are stable codes, not prose assertions.

The accepted list sources are `https://api.github.com/repos/{owner}/{repo}/issues` and `https://api.github.com/repos/{owner}/{repo}/pulls`, optionally with a query. HTTP 200, no transport error, an array body, and unique positive safe-integer item numbers establish known current-page evidence. Boolean, missing, zero, negative, fractional, and unsafe numbers are separately tested.

`pageCount` means the number of entries on the observed page. It does not mean the number of pages. An issue-list entry can be a pull request: the mixed issue/PR fixture keeps both numbers, and its count is an issue-list entry count, not a pure-issue count.

A valid `pagination.page === 1` with `pagination.next === false` establishes a complete single-page list and `totalCount === pageCount`. A later last page is partial evidence, as is a page with a next page. Missing or invalid page information, missing/null next information, or a query page that is invalid or conflicts with `pagination.page` leaves completeness unknown while preserving known page evidence. Extra `total` and `totalCount` input fields are deliberately contradictory and must not be used to infer a total.

The independent review cases cover:

- Complete pulls, mixed issues/PRs, an empty list, and ignored extra totals.
- A first page with a next page, a later last page, absent/null/invalid pagination, and conflicting/invalid query pages.
- Invalid origin, transport failure with HTTP 200, HTTP 403/404, and object/null bodies.
- Each invalid-number category and a repeated number on the same page.

Expected unknown observations expose neither items nor counts. Stable reason codes used here are `invalid-provenance`, `transport-error`, `http-error`, `invalid-body`, `invalid-item`, `duplicate-number`, and `observed-page`.

The fixtures require no network access. They can be parsed and asserted against a local implementation; do not replace the synthetic data with live evidence.
