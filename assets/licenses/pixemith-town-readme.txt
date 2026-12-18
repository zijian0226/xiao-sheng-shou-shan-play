Free RPG Town, Interior & World Map Tileset 16x16 + 1000 Animated Items (made with pixemith.com)
=====================================================================================

Top-down (3/4 view) RPG kit: a town, house interiors and a world map, with 3 ready-made sample maps,
54 props, 17 animated sprites and 1000 animated items. CC0: use it for anything.

Tilesets (tilesets/, 16x16, 16 columns; tile names and ids in tilesets/*_index.txt)
  town_tileset.png      233 tiles: grass, path, cobblestone, sand, farmland and water with every edge and
                        inner corner (13 pieces each, water animated), bridges, fences, hedges, animated crops,
                        modular houses (4 roof colours x 3 wall materials, windows, doors, chimneys)
  interior_tileset.png  70 tiles: wood, dark wood, stone and checker floors, 3 rugs (3x3),
                        interior walls with every edge (tops + faces: window, painting, shelf, clock, door, banner), stairs
  world_tileset.png     206 tiles: grass, animated ocean with coasts, desert and snow blends, forests, pines,
                        hills, dunes, mountains, snow mountains, an animated volcano, swamp, one-tile roads and
                        animated rivers (every junction), map icons: town, village, castle, tower, cave, dungeon,
                        ruins, port, camp, shrine, farm (castle / tower / dungeon / port / camp / shrine animated)

Sample maps (tiled/sample_*.tmx, previews in preview/: PNG, 2x PNG, animated GIF)
  sample_town.tmx       40x28: houses, plaza with fountain and market stalls, river and bridge, farm, windmill, pond
  sample_interior.tmx   32x20: tavern with fireplace, shop, blacksmith with forge, bedroom
  sample_world.tmx      40x28: island with snow, forests, mountains, desert, volcano, river, roads and 12 places

Props (props/, outlined PNG)
  oak_tree, pine_tree, pine_tree_snow, fruit_tree, bush, bush_berries, bush_flowers, rock, rock_big, stump, log, well, stall_red, stall_blue, stall_green, stall_yellow, signpost, notice_board, bench, sack, hay_bale, cart, flower_pot_pink, flower_pot_yellow, mailbox, tent, gravestone, barrel, crate, bed_red, bed_blue, bed_green, table_round, table_long, chair_down, chair_up, chair_left, chair_right, stool, counter_l, counter_c, counter_r, cupboard, potion_shelf, wine_rack, anvil, weapon_rack, armor_stand, plant_pot, mug, food_plate, dresser, bookshelf, chest

Animated sprites (sprites-animated/: GIF, sheet, frame 0; godot/sprites/ SpriteFrames; aseprite-phaser/ JSON)
  oak_tree_sway, fruit_tree_sway, pine_tree_sway, bush_sway, fountain, lamp_post, chimney_smoke, campfire, scarecrow, windmill, flag_pole, fireplace, cauldron, forge, candle_stand, cat_sleeping, chest_opening

Animated items (1000, items/): every item is 16x16, 4 frames, and never touches the cell border
  potions 60, gems 60, crystals 24, weapons 80, staffs 36, shields 40, armor 48, valuables 68, books 30, food 16, fire 30, magic 38, chests 7, tools 56, ores 26, produce 27, seeds 12, fish 24, meals 24, clothing 76, archery 20, wands 24, instruments 6, quest 30, bags 16, herbs 20, runes 12, eggs 8, pickups 20, jewellery 24, candy 12, critters 14, flasks 12
  New in this pack: tools, ores, produce, seeds, fish, meals, clothing, archery, wands, instruments, quest, bags, herbs, runes, eggs, pickups, jewellery, candy, critters, flasks (463 items).
  The other 537 are fantasy items in the style of the free Pixemith Dungeon Tileset
  (potions, gems, crystals, weapons, staffs, shields, armour, valuables, books, food, fire, magic, chests).
  items/<category>_sheet.png   one item per row, 4 frames (+ Aseprite / Phaser .json with a tag per item)
  items/<category>/            one *_strip4.png per item (GameMaker, Construct, GDevelop)
  godot/items/                 SpriteFrames per category, animation name = item name
  items/preview/               animated GIF of every category
  items/items_index.txt        every item name and its row

How the tiles fit together
  Terrain blends: 13 pieces per terrain. tl t tr / l c r / bl b br are the edges of a patch,
  in_nw in_ne in_sw in_se are inner corners. Patches should be at least 2 tiles wide.
  Houses: 3 roof rows (ridge, mid, eave) over 2 wall rows (up, low), any width from 3 tiles.
  Interior walls: draw the wall mass with iwall_top_*, use iwall_face_* on the row facing you.
  World roads and rivers: road_<nesw> / river_<nesw>, the letters say which sides connect.
  Put bridges, fences, hedges, roads and rivers on a layer above the ground.

Engines
  Tiled:   tiled/*.tsx (animated tiles included) and the 3 sample maps.
  Godot 4: godot/*.tres TileSets (16x16) + godot/sprites and godot/items SpriteFrames for AnimatedSprite2D.
           Animated tiles: in the TileSet editor select the first frame (e.g. water_c_0),
           set Animation > Columns to 4 and give each frame a duration.
  Unity:   import the PNG, Sprite Mode Multiple, Filter Point, Compression None,
           Pixels Per Unit 16, Sprite Editor > Slice > Grid By Cell Size 16x16.
  GameMaker / Construct / GDevelop: *_sheet.png and *_strip4.png strips (frames left to right).
  Phaser / PixiJS / Defold: aseprite-phaser/*.json and items/*.json atlases.
  Pixemith: pixemith-projects/*.pixemith, open free at https://app.pixemith.com

Matches the other free Pixemith packs (Dungeon Tileset, Nature Tileset, Village Map Pack, RPG characters).

Made with Pixemith (pixemith.com), a free pixel art & sprite animation editor in your browser.
