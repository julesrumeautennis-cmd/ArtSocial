# ArtSocial gallery

## Room and circulation

The model adapts the axial arrangement and overhead lighting of John Soane’s Dulwich Picture Gallery. The public material credits document the measured plan, half-plan, section, Louvre ceiling reference and texture authors. [Architecture and source credits](../../public/gallery/CREDITS.md)

The original 12 × 8.5 × 4.2 m installation envelope is the central bay. The cornice and cove rise above it. Three archways with 57 cm reveals lead into separate chambers. On the east and west walls, 260 × 320 cm openings are centred at 425 cm. The south wall has a 200 × 280 cm opening centred at 600 cm. The north wall retains its complete hanging area. In a versioned exhibition each door reserves its rectangular bounding box, including the corners above the curve. The plaster above the reserved height remains continuous. The dado, picture rail and architraves stay behind the hanging plane.

The openings use the shared surface contract in core/layout.ts. A historic artwork or label overlapping a doorway closes that passage with continuous plaster and panelling. Its recorded position and the other open passages are preserved. The visitor moves through a connected union of the chambers and reveals, with clearance at corners and solid walls. Installed floor sculptures also block the walk. An orbiting cutaway removes near wall sections and exposes the adjacent rooms in plan.

## Light and materials

Each room has a modelled octagonal lightwell, glazed clerestory, profiled sill and a curved plaster transition. Daylight projects the aperture and its glazing bars obliquely onto the walls and oak floor. The cast shadow softens with distance from the glazing. Local relief and corner shading also follow the cornice, jambs and dado. The static architectural surfaces share materials and geometry batches. The parquet uses normal and roughness maps. The floorboards meet their mitred border edge to edge. Their waxed finish catches a roughness-filtered reflection of the roof and the garden window.

The three pavilion windows use one photographic panorama of Greenwich Park. Each sash projects its near ground at garden level and the distant landscape onto a 47–76 m shell. This approximates parallax from the photograph. The sash, 4.5 mm glass edge, stone sill and surrounding masonry are three-dimensional. Fine grain follows the timber mouldings. A low-resolution inward-facing camera at each window captures the actual room for a Fresnel reflection. These three captures refresh after installations or textures change. During a walk the shaders reproject the cached reflection. The roof samples a more diffuse version of the photographic sky.

Light Hall and Garden Salon each supply a room builder for the visit, hanging elevations, floor and overview. The gallery loads the selected builder on demand. The selectable surfaces, occluding meshes and opening view use the same world coordinates as the works. Light Hall includes a visitor bay past the west edge of the mounting area. Its suspended glass uses the same pane positions and rotations for rendering, transmitted light and installation clearances. Garden Salon’s reserved plant footprints and pendant positions are shared with the editor and publisher.

## Artwork

A single opaque sRGB face composites each complete photograph and its neutral mat. The photograph fits inside the measured opening using the aspect ratio decoded from the original file. Mipmaps, anisotropic filtering and a derivative-based edge smooth minification at oblique angles. The frame is a continuous bevelled ring, and the canvas or board back faces towards the wall. All solid frame parts fit inside the original width, height and depth. Paintings add a small technique-dependent bump highlight to that same face. Temporary display textures share a resolution budget. The catalogue opens the original file.

A supplied GLB has priority and is scaled to the recorded extents. Draco and meshopt geometry are supported. For a photograph with a separable subject, the study combines transparency or a uniform border-colour mask with tapered cross-sections and an optional second silhouette. A bounded 44³ field retains large openings and yields a mesh at the stated size. Photographed faces receive the known views. Grey sides identify estimated angles. An unusable silhouette leaves the supplied photo in a measured outline. Missing depth uses the shared width-based footprint and is identified in the reserve.

## Hanging and visiting

Wall and floor elevations use the shared placement coordinates in centimetres. A press selects an installed work or label. Dragging keeps the original point of contact while the measured envelope moves, and release commits a valid placement. Cancellation and invalid drops restore its former position. A library drop previews the same footprint. The HTML elevation uses the same gesture and collision functions if WebGL is unavailable.

The reserve under src/studio shows the whole private collection. Selecting a work opens the single-artwork orbit view. Visitors drag to look, use WASD or the arrow keys to navigate, and use separate directional controls on touch devices. The render loop sleeps between movement and asset loads. A lost graphics context leaves the photographic catalogue or flat editor accessible and exposes a retry button.
