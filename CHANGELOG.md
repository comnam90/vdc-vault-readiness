# Changelog

## [1.5.0](https://github.com/comnam90/vdc-vault-readiness/compare/v1.4.1...v1.5.0) (2027-01-01)


### Features

* show data errors in the dashboard ([#115](https://github.com/comnam90/vdc-vault-readiness/issues/115)) ([682375d](https://github.com/comnam90/vdc-vault-readiness/commit/682375d5900041277768b9c7fb7bee62ccc41175)), closes [#103](https://github.com/comnam90/vdc-vault-readiness/issues/103)
* **sizing:** add VBR 12→13 upgrade projection toggle ([#68](https://github.com/comnam90/vdc-vault-readiness/issues/68)) ([641f600](https://github.com/comnam90/vdc-vault-readiness/commit/641f600363cf8e31768fec237097b5dd12c07fdc))


### Bug Fixes

* handle friendly JobType labels — exclude replication jobs, detect bare Agent Standalone ([#93](https://github.com/comnam90/vdc-vault-readiness/issues/93)) ([73eddec](https://github.com/comnam90/vdc-vault-readiness/commit/73eddecec3e239536db47b496b7d29d75fc56724)), closes [#73](https://github.com/comnam90/vdc-vault-readiness/issues/73) [#74](https://github.com/comnam90/vdc-vault-readiness/issues/74)
* keep, show and size cloud plug-in policies with no repository ([#108](https://github.com/comnam90/vdc-vault-readiness/issues/108)) ([d9def26](https://github.com/comnam90/vdc-vault-readiness/commit/d9def26b8776361f5310645434953a0e6f7bec66))
* **proxy:** harden veeam proxy and add security headers ([#113](https://github.com/comnam90/vdc-vault-readiness/issues/113)) ([9dc5401](https://github.com/comnam90/vdc-vault-readiness/commit/9dc5401809764fcd684a942face4e89b44f5d0b7))
* **sizing:** ignore zero change rates from cloud-native jobs ([#110](https://github.com/comnam90/vdc-vault-readiness/issues/110)) ([6552a57](https://github.com/comnam90/vdc-vault-readiness/commit/6552a57b113f3cccfd214881f80fb93047e31286))
* **validator:** job-encryption warns instead of failing for cloud-native jobs ([#109](https://github.com/comnam90/vdc-vault-readiness/issues/109)) ([4e540f1](https://github.com/comnam90/vdc-vault-readiness/commit/4e540f1c4d1068859b8dae4e04c1da0d4e436500))
* **validator:** stop classifying VmbApiPolicyTempJob as an agent policy ([#106](https://github.com/comnam90/vdc-vault-readiness/issues/106)) ([48a4087](https://github.com/comnam90/vdc-vault-readiness/commit/48a408768ba62703a969521957396539f02d1fb4))

## [1.4.1](https://github.com/comnam90/vdc-vault-readiness/compare/v1.4.0...v1.4.1) (2026-06-02)


### Bug Fixes

* **sizing:** GFS overrides and Retention respect Cap Retention everywhere ([#64](https://github.com/comnam90/vdc-vault-readiness/issues/64)) ([626dcf9](https://github.com/comnam90/vdc-vault-readiness/commit/626dcf9d43222ce903521f94cafeb44f2d0d4347))
* **sizing:** zero residual months in yearly path and cap retentionDays per step ([#66](https://github.com/comnam90/vdc-vault-readiness/issues/66)) ([792807c](https://github.com/comnam90/vdc-vault-readiness/commit/792807c0ac2931753e68515f0e400a371e41ace6))

## [1.4.0](https://github.com/comnam90/vdc-vault-readiness/compare/v1.3.2...v1.4.0) (2026-05-31)


### Features

* **calculator:** make retention and GFS editable inline ([#60](https://github.com/comnam90/vdc-vault-readiness/issues/60)) ([abd7860](https://github.com/comnam90/vdc-vault-readiness/commit/abd78607b341362ebed3ea8009819f411274f5fa))
* **sizing:** add storage buffer to sizing calculator ([#61](https://github.com/comnam90/vdc-vault-readiness/issues/61)) ([15c701f](https://github.com/comnam90/vdc-vault-readiness/commit/15c701f1536938c701486c13cd763e11b0538c73))
* **validator:** warn when jobs have Active Full enabled ([#58](https://github.com/comnam90/vdc-vault-readiness/issues/58)) ([cf33fae](https://github.com/comnam90/vdc-vault-readiness/commit/cf33fae05116ee3b11cfc2ec5cd3b130c6d2949c))


### Bug Fixes

* **calculator:** lift override inputs above TabsContent boundary ([#62](https://github.com/comnam90/vdc-vault-readiness/issues/62)) ([f8fa007](https://github.com/comnam90/vdc-vault-readiness/commit/f8fa007c2f023d1823e1010d980ef55554373e74))

## [1.3.2](https://github.com/comnam90/vdc-vault-readiness/compare/v1.3.1...v1.3.2) (2026-05-28)


### Bug Fixes

* **calculator:** make immutability period editable inline ([#57](https://github.com/comnam90/vdc-vault-readiness/issues/57)) ([12349e7](https://github.com/comnam90/vdc-vault-readiness/commit/12349e783ee93b72e86a4dc3f55e8529063d73f1))
* **sizing:** persist calculator results across tab navigation ([#55](https://github.com/comnam90/vdc-vault-readiness/issues/55)) ([4bdc213](https://github.com/comnam90/vdc-vault-readiness/commit/4bdc213c6cc10d9d324a3104149ec0470b4f8d4f))

## [1.3.1](https://github.com/comnam90/vdc-vault-readiness/compare/v1.3.0...v1.3.1) (2026-05-27)


### Bug Fixes

* replace conflated compression ratio with Dedup + Compression rows ([#53](https://github.com/comnam90/vdc-vault-readiness/issues/53)) ([c256dbc](https://github.com/comnam90/vdc-vault-readiness/commit/c256dbc80c65c3976103e381cd1d62fd8f74be9e))
* **validator:** refine license, encryption, and agent rules ([#51](https://github.com/comnam90/vdc-vault-readiness/issues/51)) ([5db0d8a](https://github.com/comnam90/vdc-vault-readiness/commit/5db0d8ad2dfb835a8692c19f2ca39c8282462d6c))
* **validator:** support new agent JobType vocabulary from veeam-healthcheck ([#54](https://github.com/comnam90/vdc-vault-readiness/issues/54)) ([e2380a7](https://github.com/comnam90/vdc-vault-readiness/commit/e2380a7a967537c1696414ab436b352be945c008))

## [1.3.0](https://github.com/comnam90/vdc-vault-readiness/compare/v1.2.3...v1.3.0) (2026-05-25)


### Features

* **api:** Veeam sizing API integration ([#33](https://github.com/comnam90/vdc-vault-readiness/issues/33)) ([e467788](https://github.com/comnam90/vdc-vault-readiness/commit/e4677887caf6eb12f8e94c9dcb83f0ec923ad55c))
* **charts:** add recharts visuals to jobs and repos ([#32](https://github.com/comnam90/vdc-vault-readiness/issues/32)) ([50346bf](https://github.com/comnam90/vdc-vault-readiness/commit/50346bf5fb21aaf96d0b5d756285887d361a3e98))
* **file-upload:** persist last 5 scans in IndexedDB ([#39](https://github.com/comnam90/vdc-vault-readiness/issues/39)) ([d6820c0](https://github.com/comnam90/vdc-vault-readiness/commit/d6820c0a6b0eb1f46f945e64001b91e4e9974c05))
* job table UX improvements — truncation, filters, exclusion ([#27](https://github.com/comnam90/vdc-vault-readiness/issues/27)) ([053bfc7](https://github.com/comnam90/vdc-vault-readiness/commit/053bfc7453a1ce6954fe3c1a2647b316ef518eba))
* **repos:** Add Repositories Tab ([#29](https://github.com/comnam90/vdc-vault-readiness/issues/29)) ([1b6f526](https://github.com/comnam90/vdc-vault-readiness/commit/1b6f52675b3b766f676bf10503f274316e9f9e4c))
* **settings:** global settings layer for sizing scenarios ([#38](https://github.com/comnam90/vdc-vault-readiness/issues/38)) ([edf6fe2](https://github.com/comnam90/vdc-vault-readiness/commit/edf6fe20e728f3aac3423964ecf1ecca4544f6ef))
* **settings:** month-level granularity for retention horizon cap ([#45](https://github.com/comnam90/vdc-vault-readiness/issues/45)) ([e79c29b](https://github.com/comnam90/vdc-vault-readiness/commit/e79c29b3f2d5a186386f8b456d05551424a640f7))
* **sizing:** cap growth projection at 12 years with retention notice ([#47](https://github.com/comnam90/vdc-vault-readiness/issues/47)) ([5d2b515](https://github.com/comnam90/vdc-vault-readiness/commit/5d2b51502b2cbaed766d7d2b438b8d5a7b881740))
* **sizing:** hover-card breakdown for daily retention ([#43](https://github.com/comnam90/vdc-vault-readiness/issues/43)) ([0349f07](https://github.com/comnam90/vdc-vault-readiness/commit/0349f076b7fc648e61e71fffdb4425c3bc7a8fed))
* **sizing:** hover-card breakdowns for source data and GFS retention ([#42](https://github.com/comnam90/vdc-vault-readiness/issues/42)) ([7e06f24](https://github.com/comnam90/vdc-vault-readiness/commit/7e06f24037b12b6d9befb1f4a9caf51c066dcf65))
* **sizing:** monthly-scale growth projection with batched API calls ([#46](https://github.com/comnam90/vdc-vault-readiness/issues/46)) ([e3a9988](https://github.com/comnam90/vdc-vault-readiness/commit/e3a99888879ec58711bb2bf1012f08d147fc16b6))
* **sizing:** multi-year growth projection chart ([#44](https://github.com/comnam90/vdc-vault-readiness/issues/44)) ([4e929b3](https://github.com/comnam90/vdc-vault-readiness/commit/4e929b35d23445daf95bcb09f3a40e3c6e268ede))
* **sizing:** truncate GFS retention by SOBR archive offload period ([#40](https://github.com/comnam90/vdc-vault-readiness/issues/40)) ([639e8be](https://github.com/comnam90/vdc-vault-readiness/commit/639e8be4910e8e3de68a9a38c0bd0d4c826ce348))

## [1.2.3](https://github.com/comnam90/vdc-vault-readiness/compare/v1.2.2...v1.2.3) (2026-02-19)


### Bug Fixes

* Rename RetentionPeriod to OffloadPeriod and remove ImmutablePeriod ([#25](https://github.com/comnam90/vdc-vault-readiness/issues/25)) ([dc0b406](https://github.com/comnam90/vdc-vault-readiness/commit/dc0b406a8bb80801b2a42108b654d3880101e43e))

## [1.2.2](https://github.com/comnam90/vdc-vault-readiness/compare/v1.2.1...v1.2.2) (2026-02-18)


### Bug Fixes

* **ci:** chain deploy into release-please workflow to bypass GITHUB_TOKEN restriction ([9bbe293](https://github.com/comnam90/vdc-vault-readiness/commit/9bbe293e7134c6885562c9a8d63130c9c4919145))

## [1.2.1](https://github.com/comnam90/vdc-vault-readiness/compare/v1.2.0...v1.2.1) (2026-02-18)


### Bug Fixes

* **ci:** trigger publish on release event instead of tag push ([fd75a7e](https://github.com/comnam90/vdc-vault-readiness/commit/fd75a7e3fb7eccd485c1f89d3557a7404b9ef5bc))

## [1.2.0](https://github.com/comnam90/vdc-vault-readiness/compare/v1.1.0...v1.2.0) (2026-02-18)


### Features

* **dashboard:** add experimental site banner ([#18](https://github.com/comnam90/vdc-vault-readiness/issues/18)) ([cefb64c](https://github.com/comnam90/vdc-vault-readiness/commit/cefb64c578070e2e587591d0c38518da4eee5d61))
* **ui:** add site footer with version and GitHub link ([#20](https://github.com/comnam90/vdc-vault-readiness/issues/20)) ([593542e](https://github.com/comnam90/vdc-vault-readiness/commit/593542e2198717c96a97f6db52ab9a1632899d89))
* **ui:** apply design polish refinements ([#22](https://github.com/comnam90/vdc-vault-readiness/issues/22)) ([74ac3ef](https://github.com/comnam90/vdc-vault-readiness/commit/74ac3efc82cccdd95fd272820b8fc5d55b42ef3a))

## [1.1.0](https://github.com/comnam90/vdc-vault-readiness/compare/v1.0.0...v1.1.0) (2026-02-15)


### Features

* add VDC Vault Calculator sizing inputs tab ([#14](https://github.com/comnam90/vdc-vault-readiness/issues/14)) ([14f4714](https://github.com/comnam90/vdc-vault-readiness/commit/14f4714837ee1d5e23180ee4b560a31ad06b4b04))
* **dashboard:** add job details smart columns and detail sheet ([#15](https://github.com/comnam90/vdc-vault-readiness/issues/15)) ([7e0dbe5](https://github.com/comnam90/vdc-vault-readiness/commit/7e0dbe57747773a79e80c9e4789024dab130d5d3))
* **dashboard:** show passing checks below blockers in overview ([#12](https://github.com/comnam90/vdc-vault-readiness/issues/12)) ([c9466da](https://github.com/comnam90/vdc-vault-readiness/commit/c9466da260f3b86f965338c1864663b5198aa847))
* **lib:** add SOBR analysis with capacity tier validation ([#16](https://github.com/comnam90/vdc-vault-readiness/issues/16)) ([c397e3f](https://github.com/comnam90/vdc-vault-readiness/commit/c397e3f860990770aee8137f58516b9afaa40875))
* **theme:** setup Geist font and Veeam 2025 brand CSS variables ([#7](https://github.com/comnam90/vdc-vault-readiness/issues/7)) ([3f0a18a](https://github.com/comnam90/vdc-vault-readiness/commit/3f0a18ad996f19b1335421f8d177adfd9121897f))
* **ui:** Phase 3 - Motion & Interaction polish ([#10](https://github.com/comnam90/vdc-vault-readiness/issues/10)) ([bfd2c29](https://github.com/comnam90/vdc-vault-readiness/commit/bfd2c2910308f3bccde054f42f3896c857c806a6))
* **ui:** polish dashboard components with Precision Engineering aesthetic ([#9](https://github.com/comnam90/vdc-vault-readiness/issues/9)) ([9d26924](https://github.com/comnam90/vdc-vault-readiness/commit/9d269245c2d207aaa8b27c5f71a328b0ad38e9fa))

## 1.0.0 (2026-02-07)


### ⚠ BREAKING CHANGES

* None - initial scaffolding

### Features

* **normalizer:** ensure validation only sees complete, typed healthcheck data ([8df6e1f](https://github.com/comnam90/vdc-vault-readiness/commit/8df6e1f225610fd76a5ae6bf5637a34b95d41bd2))
* **parser:** add zipSection parser utility ([#1](https://github.com/comnam90/vdc-vault-readiness/issues/1)) ([4ad9ba0](https://github.com/comnam90/vdc-vault-readiness/commit/4ad9ba052b70252dc0a7b90bb9c6aa0b75aa9ba0))
* **pipeline:** add orchestration function and integration tests ([#2](https://github.com/comnam90/vdc-vault-readiness/issues/2)) ([ae9fe5a](https://github.com/comnam90/vdc-vault-readiness/commit/ae9fe5a3912361031135dcb05063d7cf468f53ff))
* scaffold React 19 + Vite 7.3 + TypeScript project ([7ca1c31](https://github.com/comnam90/vdc-vault-readiness/commit/7ca1c31ecc2de298f0506788e009ecbe8b669760))
* **types:** add healthcheck section interfaces ([d67094c](https://github.com/comnam90/vdc-vault-readiness/commit/d67094c28e25699b73601edaefd6b0fc8bd57671))
* **types:** allow info validation status ([392c136](https://github.com/comnam90/vdc-vault-readiness/commit/392c13602e4a2dcc68ab20555341efbeaa51abd4))
* **ui:** add complete dashboard UI with file upload, analysis pipeline, and job explorer ([#3](https://github.com/comnam90/vdc-vault-readiness/issues/3)) ([4320d68](https://github.com/comnam90/vdc-vault-readiness/commit/4320d6829feb1eccda4ce40488856b205eafa36d))
* **validation:** add version comparison utility ([d7d5214](https://github.com/comnam90/vdc-vault-readiness/commit/d7d5214f6989e5997343db9da03692076e75f23c))
* **validation:** define ValidationResult output types ([c0cd1e8](https://github.com/comnam90/vdc-vault-readiness/commit/c0cd1e831041affe1358cb39031752510e0ed192))
* **validation:** flag community/free editions for SOBR limits ([ab88b62](https://github.com/comnam90/vdc-vault-readiness/commit/ab88b6284a49e63f4e0c7e1cf499f5dc3f5186c6))
* **validation:** implement validation engine with 5 rules ([2102520](https://github.com/comnam90/vdc-vault-readiness/commit/21025207151bfbbdb1d9a64dbdf6179bb87de0ea))


### Bug Fixes

* **normalizer:** allow missing sections to default ([d830147](https://github.com/comnam90/vdc-vault-readiness/commit/d83014724b747ef0c3c6750c95204146305bcd43))
* **normalizer:** guard non-array sections ([67f6789](https://github.com/comnam90/vdc-vault-readiness/commit/67f67894b3987b95b779d0de27a65d0420cef62b))
* **normalizer:** guard null/undefined array elements ([3e15572](https://github.com/comnam90/vdc-vault-readiness/commit/3e155723c26daf173786955a29f6cf1b83222c73))
