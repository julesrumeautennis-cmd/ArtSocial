# Graph Report - ArtSocial  (2026-12-05)

## Corpus Check
- Corpus is ~29,553 words - fits in a single context window. You may not need a graph.

## Summary
- 469 nodes · 1056 edges · 14 communities (11 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- contract · service
- shared · ArtworkReview
- LayoutEditor · types
- engine · architecture
- ci · Dockerfile
- architecture · AGENTS
- package · exhibition.spec
- App · library
- works · silhouette
- Dashboard · Product
- tsconfig
- LayoutEditor
- graph

## God Nodes (most connected - your core abstractions)
1. `galleryEngine()` - 30 edges
2. `WorkspaceView()` - 19 edges
3. `validatePlacement()` - 18 edges
4. `App()` - 17 edges
5. `LayoutEditor()` - 16 edges
6. `createGalleryService()` - 14 edges
7. `ArtworkReview()` - 14 edges
8. `compilerOptions` - 14 edges
9. `RequestError` - 13 edges
10. `exhibitionRecord()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Project coordinator` --waits for before merging--> `Verify prototype`  [EXTRACTED]
  AGENTS.md → .github/workflows/ci.yml
- `Installation editor` --places works on walls and floor of--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Public visit` --uses--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `exhibitionRecord()` --calls--> `validatePlacement()`  [EXTRACTED]
  server/contract.ts → src/core/layout.ts
- `App()` --calls--> `navigate()`  [EXTRACTED]
  src/App.tsx → src/dashboard/Dashboard.tsx

## Import Cycles
- None detected.

## Communities (14 total, 3 thin omitted)

### Community 0 - "contract · service"
Cohesion: 0.08
Nodes (37): port, artwork(), asset(), dimension(), exhibitionRecord(), field(), invalid(), key() (+29 more)

### Community 1 - "shared · ArtworkReview"
Cohesion: 0.09
Nodes (43): lucide-react, react, uploadAsset(), result(), SculptureReconstruction(), build(), State, Medium (+35 more)

### Community 2 - "LayoutEditor · types"
Cohesion: 0.10
Nodes (37): centred(), Interval, placementSize(), surfaceSize(), validatePlacement(), Volume, volume(), Artwork (+29 more)

### Community 3 - "engine · architecture"
Cohesion: 0.10
Nodes (41): GalleryProps, ROOM, basic(), batch(), BuildOptions, buildRoom(), ceiling(), daylight() (+33 more)

### Community 4 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 5 - "architecture · AGENTS"
Cohesion: 0.07
Nodes (36): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, ArtSocial architecture and product decisions, Domain boundaries, First release (+28 more)

### Community 6 - "package · exhibition.spec"
Cohesion: 0.06
Nodes (37): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, devDependencies, @playwright/test@^1.65.2, @types/node@^24.19.4 (+29 more)

### Community 7 - "App · library"
Cohesion: 0.11
Nodes (27): App(), onPublish(), updateProfile(), visit(), Message(), messageOf(), PublicVisit(), Studio (+19 more)

### Community 8 - "works · silhouette"
Cohesion: 0.16
Nodes (22): three, at(), estimateStudy(), hull(), Mask, projectedMesh(), readMask(), buildWorks() (+14 more)

### Community 9 - "Dashboard · Product"
Cohesion: 0.18
Nodes (20): DashboardProps, Avatar(), Brand(), Collection(), Cover(), Dashboard(), navigate(), ExhibitionCard() (+12 more)

### Community 10 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

## Knowledge Gaps
- **93 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+88 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 145 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `galleryEngine()` connect `engine · architecture` to `works · silhouette`, `LayoutEditor · types`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resetPointer()`) actually correct?**
  _`galleryEngine()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _93 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `contract · service` be split into smaller, more focused modules?**
  _Cohesion score 0.07738095238095238 - nodes in this community are weakly interconnected._
- **Why does `GalleryScene()` connect `LayoutEditor · types` to `engine · architecture`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `shared · ArtworkReview` be split into smaller, more focused modules?**
  _Cohesion score 0.08956228956228957 - nodes in this community are weakly interconnected._
- **Why does `buildWorks()` connect `works · silhouette` to `engine · architecture`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
