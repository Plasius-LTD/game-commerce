# TDR0001: Bounded game units and deterministic price transitions

Use at most256 catalogue/priced kinds and inventory's80-character opaque IDs.
At most1,000,000 items per trade or priced-stock kind; unit price0–1,000,000;
offered units and balances0–1,000,000,000,000; ratios have numerator0–denominator
and denominator1–1,000,000. Quote lifetime is1–86,400,000ms. Revisions and times
are nonnegative safe integers. Guard revision/time increments before returning
new state. Validate host policy within these bounds and require maximum listed
trade value to fit the configured offered-unit ceiling.

Use exact integer intermediates for ratio multiplication, returning safe-integer
numbers only. Minimum buy total is ceiling(unitPrice*quantity*ratio). Sell total
is floor(unitPrice*ratio)*quantity. Barter credit uses the same per-unit sell
rounding. A provided offer is bounded; buy/barter require at least their minimum,
sell accepts at most the configured sell total. Counteroffer metadata has no
authority to execute an effect.

Requests are buy/sell/barter of priced kinds; barter's given kind differs from
the received kind. No extra give row is allowed on buy/sell. Quotes contain the
agreed amount, merchant, ledger revision, expiry and counteroffer flag. Issuance
changes nothing and reserves no goods. Callers authenticate and store issued
offers/acceptance; plaintext quote fields are not proof of provenance.

Settlement first validates bounded input, then ledger revision/exhaustion,
expiry/merchant and price fairness. Inventory assesses gross outgoing stock and
actual final capacity atomically. Commerce enforces additional priced-stock
business ceilings and purse bounds. Preserve stock, funds, capacity priority;
report affected source/destination/both where relevant without exposing IDs.
New balances and both stock snapshots are returned together only on success.

Use fixed Schema registration names so repeated compilation cannot grow an
unbounded registry. Shared schemas have fixed structural bounds; each compiled
engine retains its own detached configuration. Creating another engine cannot
change the earlier engine's policy.
Public methods receive time explicitly and perform no I/O, randomness or clock
reads. Caller input bytes must be bounded before parsing; Schema provides its
own bounded strict-snapshot traversal in addition to domain row limits.
