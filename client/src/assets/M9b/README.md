# M9b artwork

Generated with the built-in image generation tool for the supplied forest-game design references. Assets are imported by `../../minigames/M9b.jsx`.

- `forest.png`: full-page backdrop and start/result panel scenery.
- `ground.png`: mossy board tile texture.
- `sprites.png`: original transparent atlas with three elder portraits, player, and obstacles; per-sprite viewport coordinates live in JSX.
- `additional-elders.png`: four transparent portraits: the three supplied characters with their badge backgrounds removed, and one additional elderly woman. Together the atlases provide seven distinct elder faces.
- `player-reference.png`: transparent cutout of the upper-right bust from the user-supplied `player 2.png`, preserving the character's red-streaked black hair, dark jacket, and 2D illustration style.

## Generation prompts

### Supplied female player cutout

Prepared with the built-in image-generation tool using `player 2.png` as the edit target. The original supplied image remains unchanged.

Use case: background-extraction. Asset type: transparent game player portrait. The attached image is the edit target: it contains three views of the SAME woman. Extract ONLY the upper-right front-facing head-and-shoulders bust, not the left full-body or center three-quarter figure. Preserve the supplied illustration's exact 2D line-art style and facial identity: medium brown skin, straight black shoulder-length hair with dark red streaks, calm expression, dark charcoal buttoned denim jacket and plain white top. Do not restyle to 3D, do not change the face, do not change clothing, age, hair, colors, proportions, pose, or expression. Remove the white paper background and all other figures. Make the bust's original bottom fade transition into genuine transparent alpha, preserving clean hair and jacket edges. Center the isolated bust on a square transparent canvas with about 7% padding around the entire head and shoulders and with the head/shoulders filling about 85% of canvas height. No new character, no text, no badge, no circle, no scenery, no frame. The output is a transparent PNG of that exact rightmost portrait.

### Additional elder portraits

Prepared with the built-in image-generation tool. Input/edit targets: `Cheerful Grandfather Avatar in Green.png`, `Cheerful Grandma Avatar Badge.png`, and `cheerful unc.png` supplied by the user.

Use case: compositing and background-extraction. Asset type: one transparent four-portrait sprite atlas for a forest puzzle game. Input images 1, 2, 3 are EDIT TARGETS, preserve each person's facial identity, age, hair, glasses, moustache, smile, clothing, and rendering style. Extract exactly these three head-and-shoulder portraits: image 1 white-haired grandfather with round glasses and checked shirt; image 2 elderly grandmother with wavy grey bob, glasses, gold earrings, red blouse and cream floral sari; image 3 salt-and-pepper-haired uncle with dark moustache and checked shirt. REMOVE ALL lime green backgrounds, white badge rings, rectangular borders, and badge artwork. Restore clean shoulders only where cut off by badge. Add a fourth clearly distinct elderly woman: medium-dark brown skin, silver hair under a muted teal headscarf, fine round glasses, warm smile, plum blouse. Same friendly softly sculpted 3D cartoon style. Compose these FOUR busts in exact 2 COLUMN by 2 ROW square atlas, transparent background, no text or labels: upper-left grandfather from image1, upper-right grandma from image2, lower-left uncle from image3, lower-right new headscarf woman. Each bust entirely inside its quadrant with at least 7% cell padding on ALL sides, equally sized and aligned, no contact between portraits, no background, no rings, no icons, no frames. Entire heads and shoulders visible. True transparent PNG alpha.

### Forest

Use case: stylized-concept. Asset type: full-screen game background. Generate a widescreen 16:10 painterly cinematic evergreen forest at golden dawn, dense layered fir silhouettes, soft hazy sunlight at upper center, dark deep green foliage framing both sides and bottom, moss and leafy branches in foreground. Match a polished cozy forest puzzle game, olive greens, pine black-green shadows, warm golden light. Full-bleed scenery only, no UI, no text, no people, no board, no watermark. Center dark enough for readable overlaid UI.

### Sprite atlas

Use case: stylized-concept. Asset type: transparent sprite atlas for cozy forest puzzle game. Produce one square 1024x1024 transparent PNG containing EXACTLY EIGHT isolated sprites arranged on a mathematically regular 4 COLUMN by 2 ROW grid, each cell 256x512. Each sprite centered at its cell center with equal generous margins, no overlap and no extra elements. Top row left-to-right: 1 smiling elderly white-haired woman with round glasses and light floral blouse, front-facing head-and-shoulders; 2 smiling elderly light-skinned man with white hair and white moustache, brown jacket, front-facing bust; 3 smiling elderly dark-skinned bald man with grey moustache and brown jacket, front-facing bust; 4 young brown-haired player in dark green hoodie, front-facing bust. Bottom row left-to-right: 5 short pile of two cut brown logs; 6 cluster of five broad vibrant green leaves; 7 chunky grey rock; 8 small full evergreen fir tree. Style: warm polished 3D cartoon mobile-game illustration, softly rounded sculpted forms and warm directional light; subjects rendered legibly at 64px. Sprites occupy about 85% cell width; portraits about 230px high and lower object sprites about 210-300px high, centered vertically. Background must be genuinely transparent throughout. No letters, numbers, borders, frames, labels, cell lines or shadows spilling into neighboring cells.

### Ground

Use case: stylized-concept. Asset type: seamless square ground texture for a cozy forest grid puzzle. Top-down close-up mossy forest floor, muted olive green with fine grass, tiny scattered gold-green leaves and occasional pebbles, painterly polished 3D mobile game style. Very low contrast, soft mottled golden light, no large plants, trees, rocks, objects or characters. Seamless tileable texture, fills square edge to edge, no frame, no border, no text, no UI.
