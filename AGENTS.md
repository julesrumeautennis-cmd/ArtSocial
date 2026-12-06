# ArtSocial agent guide

This project chat is the coordinator for product decisions, integration, verification and merges. The three specialist chats share this checkout. Keep each change inside its assigned area. Send questions to the coordinator through the project chat, or leave a question in the specialist chat for the coordinator to retrieve. Only the coordinator brings unresolved product decisions to Jules. The local .art-social/coordination.json records the host and exact chat IDs. On a fresh checkout locate these chats by title within the Art social gallery project.

| Chat | Owned paths | Responsibility | Default effort |
| --- | --- | --- | --- |
| Galerie 3D et visite | src/gallery, public/gallery | Architecture, physically scaled works, camera, interaction, display and visitor catalogue | High |
| Atelier de l’artiste | src/studio | Artist onboarding, review, storage, installation editor and publishing UI | High |
| Dashboard et découverte | src/dashboard, public/dashboard | Home, search, ranking, artist portfolio and covers | Medium |
| Coordinator | src/core, src/App.tsx, server, tests, repository tooling, docs and Graphify | Shared types, durable publication, decisions, gates and release | As needed |

## Shared contracts

Start with src/core/types.ts and docs/architecture.md. The shared mounting envelope is 1200 × 850 × 420 cm. A placement uses the centre of its measured envelope. Each wall’s x coordinate starts on the viewer’s left and y starts at the floor. On the floor, x starts in the west and y in the north. The host and all editors use src/core/layout.ts for boundaries and collisions. Check collisions again when saving a changed size. Edges may touch. All product copy is English.

Keep the original artwork accessible. Attribute any introduced visual material in its asset directory. Preserve students’ uploaded pixels and private drafts. Distinguish a measured work, a photo-derived approximation and a supplied or reconstructed mesh in the UI.

Use src/core/artwork-size.ts for the proposed 70 cm long side and aspect-linked resizing of flat works. Forward the exhibition’s roomVersion to the surface validator and gallery views. New drafts start in Dulwich. The artist can select Light Hall or Garden Salon. src/core/rooms.ts and src/core/layout.ts define reserved surfaces and fixed architecture. Unversioned hangings retain their original coordinates.

Matterport museum tours are the visual reference for the default room. Give architectural realism passes maximum reasoning effort. Judge glazing, shadows and material scale from visitor eye height, close to a window and while moving sideways, including in a landscape phone viewport.

## Working together

Use a codex/ test branch for deliveries. In a shared checkout only the coordinator switches branches, stages other domains, pushes, and merges. Propose shared contract changes to the coordinator before editing another module. A specialist can complete an independent fix on an isolated checkout when the coordinator arranges it. Keep secret keys and local databases outside Git.

Use Graphify for architectural questions. Retrieve a focused neighbourhood with `graphify query "Exhibition placement"`; read source files for implementation details. Product decisions live in docs/architecture.md and the owned modules. Refresh the graph on a structural or product change with `npm run graph`. The coordinator verifies the graph alongside the implementation.

## Integration

Install Node 24.12+ and use `npm ci`. Work locally with `npm run dev`. Install the browser once with `npx playwright install chromium`. Run `npm run check` to exercise unit and API tests, compile production assets, and exercise the artist and visitor in real browsers. Keep source assets, database files and keys out of build logs.

Open a pull request targeting main. The coordinator reviews the source, verifies the actual browser workflow and waits for the GitHub check **Verify prototype** on the PR before merging. A successful main build publishes a revision-tagged OCI image to GitHub Container Registry. Keep a writable, persistent /data volume when running that image.
