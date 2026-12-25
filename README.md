# @plasius/game-commerce

Bounded merchant quotes, barter and pure atomic settlement of game units and
stock. Work is tracked in [Task1](https://github.com/Plasius-LTD/game-commerce/issues/1).
Consume only a registry release whose owning main/production CD, provenance and
installed-consumer checks are verified. Candidate archives, unavailable staging
entries and registration markers are never production dependencies. See
[the registration boundary](docs/adrs/0002-temporary-registration-cd-only-releases.md).

Verified usable release: `@plasius/game-commerce@0.0.1`, published by owning
main/production [CD51857494630](https://github.com/Plasius-LTD/game-commerce/actions/runs/51857494630).
Exact registry bytes, signed source/workflow provenance, eight installed archive
and registry consumer cases each, strict ESM/CJS types and full audits0 pass.
The temporary registration stage was rejected and the staging list verified empty.
All usable publication continues through CD; the provider marker is not a release.

The host supplies catalogue, prices, rational pricing policy, limits and time.
This runtime composes released Schema validation and inventory movement; it does
not own world content, actor authority, dialogue, authentication, persistence or
sitewide Tokens. Prices and balances are opaque game units, with no real-money
or Token conversion. A quote is not an authenticated authorization token.

## Runtime contract

`createTradeEngine({catalogue, prices, policy})` compiles bounded immutable host
configuration. `quote(request, {merchant, revision, now})` returns a bounded
buy/sell/barter counteroffer without effects. `parseQuote(value)` validates a
restored quote. `settle(state, quote, now)` returns both new immutable parties and
one ledger revision increment, or a controlled failure with no partial effects.
Success is `{ok: true, state}`; a business failure is `{ok: false, reason, party}`,
where party is source/player, destination/merchant, both, or null for an offer
fence. Invalid structure throws fixed `CommerceInputError`. Inputs and host
configuration remain detached; outputs are immutable.

Policy supplies trade quantity, offered-unit, balance, priced-stock and revision
ceilings, quote lifetime, minimum buy ratio and per-unit sell ratio. Minimum buy
total rounds upward; per-unit sell value rounds downward before multiplication.
Barter credits use that sell value. Inventory owns actual stock movement and
both final capacities; callers own explicit acceptance and durable commit.
The [independent workshop consumer](fixtures/consumer/consumer.test.mjs) and
[strict ESM/CJS declarations consumer](fixtures/consumer/consumer.mts) exercise
the real installed API without world content. Initial priced stock and balances
must satisfy the configured host ceilings; overfull pack admission follows the
inventory runtime's non-increasing-usage rule.

## Development and tests

Use Node24+ and npm. The source delivery defines `npm ci`, `npm run typecheck`,
`npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` and
`npm run pack:check`. Tests must precede runtime implementation; see
[the requirement strategy](tests/README.md). Require all runtime source in
combined LCOV and at least80% coverage, full dependency/consumer audits,
independent installed ESM/CJS/type consumers and an exact packed contract.

Required governance/legal files, `.nvmrc` and `.npmrc` derive from immutable
Schema main51c5fe7628773f46becbe5ae6de4c95b7ffb91fc. Runtime prerequisites are
verified `@plasius/schema@1.5.9` and `@plasius/game-inventory@0.2.0`; their source
and release remain with their owners. See [the design](docs/design/merchant-settlement.md)
and [the decision](docs/adrs/0001-merchant-settlement.md).

Usable publication must be owning main `cd.yml` / `production` OIDC after exact
source CI. Verify registry bytes, signatures/provenance and installed consumers
before adoption. First registration requires its own concrete owner admission;
no local usable publication, placeholder release, publishing token or weakened
gate is permitted. Hosted access inherits the disabled family flag and remains
separate from this pure library.
