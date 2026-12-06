# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- Corpus is ~47,359 words - fits in a single context window. You may not need a graph.

## Summary
- 669 nodes · 1697 edges · 18 communities (15 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- cloud-store · contract
- museumWalls · museumGeometry
- ArtworkReview · shared
- engine · works
- Dashboard · App
- architecture · CREDITS
- ci · Dockerfile
- package
- installation · layout
- labelTypography · Gallery
- types · hanging.spec
- LayoutEditor · layout
- Visit · labelTypography
- tsconfig
- vercel
- LayoutEditor
- graph

## God Nodes (most connected - your core abstractions)
1. `galleryEngine()` - 29 edges
2. `RequestError` - 27 edges
3. `validatePlacement()` - 22 edges
4. `wallSection()` - 22 edges
5. `ArtworkReview()` - 22 edges
6. `tint()` - 21 edges
7. `WorkspaceView()` - 20 edges
8. `App()` - 18 edges
9. `installationGestures()` - 18 edges
10. `Faces` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Installation editor` --places works on walls and floor of--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Measured exhibition room` --frames the outside view with--> `Photographic gallery windows and daylight`  [EXTRACTED]
  src/core/types.ts → public/gallery/CREDITS.md
- `Public visit` --uses--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Project coordinator` --waits for before merging--> `Verify prototype`  [EXTRACTED]
  AGENTS.md → .github/workflows/ci.yml
- `exhibitionRecord()` --calls--> `validatePlacement()`  [EXTRACTED]
  server/contract.ts → src/core/layout.ts

## Import Cycles
- None detected.

## Communities (18 total, 3 thin omitted)

### Community 0 - "cloud-store · contract"
Cohesion: 0.06
Nodes (65): body(), fetch(), json(), jsonBody(), port, @playwright/test, access, beginUpload() (+57 more)

### Community 1 - "museumWalls · museumGeometry"
Cohesion: 0.08
Nodes (54): three, LABEL_DEPTH_CM, buildRoom(), interpolate(), vaultedCeiling(), band(), bar(), curb() (+46 more)

### Community 2 - "ArtworkReview · shared"
Cohesion: 0.08
Nodes (57): react, uploadAsset(), displayCentimetres, fitImageSize(), resizeImageSize(), result(), SculptureReconstruction(), build() (+49 more)

### Community 3 - "engine · works"
Cohesion: 0.07
Nodes (56): Wall, BuildOptions, lightRoom(), Feedback, galleryEngine(), cutaway(), frameStorage(), highlight() (+48 more)

### Community 4 - "Dashboard · App"
Cohesion: 0.07
Nodes (47): App(), onPublish(), updateProfile(), currentPath(), dashboardPaths, Message(), messageOf(), PublicVisit() (+39 more)

### Community 5 - "architecture · CREDITS"
Cohesion: 0.05
Nodes (48): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, ArtSocial architecture and product decisions, Domain boundaries, First release (+40 more)

### Community 6 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (44): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+36 more)

### Community 7 - "package"
Cohesion: 0.06
Nodes (38): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies, @playwright/test@^1.65.2 (+30 more)

### Community 8 - "installation · layout"
Cohesion: 0.13
Nodes (25): axialPassage, centred(), intersectsPassage(), Interval, Passage, placementSize(), validatePlacement(), Volume (+17 more)

### Community 9 - "labelTypography · Gallery"
Cohesion: 0.15
Nodes (20): GALLERY_PASSAGES, directions, Engine, FlatElevation(), FlatPlaque(), FlatView(), GalleryScene(), mainPigments (+12 more)

### Community 10 - "types · hanging.spec"
Cohesion: 0.18
Nodes (10): catalogue, DEFAULT_LABEL_SIZE, Artwork, Exhibition, Placement, ROOM, RoomVersion, art (+2 more)

### Community 11 - "LayoutEditor · layout"
Cohesion: 0.19
Nodes (15): edition(), suggestLabelPosition(), surfaceSize(), WALLS, Gallery(), artworkPosition(), center(), LabelBox (+7 more)

### Community 12 - "Visit · labelTypography"
Cohesion: 0.18
Nodes (9): lucide-react, formatCentimetres(), VisitProps, hasLabelText(), labelParagraphs(), ArtistRecord(), ArtRecord(), Visit() (+1 more)

### Community 13 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 15 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

## Knowledge Gaps
- **126 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 202 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `galleryEngine()` connect `engine · works` to `installation · layout`, `museumWalls · museumGeometry`, `labelTypography · Gallery`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _126 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.05648625429553265 - nodes in this community are weakly interconnected._
- **Why does `GalleryScene()` connect `labelTypography · Gallery` to `engine · works`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `wallSection()` (e.g. with `.mesh()` and `mouldingLight()`) actually correct?**
  _`wallSection()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `museumWalls · museumGeometry` be split into smaller, more focused modules?**
  _Cohesion score 0.08191808191808192 - nodes in this community are weakly interconnected._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
