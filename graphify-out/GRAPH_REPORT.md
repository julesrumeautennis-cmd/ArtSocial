# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 108 files · ~75,403 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .toml 1)

## Summary
- 965 nodes · 2629 edges · 37 communities (33 shown, 4 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- cloud-store · contract
- ArtworkReview · shared
- App · library
- Product · museums
- works · engine
- ci · Dockerfile
- package
- masonry · glazing
- storageScene · CollectionGrid
- museumWalls · museumGeometry
- 20261207003506 artsocial accounts · Product
- Dashboard · Product
- joinery · windows
- museumCeiling · museumFloor
- types · museumPlan
- LayoutEditor · layout
- installation · dropPreview
- labelTypography · museumLabel
- architecture · types
- roof · space
- tsconfig
- Visit · Product
- Gallery · layout
- layout · rooms
- CREDITS
- AGENTS · agent
- architecture
- README · CREDITS
- museumWalls · museumLight
- vercel
- ARCHITECTURE
- LayoutEditor
- CREDITS
- index · Product
- LayoutEditor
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

## Communities (37 total, 4 thin omitted)

### Community 0 - "cloud-store · contract"
Cohesion: 0.06
Nodes (77): fetch(), body(), fetch(), json(), jsonBody(), Photo-derived sculpture, accountConfigScript(), accountId() (+69 more)

### Community 1 - "ArtworkReview · shared"
Cohesion: 0.06
Nodes (61): uploadAsset(), displayCentimetres, fitImageSize(), resizeImageSize(), ROOM_OPTIONS, Medium, RoomVersion, StudioProps (+53 more)

### Community 2 - "App · library"
Cohesion: 0.08
Nodes (59): react, AccountApp(), leaveAccount(), onPublish(), recover(), App(), ArtistStorage, currentPath() (+51 more)

### Community 3 - "Product · museums"
Cohesion: 0.07
Nodes (22): port, { url, publicKey }, @playwright/test, env, { url, publicKey, secretKey }, catalogue, edition(), getMuseumTemplate() (+14 more)

### Community 4 - "works · engine"
Cohesion: 0.07
Nodes (47): LIGHT_HALL_BAY_CM, LIGHT_HALL_GLASS, SALON_PLANTERS, galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera() (+39 more)

### Community 5 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 6 - "package"
Cohesion: 0.06
Nodes (41): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@2.120.0, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies (+33 more)

### Community 7 - "masonry · glazing"
Cohesion: 0.11
Nodes (27): glassColors, glassUniforms(), hallExterior(), panes, rayCode, skyCode, sunward, westEnd (+19 more)

### Community 8 - "storageScene · CollectionGrid"
Cohesion: 0.10
Nodes (31): CollectionGrid(), apply(), navigate(), pointerDown(), pointerEnd(), pointerMove(), stopTurn(), turnTo() (+23 more)

### Community 9 - "museumWalls · museumGeometry"
Cohesion: 0.17
Nodes (22): curtain(), rect(), suspendedGlass(), windowApron(), cellRect(), course(), Faces, panel() (+14 more)

### Community 10 - "20261207003506 artsocial accounts · Product"
Cohesion: 0.14
Nodes (22): artist_follows_following, artist_messages_recipient, artist_messages_sender, artsocial_internal.handles, artsocial_internal.keep_latest_draft(), artsocial_internal.new_artist(), artsocial_internal.registrations, artsocial_latest_draft (+14 more)

### Community 11 - "Dashboard · Product"
Cohesion: 0.12
Nodes (24): DashboardProps, Avatar(), Brand(), byViews(), Collection(), Cover(), curatedStyles, Dashboard() (+16 more)

### Community 12 - "joinery · windows"
Cohesion: 0.20
Nodes (20): insideNewRoom(), clerestoryLight(), sunDirection, horizontal(), salonFloor(), weave(), buildSalon(), illuminate() (+12 more)

### Community 13 - "museumCeiling · museumFloor"
Cohesion: 0.19
Nodes (19): three, buildRoom(), interpolate(), vaultedCeiling(), band(), bar(), curb(), curve() (+11 more)

### Community 14 - "types · museumPlan"
Cohesion: 0.15
Nodes (21): DashboardPage, GalleryProps, ROOM, Wall, WALLS, lightRoom(), keys, RuntimeProps (+13 more)

### Community 15 - "LayoutEditor · layout"
Cohesion: 0.17
Nodes (19): DEFAULT_LABEL_SIZE, suggestLabelPosition(), surfaceSize(), validatePlacement(), surface(), artworkPosition(), center(), LabelBox (+11 more)

### Community 16 - "installation · dropPreview"
Cohesion: 0.16
Nodes (17): formatCentimetres(), ITEM_MIME, Placement, Surface, dropPreview(), hidePreview(), showPreview(), Feedback (+9 more)

### Community 17 - "labelTypography · museumLabel"
Cohesion: 0.16
Nodes (16): FlatPlaque(), breaks(), fonts, fontStyles, paintLabelInk(), typeset(), Paragraph, refreshLabelFonts() (+8 more)

### Community 18 - "architecture · types"
Cohesion: 0.25
Nodes (16): Durable accounts, Deduplicated entries, Exhibition discovery, Installation editor, Glass museum wall label, Light Hall, Mobile viewing, Artist dashboard and public portfolio (+8 more)

### Community 19 - "roof · space"
Cohesion: 0.21
Nodes (15): altitude(), clip(), FacePoint, haunch(), rib, roof(), capHeight(), profile() (+7 more)

### Community 20 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 21 - "Visit · Product"
Cohesion: 0.20
Nodes (8): VisitProps, labelParagraphs(), ArtistRecord(), ArtRecord(), GalleryScene, MuseumTour(), Visit(), WallLabelRecord()

### Community 23 - "Gallery · layout"
Cohesion: 0.29
Nodes (13): intersectsPassage(), placementSize(), hasWindowWall(), directions, Engine, FlatElevation(), FlatView(), GalleryScene() (+5 more)

### Community 24 - "layout · rooms"
Cohesion: 0.18
Nodes (11): axialPassage, centred(), GALLERY_PASSAGES, glassClearanceTaken(), Interval, LABEL_DEPTH_CM, overlaps(), Passage (+3 more)

### Community 25 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 26 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 27 - "architecture"
Cohesion: 0.22
Nodes (9): ArtSocial architecture and product decisions, Domain boundaries, Existing museum visits, First release, Geometry and fidelity, Second phase, Storage and publication, Visual references (+1 more)

### Community 28 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 29 - "museumWalls · museumLight"
Cohesion: 0.39
Nodes (7): shade(), daylight(), windowLight(), archHeight(), plasterField(), strip(), mouldingLight()

### Community 30 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 31 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 33 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

### Community 35 - "LayoutEditor"
Cohesion: 0.83
Nodes (4): LibraryHelp(), close(), escape(), outside()

## Knowledge Gaps
- **161 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+156 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 267 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `Gallery · layout` to `works · engine`, `joinery · windows`, `masonry · glazing`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _161 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.06101010101010101 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `ArtworkReview · shared` to `Gallery · layout`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `ArtworkReview · shared` be split into smaller, more focused modules?**
  _Cohesion score 0.059097127222982215 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `works · engine` to `installation · dropPreview`, `joinery · windows`, `types · museumPlan`, `Gallery · layout`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
