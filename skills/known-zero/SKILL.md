---
name: github-known-zero
description: Preserve unknown counts when a public GitHub list request fails or has an unsupported body.
---

# Known zero and unknown evidence

A status assistant must distinguish a successful empty page from a failed request.
The string "0" in a toolbar, an HTTP error, a connection reset, and a missing body
do not establish zero issues or pull requests. Record pageCount and totalCount as
null when the body has not been established. Never coerce null to zero in a report.

The offline contract in this pack accepts one saved public REST list observation.
It requires a supported api.github.com repository list URL, an ISO UTC capture
time, HTTP 200, an array body, and a positive safe integer number for every item.
A Boolean number, zero, a fractional number, duplicate number, null item, or
object body makes the entire observation unknown. Optional titles, assignments,
and links are not inferred when absent. The model returns only observed numbers.

Example: HTTP 200 and body [] means pageCount=0. With a confirmed first and only
page, totalCount=0. HTTP 403 and {"message":"rate limit"} means both counts=null.
The latter must be reported as "status unknown; request failed", with its error
evidence retained separately. Retrying does not rewrite the failed capture.

Run `npm test` for synthetic known-zero, request-error, and malformed-body cases.
This contract validates supplied structure; it does not authenticate an HTTP
capture or support GitHub HTML, GraphQL, search results, or private repositories.
