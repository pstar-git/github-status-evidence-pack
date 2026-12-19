# GitHub Status Evidence Pack

An original Apache-2.0 Knowledge Pack for assistants reporting public GitHub
issue and PR list observations. It turns a common reporting mistake into a
small executable contract: request failure means unknown, a page is bounded
evidence, and a final page is not automatically the full query.

The pack includes five original skills, a dependency-free offline evaluator,
24 independent synthetic cases, and a real pinned stdio MCP search with
portable receipt verification and citation. It makes no live GitHub requests.

## Concrete behavior

| Observation | Output |
| --- | --- |
| HTTP 200, empty array, first page, confirmed no next | Known pageCount=0 and totalCount=0 for the supplied query/time |
| HTTP 403, timeout, unsupported body, invalid or duplicate number | Unknown; pageCount/items/totalCount are null; CLI exit 2 |
| Valid page with more pages, or a later final page | Known pageCount; totalCount=null; completeness=partial |
| Valid body with missing or inconsistent pagination | Known pageCount; totalCount=null; completeness=unknown |
| Issues endpoint containing a pull request | Both entries retained; endpoint=issues; not a pure-issue count |

`pageCount` is the count of entries on this page, not the number of pages.
`totalCount` is defined only for a confirmed first and only page. The evaluator
accepts supplied capture metadata; it does not authenticate transport or time.
An open issue does not establish bounty eligibility, funding, or payment.

## Use the offline model

Node.js 20 or later; no installation is required for this repository's tests.

```sh
npm test
node src/cli.mjs fixtures/single-page.json
```

The CLI reads one saved JSON envelope and hashes its exact bytes. Supported
sources are public `https://api.github.com/repos/{owner}/{repo}/issues` and
`.../pulls` list URLs with optional query filters. It preserves known page
evidence when pagination is missing. It does not parse HTML, GraphQL, search
responses, detail endpoints, assignments, or multiple-page collections.

Read [the fixture contract](fixtures/README.md),
[the original skill sources](skills/decision-oracle/SKILL.md), and
[the evaluator](src/evidence.mjs).

## Reproduce the Knowledge Image and MCP receipts

Build the required runtime from the pinned public Knolo source. Use a Node
version supported by those packages; recorded validation uses Node 24.11.1.
The unrelated openclaw workspace declares a newer engine; it is not built or
used by this pack. Lifecycle scripts are disabled during installation.

```sh
git clone https://github.com/HiveForensics-AI/knolo-core.git ../knolo-core
git -C ../knolo-core checkout b3357923004169f7f20873fe5282ff192718eacd
cd ../knolo-core
npm ci --ignore-scripts --workspace @knolo/core --workspace @knolo/box --workspace @knolo/mcp --workspace @knolo/tools --workspace @knolo/cli --workspace @knolo/exchange --include-workspace-root
npm run build --workspace @knolo/core
npm run build --workspace @knolo/box
npm run build --workspace @knolo/mcp
npm run build --workspace @knolo/exchange
cd ../github-status-evidence-pack
npm run build
npm run verify
npm run verify:retrieval
```

Set `KNOLO_REPO` to an absolute checkout path if it is not the adjacent
`knolo-core` directory. The scripts use Node child processes directly, so they
also run in PowerShell. No POSIX shell commands are used in the pack scripts.

The builder creates a fresh publisher under `.work/`, explicitly selects only
the skills scope, builds/verifies/exports with Apache-2.0, and rejects export
findings or overrides. It never selects memory or transcript roots. It does
not use `--allow-private` or `--allow-findings`.

The verification script performs these real operations:

1. Rebuild in a second clean publisher directory and compare image bytes and
   both pins. Receipt timestamps are not expected to be deterministic.
2. Generate a separate reader config with SHA-256, stateRoot, policy, agent
   allowlist, and principal `box:reader`; search `unknown counts` over stdio MCP.
3. Run `knolo receipt export --redact`, `knolo receipt verify`, and
   `knolo receipt cite` against the exact image.
4. Flip a byte in a temporary image and require receipt verification to fail;
   require an MCP mount with a wrong SHA-256 pin to fail.
5. Run the offline tests and record the fixture digest and actual outputs.

All local configs/audit files stay in ignored `.work/`. Public receipts omit
the caller; the query itself is public. Repeated runs publish new temporary
receipts and replace only this repository's generated verification artifacts.

## Verification artifacts

| Pin | Value |
| --- | --- |
| Scope | `skills` |
| SHA-256 | `0e76e60dd33f1b63989a0e6489ccb685f26b1b752994f1c9d529ac0b59a49e3c` |
| State root | `sha256-4395ef50d3338a0aad8920f55f0dea0b8f1ff699c04700d4e3e17f93937f6cd0` |
| Image | 17,632 bytes, 10 chunks |

The committed `verification/skills.v5` and `verification/pins.json` identify the
pack. `build-result.json` records package versions and the upstream revision.
`summary.json` records exact command exits, both pins, the actual query, and
receipt ID. `search.receipt.json`, `search.verify.json`, and
`verified-answer.json` are portable output from the CLI. `tamper-result.json`
and `wrong-pin-result.json` record expected rejections. `fixture-results.json`
and `tests.stdout.txt` record the offline checks.

A receipt proves integrity and query replay against this guidance. It does
not prove a live GitHub status or the truth of a supplied capture. This is a
competition submission, not an accepted contribution, award, or payment.

## Verify the actual retrieved guidance

`npm run verify:retrieval` adds five real MCP query cases against the committed
image. Three questions must return one matching source and the expected guidance
sentence in the same excerpt. The smoke independently opens the pinned image,
checks the object's source metadata, and reconstructs the exact returned byte
range. Every case separately exports, verifies, and cites a redacted receipt.

| Query | Required retrieval outcome |
| --- | --- |
| `coerce null zero` | `all`, known-zero guidance, including "Never coerce null to zero in a report." |
| `Link header capture` | `all`, page-boundary guidance, including the instruction about omitted Link-header capture |
| `bounty funded` | `all`, endpoint-semantics guidance, including the limits of an open issue |
| `xylophone marmalade quasars` | `none`, zero hits, a valid receipt, no evidence |
| `coerce marmalade` | `partial`, one hit from known-zero, partial evidence |

The last case exercises MCP's automatic fallback when only some query terms
match. Its valid receipt and allowed authorization do not turn it into an
exact answer. No-evidence, partial-evidence, and expected-guidance outcomes are
recorded separately from receipt integrity in `verification/retrieval/summary.json`.
The original image and original demonstration receipts are preserved.

## License, authorship, and AI disclosure

Apache-2.0; see [LICENSE](LICENSE) and [NOTICE](NOTICE). The guidance, evaluator,
fixtures, and verification orchestration are original. The Box/MCP workflow is
adapted with attribution from Knolo's existing Windows Node CI example.
All examples use synthetic data. No private repository data, credentials,
memory, or conversation transcripts are included.

AI assistance was used to author the guidance, implement the evaluator and
scripts, generate synthetic fixtures, run tests, and independently review the
contract. The submitting human-owned account is `pstar-git`. No external model
calls occur at runtime. The pack is offered under Apache-2.0.
