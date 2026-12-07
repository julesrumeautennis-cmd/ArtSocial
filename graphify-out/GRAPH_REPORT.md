# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 106 files · ~74,140 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .toml 1)

## Summary
- 956 nodes · 2596 edges · 43 communities (39 shown, 4 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 86 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App · Social
- ArtworkReview · shared
- ci · Dockerfile
- package
- joinery · rooms
- museumWalls · museumGeometry
- cloud-store · gallery
- Product · playwright.config
- 20261207003506 artsocial accounts · Product
- Dashboard · Product
- museumPlan · roomContract
- glazing · roof
- masonry · index
- installation · dropPreview
- Visit · Gallery
- engine · space
- works · storageScene
- storageScene · CollectionRail
- service · accounts
- labelTypography · museumLabel
- layout · layout.test
- museumCeiling · museumLight
- LayoutEditor · types
- CollectionRail · storageScene
- tsconfig
- reconstruction · media
- account-config · vite.config
- architecture
- contract · rooms
- roof
- CREDITS
- AGENTS · agent
- README · CREDITS
- vercel
- architecture · types
- ARCHITECTURE
- silhouette
- LayoutEditor
- architecture
- CREDITS
- index · Product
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

## Communities (43 total, 4 thin omitted)

### Community 0 - "App · Social"
Cohesion: 0.06
Nodes (70): react, AccountApp(), leaveAccount(), onPublish(), recover(), App(), ArtistStorage, currentPath() (+62 more)

### Community 1 - "ArtworkReview · shared"
Cohesion: 0.06
Nodes (60): uploadAsset(), fitImageSize(), resizeImageSize(), ROOM_OPTIONS, Medium, StudioProps, Gallery(), ArtistStorage() (+52 more)

### Community 2 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 3 - "package"
Cohesion: 0.06
Nodes (41): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@2.120.0, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies (+33 more)

### Community 4 - "joinery · rooms"
Cohesion: 0.14
Nodes (27): insideNewRoom(), LIGHT_HALL_BAY_CM, LIGHT_HALL_GLASS, SALON_PENDANT_X, SALON_PLANTERS, ROOM, loadModel(), clerestoryLight() (+19 more)

### Community 5 - "museumWalls · museumGeometry"
Cohesion: 0.15
Nodes (25): curtain(), rect(), suspendedGlass(), parquetFloor(), threshold(), windowApron(), cellRect(), course() (+17 more)

### Community 6 - "cloud-store · gallery"
Cohesion: 0.16
Nodes (31): body(), fetch(), json(), jsonBody(), accountId(), access, beginUpload(), checkCapacity() (+23 more)

### Community 7 - "Product · playwright.config"
Cohesion: 0.11
Nodes (11): port, { url, publicKey }, @playwright/test, env, { url, publicKey, secretKey }, provisionTestAccount(), testAccountConfig(), accounts (+3 more)

### Community 8 - "20261207003506 artsocial accounts · Product"
Cohesion: 0.14
Nodes (22): artist_follows_following, artist_messages_recipient, artist_messages_sender, artsocial_internal.handles, artsocial_internal.keep_latest_draft(), artsocial_internal.new_artist(), artsocial_internal.registrations, artsocial_latest_draft (+14 more)

### Community 9 - "Dashboard · Product"
Cohesion: 0.13
Nodes (23): DashboardProps, Avatar(), Brand(), byViews(), Collection(), Cover(), curatedStyles, Dashboard() (+15 more)

### Community 10 - "museumPlan · roomContract"
Cohesion: 0.17
Nodes (19): Wall, buildRoom(), keys, gardenView(), diffusingRoofGlass(), WindowProbe, chambers, closedPassages() (+11 more)

### Community 11 - "glazing · roof"
Cohesion: 0.16
Nodes (19): three, glassColors, glassUniforms(), panes, rayCode, skyCode, sunward, westEnd (+11 more)

### Community 12 - "masonry · index"
Cohesion: 0.15
Nodes (18): hallExterior(), buildLightHall(), lights(), beds, block(), tex(), course(), Cut (+10 more)

### Community 13 - "installation · dropPreview"
Cohesion: 0.16
Nodes (18): displayCentimetres, formatCentimetres(), GalleryProps, Placement, Surface, dropPreview(), hidePreview(), showPreview() (+10 more)

### Community 14 - "Visit · Gallery"
Cohesion: 0.14
Nodes (15): GALLERY_PASSAGES, VisitProps, RuntimeProps, directions, Engine, FlatView(), GalleryScene(), mainPigments (+7 more)

### Community 15 - "engine · space"
Cohesion: 0.16
Nodes (20): lightRoom(), galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move() (+12 more)

### Community 16 - "works · storageScene"
Cohesion: 0.19
Nodes (17): disposeObject(), buildWorks(), canvasTexture(), caption(), finishTexture(), frame(), imageFace(), missing() (+9 more)

### Community 17 - "storageScene · CollectionRail"
Cohesion: 0.13
Nodes (20): Entry, front, Gesture, idle, Pose, envelope(), maxStoragePitch, plasterSurface() (+12 more)

### Community 18 - "service · accounts"
Cohesion: 0.21
Nodes (18): guestVisitor(), mayEdit(), mediaAuthorization(), mediaCookie(), ownedMediaPath(), publicAssets(), localReconstruction(), body() (+10 more)

### Community 19 - "labelTypography · museumLabel"
Cohesion: 0.15
Nodes (17): LABEL_DEPTH_CM, FlatPlaque(), breaks(), fonts, fontStyles, paintLabelInk(), typeset(), Paragraph (+9 more)

### Community 20 - "layout · layout.test"
Cohesion: 0.20
Nodes (19): axialPassage, centred(), DEFAULT_LABEL_SIZE, glassClearanceTaken(), intersectsPassage(), Interval, overlaps(), Passage (+11 more)

### Community 21 - "museumCeiling · museumLight"
Cohesion: 0.19
Nodes (16): interpolate(), vaultedCeiling(), band(), bar(), curb(), curve(), shade(), octagon() (+8 more)

### Community 22 - "LayoutEditor · types"
Cohesion: 0.19
Nodes (13): ITEM_MIME, WALLS, surface(), artworkPosition(), center(), LabelBox, LayoutEditor(), newBox() (+5 more)

### Community 23 - "CollectionRail · storageScene"
Cohesion: 0.24
Nodes (14): CollectionRail(), apply(), browse(), navigate(), pointerDown(), pointerEnd(), pointerMove(), stopTurn() (+6 more)

### Community 24 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 26 - "reconstruction · media"
Cohesion: 0.25
Nodes (12): mediaPath, extension(), mime, Job, options, reconstructionService(), create(), outcome() (+4 more)

### Community 27 - "account-config · vite.config"
Cohesion: 0.24
Nodes (4): fetch(), accountConfigScript(), startServer(), localApi()

### Community 28 - "architecture"
Cohesion: 0.29
Nodes (12): Second phase, Durable accounts, Deduplicated entries, Exhibition discovery, Artist dashboard and public portfolio, Public exhibition revision, Photo-derived sculpture, Private artwork storage (+4 more)

### Community 29 - "contract · rooms"
Cohesion: 0.46
Nodes (11): artwork(), asset(), dimension(), exhibitionRecord(), field(), invalid(), key(), object() (+3 more)

### Community 30 - "roof"
Cohesion: 0.31
Nodes (10): altitude(), clip(), haunch(), roof(), capHeight(), profile(), strip(), vertex() (+2 more)

### Community 31 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 32 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 33 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 34 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 35 - "architecture · types"
Cohesion: 0.33
Nodes (7): Installation editor, Glass museum wall label, Light Hall, Mobile viewing, Gallery room selection and mounting envelope, Garden Salon, Public visit

### Community 36 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 37 - "silhouette"
Cohesion: 0.48
Nodes (6): at(), estimateStudy(), hull(), Mask, projectedMesh(), readMask()

### Community 39 - "architecture"
Cohesion: 0.33
Nodes (6): ArtSocial architecture and product decisions, Domain boundaries, First release, Geometry and fidelity, Storage and publication, Visual references

### Community 40 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **160 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+155 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 266 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `Visit · Gallery` to `museumPlan · roomContract`, `masonry · index`, `joinery · rooms`, `engine · space`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _160 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App · Social` be split into smaller, more focused modules?**
  _Cohesion score 0.055822466254861584 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `ArtworkReview · shared` to `Visit · Gallery`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `ArtworkReview · shared` be split into smaller, more focused modules?**
  _Cohesion score 0.061416397296503084 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `engine · space` to `works · storageScene`, `museumPlan · roomContract`, `joinery · rooms`, `installation · dropPreview`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
