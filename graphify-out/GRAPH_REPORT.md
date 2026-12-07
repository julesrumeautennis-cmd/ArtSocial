# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 90 files · ~65,895 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 847 nodes · 2268 edges · 34 communities (29 shown, 5 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 85 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- ArtworkReview · shared
- cloud-store · contract
- Dashboard · App
- works · engine
- ci · Dockerfile
- CollectionRail · storageScene
- package
- museumWalls · museumGeometry
- joinery · windows
- glazing · museumLabel
- masonry · index
- museumCeiling · museumFloor
- installation · dropPreview
- hanging.spec · catalogue
- museumPlan · roomContract
- architecture · types
- roof · glazing
- layout · rooms
- tsconfig
- Gallery · layout
- Visit · Product
- CREDITS
- labelTypography
- AGENTS · agent
- README · CREDITS
- vercel
- ARCHITECTURE
- LayoutEditor
- architecture
- CREDITS
- ArtistStorage
- StorageCollection
- graph

## God Nodes (most connected - your core abstractions)
1. `Faces` - 32 edges
2. `three` - 31 edges
3. `galleryEngine()` - 31 edges
4. `RequestError` - 27 edges
5. `validatePlacement()` - 27 edges
6. `tint()` - 27 edges
7. `ArtworkReview()` - 24 edges
8. `wallSection()` - 22 edges
9. `WorkspaceView()` - 21 edges
10. `App()` - 18 edges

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

## Communities (34 total, 5 thin omitted)

### Community 0 - "ArtworkReview · shared"
Cohesion: 0.06
Nodes (79): lucide-react, react, uploadAsset(), fitImageSize(), resizeImageSize(), result(), SculptureReconstruction(), build() (+71 more)

### Community 1 - "cloud-store · contract"
Cohesion: 0.06
Nodes (65): body(), fetch(), json(), jsonBody(), port, access, beginUpload(), checkCapacity() (+57 more)

### Community 2 - "Dashboard · App"
Cohesion: 0.07
Nodes (48): App(), createExhibition(), edit(), onPublish(), updateProfile(), ArtistStorage, currentPath(), dashboardPaths (+40 more)

### Community 3 - "works · engine"
Cohesion: 0.08
Nodes (46): SALON_PLANTERS, galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move() (+38 more)

### Community 4 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 5 - "CollectionRail · storageScene"
Cohesion: 0.09
Nodes (34): CollectionRail(), apply(), browse(), navigate(), pointerDown(), pointerEnd(), pointerMove(), stopTurn() (+26 more)

### Community 6 - "package"
Cohesion: 0.06
Nodes (38): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies, @playwright/test@^1.65.2 (+30 more)

### Community 7 - "museumWalls · museumGeometry"
Cohesion: 0.14
Nodes (24): shade(), windowApron(), cellRect(), course(), panel(), tint(), daylight(), windowLight() (+16 more)

### Community 8 - "joinery · windows"
Cohesion: 0.20
Nodes (20): insideNewRoom(), clerestoryLight(), sunDirection, horizontal(), salonFloor(), weave(), buildSalon(), illuminate() (+12 more)

### Community 9 - "glazing · museumLabel"
Cohesion: 0.15
Nodes (18): GALLERY_PASSAGES, curtain(), glassColors, glassUniforms(), rayCode, rect(), skyCode, suspendedGlass() (+10 more)

### Community 10 - "masonry · index"
Cohesion: 0.14
Nodes (19): hallExterior(), sunward, buildLightHall(), lights(), beds, block(), tex(), course() (+11 more)

### Community 11 - "museumCeiling · museumFloor"
Cohesion: 0.20
Nodes (18): three, buildRoom(), interpolate(), vaultedCeiling(), band(), bar(), curb(), curve() (+10 more)

### Community 12 - "installation · dropPreview"
Cohesion: 0.15
Nodes (19): displayCentimetres, formatCentimetres(), GalleryProps, Placement, Surface, dropPreview(), hidePreview(), showPreview() (+11 more)

### Community 13 - "hanging.spec · catalogue"
Cohesion: 0.13
Nodes (9): @playwright/test, catalogue, edition(), DEFAULT_LABEL_SIZE, suggestLabelPosition(), surfaceSize(), art, one (+1 more)

### Community 14 - "museumPlan · roomContract"
Cohesion: 0.17
Nodes (17): Wall, lightRoom(), keys, WindowProbe, chambers, closedPassages(), opposite, reveal (+9 more)

### Community 15 - "architecture · types"
Cohesion: 0.19
Nodes (19): Second phase, Durable accounts, Deduplicated entries, Exhibition discovery, Installation editor, Glass museum wall label, Light Hall, Mobile viewing (+11 more)

### Community 16 - "roof · glazing"
Cohesion: 0.18
Nodes (17): panes, westEnd, altitude(), clip(), FacePoint, haunch(), rib, roof() (+9 more)

### Community 17 - "layout · rooms"
Cohesion: 0.18
Nodes (15): axialPassage, centred(), glassClearanceTaken(), Interval, LABEL_DEPTH_CM, overlaps(), Passage, validatePlacement() (+7 more)

### Community 18 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 19 - "Gallery · layout"
Cohesion: 0.27
Nodes (14): intersectsPassage(), placementSize(), hasWindowWall(), directions, Engine, FlatElevation(), FlatPlaque(), FlatView() (+6 more)

### Community 21 - "Visit · Product"
Cohesion: 0.22
Nodes (6): VisitProps, labelParagraphs(), ArtistRecord(), ArtRecord(), Visit(), WallLabelRecord()

### Community 22 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 23 - "labelTypography"
Cohesion: 0.24
Nodes (8): breaks(), fonts, fontStyles, paintLabelInk(), typeset(), Paragraph, Role, wrap()

### Community 24 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 25 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 26 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 27 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 29 - "architecture"
Cohesion: 0.33
Nodes (6): ArtSocial architecture and product decisions, Domain boundaries, First release, Geometry and fidelity, Storage and publication, Visual references

### Community 30 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **148 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+143 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 246 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `Gallery · layout` to `joinery · windows`, `masonry · index`, `works · engine`, `museumPlan · roomContract`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _148 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ArtworkReview · shared` be split into smaller, more focused modules?**
  _Cohesion score 0.05643564356435644 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `ArtworkReview · shared` to `Gallery · layout`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.05670103092783505 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `works · engine` to `joinery · windows`, `installation · dropPreview`, `museumPlan · roomContract`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
