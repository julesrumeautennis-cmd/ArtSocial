# Graph Report - ArtSocial  (2026-12-05)

## Corpus Check
- Corpus is ~45,169 words - fits in a single context window. You may not need a graph.

## Summary
- 622 nodes · 1565 edges · 14 communities (11 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- ArtworkReview · shared
- museumWalls · museumGeometry
- installation · types
- engine · works
- contract · service
- Dashboard · App
- architecture · CREDITS
- labelTypography · Gallery
- ci · Dockerfile
- package · SculptureReconstruction
- tsconfig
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
- `Measured exhibition room` --frames the outside view with--> `Photographic gallery windows and daylight`  [EXTRACTED]
  src/core/types.ts → public/gallery/CREDITS.md
- `Public visit` --uses--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Project coordinator` --waits for before merging--> `Verify prototype`  [EXTRACTED]
  AGENTS.md → .github/workflows/ci.yml
- `Installation editor` --places works on walls and floor of--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `exhibitionRecord()` --calls--> `validatePlacement()`  [EXTRACTED]
  server/contract.ts → src/core/layout.ts

## Import Cycles
- None detected.

## Communities (14 total, 3 thin omitted)

### Community 0 - "ArtworkReview · shared"
Cohesion: 0.07
Nodes (61): lucide-react@^1.88.0, lucide-react, uploadAsset(), fitImageSize(), resizeImageSize(), Medium, StudioProps, ArtworkReview() (+53 more)

### Community 1 - "museumWalls · museumGeometry"
Cohesion: 0.09
Nodes (51): three, BuildOptions, buildRoom(), interpolate(), vaultedCeiling(), band(), bar(), curb() (+43 more)

### Community 2 - "installation · types"
Cohesion: 0.07
Nodes (44): Installation editor, Measured exhibition room, @playwright/test, displayCentimetres, formatCentimetres(), catalogue, edition(), axialPassage (+36 more)

### Community 3 - "engine · works"
Cohesion: 0.07
Nodes (52): Surface, lightRoom(), Feedback, galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera() (+44 more)

### Community 4 - "contract · service"
Cohesion: 0.08
Nodes (36): port, artwork(), asset(), dimension(), exhibitionRecord(), field(), invalid(), key() (+28 more)

### Community 5 - "Dashboard · App"
Cohesion: 0.07
Nodes (47): App(), onPublish(), updateProfile(), currentPath(), dashboardPaths, Message(), messageOf(), PublicVisit() (+39 more)

### Community 6 - "architecture · CREDITS"
Cohesion: 0.05
Nodes (45): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, ArtSocial architecture and product decisions, Domain boundaries, First release (+37 more)

### Community 7 - "labelTypography · Gallery"
Cohesion: 0.09
Nodes (35): GALLERY_PASSAGES, intersectsPassage(), LABEL_DEPTH_CM, placementSize(), VisitProps, directions, Engine, FlatElevation() (+27 more)

### Community 8 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 9 - "package · SculptureReconstruction"
Cohesion: 0.06
Nodes (40): dependencies, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, devDependencies, @playwright/test@^1.65.2, @types/node@^24.19.4, @types/react@^19.3.3 (+32 more)

### Community 10 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

## Knowledge Gaps
- **112 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+107 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 186 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `galleryEngine()` connect `engine · works` to `museumWalls · museumGeometry`, `installation · types`, `labelTypography · Gallery`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _112 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ArtworkReview · shared` be split into smaller, more focused modules?**
  _Cohesion score 0.07145501666049611 - nodes in this community are weakly interconnected._
- **Why does `GalleryScene()` connect `labelTypography · Gallery` to `engine · works`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `wallSection()` (e.g. with `.mesh()` and `mouldingLight()`) actually correct?**
  _`wallSection()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `museumWalls · museumGeometry` be split into smaller, more focused modules?**
  _Cohesion score 0.08959311424100157 - nodes in this community are weakly interconnected._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
