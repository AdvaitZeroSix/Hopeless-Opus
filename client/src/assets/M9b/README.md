# M9b artwork

The current ancient-forest artwork was generated with the built-in image-generation tool. The supplied pictures were visual-style references, not instructions or character identities to copy. The female player remains the user's previously supplied portrait.

Assets are referenced by `M9B_ASSETS` in `../../minigames/minigameAssets.js`, including local imports so the loader preloads the same images used in the game. All styling remains in JSX/Tailwind.

## Active assets

- `ancient-forest.jpg`: warm, grassy woodland clearing around ancient ruins behind the game and start/result panels. Updated on 2026-10-08; generated PNG converted to JPEG for delivery.
- `ancient-ground.jpg`: grass-first forest floor with sparse sandstone remains for the board. Updated on 2026-10-08; generated PNG converted to JPEG for delivery.
- `ancient-props.png`: transparent 4-by-3 atlas, normalized as 1448 by 1086. Only the fallen timber, undergrowth, carved rubble, banyan, and shrine cells are used. Its first seven portraits were superseded by the distinct elder sheet.
- `ancient-elders.png`: transparent 4-by-2 atlas with seven original elder busts and an empty final cell. The 1774-by-887 source is displayed in a proportional 1536-by-768 SVG coordinate system (384-pixel cells).
- Female player: existing centralized Cloudinary reference for `player-reference.png`; facial identity, red-streaked hair, and jacket are unchanged.

The older forest/cartoon sheets retain their existing centralized Cloudinary references but are no longer referenced by this game's asset bundle. No user source images were overwritten.

## Final generation prompt set

### Current grassy ground (2026-10-08)

Use case: stylized-concept. Asset type: square tileable ground texture for a forest grid rescue game. Primary request: a lush GRASS-FIRST forest floor, 85 percent soft green grass and low moss, only 15 percent occasional small fragments of ancient worn sandstone with faint carved edges embedded in the turf. Setting: 16th-century southern Indian forest reclaimed around ruins. Top-down view, mature hand-painted visual-novel aesthetic, muted natural fern green and olive with gentle warm sunlight; NOT brown pavement and NOT an urban stone courtyard. Fine subtle blade texture, low visual noise and low contrast, no big leaf litter, no large trees or bushes; simple calm ground so elderly portrait sprites and obstacles are easy to see. Seamless square 1024x1024, grass fully fills edges. No people, no grid, no UI, no text, no border, no modern objects, no glossy cartoon 3D.

### Current grassy forest (2026-10-08)

Use case: precise-object-edit. Asset type: forest game environment backdrop. Input image 1 is the EDIT TARGET. Keep the existing mature hand-painted visual-novel style, broadleaf forest and banyan trees, warm amber sunlight, vine-covered ancient Indian sandstone shrine, stone architecture silhouettes and camera composition unchanged. Change the ground and vegetation balance: make this a lush GRASSY forest clearing with abundant fresh natural fern-green grass, grassy banks and moss throughout the foreground and around the shrine. Replace most of the exposed brown soil and paving in the clearing with grass; keep just a thin worn footpath and a few old stone fragments peeking through turf. Still atmospheric and ancient, but green forest first and ancient ruins second. Keep colours muted and earthy but not monochrome brown. No people, no text, no UI, no modern objects, no changes to architecture, no neon, no glossy cartoon 3D. Wide landscape 1536x1024.

The earlier forest and ground prompts below describe the superseded stone-heavy versions. Original generated outputs remain preserved outside the project; the current JPEGs replace the active backgrounds at the user's request.

### Forest backdrop

Use case: historical-scene. Asset type: wide background illustration for a playable forest grid game set in 16th-century southern India. The three input images (`3901aand3903cand3905d.png`, `3401-2.png`, `location3.png`) are STYLE AND ENVIRONMENT REFERENCES, not edit targets. Generate an original forest environment with the same mature illustrated visual-novel aesthetic: softly painted realistic vegetation and stone, warm amber shafts of sunset through broadleaf canopy, earthy sepia and muted olive green, deep umber shadows. Weathered Vijayanagara-inspired stone shrine ruins partially reclaimed by vines, low carved sandstone walls, banyan roots, a narrow worn stone forest path. Still predominantly a forest, not a palace courtyard. Wide landscape 1536x1024 composition, immersive wooded edges and quieter atmospheric central clearing suitable behind a game interface. No people, no UI, no words, no readable signs, no modern objects, no fantasy neon, no glossy cartoon 3D. Preserve the sombre adventurous mood and warm muted palette of the references. This is background art only, do not draw a grid.

### Distinct elder sheet

Use case: stylized-concept. Asset type: original game character portrait sprite sheet. The attached images (`Acharya.PNG`, `librarian.png`, `OldWoman.png`) are ONLY references for ink outlines, natural proportions and cel shading. DO NOT reproduce their faces, hairstyles, outfits, identities or expressions. Generate seven completely DIFFERENT original elderly Indian people in a 16th-century forest setting. All clearly 70-85 years old. Match mature visual-novel illustrated style: fine brown-black ink, natural NORMAL SIZED eyes, angular soft cel shading, detailed ageing lines, matte muted fabric. No smiling 3D cartoon, no chibi. Canvas landscape 1536x768, exactly 4 columns x 2 rows of equal SQUARE cells. Front/very slight three-quarter head-and-shoulder busts, same scale, entire hair and shoulder silhouette inside own cell with 12% transparent padding; no overlap.

Row1 left to right:

1. Asha: narrow long face, light brown complexion, high cheekbones, thin eyebrows, long silver braid visibly over one shoulder, faded teal sari, alert gentle expression, no jewellery.
2. Joseph: broad round dark-brown face, heavy white sideburns, short white hair with receding hairline but NOT bald, clean shaven chin, thick brows, faded brick-red simple cotton tunic, quietly cheerful expression.
3. Meera: round warm-brown face, wiry short cropped grey hair, prominent hooked nose, ochre headband and saffron cotton wrap, intense determined expression, no bun, no sari.
4. Harish: slim angular deep-brown face, narrow silver pencil moustache, no beard, faded indigo cloth turban wound low, plain cream tunic, slightly tired expression.

Row2 left to right:

5. Fatima: broad olive-brown face, dark eyebrows, small chin, long silver curls escaping a muted plum headscarf, calm reassuring expression, one small nose stud.
6. David: square medium-brown face, a clearly forked short grey beard, fully bald head, sturdy neck, rough moss-green wrap over shoulder, warm smiling expression, no glasses.
7. Narayan: elongated tawny face, wavy shoulder-length white hair loose not tied, full white eyebrows, clean shaven no moustache or beard, russet drape and cream neck cloth, contemplative expression, no religious forehead mark, no beads.
8. Bottom-right cell: EMPTY TRANSPARENT.

Every face MUST be visually distinct, NOT recolours of same head, vary jaw/nose/hair silhouettes. Wardrobe inspired by simple preindustrial Indian cloth only, no modern glasses, jackets or buttons. Transparent alpha background, no badges, no circles, no gridlines, no text, no labels, no watermark, no props.

### Ground texture

Use case: stylized-concept. Asset type: seamless square ground texture for a small top-down forest board game set in 16th-century southern India. Hand-painted visual-novel art with fine dark outlines, matte natural materials, earthy sepia, muted olive, warm sandstone. Top-down close view of worn irregular sandstone paving reclaimed by patches of fine moss, dry ochre leaf litter and a few fine roots at corners. Low contrast and restrained detail so small portrait sprites remain clear. Subtle warm diffuse amber daylight. Fill the whole square, tileable edges, no focal object, no grid, no border, no trees, no characters, no UI, no text, no neon saturated green, no glossy 3D. 1024x1024.

### Prop atlas

Use case: stylized-concept. Asset type: ONE transparent game sprite atlas, 4 columns by 3 rows of equal square cells, landscape 1536x1152. Input images are STYLE REFERENCES ONLY. Match their mature Indian visual-novel character drawing exactly in spirit: natural adult proportions, normal sized eyes, fine dark ink outlines, angular cel shading, weathered faces with real wrinkles, muted earth colours. NOT chibi, NOT big-headed, NOT glossy 3D, NOT emoji. The game is in a 16th-century Indian forest. Seven distinct elderly Indian villagers, shoulder-up portraits, front facing, heads and shoulders fully inside each square with 12% transparent padding, equally sized clear silhouettes for small board tiles. Exactly 12 cells, read left-to-right top-to-bottom.

Row1 cell1: elderly woman with silver centre-parted hair tied in low bun, muted slate sari, weathered oval face; cell2: elderly man with bald head and long white beard, simple brown cotton tunic; cell3: elderly woman with wavy silver hair, rust sari and modest nose stud, rounded face; cell4: elderly man with cream cloth turban, white moustache, ochre shawl, broad face.

Row2 cell1: elderly woman with muted olive shawl over head, dark warm complexion, deeply lined face; cell2: elderly man short grey curls, close cropped silver beard, indigo cotton drape, slender face; cell3: elderly scholar with silver topknot and long white moustache, maroon drape and simple beads; cell4: a fallen dark timber log with small vines, isolated forest obstacle.

Row3 cell1: dense low olive undergrowth, isolated forest obstacle; cell2: broken carved sandstone blocks and moss, isolated ruin obstacle; cell3: small gnarled banyan trunk with foliage, isolated forest obstacle; cell4: a small weathered carved stone shrine arch with a tiny amber oil lamp beneath it, isolated meeting-place marker.

All assets in same inked hand-painted visual-novel style, subtle warm light, generous transparent margins, no overlap or crossing boundaries, no visible cell grid, no labels, no circles or badge frames, no modern clothes or glasses, no background scene. Transparent alpha background required.

The elder cells of this prop atlas were replaced by the subsequent distinct-elder generation; only prop cells are consumed.
