---
name: github-endpoint-semantics
description: Report the actual REST endpoint and filters instead of inventing a repository-wide conclusion.
---

# Endpoint semantics and bounded claims

GitHub's repository issues list endpoint can include pull requests. Count its
array entries as endpoint results. Do not label that number "pure issues".
The pulls list endpoint has a different result scope. Preserve state, labels,
assignee, and other query filters in the source URL when preparing evidence.
Two lists with different filters do not provide an exhaustive repository view.

This pack deliberately does not remove entries with pull_request metadata from
an issues response. It returns endpoint=issues and the original observed number
sequence. A downstream assistant must choose its wording to match that scope.

An open issue is a workflow state. It does not show that a bounty remains funded,
that an existing PR is absent, that a maintainer has accepted an entrant, or that
the entrant will receive money. Those are separate claims requiring original
terms and explicit maintainer evidence. A useful report says what it observed,
the observation time, what is missing, and the next read that resolves the gap.

Official reference: https://docs.github.com/en/rest/issues/issues#list-repository-issues
Official pagination guide: https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api
The executable fixtures are synthetic and do not describe any real maintainer.
