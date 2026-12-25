# ADR0002: Temporary exact-archive registration, then CD-only releases

Status: Accepted; trusted publisher enrolled, usable release pending,
2026-12-25. Task1 under siteStory2661 / Feature2637; host rollout disabled.

The owner authorized continuing the reviewed commerce first-registration process:
temporarily stage the exact verified archive, bind its owning CD publisher,
confirm the usable CD release and delete the stage. This exception covers this
package and archive only. It does not authorize a local usable release, stored
publishing credential, placeholder release, stage approval or another package.

Source PR2/head c8cd1ba5352189de0e148d7a302b4f59a01d2114 passed CI51834274756;
main9c4d89bb142a1182122d607f022d7152faf4e213 passed CI51834627622. Read-only
[pack51835226874](https://github.com/Plasius-LTD/game-commerce/actions/runs/51835226874),
attempt1 at that exact main, produced archive17866953441 with SHA256
`203cda0f0dcaf875c2cf42f82c640a58a2376fbe426e87793d39b44e2e025a4b`.
Source/main CI, exact archive/SBOM, installed ESM/CJS/types, full audits0 and
original-host quote/settlement vectors passed before this registration action.

That exact archive was staged with scripts disabled/public access as
`eb296dea-a592-43e9-a15b-cdc88ad2c9ef`. Its actual stage-ID-suffixed downloaded
tarball matches the approved SHA256. npm's metadata filename omits the stage ID;
verify the physical download rather than assuming the metadata filename exists.
Reserve0.0.0 in normal release preparation; never approve or consume the stage.
The provider's registration marker is distinct from a usable library release.

Owner authentication enrolled trust `b543563c-46c1-4d6f-b290-87529d5331d8`,
only GitHub `Plasius-LTD/game-commerce`, `cd.yml`, environment `production`.
The CLI requested allow-publish; npm reported createPackage/createStagedPackage
permissions for this exact binding. No automatic staging/approval path or
publishing-token fallback is admitted. The production environment is main-only.

Usable publication must be normal owning main/production OIDC CD from an unused
version after exact-source main CI. Verify sealed archive/registry bytes,
signatures, source/workflow provenance and independent consumers before game
adoption. Then reject the obsolete stage through owner authentication and verify
the stage list is empty, retaining its version reservation. Never unpublish a
usable version or claim the provider marker was removed.

This registration grants no Mac, player or site-administration access. Task1
remains open until release/cleanup and actual host adoption/regressions pass.
