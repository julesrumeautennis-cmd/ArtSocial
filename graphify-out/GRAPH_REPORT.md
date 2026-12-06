# Graph Report - ArtSocial  (2026-12-06)

## Corpus Check
- 87 files · ~60,993 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 794 nodes · 2127 edges · 22 communities (19 shown, 3 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- museumWalls · glazing
- cloud-store · contract
- ArtworkReview · shared
- layout · LayoutEditor
- works · engine
- Dashboard · App
- labelTypography · Visit
- ci · Dockerfile
- package
- joinery · windows
- architecture · types
- tsconfig
- CREDITS
- AGENTS · agent
- README · CREDITS
- vercel
- ARCHITECTURE
- LayoutEditor
- architecture
- CREDITS
- graph

## God Nodes (most connected - your core abstractions)
1. `galleryEngine()` - 31 edges
2. `Faces` - 30 edges
3. `three` - 29 edges
4. `RequestError` - 27 edges
5. `validatePlacement()` - 27 edges
6. `tint()` - 27 edges
7. `ArtworkReview()` - 24 edges
8. `wallSection()` - 22 edges
9. `WorkspaceView()` - 21 edges
10. `App()` - 19 edges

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

## Communities (22 total, 3 thin omitted)

### Community 0 - "museumWalls · glazing"
Cohesion: 0.05
Nodes (85): insideNewRoom(), Wall, buildRoom(), lightRoom(), keys, curtain(), glassColors, glassUniforms() (+77 more)

### Community 1 - "cloud-store · contract"
Cohesion: 0.06
Nodes (65): body(), fetch(), json(), jsonBody(), port, access, beginUpload(), checkCapacity() (+57 more)

### Community 2 - "ArtworkReview · shared"
Cohesion: 0.05
Nodes (67): lucide-react, react, uploadAsset(), fitImageSize(), resizeImageSize(), result(), SculptureReconstruction(), build() (+59 more)

### Community 3 - "layout · LayoutEditor"
Cohesion: 0.06
Nodes (60): @playwright/test, displayCentimetres, formatCentimetres(), catalogue, edition(), axialPassage, centred(), DEFAULT_LABEL_SIZE (+52 more)

### Community 4 - "works · engine"
Cohesion: 0.07
Nodes (52): galleryEngine(), cutaway(), frameStorage(), highlight(), initialCamera(), invalidate(), move(), pick() (+44 more)

### Community 5 - "Dashboard · App"
Cohesion: 0.07
Nodes (49): App(), createExhibition(), edit(), onPublish(), updateProfile(), ArtistStorage, currentPath(), dashboardPaths (+41 more)

### Community 6 - "labelTypography · Visit"
Cohesion: 0.08
Nodes (34): GALLERY_PASSAGES, LABEL_DEPTH_CM, hasWindowWall(), VisitProps, directions, Engine, FlatElevation(), FlatPlaque() (+26 more)

### Community 7 - "ci · Dockerfile"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, if, name, needs, permissions, runs-on (+35 more)

### Community 8 - "package"
Cohesion: 0.06
Nodes (38): dependencies, lucide-react@^1.88.0, react@^19.3.1, react-dom@^19.3.1, three@^0.187.0, @vercel/blob@^2.9.0, devDependencies, @playwright/test@^1.65.2 (+30 more)

### Community 9 - "joinery · windows"
Cohesion: 0.17
Nodes (25): three, SALON_PLANTERS, loadModel(), galleryTexture(), garden(), clerestoryLight(), sunDirection, horizontal() (+17 more)

### Community 10 - "architecture · types"
Cohesion: 0.19
Nodes (19): Second phase, Durable accounts, Deduplicated entries, Exhibition discovery, Installation editor, Glass museum wall label, Light Hall, Mobile viewing (+11 more)

### Community 11 - "tsconfig"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleResolution, noEmit (+7 more)

### Community 13 - "CREDITS"
Cohesion: 0.20
Nodes (8): Photographic gallery windows and daylight, Architectural references, ArtSocial gallery architecture and materials, Garden and glass, Glass wall labels, Surface materials, Garden Salon, Potted specimens

### Community 14 - "AGENTS · agent"
Cohesion: 0.25
Nodes (7): ArtSocial coordination, ArtSocial agent guide, Integration, Shared contracts, Working together, Project coordinator, Three specialist chats

### Community 15 - "README · CREDITS"
Cohesion: 0.22
Nodes (7): Collection images, ArtSocial, Fidelity, Project memory, Run locally, Vercel, Verification and delivery

### Community 16 - "vercel"
Cohesion: 0.25
Nodes (7): buildCommand, framework, installCommand, outputDirectory, regions, rewrites, $schema

### Community 17 - "ARCHITECTURE"
Cohesion: 0.29
Nodes (6): Photographic fidelity, ArtSocial gallery, Artwork, Hanging and visiting, Light and materials, Room and circulation

### Community 19 - "architecture"
Cohesion: 0.33
Nodes (6): ArtSocial architecture and product decisions, Domain boundaries, First release, Geometry and fidelity, Storage and publication, Visual references

### Community 20 - "CREDITS"
Cohesion: 0.50
Nodes (3): Dimensions and light, Light Hall, Materials

## Knowledge Gaps
- **140 isolated node(s):** `name`, `branches`, `branches`, `workflow_dispatch`, `group` (+135 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 231 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GalleryScene()` connect `labelTypography · Visit` to `museumWalls · glazing`, `joinery · windows`, `works · engine`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `galleryEngine()` (e.g. with `refresh()` and `resize()`) actually correct?**
  _`galleryEngine()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `branches`, `branches` to the rest of the system?**
  _140 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `museumWalls · glazing` be split into smaller, more focused modules?**
  _Cohesion score 0.053268765133171914 - nodes in this community are weakly interconnected._
- **Why does `Gallery()` connect `ArtworkReview · shared` to `labelTypography · Visit`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `cloud-store · contract` be split into smaller, more focused modules?**
  _Cohesion score 0.05575426046707343 - nodes in this community are weakly interconnected._
- **Why does `galleryEngine()` connect `works · engine` to `museumWalls · glazing`, `layout · LayoutEditor`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
Local rebuilds use the syntax tree and the reviewed concepts in docs/graph-facts.json. Model usage for the original discussion is outside this rebuild.
