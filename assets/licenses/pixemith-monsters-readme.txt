PIXEMITH FREE MONSTER PACK
1000 animated pixel-art monsters: 20 monster types x 10 colour palettes x 5 styles.
800 enemies at 16x16 and 200 bosses at 32x32, plus 6 animated projectiles.
Made with Pixemith (https://pixemith.com), a free pixel art and sprite animation editor in your browser.

LICENSE: CC0 1.0 (public domain). Use it in anything, commercial or not. Credit is optional.

MONSTER TYPES
  slime       Slime          16x16  hops; body slam
  bat         Bat            16x16  flies; dive bite
  rat         Rat            16x16  scurries; bite
  spider      Spider         16x16  crawls; fang lunge
  skeleton    Skeleton       16x16  sword slash; collapses into bones
  zombie      Zombie         16x16  shambles; claw swipe
  goblin      Goblin         16x16  dagger stab
  cultist     Cultist        16x16  casts a shadow orb
  ghost       Ghost          16x16  floats; scream wave
  mushroom    Mushroom       16x16  waddles; spore cloud
  snake       Snake          16x16  slithers; strike
  beetle      Beetle         16x16  horn charge
  eye         Floating Eye   16x16  floats; laser
  mimic       Mimic          16x16  hops; bite
  imp         Imp            16x16  flies; throws a fireball
  wisp        Fire Wisp      16x16  floats; flame burst
  ogre        Ogre           32x32  boss; club smash
  golem       Stone Golem    32x32  boss; ground pound
  lich        Lich           32x32  boss; floats; casts a soul skull
  slime_king  Slime King     32x32  boss; jump slam with shockwave

PALETTES: original, crimson, ember, gold, toxic, jade, frost, azure, arcane, rose
STYLES:   normal, elite (coloured outline), glowing (soft aura), shadow (darker), spectral (pale)
FILE NAMES: <type>_<palette>_<style>, for example slime_frost_elite. The original look is <type>_original_normal.

ANIMATIONS (every monster)
  idle    4 frames, 167 ms per frame, loops
  move    4 frames, 100 ms per frame, loops
  attack  6 frames, 83 ms per frame, plays once
  hurt    3 frames, 83 ms per frame, plays once
  death   6 frames, 117 ms per frame, plays once
  = 23 frames per monster, 23000 frames in total.
All monsters face RIGHT. Flip horizontally for left (Godot: flip_h, Unity: SpriteRenderer.flipX, Phaser: setFlipX).
Every frame includes a soft ground shadow. Nothing touches or crosses the edge of its cell.

PROJECTILES (16x16, 4 frames, 83 ms, loop): fireball (imp), shadow_orb (cultist), soul_skull (lich), slime_ball (slime_king), web (spider), laser (eye)

FOLDERS
  sheets/<type>/          one PNG per monster. Rows: idle, move, attack, hurt, death. 6 columns; cells after the last frame are empty. sheets/4x/ = 4x previews
  strips/<type>/          one horizontal strip per animation (<monster>_<anim>_strip<N>.png)
  gifs/                   every animation of the 20 original monsters as a 3x GIF
  projectiles/            projectile strips + GIFs
  godot/pixemith_monsters/   Godot 4: copy the folder to res://pixemith_monsters. <monster>_frames.tres = SpriteFrames with idle/move/attack/hurt/death (speed and loop set)
  unity/PixemithMonsters/    Unity: drop the folder into Assets. Sheets are sliced (Point filter, 16 PPU, pivot bottom centre) and every animation has a ready AnimationClip
                          (Animations/<type>/<monster>_<anim>.anim). Drag a clip onto a sprite in the scene.
  aseprite/<type>/        one .aseprite per monster with tagged animations and frame durations
  aseprite-phaser/<type>/ Aseprite-style JSON (hash) with frameTags for Phaser / PixiJS; the image is in sheets/<type>/
  pixemith-projects/<type>/  editable .pixemith projects with tags: open them free at https://app.pixemith.com
  monsters_index.json     every monster with its type, palette, style, size and sheet

ENGINE TESTS
  Unity 6: every sprite imports with the right name and pixels, and every AnimationClip plays the right frames.
  Aseprite 1.3: every .aseprite opens with the right tags, durations and pixels.
  Pixemith: every project opens with the right frames, durations and tags.

Matches the other free Pixemith packs (Dungeon Tileset, RPG Town & World Tileset, Pixel UI Pack).
