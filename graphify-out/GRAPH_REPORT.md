# Graph Report - ArtSocial  (2026-12-05)

## Corpus Check
- Corpus is ~45,244 words - fits in a single context window. You may not need a graph.

## Summary
- 625 nodes · 1569 edges · 15 communities (12 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- layout · installation
- museumWalls · museumGeometry
- ArtworkReview · shared
- contract · service
- Dashboard · App
- architecture · CREDITS
- works · engine
- ci · Dockerfile
- package · exhibition.spec
- labelTypography · Visit
- tsconfig
- LayoutEditor · shared
- LayoutEditor
- graph

## God Nodes (most connected - your core abstractions)
1. `galleryEngine()` - 29 edges
2. `validatePlacement()` - 22 edges
3. `wallSection()` - 22 edges
4. `ArtworkReview()` - 22 edges
5. `tint()` - 21 edges
6. `WorkspaceView()` - 20 edges
7. `App()` - 18 edges
8. `installationGestures()` - 18 edges
9. `Faces` - 18 edges
10. `LayoutEditor()` - 18 edges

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

## Communities (15 total, 3 thin omitted)

### Community 0 - "layout · installation"
Cohesion: 0.07
Nodes (59): catalogue, edition(), axialPassage, centred(), DEFAULT_LABEL_SIZE, GALLERY_PASSAGES, intersectsPassage(), Interval (+51 more)

### Community 1 - "museumWalls · museumGeometry"
Cohesion: 0.09
Nodes (51): three, buildRoom(), interpolate(), vaultedCeiling(), band(), bar(), curb(), curve() (+43 more)

### Community 2 - "ArtworkReview · shared"
Cohesion: 0.08
Nodes (56): react@^19.3.1, react, uploadAsset(), fitImageSize(), resizeImageSize(), result(), SculptureReconstruction(), build() (+48 more)

### Community 3 - "contract · service"
Cohesion: 0.08
Nodes (37): port, Photo-derived sculpture, artwork(), asset(), dimension(), exhibitionRecord(), field(), invalid() (+29 more)

### Community 4 - "Dashboard · App"
Cohesion: 0.07
Nodes (47): App(), onPublish(), updateProfile(), currentPath(), dashboardPaths, Message(), messageOf(), PublicVisit() (+39 more)

### Community 5 - "architecture · CREDITS"
Cohesion: 0.05
Nodes (45): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, ArtSocial architecture and product decisions, Domain boundaries, First release (+37 more)

### Community 6 - "works · engine"
Cohesion: 0.08
Nodes (43): lightRoom(), galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move() (+35 more)

### Community 7 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (44): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+36 more)

### Community 8 - "package · exhibition.spec"
Cohesion: 0.06
Nodes (37): dependencies, lucide-react@^1.88.0, react-dom@^19.3.1, three@^0.187.0, devDependencies, @playwright/test@^1.65.2, @types/node@^24.19.4, @types/react@^19.3.3 (+29 more)

### Community 9 - "labelTypography · Visit"
Cohesion: 0.08
Nodes (27): displayCentimetres, formatCentimetres(), LABEL_DEPTH_CM, VisitProps, FlatPlaque(), breaks(), fonts, fontStyles (+19 more)

### Community 10 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 12 - "LayoutEditor · shared"
Cohesion: 0.27
Nodes (10): artworkPosition(), center(), LayoutEditor(), newBox(), openBox(), pick(), place(), select() (+2 more)

## Knowledge Gaps
- **113 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+108 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 188 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `galleryEngine()` connect `works · engine` to `layout · installation`, `museumWalls · museumGeometry`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _113 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `layout · installation` be split into smaller, more focused modules?**
  _Cohesion score 0.0712962962962963 - nodes in this community are weakly interconnected._
- **Why does `GalleryScene()` connect `layout · installation` to `works · engine`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `wallSection()` (e.g. with `.mesh()` and `mouldingLight()`) actually correct?**
  _`wallSection()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `museumWalls · museumGeometry` be split into smaller, more focused modules?**
  _Cohesion score 0.08959311424100157 - nodes in this community are weakly interconnected._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
