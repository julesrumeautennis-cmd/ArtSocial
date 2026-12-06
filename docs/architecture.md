# ArtSocial architecture and product decisions

## First release

ArtSocial lets art students exhibit without a physical gallery. The first release provides an English-language web studio for computers and public visits on desktop and mobile in either orientation. Every show uses the same adaptable Three.js room. Home shows the artist’s exhibitions and current public shows. Explore ranks by actual visits and searches by exhibition title or artist. A portfolio carries the artist’s name, portrait, biography, website, CV, social links and contact details.

The artist creates an exhibition, selects any combination of painting, photograph and sculpture, and uploads a batch of originals. Paintings and photographs start with a framed long side of 70 cm. The other side follows the oriented source image, including a phone photograph’s EXIF rotation. Editing either dimension uses the original ratio at full precision. Existing recorded sizes are preserved when a work opens. Sculptures use independent measurements. Review shows the dimensions, medium-specific finish and optional description. Additional details include mounting and private notes. The reserve provides an orbiting examination and keeps the catalogue editable.

The installation editor opens on the chosen wall or floor. The artwork library appears first, followed by a compact surface selector and the collapsed Text and Position controls. Drag from the library to install a work or pick it up directly on the wall to move it. The original grab point stays under the pointer. An invalid drop keeps the last committed position. Numeric fields support keyboard installation. Before publication the artist names and describes the show. The visitor enters through a glass introduction, walks, and opens original work records.

Home brings the most recent private draft back within reach of its artist. Explore shows whole artworks, can group shows with the same artist credit, and stores its search, artist and sort settings in the URL. Leaving a visit returns to the originating dashboard entry and restores its scroll position and keyboard focus. A shared exhibition URL opens independently. Profile displays the server’s published revision for exhibitions owned by the browser. Private working copies and in-progress edits live in the studio.

## Domain boundaries

Dashboard, Studio and Gallery consume the public interfaces in src/core/types.ts. Coordinates and validation live in src/core/layout.ts. The application owns routing, private working copies, portfolio settings and API calls. Studio handles workflow state. Gallery draws and picks the room, works and labels. Its public Visit component reports entry into the room to the application. The Node service stores the published result and counts visitors.

## Geometry and fidelity

The central hanging area measures 12 × 8.5 × 4.2 metres. The architectural model adapts the axial picture-gallery bays and cross-axis antechamber in John Soane’s drawings for Dulwich. Roof lighting and a moulded ceiling sit above the hanging walls. The drawings establish the plan and section, and the central bay retains ArtSocial’s physical scale. [Soane office ground plan, SM 65/4/61](https://collections.soane.org/ARC15718) · [Soane office working section](https://collections.soane.org/OBJECT2364)

The windows look onto Andreas Mischok’s photograph of Greenwich Park. Their sills, glazing bars and recessed sides are modelled. The glass reflects the adjoining room according to the viewing angle. The visitor sees scanned herringbone parquet under the light from the roof lanterns. Touch devices load smaller copies of the panorama and floor colour map. The production server revalidates these shared assets so a second exhibition can reuse their bytes. [Greenwich Park panorama](https://polyhaven.com/a/greenwich_park) · [Parquet scan](https://polyhaven.com/a/herringbone_parquet)

The three doorways are defined in `src/core/layout.ts`. New and curated exhibitions carry `roomVersion: 'dulwich'`. The east and west openings each measure 260 × 320 cm, centred 425 cm along their wall. The south opening measures 200 × 280 cm, centred at 600 cm. Frames and wall text can touch an opening's edge. Older exhibitions retain their positions, with an infill panel where an existing hanging crosses a doorway. These rules are shared by the browser editor, 3D preview and publishing API.

Wall coordinates measure from the viewer’s left and from the floor. A sculpture footprint uses width and depth. Frames fit inside their installation envelope. Both browser and server check the measured three-dimensional envelopes. Edges can touch. The visitor introduction renders the installed exhibition itself.

Wall text is mounted on a translucent museum label. A new label starts at 30 × 18 cm. When the artist selects a hanging, the editor proposes a 12 cm gap beside it, favouring the right side. Drawing a rectangle sets the label’s exact size. Each saved placement keeps its original text, line breaks, dimensions and coordinates when the exhibition reopens. Visitors can read the full text by selecting a plaque in the room or a wall label in the Works catalogue. The placement takes inspiration from the labels mounted on display glass at Tochigi. [Tochigi Prefectural Museum of Fine Arts installation](https://www.yupo.com/en/case/tochigi_prefectural_museum_of_fine_arts/)

Photographs retain their original files in measured frames. Paintings retain the colour image on a physical support and use a technique-dependent finish. An uploaded self-contained GLB supplies full sculpture geometry. For photography-only sculpture studies, plain backgrounds and additional views provide shape evidence. Unseen surfaces and depth inferred from images are approximate. A configured local Meshy integration supports detailed textured reconstruction from one to four views. The optional Meshy path requires a server-side key and artist action. A real scale model or scan remains available for works that need measured geometry.

## Storage and publication

The browser stores a private working manifest per exhibition, studio progress, a portfolio and a random editing capability. Uploaded media is content-addressed by SHA-256 in SQLite, so retries reuse the same original. A gallery link asks the server for a public, validated exhibition. Published revisions contain installed works, wall texts and the artist’s selected public profile. Studio notes and uninstalled works remain in the private working copy. Visitors can open the same URL in a fresh browser on any device that can reach the host. Republishing updates the show at the same address and preserves the view count. The editing capability stays on its original browser. A first-party visitor cookie deduplicates entries per browser and exhibition.

SQLite stores manifests, original bytes, visits and optional reconstruction job state under ARTSOCIAL_DATA_DIR. The server is independent of Vite. Development mounts the API in Vite; the production image serves compiled assets and the API at one origin. Backups must include a consistent SQLite snapshot. The standalone public interface has no dependency on a paid model for paintings, photographs or scans.

On Vercel, a Node function implements the same publication contract against private Vercel Blob storage. The production prefix survives deployments. Preview prefixes isolate test exhibitions. Conditional writes protect editing ownership, media capacity and visit deduplication across function instances. Files above 4 MB go directly to a short-lived staging URL. The function validates their bytes and returns the same content-addressed media path as the local service. Visitors receive a temporary read URL for a single original. Detailed provider reconstruction runs in the configured local studio.

## Second phase

Durable artist accounts, separate visitor and artist roles, subscription entitlements, account recovery, a cross-device social graph, messaging and a native app belong to the next phase. An authenticated account can take ownership of publication rights and portfolios at that point. Additional paid room designs can reuse the artwork and placement contracts after adding room identity and per-room dimensions.

## Visual references

- The spatial scale and artwork fidelity draw on [Jules’s Orangerie visit](https://3d-museum.julesrumeau.com/).
- The white reserve draws on [Memory Palace](https://memory-palace.julesrumeau.com/#world).
- The building details, typography and artwork interaction draw on [the Andrew Rafacz gallery](https://andrew-rafacz-gallery.vercel.app/#gallery).
- The ceiling treatment draws on the Louvre’s [Salon Carré](https://www.louvre.fr/decouvrir/le-palais/le-salon-par-excellence).
- Explore’s emphasis on whole works and artist credits draws on Cara’s distinction between portfolio and timeline and its artist portfolio albums. [Cara FAQ](https://blog.cara.app/faq) · [About Cara](https://blog.cara.app/about)
- Artists reviewing each other’s portfolios described cropped thumbnails, unclear destinations and too many steps between seeing a work and opening it. ArtSocial uses these observations to check whole-image cards, visible titles, a short return path and portfolio presentation on small screens. [Portfolio critique, r/ArtistLounge](https://www.reddit.com/r/ArtistLounge/comments/16olkwu/) · [Website critique, r/ArtistLounge](https://www.reddit.com/r/ArtistLounge/comments/1h1p8n9/)
- The studio’s optional controls follow progressive disclosure. Dashboard reviews include visible keyboard focus, current-page identification and the size and spacing of touch targets. [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/) · [W3C menu structure](https://www.w3.org/WAI/tutorials/menus/structure/) · [W3C target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- Matterport’s museum tours provide a visual reference for glazing, daylight, surface texture and depth while walking. [Matterport art gallery tours](https://discover.matterport.com/collection/yYqKdKRNTuq)
- The dashboard image supplied in chat informs lighting and translucent panels in the artist and visitor flows. The social dashboard follows the revised editorial home brief.
