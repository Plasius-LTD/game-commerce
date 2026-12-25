# Merchant quote and settlement runtime

Task1 / Story Plasius-LTD/plasius-ltd-site#2661 / Feature#2637. Inherit disabled
`hearthward.family-playtest.enabled`; library imports grant no access.

Compile `{catalogue, prices, policy}` with explicit bounds and rational pricing.
Catalogue contains inventory item definitions; prices are `{kind, unitPrice}`
for a nonempty subset of known kinds. Keep configuration detached and immutable.
Use Schema strict validation and inventory stock/admission; no new validation
engine, stock allocator, wallet service or world-content dependency.

Requests contain mode, kind, quantity, optional offeredUnits and a barter-only
give row. Quote context supplies merchant, revision and now. Quotes contain
mode/kind/quantity, agreed amount, merchant, revision, expiresAt, counter and an
optional give row. Quoting has no effects; parsing restored quotes never grants
authority. Current ledger revision/expiry and recomputed price fairness fence
settlement, while the host authenticates the issued offer and acceptance.

TradeState contains revision and player/merchant parties; each party has an
inventory StockSnapshot and bounded balance. Player is inventory source and
merchant destination. Buy moves destination-to-source, sell source-to-destination;
barter moves distinct kinds both ways. Invoke released assessExchangeStock with
current fenced snapshot revisions and actual capacities. Additional priced-good
quantity ceilings are business policy, measured through the existing inventory
API rather than a duplicate aggregator. Preserve stock/funds/capacity failure
priority and return no partial effects. Success returns detached immutable party
states and one ledger revision increment; the host commits atomically.

No world identities, prices, roles/range, dialogue/help, renderer, network,
provider or persistence implementation belongs here. No conversion to Tokens
or real money is supported. Host adapters retain authored policy and prose,
saved shapes, simulation authority and explicit spoken acceptance.

Creation baseline is immutable Schema51c5fe76, including legal/governance and
runtime/tooling configuration. Verified runtime dependencies: Schema1.5.9 at
source51c5fe76/mainCI51773664183/CD51773896313 and inventory0.2.0 at sourceca4f4f33/
mainCI51829628087/CD51829814041. Exact registry/artifact/signatures/provenance,
independent ESM/CJS/types and full audits0 are qualified before consumption.
Preserve other developers' source and gates. See tests/README.md for tests-first
requirements and README for release/adoption gates.
