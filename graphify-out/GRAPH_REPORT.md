# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 106 files · ~74,100 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .toml 1)

## Summary
- 955 nodes · 2595 edges · 45 communities (38 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 86 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- cloud-store · contract
- App · Social
- works · engine
- ci · Dockerfile
- CollectionRail · storageScene
- labelTypography · Visit
- layout · Gallery
- shared · ArtistStorage
- 20261207003506 artsocial accounts · Product
- ArtworkReview · shared
- Dashboard · Product
- installation · types
- joinery · windows
- roof · glazing
- museumPlan · roomContract
- museumWalls · museumGeometry
- package
- masonry · index
- museumWalls · glazing
- tsconfig
- hanging.spec · rooms-storage.spec
- playwright.config · Product
- architecture
- museumFloor · architecture
- LayoutEditor · index
- museumCeiling · museumLight
- package
- CREDITS
- Studio · shared
- AGENTS · agent
- README · CREDITS
- package
- vercel
- architecture · types
- ARCHITECTURE
- LayoutEditor
- architecture
- SculptureReconstruction · package
- CREDITS
- index · Product
- ArtworkReview
- ImportWorks
- StorageCollection
- graph

## God Nodes (most connected - your core abstractions)
1. `Faces` - 32 edges
2. `three` - 31 edges
3. `galleryEngine()` - 31 edges
4. `RequestError` - 30 edges
5. `validatePlacement()` - 27 edges
6. `tint()` - 27 edges
7. `AccountApp()` - 25 edges
8. `ArtworkReview()` - 23 edges
9. `createGalleryService()` - 22 edges
10. `wallSection()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Gallery room selection and mounting envelope` --frames the outside view with--> `Photographic gallery windows and daylight`  [EXTRACTED]
  src/core/types.ts → public/gallery/CREDITS.md
- `Project coordinator` --waits for before merging--> `Verify prototype`  [EXTRACTED]
  AGENTS.md → .github/workflows/ci.yml
- `Installation editor` --places works on walls and floor of--> `Gallery room selection and mounting envelope`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Gallery room selection and mounting envelope` --provides the mounting contract for--> `Light Hall`  [EXTRACTED]
  src/core/types.ts → docs/architecture.md
- `Gallery room selection and mounting envelope` --provides the mounting contract for--> `Garden Salon`  [EXTRACTED]
  src/core/types.ts → docs/architecture.md

## Import Cycles
- None detected.

## Communities (45 total, 7 thin omitted)

### Community 0 - "cloud-store · contract"
Cohesion: 0.05
Nodes (78): fetch(), body(), fetch(), json(), jsonBody(), accountConfigScript(), accountId(), guestVisitor() (+70 more)

### Community 1 - "App · Social"
Cohesion: 0.08
Nodes (59): AccountApp(), leaveAccount(), onPublish(), recover(), App(), ArtistStorage, currentPath(), dashboardPaths (+51 more)

### Community 2 - "works · engine"
Cohesion: 0.07
Nodes (49): SALON_PLANTERS, lightRoom(), galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate() (+41 more)

### Community 3 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 4 - "CollectionRail · storageScene"
Cohesion: 0.09
Nodes (33): CollectionRail(), apply(), browse(), navigate(), pointerDown(), pointerEnd(), pointerMove(), stopTurn() (+25 more)

### Community 5 - "labelTypography · Visit"
Cohesion: 0.09
Nodes (25): GALLERY_PASSAGES, LABEL_DEPTH_CM, VisitProps, FlatPlaque(), breaks(), fonts, fontStyles, hasLabelText() (+17 more)

### Community 6 - "layout · Gallery"
Cohesion: 0.12
Nodes (31): axialPassage, centred(), DEFAULT_LABEL_SIZE, glassClearanceTaken(), intersectsPassage(), Interval, overlaps(), Passage (+23 more)

### Community 7 - "shared · ArtistStorage"
Cohesion: 0.12
Nodes (20): lucide-react, Exhibition, RoomVersion, StudioProps, Gallery(), ArtistStorage(), Props, mediaNames (+12 more)

### Community 8 - "20261207003506 artsocial accounts · Product"
Cohesion: 0.14
Nodes (22): artist_follows_following, artist_messages_recipient, artist_messages_sender, artsocial_internal.handles, artsocial_internal.keep_latest_draft(), artsocial_internal.new_artist(), artsocial_internal.registrations, artsocial_latest_draft (+14 more)

### Community 9 - "ArtworkReview · shared"
Cohesion: 0.20
Nodes (29): uploadAsset(), fitImageSize(), resizeImageSize(), Medium, ArtworkReview(), changeMedium(), checkSize(), loadAspect() (+21 more)

### Community 10 - "Dashboard · Product"
Cohesion: 0.13
Nodes (23): DashboardProps, Avatar(), Brand(), byViews(), Collection(), Cover(), curatedStyles, Dashboard() (+15 more)

### Community 11 - "installation · types"
Cohesion: 0.15
Nodes (21): displayCentimetres, formatCentimetres(), DashboardPage, GalleryProps, ITEM_MIME, Placement, Surface, WALLS (+13 more)

### Community 12 - "joinery · windows"
Cohesion: 0.21
Nodes (19): insideNewRoom(), clerestoryLight(), sunDirection, horizontal(), salonFloor(), weave(), buildSalon(), illuminate() (+11 more)

### Community 13 - "roof · glazing"
Cohesion: 0.12
Nodes (24): glassColors, glassUniforms(), panes, rayCode, skyCode, sunward, westEnd, altitude() (+16 more)

### Community 14 - "museumPlan · roomContract"
Cohesion: 0.17
Nodes (19): three, Wall, Feedback, keys, polishedFloor(), WindowProbe, chambers, closedPassages() (+11 more)

### Community 15 - "museumWalls · museumGeometry"
Cohesion: 0.19
Nodes (21): shade(), cellRect(), course(), panel(), tint(), daylight(), windowLight(), archHeight() (+13 more)

### Community 16 - "package"
Cohesion: 0.11
Nodes (22): devDependencies, @playwright/test@^1.65.2, @types/node@^24.19.4, @types/react@^19.3.3, @types/react-dom@^19.3.0, @types/three@^0.187.0, typescript@^7.0.2, vite@^8.4.1 (+14 more)

### Community 17 - "masonry · index"
Cohesion: 0.14
Nodes (16): hallExterior(), buildLightHall(), lights(), beds, block(), tex(), course(), Cut (+8 more)

### Community 18 - "museumWalls · glazing"
Cohesion: 0.22
Nodes (10): curtain(), rect(), suspendedGlass(), parquetFloor(), windowApron(), Faces, interiorGlass(), openingShadow() (+2 more)

### Community 19 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 20 - "hanging.spec · rooms-storage.spec"
Cohesion: 0.23
Nodes (5): @playwright/test, accounts, signInArtist(), openStudy(), saveCopies()

### Community 22 - "playwright.config · Product"
Cohesion: 0.23
Nodes (6): port, { url, publicKey }, env, { url, publicKey, secretKey }, provisionTestAccount(), testAccountConfig()

### Community 23 - "architecture"
Cohesion: 0.29
Nodes (12): Second phase, Durable accounts, Deduplicated entries, Exhibition discovery, Artist dashboard and public portfolio, Public exhibition revision, Photo-derived sculpture, Private artwork storage (+4 more)

### Community 24 - "museumFloor · architecture"
Cohesion: 0.37
Nodes (9): buildRoom(), floorMaterials(), galleryTexture(), threshold(), garden(), gardenView(), V3, diffusingRoofGlass() (+1 more)

### Community 25 - "LayoutEditor · index"
Cohesion: 0.26
Nodes (10): surface(), artworkPosition(), center(), LayoutEditor(), newBox(), openBox(), pick(), place() (+2 more)

### Community 26 - "museumCeiling · museumLight"
Cohesion: 0.33
Nodes (9): interpolate(), vaultedCeiling(), band(), bar(), curb(), curve(), octagon(), lightwell() (+1 more)

### Community 27 - "package"
Cohesion: 0.20
Nodes (10): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@2.120.0, three@^0.187.0, @vercel/blob@^2.9.0, react-dom (+2 more)

### Community 28 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 29 - "Studio · shared"
Cohesion: 0.33
Nodes (10): surfaceName(), Studio(), WorkspaceView(), back(), chooseRoom(), editSurface(), go(), preview() (+2 more)

### Community 30 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 31 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 32 - "package"
Cohesion: 0.25
Nodes (8): scripts, build, check, dev, graph, start, test, test:e2e

### Community 33 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 34 - "architecture · types"
Cohesion: 0.33
Nodes (7): Installation editor, Glass museum wall label, Light Hall, Mobile viewing, Gallery room selection and mounting envelope, Garden Salon, Public visit

### Community 35 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 37 - "architecture"
Cohesion: 0.33
Nodes (6): ArtSocial architecture and product decisions, Domain boundaries, First release, Geometry and fidelity, Storage and publication, Visual references

### Community 38 - "SculptureReconstruction · package"
Cohesion: 0.40
Nodes (5): react, result(), SculptureReconstruction(), build(), State

### Community 39 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **160 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+155 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 265 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `works · engine` to `joinery · windows`, `layout · Gallery`, `museumPlan · roomContract`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _160 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.0527868343424934 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `shared · ArtistStorage` to `works · engine`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `App · Social` be split into smaller, more focused modules?**
  _Cohesion score 0.07806841046277666 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `works · engine` to `installation · types`, `joinery · windows`, `museumPlan · roomContract`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
