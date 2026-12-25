# Requirements before implementation

Define failing executable cases before adding runtime code:

- Buy/sell/barter default and explicit offers, counteroffers, zero-unit values,
  exact rational rounding, per-unit sell credit and coherent policy bounds.
- Every malformed/oversized/duplicate/unknown kind, quantity, ratio, purse,
  revision and time; unsafe arithmetic, system type/version spoofing, extra
  fields, arrays/prototypes/accessors/cycles and fixed non-reflecting errors.
- Quoting changes nothing; restored quotes are bounded, stale/expired/mismatched
  offers and unfair prices fail; an issued offer remains host-authorized data.
- Stock availability and business ceilings precede funds, then final capacity;
  source/destination/both failures, overfull non-increase and valid full-pack
  swaps preserve both original parties on failure.
- Success returns detached immutable balances and inventory snapshots with one
  ledger increment; replay cannot commit twice. Creating another engine or
  mutating caller configuration cannot alter an earlier engine's policy.
- A neutral workshop/assembly consumer uses the actual packed ESM/CJS runtime
  and declarations; include full audits and reject unintended/bundled packages.

Retain shared tooling tests and require every runtime source in combined LCOV,
at least80% coverage, strict types/lint/build/privacy/packed exports. Qualification
also compares installed candidate and registry implementations with captured
original host outcomes before any private adapter edit. Root runtime adoption
requires source/main CI, approved CD, registry/provenance/signatures, consumer
verification and temporary-registration cleanup. No live inference/audio quality
is inferred from synthetic tests.
