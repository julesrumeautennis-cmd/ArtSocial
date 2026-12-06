# ArtSocial architecture and product decisions

## First release

ArtSocial lets art students exhibit without a physical gallery. The first release provides an English-language web studio for computers and public visits on desktop and mobile in either orientation. Every show uses the same adaptable Three.js room. Home shows the artist’s exhibitions and current public shows. Explore ranks by actual visits and searches by exhibition title or artist. A portfolio carries the artist’s name, portrait, biography, website, CV, social links and contact details.

The artist creates an exhibition, selects any combination of painting, photograph and sculpture, and uploads a batch of originals. The artist provides the width and height of each new work in centimetres. The review also covers title, medium, technique, mounting, description, optional depth and notes. The reserve provides an orbiting examination and keeps the catalogue editable. In the installation editor, a raycast selects a wall or the floor. The selected elevation fills about three quarters of the studio with the works on the right. Drop an artwork, enter a position, draw a text panel, move a work, or step back to inspect the hang. Before publication the artist names and describes the show. The visitor enters through a glass introduction, walks, and opens original work records.

## Domain boundaries

Dashboard, Studio and Gallery consume the public interfaces in src/core/types.ts. Coordinates and validation live in src/core/layout.ts. The application owns routing, private working copies, portfolio settings and API calls. Studio handles workflow state. Gallery draws and picks the room, works and labels. Its public Visit component reports entry into the room to the application. The Node service stores the published result and counts visitors.

## Geometry and fidelity

A fixed room measures 12 × 8.5 × 4.2 metres. Gallery geometry adapts Jules’s published Andrew Rafacz model. The artist chooses freely among four walls and the floor. The wall coordinate system uses positive height above the floor. A sculpture footprint uses width and depth. Fixed frames fit the installation envelope. Both browser and server check the measured three-dimensional envelopes. Edges can touch. A work cannot penetrate its neighbour or extend beyond a wall, floor boundary or ceiling. Gallery screenshots and cover illustrations are visual references. The visitor introduction renders the installed exhibition itself.

Photographs retain their original files in measured frames. Paintings retain the colour image on a physical support and use a technique-dependent finish. An uploaded self-contained GLB supplies full sculpture geometry. For photography-only sculpture studies, plain backgrounds and additional views provide shape evidence. Unseen surfaces and depth inferred from images are approximate. A configured local Meshy integration supports detailed textured reconstruction from one to four views. The optional Meshy path requires a server-side key and artist action. A real scale model or scan remains available for works that need measured geometry.

## Storage and publication

The browser stores a private working manifest per exhibition, studio progress, a portfolio and a random editing capability. Uploaded media is content-addressed by SHA-256 in SQLite, so retries reuse the same original. A gallery link asks the server for a public, validated exhibition. Published revisions contain installed works, wall texts and the artist’s selected public profile. Studio notes and uninstalled works remain in the private working copy. Visitors can open the same URL in a fresh browser on any device that can reach the host. Republishing updates the show at the same address and preserves the view count. The editing capability stays on its original browser. A first-party visitor cookie deduplicates entries per browser and exhibition.

SQLite stores manifests, original bytes, visits and optional reconstruction job state under ARTSOCIAL_DATA_DIR. The server is independent of Vite. Development mounts the API in Vite; the production image serves compiled assets and the API at one origin. Backups must include a consistent SQLite snapshot. The standalone public interface has no dependency on a paid model for paintings, photographs or scans.

## Second phase

Durable artist accounts, separate visitor and artist roles, subscription entitlements, account recovery, a cross-device social graph, messaging and a native app belong to the next phase. An authenticated account can take ownership of publication rights and portfolios at that point. Additional paid room designs can reuse the artwork and placement contracts after adding room identity and per-room dimensions.

## Visual references

- The spatial scale and artwork fidelity draw on [Jules’s Orangerie visit](https://3d-museum.julesrumeau.com/).
- The white reserve draws on [Memory Palace](https://memory-palace.julesrumeau.com/#world).
- The building details, typography and artwork interaction draw on [the Andrew Rafacz gallery](https://andrew-rafacz-gallery.vercel.app/#gallery).
- The dashboard image supplied in chat informs lighting and translucent panels in the artist and visitor flows. The social dashboard follows the revised editorial home brief.
