---
name: github-provenance-and-receipts
description: Bind saved observations and queried guidance to bytes while keeping integrity separate from truth.
---

# Provenance, errors, and receipts

Record the exact source URL and UTC observation time beside a saved response.
Keep transport failure distinct from HTTP failure: a timeout has no confirmed
response body. A successful retry is a new observation, not permission to turn
the earlier error into an empty result. Preserve raw captures locally when the
data is public and appropriate to retain; redact credentials before sharing.

`node src/cli.mjs fixtures/single-page.json` hashes the exact supplied envelope
bytes as inputSha256. This identifies the input reviewed by the offline model.
It cannot prove that someone actually fetched the URL or that the timestamp is
accurate. The model accepts claims of provenance, not authenticated transport.

The Knowledge Image has separate byteSha256 and stateRoot pins. Mount both pins
before an MCP search. Export the resulting query receipt with --redact, verify
it against the exact image, and cite the verified bundle. Keep an error receipt
when a changed byte is rejected. A receipt binds the query and replay to this
pack's guidance. It does not prove a GitHub status or guarantee a bounty payout.

Do not add private repository content, memory, conversation transcripts, or
tokens to the pack. Its publisher config enumerates skills only; memory and
transcripts have no roots. The export must succeed without --allow-private or
--allow-findings. The original fixtures use example/project and invented IDs.
