# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 108 files · ~75,380 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .toml 1)

## Summary
- 965 nodes · 2629 edges · 46 communities (40 shown, 6 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- cloud-store · contract
- App · library
- Product · hanging.spec
- ci · Dockerfile
- joinery · rooms
- package
- masonry · glazing
- types · space
- 20261207003506 artsocial accounts · Product
- Dashboard · Product
- museumWalls · museumGeometry
- StorageCollection · ArtistStorage
- installation · dropPreview
- Studio · shared
- LayoutEditor · layout
- engine · space
- works · engine
- labelTypography · museumLabel
- museumCeiling · museumGeometry
- architecture · types
- ArtworkReview · ImportWorks
- glazing · museumGeometry
- Visit · Product
- Gallery · layout
- roof · space
- tsconfig
- storageScene · CollectionGrid
- ArtworkReview · shared
- layout · rooms
- storageScene · works
- CollectionGrid
- CREDITS
- AGENTS · agent
- architecture
- README · CREDITS
- vercel
- ARCHITECTURE
- silhouette
- LayoutEditor
- SculptureReconstruction · types
- CREDITS
- index · Product
- ArtworkReview
- ImportWorks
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
9. `WorkspaceView()` - 23 edges
10. `createGalleryService()` - 22 edges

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

## Communities (46 total, 6 thin omitted)

### Community 0 - "cloud-store · contract"
Cohesion: 0.06
Nodes (77): fetch(), body(), fetch(), json(), jsonBody(), Photo-derived sculpture, accountConfigScript(), accountId() (+69 more)

### Community 1 - "App · library"
Cohesion: 0.08
Nodes (57): AccountApp(), leaveAccount(), onPublish(), recover(), App(), ArtistStorage, currentPath(), dashboardPaths (+49 more)

### Community 2 - "Product · hanging.spec"
Cohesion: 0.07
Nodes (20): port, { url, publicKey }, @playwright/test, env, { url, publicKey, secretKey }, catalogue, edition(), DEFAULT_LABEL_SIZE (+12 more)

### Community 3 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 4 - "joinery · rooms"
Cohesion: 0.13
Nodes (29): insideNewRoom(), LIGHT_HALL_BAY_CM, LIGHT_HALL_GLASS, ROOM_OPTIONS, SALON_PLANTERS, loadModel(), galleryTexture(), garden() (+21 more)

### Community 5 - "package"
Cohesion: 0.06
Nodes (40): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@2.120.0, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies (+32 more)

### Community 6 - "masonry · glazing"
Cohesion: 0.11
Nodes (26): glassColors, glassUniforms(), hallExterior(), panes, rayCode, skyCode, sunward, westEnd (+18 more)

### Community 7 - "types · space"
Cohesion: 0.14
Nodes (26): DashboardPage, GalleryProps, ROOM, StudioProps, Wall, WALLS, buildRoom(), lightRoom() (+18 more)

### Community 8 - "20261207003506 artsocial accounts · Product"
Cohesion: 0.14
Nodes (22): artist_follows_following, artist_messages_recipient, artist_messages_sender, artsocial_internal.handles, artsocial_internal.keep_latest_draft(), artsocial_internal.new_artist(), artsocial_internal.registrations, artsocial_latest_draft (+14 more)

### Community 9 - "Dashboard · Product"
Cohesion: 0.12
Nodes (24): DashboardProps, Avatar(), Brand(), byViews(), Collection(), Cover(), curatedStyles, Dashboard() (+16 more)

### Community 10 - "museumWalls · museumGeometry"
Cohesion: 0.16
Nodes (22): shade(), cellRect(), course(), panel(), tint(), daylight(), windowLight(), archHeight() (+14 more)

### Community 11 - "StorageCollection · ArtistStorage"
Cohesion: 0.12
Nodes (10): lucide-react, react, Exhibition, RoomVersion, Gallery(), ArtistStorage(), Props, Props (+2 more)

### Community 12 - "installation · dropPreview"
Cohesion: 0.16
Nodes (17): displayCentimetres, formatCentimetres(), ITEM_MIME, Placement, Surface, dropPreview(), hidePreview(), showPreview() (+9 more)

### Community 13 - "Studio · shared"
Cohesion: 0.18
Nodes (21): mediaNames, mediaTypes, requireMeasurements(), restore(), SaveChanges, sessionKey(), Stage, surfaceName() (+13 more)

### Community 14 - "LayoutEditor · layout"
Cohesion: 0.19
Nodes (19): suggestLabelPosition(), surfaceSize(), validatePlacement(), surface(), artworkPosition(), center(), LabelBox, LayoutEditor() (+11 more)

### Community 15 - "engine · space"
Cohesion: 0.19
Nodes (18): galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move(), pick() (+10 more)

### Community 16 - "works · engine"
Cohesion: 0.22
Nodes (15): disposeObject(), canvasTexture(), caption(), finishTexture(), frame(), imageFace(), missing(), LoadContext (+7 more)

### Community 17 - "labelTypography · museumLabel"
Cohesion: 0.16
Nodes (15): breaks(), fonts, fontStyles, paintLabelInk(), typeset(), Paragraph, refreshLabelFonts(), Role (+7 more)

### Community 18 - "museumCeiling · museumGeometry"
Cohesion: 0.26
Nodes (12): three, interpolate(), vaultedCeiling(), band(), bar(), curb(), curve(), octagon() (+4 more)

### Community 19 - "architecture · types"
Cohesion: 0.25
Nodes (16): Durable accounts, Deduplicated entries, Exhibition discovery, Installation editor, Glass museum wall label, Light Hall, Mobile viewing, Artist dashboard and public portfolio (+8 more)

### Community 20 - "ArtworkReview · ImportWorks"
Cohesion: 0.28
Nodes (15): uploadAsset(), fitImageSize(), Medium, replaceImage(), Dimensions, finishes, SizeAxis, ImportWorks() (+7 more)

### Community 21 - "glazing · museumGeometry"
Cohesion: 0.26
Nodes (10): curtain(), rect(), suspendedGlass(), parquetFloor(), threshold(), windowApron(), Faces, interiorGlass() (+2 more)

### Community 22 - "Visit · Product"
Cohesion: 0.19
Nodes (9): getMuseumTemplate(), VisitProps, labelParagraphs(), ArtistRecord(), ArtRecord(), GalleryScene, MuseumTour(), Visit() (+1 more)

### Community 23 - "Gallery · layout"
Cohesion: 0.25
Nodes (15): intersectsPassage(), placementSize(), hasWindowWall(), directions, Engine, FlatElevation(), FlatPlaque(), FlatView() (+7 more)

### Community 24 - "roof · space"
Cohesion: 0.20
Nodes (14): altitude(), clip(), FacePoint, haunch(), rib, roof(), capHeight(), profile() (+6 more)

### Community 25 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 27 - "storageScene · CollectionGrid"
Cohesion: 0.19
Nodes (12): Entry, front, Gesture, idle, Pose, collectionSize(), CollectionSize, maxStoragePitch (+4 more)

### Community 28 - "ArtworkReview · shared"
Cohesion: 0.46
Nodes (13): resizeImageSize(), ArtworkReview(), changeMedium(), checkSize(), loadAspect(), patch(), saveSize(), step() (+5 more)

### Community 29 - "layout · rooms"
Cohesion: 0.18
Nodes (11): axialPassage, centred(), GALLERY_PASSAGES, glassClearanceTaken(), Interval, LABEL_DEPTH_CM, overlaps(), Passage (+3 more)

### Community 30 - "storageScene · works"
Cohesion: 0.24
Nodes (10): buildWorks(), metres(), envelope(), shadowTexture(), storageScene(), loadPiece(), rotate(), render() (+2 more)

### Community 31 - "CollectionGrid"
Cohesion: 0.33
Nodes (11): CollectionGrid(), apply(), navigate(), pointerDown(), pointerEnd(), pointerMove(), stopTurn(), turnTo() (+3 more)

### Community 32 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 33 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 34 - "architecture"
Cohesion: 0.22
Nodes (9): ArtSocial architecture and product decisions, Domain boundaries, Existing museum visits, First release, Geometry and fidelity, Second phase, Storage and publication, Visual references (+1 more)

### Community 35 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 36 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 37 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 38 - "silhouette"
Cohesion: 0.48
Nodes (6): at(), estimateStudy(), hull(), Mask, projectedMesh(), readMask()

### Community 40 - "SculptureReconstruction · types"
Cohesion: 0.40
Nodes (5): result(), SculptureReconstruction(), build(), State, Artwork

### Community 41 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **161 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+156 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 267 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `Gallery · layout` to `joinery · rooms`, `masonry · glazing`, `engine · space`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _161 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.06101010101010101 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `StorageCollection · ArtistStorage` to `Gallery · layout`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `App · library` be split into smaller, more focused modules?**
  _Cohesion score 0.07971014492753623 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `engine · space` to `joinery · rooms`, `types · space`, `installation · dropPreview`, `works · engine`, `Gallery · layout`, `storageScene · works`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
