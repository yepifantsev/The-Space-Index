# Changelog

## [1.11.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.10.0...v1.11.0) (2026-12-28)

### Features

* add telemetry Worker and shared API URL builders ([d9c03c9](https://github.com/yepifantsev/The-Space-Index/commit/d9c03c906ede882b3e197140ebaddef086f73f18))
* Adds location button and retrieval logic with composable, with fallback to default ([3c2acf9](https://github.com/yepifantsev/The-Space-Index/commit/3c2acf9a90405e20e8bdc7e2d928d62426045656))
* **location:** add reactive observer location support ([a97eae1](https://github.com/yepifantsev/The-Space-Index/commit/a97eae1074219eb137ac62aafcc303da6a225784))
* makes moon and eclipses also follow selected location ([389c572](https://github.com/yepifantsev/The-Space-Index/commit/389c57281bcf922a6f726e2ae4da4a0ebd321c14))
* tying together location with Wragler and panels hydration for non-default locations ([d046f4f](https://github.com/yepifantsev/The-Space-Index/commit/d046f4fdaea5c682f8f3cec30225ee29a96b4870))
* use BigDataCloud for reverse geocode from lat/lon coords ([1ff1700](https://github.com/yepifantsev/The-Space-Index/commit/1ff1700759eeb4c8c1ba038e8656fb7a3bdc7da6))

### Bug Fixes

* **ci:** fix for Saturn and Jupiter using reactive defaults which are not there yet in CI ([d50357c](https://github.com/yepifantsev/The-Space-Index/commit/d50357ceaccb1bd68357269ca76d5f4c652180f9))
* correct eclipse projection logic, update site description ([3964a36](https://github.com/yepifantsev/The-Space-Index/commit/3964a36e1e4d6ec3a128be1abe15ae716ae9b28e))
* correcting to use default observer location instead of reacive one for planets ([7661a21](https://github.com/yepifantsev/The-Space-Index/commit/7661a211849a253af3aa1f5fdcda1edef12836bb))
* fixes CI missing data *.json with defaults ([16cd893](https://github.com/yepifantsev/The-Space-Index/commit/16cd89343d7c8946041d1277408fc0fb625c3cba))
* unused imports cleanup ([a0c4f58](https://github.com/yepifantsev/The-Space-Index/commit/a0c4f58a10cf72b6733f6853a40b8678ed9af802))

### Code Refactoring

* replaced usage of formatEasternNavigation with formatObserverDataTime to move away from harcoded time zone for several panels ([7bbf5af](https://github.com/yepifantsev/The-Space-Index/commit/7bbf5afb4327551149652d51e06a86b6255d0c90))

### Documentation

* adds docs exploring viability and outline to expand coverage of my static localtion to anywhere in the US. ([317c4c8](https://github.com/yepifantsev/The-Space-Index/commit/317c4c8dbcf0f762c382bf57095252e0dadcaa84))

### Miscellaneous Chores

* **deps-dev:** bump vite ([74fe810](https://github.com/yepifantsev/The-Space-Index/commit/74fe81090cc0771eadca2a12ce91482782396991))

### Tests

* remaining missing test coverage realted to recent eclipse projection changes and geolocation ([a53c8c8](https://github.com/yepifantsev/The-Space-Index/commit/a53c8c8dd153be668c85812491bd6781a33504ad))

### Build System

* adding worker URL to deploy npm run build ([fcefe71](https://github.com/yepifantsev/The-Space-Index/commit/fcefe7162192e1600038ad24e3538ca4b778ae90))

## [1.10.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.9.0...v1.10.0) (2026-12-16)

### Features

* **eclipses:** added Solar and Lunar eclipses fetchers (using astronomy engine), formatters, panels, updates to test panel matrix and registry to handle shared source, added tests; currently MVP, to be refined. ([34f0ee7](https://github.com/yepifantsev/The-Space-Index/commit/34f0ee780cc7026da4b2341a4b698eefadde8fd1))
* **eclipses:** standardized two new panels layouts and styling, increased chart sizes, matched Sun and Moon on the charts, corrected trajectory arrow paths, added tests for eclipse calculations and visualization charts. ([f9cc8c4](https://github.com/yepifantsev/The-Space-Index/commit/f9cc8c478fc52d0edfd76646320f971318d98ffd))

### Styles

* **eclipses:** updated exclipse graphis to be more realistic, consolidated shared colors ([ba49af0](https://github.com/yepifantsev/The-Space-Index/commit/ba49af033bd53c7d7906eccf0d22b5273e135260))

## [1.9.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.8.0...v1.9.0) (2026-12-11)

### Features

* **flags:** add simple feature flag support and gate astronomical seeing panel ([13eaa55](https://github.com/yepifantsev/The-Space-Index/commit/13eaa55913eac8965ac6d174c8d656d54a81a459))
* **neo:** will now scale asteroid image relative to its true size ([fddf441](https://github.com/yepifantsev/The-Space-Index/commit/fddf441c53c42c2ba0b06c92c535757ae6cd3931))
* **kp:** updated Kp chart UI to match official scale, added NOAA Scale to tooltips ([8fdc2e1](https://github.com/yepifantsev/The-Space-Index/commit/8fdc2e1f9da8d91fe94a7e517e3ce9d7d3f83ccb))
* **panel:** Adding raw data values to Dew Point tooltip ([3591367](https://github.com/yepifantsev/The-Space-Index/commit/35913674ec70c47dcb26b0d34f8fb041f0e56cbd))
* **panels:** Made similar changes to add raw data to tooltips for Jet Stream and Shear charts ([8856611](https://github.com/yepifantsev/The-Space-Index/commit/88566113d0dd5c38db9d68a4b30a21d6f2a458a3))

### Bug Fixes

* **planets:** updated API endpoint to pull proper Ra and Dec for planets and fixed processing, updated panel layout ([9be7d97](https://github.com/yepifantsev/The-Space-Index/commit/9be7d9784107f8870108491117998d2588e861b1))

### Styles

* **index:** applied styling to avoid white screen flash and raw text display on page load ([931df1b](https://github.com/yepifantsev/The-Space-Index/commit/931df1b2e5184c0771969e33bd10953fcd035a11))

## [1.8.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.7.1...v1.8.0) (2026-12-09)

### Features

* **moons:** added major moons magnitude info and logic to scale them on chart relative to mag ([9d1b04d](https://github.com/yepifantsev/The-Space-Index/commit/9d1b04d6ad7afc00488ed5c15c18ee691e65ec33))
* **Saturn:** added 3 more Saturnian moons and updated logic to work with multiple moons ([6d178ad](https://github.com/yepifantsev/The-Space-Index/commit/6d178ad00054b0b03d64c11271ffcdc876e5e1da))
* **Saturn:** applied same transforamtion to Saturn and its moon ([21650cb](https://github.com/yepifantsev/The-Space-Index/commit/21650cb84d53b449781d006fab3ac891fc2ec5ef))
* **Saturn:** updated formulas, calculations and styles to render signed Saturn ring orientation and soft elliptical cloud bands ([ae06657](https://github.com/yepifantsev/The-Space-Index/commit/ae066572b0a1328ae36f6104a7fe5a99d1d746c2))
* **Jupiter:** applied more realistic cound bands blurring to Jupiter, similar to Saturn ([667dcd1](https://github.com/yepifantsev/The-Space-Index/commit/667dcd1b454339781cc0ef15e30253094f9bb42d))
* **Jupiter:** continuing with updates to flip charts to adopt more conventional west=right direction. This affects planet, GRS, its rotation axis angle, and all plotted satellites ([f3458ec](https://github.com/yepifantsev/The-Space-Index/commit/f3458ecf4c60bbe93cd28290feede6a61765ec70))
* **Jupiter:** worked on GRS: adjusted its site, outline colors, and implemented formula to make its movement dynamic. ([ff27491](https://github.com/yepifantsev/The-Space-Index/commit/ff274910b3f98309489aa2aa8530042559841dc6))
* **ui:** added ability to switch between planet and moons view, aligned both charts to match, re-aligned panels layouts ([dab30d2](https://github.com/yepifantsev/The-Space-Index/commit/dab30d2593363b75dc15966ab878e35679d6e165))

### Bug Fixes

* **ts:** addressing typecheck ([f936409](https://github.com/yepifantsev/The-Space-Index/commit/f9364096574323f166a8573eaaf65ac5c675a90f))
* **Saturn:** correct issue with incorrect angular separation for Saturn moons ([e637665](https://github.com/yepifantsev/The-Space-Index/commit/e6376656ec5dc5c309976df88d7e5a84ad488747))

## [1.7.1](https://github.com/yepifantsev/The-Space-Index/compare/v1.7.0...v1.7.1) (2026-12-07)

### Bug Fixes

* **urls:** corrected fetcher and attribution URLs that were likely eaten up during code migration to TS. ([a6614a4](https://github.com/yepifantsev/The-Space-Index/commit/a6614a481f565b6c8a4f514b9bd6dc29725d9e81))

### Code Refactoring

* **css:** consolidate shared panel styles into style.css ([de282ab](https://github.com/yepifantsev/The-Space-Index/commit/de282ab9b3999f431842d95870abf2ded94476aa))
* **ts:** audit of 'as' and 'any', resulting in adding plyload guards, removing unsafe assertions from panels and formatter, consolidated reusable guards ([a1392c1](https://github.com/yepifantsev/The-Space-Index/commit/a1392c108cd8026cc1e161360624bbd288d229eb))
* **tsconfig:** project-wide code update after turning noUncheckedIndexedAccess and noUnusedLocals flags on ([1eb9d2a](https://github.com/yepifantsev/The-Space-Index/commit/1eb9d2a32fc4e735c3cf58e88aef9ec83d27be52))
* **units:** factored out repeated unit and time conversions from formatters into shared format and panel helpers ([45d2386](https://github.com/yepifantsev/The-Space-Index/commit/45d2386d1dae930f7776ff4d8c463d497a2182c0))

### Documentation

* add code maintenance plan and agent instructions ([3a987fd](https://github.com/yepifantsev/The-Space-Index/commit/3a987fdc8db0169349fa41b21e9913e13a46ca63))
* added more details to maintenance plan ([d917511](https://github.com/yepifantsev/The-Space-Index/commit/d91751198ed5d0a4251611833c5d7b0db5003772))
* checked off several more confirmed items and updated remaining open ones for review at a later time ([edecc17](https://github.com/yepifantsev/The-Space-Index/commit/edecc17ee5c3577ff6f639ab0a153f6889e24229))
* updated README based on refactor changes in this branch ([b6de19d](https://github.com/yepifantsev/The-Space-Index/commit/b6de19d4eb52a545f4c085eab1c0d3fa14a88247))
* updated site description ([e46578d](https://github.com/yepifantsev/The-Space-Index/commit/e46578d9055c61a15888281853d8ca09a69ca1e1))

## [1.7.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.6...v1.7.0) (2026-12-07)

### Features

* adde altitude, azimuth and magnitude to Saturn and Jupiter, plus various minor adjustments ([145d795](https://github.com/yepifantsev/The-Space-Index/commit/145d7951acd141a405b79f86dce90f9699f0878b))
* added two new panels, Jupiter and Saturn, for initial commit, wip ([0b7d41e](https://github.com/yepifantsev/The-Space-Index/commit/0b7d41ebe07dd3ea664db1ed67634839abded12e))
* adding planets' moons tooltips, better visibility chary, better layout for planetary info, applying formula to convert plant shapes from circle to ellipse to account for oblateness, aligning that with surface features, replacing stroke outline with gradient fade that also scales and rotates. ([b2dc413](https://github.com/yepifantsev/The-Space-Index/commit/b2dc4130bcf52546b148163260b91a3c7a4931b0))
* both planets alt and az now recalculate live every monute, like Moon ([572fe54](https://github.com/yepifantsev/The-Space-Index/commit/572fe540cb8114d16f2454b9e7045ef7ba347c0f))
* calculating Jupiter apparent size for current date, appying reusable oblateness to calculatiuon, adding outline for max historic apparent diameter with label ([6be40e8](https://github.com/yepifantsev/The-Space-Index/commit/6be40e823f003cef5b5a833938151af87a3263c5))
* converted Panel desciption titles from native to styled tooltips ([670263a](https://github.com/yepifantsev/The-Space-Index/commit/670263ae9b753373124aa607022c975ef0734d06))
* updated Saturn oblateness applied to planet disk, bands, GRS, to fade outline, and to perihelic opposition outline with description - to be in line with Jupiter. ([b09c5ed](https://github.com/yepifantsev/The-Space-Index/commit/b09c5ed34e959d900352320df2a8364cdea13f02))

### Bug Fixes

* correcting position of moons on plotted line, correcting Satur's relative geocentic position, adding row for calcualted moon position from the planet on its tooltip ([15925e7](https://github.com/yepifantsev/The-Space-Index/commit/15925e7547dbd70cbd550bfb8093f7a2305110dc))
* updating Saturn to be accurate in relative apparent size to Jupiter ([b5dc180](https://github.com/yepifantsev/The-Space-Index/commit/b5dc1807f7c85ba3cbd3b1ef833242609da61765))

### Styles

* minor style modifications for panels ([74b9538](https://github.com/yepifantsev/The-Space-Index/commit/74b95380ae01c1433a16c9fd74a12a8e67a54341))

### Tests

* updated tests after panel contents updates ([10e5f42](https://github.com/yepifantsev/The-Space-Index/commit/10e5f427f67d79769be43a9c3d57cbba9a8d0222))

### Continuous Integration

* promoted two new planets to 6-hour refresh workflow ([36979b0](https://github.com/yepifantsev/The-Space-Index/commit/36979b039e736655fe12809753aff79c7d0a7197))

## [1.6.6](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.5...v1.6.6) (2026-12-05)

### Bug Fixes

* **build:** use scoped import.meta.glob for optional raw JSON payloads ([334e070](https://github.com/yepifantsev/The-Space-Index/commit/334e070c8429ec0a3d54e8652eaf1c0291337d2c))

## [1.6.5](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.4...v1.6.5) (2026-12-05)

### Bug Fixes

* **build:** drop unused raw data glob and split vendor chunks ([9d1c735](https://github.com/yepifantsev/The-Space-Index/commit/9d1c735f1e51699b3bc7ff15d9f96cc289f84e67))

## [1.6.4](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.3...v1.6.4) (2026-12-05)

### Bug Fixes

* fixed broken link to latest repo version ([fade209](https://github.com/yepifantsev/The-Space-Index/commit/fade209794cd0086c6c7d777de004b393b63d063))

### Code Refactoring

* **tests:** converted all vue tests to strict TypeScript ([bc4e15a](https://github.com/yepifantsev/The-Space-Index/commit/bc4e15ab2a3ebc8d545f0e2e0351114f174e18b2))
* updated moon tilt docs ([ab6ac4b](https://github.com/yepifantsev/The-Space-Index/commit/ab6ac4be2a980f0140e7df910695054062a3d38a))

## [1.6.3](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.2...v1.6.3) (2026-12-04)

### Code Refactoring

* **fetchers:** converted remaining fetchers, shared clean and fetch scripts, all places where fetchers are imported. ([1dfe31a](https://github.com/yepifantsev/The-Space-Index/commit/1dfe31a354fe9d43bbfd49a8e9129f2126277a49))
* **scripts:** convert shared Node helpers in lib ([6217d3e](https://github.com/yepifantsev/The-Space-Index/commit/6217d3e433a95691b5cd1494a61c5c344f58661e))
* **scripts:** convert the runners ([48a797b](https://github.com/yepifantsev/The-Space-Index/commit/48a797b41b1425da566e27127aa7ca1e91232443))
* **scripts:** pilot run to convert wind fetchers ([63f47f9](https://github.com/yepifantsev/The-Space-Index/commit/63f47f9ff222084bb28c9cef681c8e1f0ae6bee8))

### Documentation

* **readme:** Readme cleanup. ([7f2ec5a](https://github.com/yepifantsev/The-Space-Index/commit/7f2ec5ab29df9c68b98804e4001bb8cdd647d98f))

## [1.6.2](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.1...v1.6.2) (2026-12-03)

### Code Refactoring

* **formatters:** last update - Moon formatter (largest) + renamed all moon conponents and variables in all files that use it. ([0bc266f](https://github.com/yepifantsev/The-Space-Index/commit/0bc266f0202b633c45b67ed536a4ba7664f4a970))
* **formatters:** most of the other formatters converted ([7079209](https://github.com/yepifantsev/The-Space-Index/commit/7079209c6d65099da36e821d7086e32117f09476))
* **formatters:** next batch converting a few simple formatters ([439ab1f](https://github.com/yepifantsev/The-Space-Index/commit/439ab1f3b178ee35e85751913a23aeebda1911cd))
* **helpers:** converted the rest of helpers in src/components/panels while factoring out shared functions and constants for better reuse ([69ebc0c](https://github.com/yepifantsev/The-Space-Index/commit/69ebc0ceedf05a5b64594f22005961b2864d4757))
* **helpers:** pilot conversion of single file, panel-helpers, from JS to TS ([0f56247](https://github.com/yepifantsev/The-Space-Index/commit/0f56247874eace99785b5fb86b5aba31dfa943e7))
* **panels:** convert remaining Vue panels, index, and main entry to TypeScript ([ae27c86](https://github.com/yepifantsev/The-Space-Index/commit/ae27c86a69e0c8fd92e95ab86fea033b7cf242bc))
* **panels:** pilot run to convert 3 shared vue components. ([178d178](https://github.com/yepifantsev/The-Space-Index/commit/178d17803cb0aeb8479907b08ed87ced427b3b3a))

### Miscellaneous Chores

* **ts:** CI hooks for typecheck ([aa2f4d1](https://github.com/yepifantsev/The-Space-Index/commit/aa2f4d1bc2877dbc40dc5445a79eebe6090f8eb5))
* **ts:** enable strict TypeScript mode without allowJs and move chart and panel helpers into src/utils ([82a07db](https://github.com/yepifantsev/The-Space-Index/commit/82a07dbc754b57286e94b159bf3b4787a3ab1dad))
* **ts:** init permissive TypeScript baseline + install vue-tsc ([721e6d5](https://github.com/yepifantsev/The-Space-Index/commit/721e6d5fa13242a0126df704b3f7d36ac4348bd5))

## [1.6.1](https://github.com/yepifantsev/The-Space-Index/compare/v1.6.0...v1.6.1) (2026-12-02)

### Documentation

* project docs update ([1be462d](https://github.com/yepifantsev/The-Space-Index/commit/1be462d7dd624740c2fce2bcbe4ba6671850e9e1))

### Styles

* minor UI tweaks and panel wording update ([8573fc4](https://github.com/yepifantsev/The-Space-Index/commit/8573fc4ccc4625a266a9801b553768f19a12c210))

## [1.6.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.5.0...v1.6.0) (2026-12-02)

### Features

* Incorporated aerosol optical depth + dust + smoke metrics into Atmospheric Transparency chart, with added tooltip displaying detailed values, updated calcualtion formula, updated docs and tests. ([3c531d4](https://github.com/yepifantsev/The-Space-Index/commit/3c531d48a4629ed62deb464f5fd2450ef45fbb9b))
* pilot feature adding styled tooltips to better present charts hover data; limited to Transparency chart at this time. ([341881e](https://github.com/yepifantsev/The-Space-Index/commit/341881e4b62b0557b1d3e4398d8c2cda76d90586))
* expanding styled tooltips to all charts, adding a reusable component for it. ([241c2f0](https://github.com/yepifantsev/The-Space-Index/commit/241c2f05509a97ac7a4d65b86f19ffa6c405382c))

### Code Refactoring

* consolidated chart and panel titles to make them reusable; updated formatting for a few tooltip values ([a4e6b6f](https://github.com/yepifantsev/The-Space-Index/commit/a4e6b6ff900dd9a65c9bd55139dffcb006d0464c))

### Styles

* minor styling update for new tooltip ([7596a0b](https://github.com/yepifantsev/The-Space-Index/commit/7596a0bf6afbfe76c2ea38f9866b73d7182ec50d))
* will display date and time at the top of new tooltip ([99d1946](https://github.com/yepifantsev/The-Space-Index/commit/99d1946f2a290781914c657f397cdcfe65231927))

## [1.5.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.4.2...v1.5.0) (2026-12-01)

### Features

* add Moon limb angle calculations (bright limb position, parallactic angle, horizon tilt) ([9c32fb9](https://github.com/yepifantsev/The-Space-Index/commit/9c32fb951462677808c9a33a4f02f9529e735743)), references [cosinekitty/astronomy#322](https://github.com/cosinekitty/astronomy/issues/322)
* added new experimental page to render raw md to make them accessible form the page and look user friendly ([862f97a](https://github.com/yepifantsev/The-Space-Index/commit/862f97aaff99433fa94f8317af501e3d9f9530ce))

### Bug Fixes

* roration was incorrectly applied to current glyphs, corrected ([7878093](https://github.com/yepifantsev/The-Space-Index/commit/78780930a0d6464029f2ebda5c41423225a8293d))

### Styles

* updated Moon panel style and layout, linked info page for tilt ([3f0307a](https://github.com/yepifantsev/The-Space-Index/commit/3f0307a2768fd82ae13f07f2043d9767674ac92e))

### Tests

* udpated test after age decimal change ([4c88405](https://github.com/yepifantsev/The-Space-Index/commit/4c8840503dac2741692bb07d8923abc6755f127f))

### Build System

* adding two lightweight dependencies to render MDs ([80f2c85](https://github.com/yepifantsev/The-Space-Index/commit/80f2c85658dd4cb655d859e755bdffc34f9c42e7))
* addressing npm audit finding re: glob ([75b8756](https://github.com/yepifantsev/The-Space-Index/commit/75b87564096f5bbef25c51ddb0046fbd13616808))

## [1.4.2](https://github.com/yepifantsev/The-Space-Index/compare/v1.4.1...v1.4.2) (2026-12-01)

### Bug Fixes

* trim 2 new panels to 72 hours forecast window to match other panels + test to lock forecast window ([f34f980](https://github.com/yepifantsev/The-Space-Index/commit/f34f98024fdf95652bc3d96556b51e2edd1473e2))
* Vector Wind Shear reading from shared source had similar issue as Seeing earlier - fixed ([68d7663](https://github.com/yepifantsev/The-Space-Index/commit/68d7663ee21651139dca34ad424b988eba8cb2a6))

### Tests

* test for shear part of the shared data ([22b7da1](https://github.com/yepifantsev/The-Space-Index/commit/22b7da1ed909c21272d0f2c2d17736ad9da3d76c))

## [1.4.1](https://github.com/yepifantsev/The-Space-Index/compare/v1.4.0...v1.4.1) (2026-11-30)

### Bug Fixes

* prod issue with no data for Seeing panel, addressed by separating seeing data from transparency data retrieved from shared endpoint ([1900b50](https://github.com/yepifantsev/The-Space-Index/commit/1900b50f472a7c3e0be8db609f1c1048a242f12f))

### Code Refactoring

* updated test to reuse shared speed conversion function ([c2be2fe](https://github.com/yepifantsev/The-Space-Index/commit/c2be2febd89049aa453a5c9888aad103eb56ebdf))

### Tests

* added shared payload regression test ([f666a9b](https://github.com/yepifantsev/The-Space-Index/commit/f666a9b6cf3e1a3e125a607befdd9d2457133edf))

## [1.4.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.3.0...v1.4.0) (2026-11-30)

### Features

* added info tooltips to all remaining palens containing weather charts ([70adc0a](https://github.com/yepifantsev/The-Space-Index/commit/70adc0ad5664d7537307fbda722aae0c22a6e676))

### Bug Fixes

* corrected issue for charts with interpolated data navigating right and left did not return to the initial current hour/time ([09f46aa](https://github.com/yepifantsev/The-Space-Index/commit/09f46aa3637ad8ff4640c6d5f5e9af8bb6e59270))

## [1.3.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.2.3...v1.3.0) (2026-11-30)

### Features

* Added new Panel for Astronomical Seeing, updated shared panel and card components, will be reusing same data caches and share formatter between two panels; also updated shared Panel to accept option tooltip describing the metric ([70e6287](https://github.com/yepifantsev/The-Space-Index/commit/70e62871af98921378cb784feaca3ccd3a871954))
* two more new panels Jet Stream Speed and Vector Wind Shear, drawing data from the same source and calculating different metrics; also moved some panels around and updated unit and labeling of new and older charts to be more consistent. ([fc47277](https://github.com/yepifantsev/The-Space-Index/commit/fc47277ca24ce07bd4c3d85512596abeb098c04f))

### Code Refactoring

* removed legacy sections.js, which is now fully split and logic owned by individual panels ([c63ce0a](https://github.com/yepifantsev/The-Space-Index/commit/c63ce0a569ae92c98d95b82684198871a0824782))

### Styles

* normalized several charts styling ([6a4aff4](https://github.com/yepifantsev/The-Space-Index/commit/6a4aff497211cb8bfe49b91ba8d1460897fb8566))

## [1.2.3](https://github.com/yepifantsev/The-Space-Index/compare/v1.2.2...v1.2.3) (2026-11-29)

### Bug Fixes

* **deps:** resolve minimatch denial-of-service advisory (Dependabot raised alert but failed to update dependency) ([5eb4b20](https://github.com/yepifantsev/The-Space-Index/commit/5eb4b203bd7eff5c45abb7ebc5826338ae85f58c))

## [1.2.2](https://github.com/yepifantsev/The-Space-Index/compare/v1.2.1...v1.2.2) (2026-11-29)

### Continuous Integration

* Adding dedicated PR test workflow ([9283b52](https://github.com/yepifantsev/The-Space-Index/commit/9283b5283a5c8f554e6c882fb5c219434e96dacc))

## [1.2.1](https://github.com/yepifantsev/The-Space-Index/compare/v1.2.0...v1.2.1) (2026-11-29)

### Bug Fixes

* **test:** oops, messed up test with my little styling update ([d3463d4](https://github.com/yepifantsev/The-Space-Index/commit/d3463d4c12d79ac7954428f7314b3655703d1916))

## [1.2.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.1.0...v1.2.0) (2026-11-29)

### Features

* Critical category will be based solely on Sentry matches; updated UI and related tests ([cbf5116](https://github.com/yepifantsev/The-Space-Index/commit/cbf51164c52c8a82423746f12591d3362c160630))
* re-working NEO panel by adding NASA/JPL sentry.api to incorporate Torino Scale and Palermo Scale for object hazard consideration. ([45187c8](https://github.com/yepifantsev/The-Space-Index/commit/45187c853e33e6a0b28cb73df7ea3d5cbfdddecc))

### Styles

* replaced text with icons in Panel footers ([a399f67](https://github.com/yepifantsev/The-Space-Index/commit/a399f67f89efe10328c526dac745d4908ad4fe35))

## [1.1.0](https://github.com/yepifantsev/The-Space-Index/compare/v1.0.10...v1.1.0) (2026-11-28)

### Features

* make footer version link to tagged changelog ([e0aa567](https://github.com/yepifantsev/The-Space-Index/commit/e0aa567acb4fbdf6a4185bcb1b2316dc661b1184))

### Code Refactoring

* extract Vue source panel registry ([0b8748d](https://github.com/yepifantsev/The-Space-Index/commit/0b8748d5846fe5cf7a73ae23c698442f35d9c678))

### Tests

* adding Vitests for chart modules, adding integration coverage for data fetching ([06860b8](https://github.com/yepifantsev/The-Space-Index/commit/06860b8214d9c337c79cafda9a40bdbc53da4292))
* set up shared component and reusable tests ([6351f6d](https://github.com/yepifantsev/The-Space-Index/commit/6351f6d1ad92bb6205ed20041e316d1cb08c0df4))

### Build System

* adding Vitest as first step to restore removed FE tests after their source got factored out ([e11b8fd](https://github.com/yepifantsev/The-Space-Index/commit/e11b8fde75269ee5729b34451fe70e70791cc9ee))

## [1.0.10](https://github.com/yepifantsev/The-Space-Index/compare/v1.0.9...v1.0.10) (2026-11-28)

### Bug Fixes

* hotfix [#2](https://github.com/yepifantsev/The-Space-Index/issues/2) to address stale cache blocking panels data ([82ac80e](https://github.com/yepifantsev/The-Space-Index/commit/82ac80ef16335ccd59b82b9b41fcba01b0c3785e))

## [1.0.9](https://github.com/yepifantsev/The-Space-Index/compare/v1.0.8...v1.0.9) (2026-11-28)

### Bug Fixes

* addressing prod cache issue for Panels using cached files in old format ([d39cf32](https://github.com/yepifantsev/The-Space-Index/commit/d39cf32edb3810d7f81211fe003085aaf7aa41fd))

## [1.0.8](https://github.com/yepifantsev/The-Space-Index/compare/v1.0.7...v1.0.8) (2026-11-28)

### Bug Fixes

* removed raw email from description ([a6d3b02](https://github.com/yepifantsev/The-Space-Index/commit/a6d3b02fbc67fddb2d0b06f86c71b4c01821da60))

### Code Refactoring

* cleanup mostly complete, aside from shared JS helpers ([c9fd10f](https://github.com/yepifantsev/The-Space-Index/commit/c9fd10f4a9663383961bec3bfb35cc01367c82f6))
* final refactor with split of remaining section-helpers info files more closely related to panels they serve ([07ac1b2](https://github.com/yepifantsev/The-Space-Index/commit/07ac1b2351d52e537ed54e62b9dd17282c1026e4))
* pilot conversion of 2 cards to confirm the process works ([6584be4](https://github.com/yepifantsev/The-Space-Index/commit/6584be44ad7631ecdbadf064bbc60512adc67d90))
* preparing for Panels rafactor into Vue ([0017e46](https://github.com/yepifantsev/The-Space-Index/commit/0017e46967c05d89e20ec3000358f1246a8a937d))
* refactored all panels with charts to Vue components ([6b1760d](https://github.com/yepifantsev/The-Space-Index/commit/6b1760d630f2208e55e0c8261221f8ad537d8a4f))
* refactored the rest of sections to Panels ([2eaa771](https://github.com/yepifantsev/The-Space-Index/commit/2eaa771d1e3f709bcbf1a8d517afc7e5f95a0e9e))
* renamed a few sections across the codebase ([4f4d45f](https://github.com/yepifantsev/The-Space-Index/commit/4f4d45f0672acc3b24c90ab11ae29308fc66b5c5))
* split panel helper functions out of section-helpers.js into panel-helpers.js ([a236728](https://github.com/yepifantsev/The-Space-Index/commit/a236728177c42f5ad6651a2a5b55b76a399abce0))

### Miscellaneous Chores

* release v1.0.7 ([88c0398](https://github.com/yepifantsev/The-Space-Index/commit/88c0398582e7eecaed384b701e690fd5c06cae3d))
* **release:** include refactor commits in changelog and auto-add CHANGELOG.md manual changes ([f7743da](https://github.com/yepifantsev/The-Space-Index/commit/f7743da7170750a251a3fdbe138d3afa951a2b6a))

### Build System

* add Vue runtime and Vite Vue plugin ([38b900a](https://github.com/yepifantsev/The-Space-Index/commit/38b900ae6c7293c2639e8232694f85da8ed2c528))

## [1.0.7](https://github.com/yepifantsev/The-Space-Index/compare/v1.0.6...v1.0.7) (2026-11-27)

### Bug Fixes

* moon above/below horizon logic fix; footer layout correction for mobile ([23b9fd0](https://github.com/yepifantsev/The-Space-Index/commit/23b9fd003be9c77ca194de2d459573de80aaa6dd))

### Refactoring

* refactored all remaining panels code into new formatter dir structure and files naming; added raw and processed JSON data caching; moved out resusable functions form sections.js to clean up main panels file [2125eda6d2cd3b169ce6ee1dcebde75413142b41]
* refactor to move all fetcher files into new structure [baf4f91a1bdc0b48e1687bb4b31ea6c4972e6663]
* moved fornatters to new dir structure [c43efee824851470d7192d523925b7612926c119]
* refactor to splits panel data fetching from UI [25277a9006b210d040d442554509ae7557093ff4]
* pilot run to refactor moon data fathching from processing from UI [c4be82163afeefe947fc61b758e2e35dd3ce1e44]
* refactoring work in progress [5f3745c685d6373b2140326b393fb862afe712b7]
* refactored sections reusable functions into separare file [d1c06bc88ae3240082ea466b9f14d954425d980b]
