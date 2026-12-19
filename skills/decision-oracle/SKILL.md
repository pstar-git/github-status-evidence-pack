---
name: github-decision-oracle
description: Apply executable synthetic cases to avoid overstating a GitHub status observation.
---

# Decision oracle for a status assistant

The fixtures use invented numbers and a fixed observation time. They are small,
independent expectations for the offline model, not copied GitHub responses.
Use these decisions when writing the next action in a status report.

| Supplied evidence | Decision | Report and next read |
| --- | --- | --- |
| HTTP 200, [], page 1, no next | known, pageCount 0, totalCount 0 | Zero returned entries for the captured endpoint/filter/time. Read again to establish current status. |
| HTTP 200, [101,102], page 1, next exists | known, pageCount 2, totalCount null, partial | Two observed entries; more pages remain. Capture the next page with the same filters. |
| HTTP 200, [103], page 3, no next | known, pageCount 1, totalCount null, partial | Final page observed; earlier pages absent. Do not treat one as the full count. |
| HTTP 403 or 429, error object | unknown, all counts null | Request failed. Retain status/error and follow the server's retry information outside this offline model. |
| Transport reset, body [] | unknown, all counts null | An empty placeholder cannot override a failed capture. Obtain a new response. |
| HTTP 200, [{number:true}] | unknown, all counts null | Invalid identity. Preserve source bytes and inspect the collector. |
| HTTP 200, valid list, missing next metadata | known pageCount, totalCount null, completeness unknown | Page contents established, complete query not established. Inspect header capture. |
| Valid first-page body, URL says page=2 | known pageCount, totalCount null, completeness unknown | URL and pagination disagree. Resolve provenance before publishing a total. |

`fixtures/cases.json` expands these into executable cases for missing bodies,
invalid IDs, duplicates, provenance, both list endpoints, and query metadata.
`verification/fixture-results.json` records actual decisions with the fixture
digest. The CLI returns exit 2 for an unknown observation and exit 0 for a known
page, including a partial page. Check completeness separately from exit status.

Nothing in this oracle assigns an issue, determines whether a PR is eligible,
or confirms a payment. Those decisions require separate public terms and
maintainer evidence. The MCP receipt proves which pinned guidance was returned.
