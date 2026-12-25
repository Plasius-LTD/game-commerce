# ADR0001: Compose merchant settlement over existing public runtimes

Status: Accepted; runtime implemented and release verified. Task1 under siteStory2661 /
Feature2637, inherited `hearthward.family-playtest.enabled` disabled.

Merchant quote/counteroffer/expiry and atomic game-unit settlement are reusable
behavior distinct from world prices/prose, inventory allocation and sitewide
Tokens. Implement the actual runtime here. Reuse released Schema1.5.9 strict
snapshots/validators and inventory0.2.0 owner-specific exchange assessment.
No private generic copy, relaxed capacity or partial transfer is admitted.

Explicit host policy supplies rational buy/sell pricing and bounds; no world
defaults enter the package. Quotes change nothing. Recompute price fairness and
check current merchant, revision and expiry when accepting an untrusted quote.
The host must bind an issued quote to authorized explicit acceptance; this pure
kernel cannot authenticate an offer, caller, storage snapshot or world effect.

Keep stock/business-limit, funds and final-capacity failure priority. Use the
owning inventory executor once, with both real capacities. A capacity failure
may be deferred until funds checks complete but no partial snapshot is exposed.
Return both immutable stock/balance states and one ledger revision increment,
or a controlled failure. Host authorization and durable compare-and-commit are
separate. Do not introduce Token conversion or real-money accounting here.

Schema `unknownFields: 'reject'` supplies bounded detached input snapshots,
accessor/prototype/cycle protection and declared object-array validators. Use
its provided-field context to reject supplied entity type/version fields and
map invalid input to one fixed non-reflecting error. Business pricing invariants
belong here; inventory remains the authority for stock/capacity arithmetic.

Tests precede source; maintain packed independent consumers, strict ESM/CJS
types, complete LCOV80%+, audits, source/main CI and approved main/production CD.
New registration needs a concrete admitted pipeline archive; another package's
temporary staging approval is not a general publishing exception. No usable
local publication, candidate production alias, token fallback or lowered gate.
