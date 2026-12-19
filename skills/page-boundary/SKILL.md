---
name: github-page-boundary
description: Keep one observed list page separate from a complete query result.
---

# Page boundary and query totals

One page is evidence of the items returned on that page. A visible pageCount is
not automatically the query total. Preserve the request URL, observedAt, page
number, and whether a next page was established from the capture. Do not guess
next=false from a failed or omitted Link-header capture.

The offline model's totalCount is defined only for a first page with a confirmed
next=false. A first page with next=true is partial. A final page with page=3 and
next=false is also partial: pages one and two are absent from this observation.
Missing or invalid page metadata leaves completeness unknown while retaining a
valid pageCount. An unrelated totalCount field in a caller's JSON is ignored.

Even complete means complete for this supplied single response and query, at the
claimed capture time. It does not establish the current state of a repository.
The model does not aggregate multiple pages. If a collector later adds that
feature, it must bind the same endpoint and filters, retain each raw capture,
detect duplicate/missing pages, and describe changes during pagination.

Example: page=1,next=true,25 observed entries yields pageCount=25,totalCount=null.
page=4,next=false,2 observed entries yields pageCount=2,totalCount=null. Never
announce "the repository has two open PRs" from the second observation alone.
