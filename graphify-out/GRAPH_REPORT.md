# Graph Report - ArtSocial  (2026-12-05)

## Corpus Check
- Corpus is ~26,766 words - fits in a single context window. You may not need a graph.

## Summary
- 451 nodes · 997 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- LayoutEditor · shared
- engine · works
- contract · service
- ci · Dockerfile
- architecture · AGENTS
- package · exhibition.spec
- App · library
- Dashboard · Product
- tsconfig
- Visit
- graph

## God Nodes (most connected - your core abstractions)
1. `galleryEngine()` - 26 edges
2. `WorkspaceView()` - 18 edges
3. `App()` - 17 edges
4. `LayoutEditor()` - 16 edges
5. `validatePlacement()` - 15 edges
6. `createGalleryService()` - 14 edges
7. `compilerOptions` - 14 edges
8. `RequestError` - 13 edges
9. `ArtworkReview()` - 13 edges
10. `exhibitionRecord()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Installation editor` --places works on walls and floor of--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Public visit` --uses--> `Measured exhibition room`  [EXTRACTED]
  docs/architecture.md → src/core/types.ts
- `Project coordinator` --waits for before merging--> `Verify prototype`  [EXTRACTED]
  AGENTS.md → .github/workflows/ci.yml
- `exhibitionRecord()` --calls--> `validatePlacement()`  [EXTRACTED]
  server/contract.ts → src/core/layout.ts
- `App()` --calls--> `navigate()`  [EXTRACTED]
  src/App.tsx → src/dashboard/Dashboard.tsx

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

### Community 0 - "LayoutEditor · shared"
Cohesion: 0.05
Nodes (73): lucide-react, react, uploadAsset(), catalogue, placementSize(), surfaceSize(), validatePlacement(), result() (+65 more)

### Community 1 - "engine · works"
Cohesion: 0.07
Nodes (61): three, GalleryProps, Surface, Wall, basic(), batch(), BuildOptions, buildRoom() (+53 more)

### Community 2 - "contract · service"
Cohesion: 0.08
Nodes (36): port, artwork(), asset(), dimension(), exhibitionRecord(), field(), invalid(), key() (+28 more)

### Community 3 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (42): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+34 more)

### Community 4 - "architecture · AGENTS"
Cohesion: 0.07
Nodes (35): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, ArtSocial architecture and product decisions, Domain boundaries, First release (+27 more)

### Community 5 - "package · exhibition.spec"
Cohesion: 0.06
Nodes (37): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, devDependencies, @playwright/test@^1.65.2, @types/node@^24.19.4 (+29 more)

### Community 6 - "App · library"
Cohesion: 0.16
Nodes (23): App(), onPublish(), updateProfile(), visit(), Message(), messageOf(), PublicVisit(), Studio (+15 more)

### Community 7 - "Dashboard · Product"
Cohesion: 0.18
Nodes (20): DashboardProps, Avatar(), Brand(), Collection(), Cover(), Dashboard(), navigate(), ExhibitionCard() (+12 more)

### Community 8 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 10 - "Visit"
Cohesion: 0.29
Nodes (3): ArtistRecord(), ArtRecord(), Visit()

## Knowledge Gaps
- **89 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+84 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 139 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `LayoutEditor · shared` to `engine · works`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resetPointer()`) actually correct?**
  _`galleryEngine()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _89 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `LayoutEditor · shared` be split into smaller, more focused modules?**
  _Cohesion score 0.052028732284993204 - nodes in this community are weakly interconnected._
- **Should `engine · works` be split into smaller, more focused modules?**
  _Cohesion score 0.07042253521126761 - nodes in this community are weakly interconnected._
- **Should `contract · service` be split into smaller, more focused modules?**
  _Cohesion score 0.07985193019566367 - nodes in this community are weakly interconnected._
- **Should `ci · Dockerfile` be split into smaller, more focused modules?**
  _Cohesion score 0.0507399577167019 - nodes in this community are weakly interconnected._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
