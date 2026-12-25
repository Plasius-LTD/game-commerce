# ADR0002: Temporary exact-archive registration, then CD-only releases

Status: Accepted; trusted publisher, usable CD release and stage cleanup verified,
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

## Verified outcome

Reservation PR3/head48d3b7a906292b32f9740cf85fcf91e3a2d38b96 passed source
CI51856719071, merged0f99cbdbdade36da64ebdd402c377475c3df790e and passed main
CI51856993127.35 reservation cases, real reserved decision and packed checks pass.
Normal prepare51857246466/PR4 produced0.0.1 at
`9f33adce3cfa999ef4f7f45cb3b9dec8535ee87c`; exact-main CI51857300999 and
approved main/production [CD51857494630](https://github.com/Plasius-LTD/game-commerce/actions/runs/51857494630)
succeeded. Final tag/release v0.0.1 points at that source, published
2026-12-25T22:31:13Z. Deployment8851491694 confirms the production environment.

Archive17875438969 has SHA256
`166988e2352ac24da55bfbac096504bdb9254df951d00e6ed1fb6f9404ae84b8`;
SBOM17876895145 contains exactly Schema1.5.9 and inventory0.2.0 runtime components,
each without further runtime dependencies. API digests/source binding/non-expiry,
the exact14-member archive and anonymous registry bytes match. Signed provenance
binds this archive to owning repo/main/cd.yml and the exact release source.

Anonymous archive and direct-registry installations each pass eight neutral
runtime consumer cases, strict ESM/CJS declarations, full audit0 and365 original
host proposals/4,320 settlement outcomes per module. Registry audit verifies five
signatures and four attestations. No local usable release, stored publishing
token, automatic staging path or weaker gate was used.

Owner-authenticated rejection deleted stage
`eb296dea-a592-43e9-a15b-cdc88ad2c9ef`; `npm stage list` returned `[]`.
The0.0.0 reservation remains, and provider marker removal is not claimed. Usable
0.0.1 stays public. Host adoption and its rendered regression gates are tracked
separately before closing Task1; hosted gameplay and worker rollout remain closed.
