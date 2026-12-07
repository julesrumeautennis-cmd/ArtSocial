# ArtSocial

A web gallery for students to hang and share work at its physical scale. The English-language prototype includes an artist studio, a private artwork reserve, three navigable exhibition rooms, public exhibition links and a discovery dashboard. The public visit works on desktop and touch devices. Creating and installing a show takes place on a computer.

Open [ArtSocial](https://artsocial-mu.vercel.app/) or visit [Light Hall](https://artsocial-mu.vercel.app/visit/the-shape-of-light), [Garden Salon](https://artsocial-mu.vercel.app/visit/studies-in-stillness) and [Dulwich Gallery](https://artsocial-mu.vercel.app/visit/after-the-tide).

![The visitor’s view of suspended amber glass, sunlit stone and paintings in Light Hall](docs/preview.webp)

## Run locally

Use Node 24.12 or newer.

```sh
npm ci
npm run dev
```

Open the local or network URL printed by Vite. A phone on the same Wi-Fi can visit the Mac's network URL. A visitor's link needs a host reachable from that visitor. Open **Create exhibition** on the home dashboard and choose a **Gallery room**. Select an artwork medium, upload images, review each work, open storage, then select a wall or floor and arrange the show. Use **Exhibition details** to name and publish it. **Copy exhibition link** in the visit provides the visitor URL.

```sh
npm run build
npm start
```

The production server defaults to port 4173. Its SQLite store under `.art-social/` contains media, published manifests and visitor counts. Drafts, portfolio settings and edit rights live in the originating browser. Republishing updates the show at the same visitor link. The public catalogue carries installed works.

## Vercel

The hosted site serves Vite assets and a Node function from one origin. Connect a private Vercel Blob store to the project for Production and Preview. Deploy the reviewed revision with the Vercel CLI. The linked store retains original files, published exhibitions and visit counts across production releases. Preview deployments use a separate storage prefix. Local drafts and editing keys belong to the browser and origin where the artist created them.

## Fidelity

Open **Profile → Your Storage** to browse all your works, including pieces outside a published show. The studio reserve shows the current exhibition’s collection. Scroll or drag the floor to browse. Hover over a work to see it face-on, drag it to turn it, or click to inspect it. On a touchscreen, drag a work to turn it and tap to inspect. On a computer, you can edit its record from the inspection.

Photos and paintings start with a 70 cm long side. Change either dimension to resize the whole frame proportionally. Drag works from the library onto a wall, then drag them directly on the wall to adjust the hang. Open **Position** for precise coordinates. Under **Text**, choose **Add museum label** for a 30 × 18 cm glass plaque beside the selected work, or **Draw label** to set its size on the wall. Visitors can tap a plaque to read it. Choose Light Hall, Garden Salon or Dulwich Gallery in the studio. Dulwich follows the museum’s axial plan. [Architect’s drawing](https://collections.soane.org/ARC15718)

Paintings and photographs use the original upload as the colour image with a measured support and a finish chosen from the medium. A sculpture can use an embedded GLB, a plain-background front view and an optional side view. Photo-derived volumes estimate hidden geometry. The artist can inspect the result in storage before installing it.

For detailed sculpture reconstruction, set `MESHY_API_KEY` in the local server environment and open the studio through localhost. The sculpture review offers **Build detailed sculpture**. Meshy receives the front photo and up to three other views, and returns a textured GLB that the application stores with the exhibition. The integration requests Meshy 7.5, 4K geometry and PBR textures. Tests exercise submission, retries and model persistence with provider fixtures. [Meshy multi-image API](https://docs.meshy.ai/en/api/v2/multi-image-to-3d)

## Verification and delivery

```sh
npx playwright install chromium
npm run check
```

GitHub runs unit tests, production compilation, browser journeys and a container smoke test for pull requests. The protected main branch requires **Verify prototype**. A successful main run delivers `ghcr.io/julesrumeautennis-cmd/artsocial` tagged with the commit SHA and `latest`. Mount persistent storage to retain publications and originals.

```sh
docker run --rm -p 4173:4173 -v artsocial-data:/data ghcr.io/julesrumeautennis-cmd/artsocial:latest
```

## Project memory

The three project chats cover the gallery, artist studio and discovery dashboard. The coordinator owns integration, shared contracts and releases. The root [agent guide](AGENTS.md) and [product architecture](docs/architecture.md) record module boundaries, placement conventions and future social features.

The [interactive Graphify map](graphify-out/graph.html), [graph data](graphify-out/graph.json) and [report](graphify-out/GRAPH_REPORT.md) are versioned. Open the HTML locally to explore. With graphifyy 0.9.126 installed, run `npm run graph` after architecture changes, then `graphify query "Public exhibition revision" --budget 700`.

The sample works come from the Art Institute of Chicago's public-domain collection. Architecture, floor material and cover-image credits are documented with the project. [Artwork credits](public/demo/CREDITS.md) · [Gallery sources](src/gallery/ARCHITECTURE.md) · [Cover provenance](public/dashboard/provenance.txt)
