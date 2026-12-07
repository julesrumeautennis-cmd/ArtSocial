# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 106 files · ~73,925 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .toml 1)

## Summary
- 954 nodes · 2587 edges · 45 communities (38 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- cloud-store · contract
- App · library
- works · storageScene
- ci · Dockerfile
- package
- joinery · rooms
- masonry · glazing
- 20261207003506 artsocial accounts · Product
- hanging.spec · rooms-storage.spec
- Dashboard · Product
- layout · LayoutEditor
- museumWalls · museumGeometry
- shared · StorageCollection
- types · museumPlan
- installation · dropPreview
- engine · space
- labelTypography · Gallery
- ArtworkReview · ImportWorks
- museumCeiling · museumLight
- roof · glazing
- museumFloor · architecture
- tsconfig
- LayoutEditor · index
- architecture
- Visit · Product
- ArtworkReview · shared
- museumLabel · layout
- glazing · museumGeometry
- CREDITS
- Studio · shared
- AGENTS · agent
- README · CREDITS
- vercel
- architecture · types
- ARCHITECTURE
- LayoutEditor
- architecture
- SculptureReconstruction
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
7. `AccountApp()` - 24 edges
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
Nodes (77): fetch(), body(), fetch(), json(), jsonBody(), accountConfigScript(), accountId(), guestVisitor() (+69 more)

### Community 1 - "App · library"
Cohesion: 0.07
Nodes (60): react, AccountApp(), leaveAccount(), onPublish(), recover(), App(), ArtistStorage, currentPath() (+52 more)

### Community 2 - "works · storageScene"
Cohesion: 0.06
Nodes (55): refresh(), at(), estimateStudy(), hull(), Mask, projectedMesh(), readMask(), disposeObject() (+47 more)

### Community 3 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 4 - "package"
Cohesion: 0.06
Nodes (41): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@2.120.0, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies (+33 more)

### Community 5 - "joinery · rooms"
Cohesion: 0.13
Nodes (28): insideNewRoom(), LIGHT_HALL_BAY_CM, LIGHT_HALL_GLASS, ROOM_OPTIONS, SALON_PENDANT_X, SALON_PLANTERS, ROOM, loadModel() (+20 more)

### Community 6 - "masonry · glazing"
Cohesion: 0.11
Nodes (27): glassColors, glassUniforms(), hallExterior(), rayCode, skyCode, sunward, westEnd, buildLightHall() (+19 more)

### Community 7 - "20261207003506 artsocial accounts · Product"
Cohesion: 0.14
Nodes (22): artist_follows_following, artist_messages_recipient, artist_messages_sender, artsocial_internal.handles, artsocial_internal.keep_latest_draft(), artsocial_internal.new_artist(), artsocial_internal.registrations, artsocial_latest_draft (+14 more)

### Community 8 - "hanging.spec · rooms-storage.spec"
Cohesion: 0.12
Nodes (11): port, { url, publicKey }, @playwright/test, env, { url, publicKey, secretKey }, provisionTestAccount(), testAccountConfig(), accounts (+3 more)

### Community 9 - "Dashboard · Product"
Cohesion: 0.13
Nodes (23): DashboardProps, Avatar(), Brand(), byViews(), Collection(), Cover(), curatedStyles, Dashboard() (+15 more)

### Community 10 - "layout · LayoutEditor"
Cohesion: 0.15
Nodes (23): edition(), axialPassage, centred(), DEFAULT_LABEL_SIZE, glassClearanceTaken(), intersectsPassage(), Interval, overlaps() (+15 more)

### Community 11 - "museumWalls · museumGeometry"
Cohesion: 0.19
Nodes (17): windowApron(), cellRect(), course(), panel(), tint(), architrave(), archPath(), dado() (+9 more)

### Community 12 - "shared · StorageCollection"
Cohesion: 0.17
Nodes (16): RoomVersion, Gallery(), ArtistStorage(), mediaNames, mediaTypes, requireMeasurements(), restore(), SaveChanges (+8 more)

### Community 13 - "types · museumPlan"
Cohesion: 0.15
Nodes (18): DashboardPage, ITEM_MIME, StudioProps, Wall, lightRoom(), Feedback, keys, RuntimeProps (+10 more)

### Community 14 - "installation · dropPreview"
Cohesion: 0.19
Nodes (17): formatCentimetres(), placementSize(), GalleryProps, Placement, Surface, dropPreview(), hidePreview(), showPreview() (+9 more)

### Community 15 - "engine · space"
Cohesion: 0.16
Nodes (18): galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move(), pick() (+10 more)

### Community 16 - "labelTypography · Gallery"
Cohesion: 0.16
Nodes (19): directions, Engine, FlatElevation(), FlatPlaque(), FlatView(), GalleryScene(), mainPigments, surfaceLabel() (+11 more)

### Community 17 - "ArtworkReview · ImportWorks"
Cohesion: 0.24
Nodes (17): uploadAsset(), displayCentimetres, fitImageSize(), Medium, replaceImage(), Dimensions, finishes, SizeAxis (+9 more)

### Community 18 - "museumCeiling · museumLight"
Cohesion: 0.19
Nodes (16): interpolate(), vaultedCeiling(), band(), bar(), curb(), curve(), shade(), octagon() (+8 more)

### Community 19 - "roof · glazing"
Cohesion: 0.19
Nodes (16): panes, altitude(), clip(), FacePoint, haunch(), rib, roof(), capHeight() (+8 more)

### Community 20 - "museumFloor · architecture"
Cohesion: 0.31
Nodes (11): three, buildRoom(), floorMaterials(), galleryTexture(), threshold(), garden(), gardenView(), UV (+3 more)

### Community 21 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 23 - "LayoutEditor · index"
Cohesion: 0.22
Nodes (12): surface(), LayoutEditor(), newBox(), openBox(), pick(), place(), select(), storePlacement() (+4 more)

### Community 24 - "architecture"
Cohesion: 0.29
Nodes (12): Second phase, Durable accounts, Deduplicated entries, Exhibition discovery, Artist dashboard and public portfolio, Public exhibition revision, Photo-derived sculpture, Private artwork storage (+4 more)

### Community 25 - "Visit · Product"
Cohesion: 0.22
Nodes (6): VisitProps, labelParagraphs(), ArtistRecord(), ArtRecord(), Visit(), WallLabelRecord()

### Community 26 - "ArtworkReview · shared"
Cohesion: 0.46
Nodes (13): resizeImageSize(), ArtworkReview(), changeMedium(), checkSize(), loadAspect(), patch(), saveSize(), step() (+5 more)

### Community 27 - "museumLabel · layout"
Cohesion: 0.24
Nodes (8): GALLERY_PASSAGES, LABEL_DEPTH_CM, contactShadow(), InkOptions, museumLabel(), outline(), printedGlass(), H

### Community 28 - "glazing · museumGeometry"
Cohesion: 0.35
Nodes (7): curtain(), rect(), suspendedGlass(), parquetFloor(), Faces, interiorGlass(), gable()

### Community 29 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 30 - "Studio · shared"
Cohesion: 0.33
Nodes (10): surfaceName(), Studio(), WorkspaceView(), back(), chooseRoom(), editSurface(), go(), preview() (+2 more)

### Community 31 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 32 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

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

### Community 38 - "SculptureReconstruction"
Cohesion: 0.50
Nodes (4): result(), SculptureReconstruction(), build(), State

### Community 39 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **160 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+155 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 265 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `labelTypography · Gallery` to `joinery · rooms`, `types · museumPlan`, `masonry · glazing`, `engine · space`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _160 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.05470925470925471 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `shared · StorageCollection` to `labelTypography · Gallery`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `App · library` be split into smaller, more focused modules?**
  _Cohesion score 0.07006151742993848 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `engine · space` to `types · museumPlan`, `works · storageScene`, `joinery · rooms`, `installation · dropPreview`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
