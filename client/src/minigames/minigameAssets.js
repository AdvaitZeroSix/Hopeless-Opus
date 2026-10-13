import assetMap from '../story/cloudinaryAssetMap.json'
import loadingBg from '../assets/loading/loading_bg.jpg'
import gearLeft from '../assets/loading/gear_left.png'
import gearRight from '../assets/loading/gear_right.png'
import catError from '../assets/error404/404cat.png'

const m19Room = assetMap['assets/M19/m19_room.png'] || assetMap['M19/m19_room.png']
const m19Radio = assetMap['assets/M19/m19_radio.png'] || assetMap['M19/m19_radio.png']
const m19ClockVideo = assetMap['assets/M19/m19_clock.mp4'] || assetMap['M19/m19_clock.mp4']
const m19HowBoxLooks = assetMap['assets/M19/m19_how_box_looks.png'] || assetMap['M19/m19_how_box_looks.png']
const m19BoxOpen = assetMap['assets/M19/m19_box.png'] || assetMap['M19/m19_box.png']
const m19RadioAudio = assetMap['assets/M19/radio_audio.mpeg'] || assetMap['M19/radio_audio.mpeg']
const m19BgAudio = assetMap['assets/M19/m19_bg_audio.mpeg'] || assetMap['M19/m19_bg_audio.mpeg']
const m19Moon = assetMap['assets/M19/symbols/moon.png'] || assetMap['M19/symbols/moon.png']
const m19Trident = assetMap['assets/M19/symbols/trident.png'] || assetMap['M19/symbols/trident.png']
const m19Wave = assetMap['assets/M19/symbols/wave.png'] || assetMap['M19/symbols/wave.png']
const m19Peacock = assetMap['assets/M19/symbols/peacock.png'] || assetMap['M19/symbols/peacock.png']
const m19Elephant = assetMap['assets/M19/symbols/elephant.png'] || assetMap['M19/symbols/elephant.png']
const m19Knot = assetMap['assets/M19/symbols/knot.png'] || assetMap['M19/symbols/knot.png']
const m19Tree = assetMap['assets/M19/symbols/tree.png'] || assetMap['M19/symbols/tree.png']
const m19Bow = assetMap['assets/M19/symbols/bow.png'] || assetMap['M19/symbols/bow.png']
const m19Star = assetMap['assets/M19/symbols/star.png'] || assetMap['M19/symbols/star.png']
const m19Flame = assetMap['assets/M19/symbols/flame.png'] || assetMap['M19/symbols/flame.png']
const m19Sun = assetMap['assets/M19/symbols/sun.png'] || assetMap['M19/symbols/sun.png']
const m19Lotus = assetMap['assets/M19/symbols/lotus.png'] || assetMap['M19/symbols/lotus.png']

const m16StartScreen = assetMap['assets/M16/start_screen.png'] || assetMap['M16/start_screen.png']
const m16LevelBackground = assetMap['assets/M16/lvl_bg.png'] || assetMap['M16/lvl_bg.png']
const m16WallTextureH = assetMap['assets/M16/wall_texture_h.png'] || assetMap['M16/wall_texture_h.png']
const m16WallTextureV = assetMap['assets/M16/wall_texture_v.png'] || assetMap['M16/wall_texture_v.png']
const m16LoseVideo = assetMap['assets/M16/m16_loose_scenario.mp4'] || assetMap['M16/m16_loose_scenario.mp4']

const m12FloodMeterEmpty = assetMap['assets/M12/m12_floodmeter_empty.png'] || assetMap['M12/m12_floodmeter_empty.png']

const ancientForest = assetMap['assets/M9b/ancient-forest.jpg'] || assetMap['M9b/ancient-forest.jpg']
const ancientGround = assetMap['assets/M9b/ancient-ground.jpg'] || assetMap['M9b/ancient-ground.jpg']
const ancientProps = assetMap['assets/M9b/ancient-props.png'] || assetMap['M9b/ancient-props.png']
const ancientElders = assetMap['assets/M9b/ancient-elders.png'] || assetMap['M9b/ancient-elders.png']

export const M1A_ASSETS = {
  background: assetMap['assets/M1A/M1A_bg.jpg'] || assetMap['M1A/M1A_bg.jpg'],
  book1: assetMap['assets/M1A/BOOK1.png'],
  book2: assetMap['assets/M1A/book2.png'],
  diamond: assetMap['assets/M1A/diamond.png'],
  lotus: assetMap['assets/M1A/lotus.png'],
  moon: assetMap['assets/M1A/moon.png'],
  ring: assetMap['assets/M1A/ring.png'],
  star: assetMap['assets/M1A/star.png'],
}

export const M1B_ASSETS = {
  MG1B1: assetMap['assets/M1b/MG_1B_1 (1).png'],
  MG1B2: assetMap['assets/M1b/MG_1B_2 (1).png'],
  MG1B3: assetMap['assets/M1b/MG_1B_3_fixed.jpeg'] || assetMap['assets/M1b/MG_1B_3 (1).png'],
  Creepy1: assetMap['assets/M1b/MG_1B_creepy1.jpeg'],
  Creepy2: assetMap['assets/M1b/MG_1B_creepy2.png'],
}

export const M2_ASSETS = {
  background: assetMap['assets/M2/background.png'],
  cipherParchment: assetMap['assets/M2/cipher-parchment.png'],
  finalPoem: assetMap['assets/M2/final-poem.png'],
  parchmentScene: assetMap['assets/M2/parchment-scene.png'],
  lineScenes: [
    assetMap['assets/M2/line-1.png'],
    assetMap['assets/M2/line-2.png'],
    assetMap['assets/M2/line-3.png'],
    assetMap['assets/M2/line-4.png'],
    assetMap['assets/M2/line-5.png'],
    assetMap['assets/M2/line-6.png'],
    assetMap['assets/M2/line-7.png'],
    assetMap['assets/M2/line-8.png'],
  ],
}

export const M3_ASSETS = {
  rook: assetMap['assets/M3/M3_rook.png'],
  bishop: assetMap['assets/M3/M3_bishop.png'],
  knight: assetMap['assets/M3/M3_knight.png'],
  chessboard: assetMap['assets/M3/chessboard.png'],
  background: assetMap['assets/M3/M3_background.png'],
  lotus: assetMap['assets/M3/M3_lotus.png'],
}

export const M4A_ASSETS = {
  statue: assetMap['assets/M4A/Statue.png'],
  sanctuaryBackground: assetMap['assets/M4A/Background.png'],
  bowImage: assetMap['assets/M4A/BowSculpt.png'],
  swordImage: assetMap['assets/M4A/Swordsculpt.png'],
  spearImage: assetMap['assets/M4A/SpearSculpt.png'],
  shieldImage: assetMap['assets/M4A/ShieldSculpt.png'],
  bowItemImage: assetMap['assets/M4A/bow.png'],
  swordItemImage: assetMap['assets/M4A/sword.png'],
  spearItemImage: assetMap['assets/M4A/spear.png'],
  shieldItemImage: assetMap['assets/M4A/shield.png'],
  winningImage: assetMap['assets/M4A/Winning.png'],
  loseVideo: assetMap['assets/M4A/M4A_Lose.mp4'],
}

export const M5_ASSETS = {
  lensBlurry: assetMap['assets/M5/lens-blurry.png'],
  lensClear: assetMap['assets/M5/lens-clear.png'],
  gameBg: assetMap['assets/M5/gamebg.png'],
  background: assetMap['assets/M5/Background.jpg'],
  knob3: assetMap['assets/M5/knob3.png'],
  knob10: assetMap['assets/M5/knob10.png'],
  telescopeBg: assetMap['assets/M5/telescope-bg.png'],
}

export const M6_ASSETS = {
  backgroundImage: assetMap['assets/M6/MG_6_bg.png'] || assetMap['M6/MG_6_bg.png'],
  mainImage: assetMap['assets/M6/MG_6_main.png'] || assetMap['M6/MG_6_main.png'],
  fragments: {
    1: assetMap['assets/M6/fragment1.jpeg'] || assetMap['assets/M6/fragment1.png'] || assetMap['M6/fragment1.jpeg'] || assetMap['M6/fragment1.png'],
    2: assetMap['assets/M6/fragment2.jpeg'] || assetMap['assets/M6/fragment2.png'] || assetMap['M6/fragment2.jpeg'] || assetMap['M6/fragment2.png'],
    3: assetMap['assets/M6/fragment3.jpeg'] || assetMap['assets/M6/fragment3.png'] || assetMap['M6/fragment3.jpeg'] || assetMap['M6/fragment3.png'],
    4: assetMap['assets/M6/fragment4.png'] || assetMap['M6/fragment4.png'],
    5: assetMap['assets/M6/fragment5.png'] || assetMap['M6/fragment5.png'],
  },
}

export const LOADING_ASSETS = {
  loadingBg,
  gearLeft,
  gearRight,
}

export const M4B_ASSETS = {
  pregame: assetMap['assets/m4b/pregame.png'] || assetMap['assets/whirlpool/pregame.png'],
  gamebg: assetMap['assets/m4b/gamebg.png'] || assetMap['assets/whirlpool/gamebg.png'],
  gamecircle: assetMap['assets/m4b/gamecircle.png'] || assetMap['assets/whirlpool/gamecircle.png'],
  foundclue: assetMap['assets/m4b/foundclue.png'] || assetMap['assets/whirlpool/foundclue.png'],
}

export const M9E_ASSETS = {
  background: assetMap['assets/M9e/Background.png'],
  backgroundImage: assetMap['assets/M9e/Background.png'],
  boardOutline: assetMap['assets/M9e/BoardOutline.png'],
  headingBar: assetMap['assets/M9e/Headingbar.png'],
  headingBarImage: assetMap['assets/M9e/Headingbar.png'],
  paperBG: assetMap['assets/M9e/PaperBG.png'],
  paperImage: assetMap['assets/M9e/PaperBG.png'],
  topLamp: assetMap['assets/M9e/TopLamp.png'],
  lampImage: assetMap['assets/M9e/TopLamp.png'],
}

export const M4C_ASSETS = {
  sudokuGrid: assetMap['assets/M4c/MG_4C_grid.png'],
  sudokuBackground: assetMap['assets/M4c/MG_4C_5(bg).png'],
  hallway: assetMap['assets/M4c/MG_4C_1.png'],
  win: assetMap['assets/M4c/MG_4C_win_final.png'],
  failVideo: assetMap['assets/M4c/MG_4C_fail_ani.mp4'],
  symbols: {
    CIRCLE: assetMap['assets/M4c/MG_4C_4 (2).png'],
    TRIANGLE: assetMap['assets/M4c/MG_4C_4 (1).png'],
    SQUARE: assetMap['assets/M4c/MG_4C_4 (3).png'],
    STAR: assetMap['assets/M4c/MG_4C_4 (5).png'],
    DIAMOND: assetMap['assets/M4c/MG_4C_4 (4).png'],
    HEXAGON: assetMap['assets/M4c/MG_4C_4.png'],
  },
}

export const M16_ASSETS = {
  startScreen: m16StartScreen,
  background: m16LevelBackground,
  wallTextureH: m16WallTextureH,
  wallTextureV: m16WallTextureV,
  loseVideo: m16LoseVideo,
}

export const M9A_ASSETS = {
  woodBackground: assetMap['assets/M9A/wood-bg.png'],
  timeCard: assetMap['assets/M9A/time.png'],
  knowledgeCard: assetMap['assets/M9A/knowledge.png'],
  powerCard: assetMap['assets/M9A/power.png'],
  chaosCard: assetMap['assets/M9A/chaos.png'],
  destinyCard: assetMap['assets/M9A/destiny.png'],
  materialCard: assetMap['assets/M9A/material.png'],
  teachingBack: assetMap['assets/M9A/teaching-back.png'],
  chosenFrame: assetMap['assets/M9A/chosen-frame.png'],
  panelFrame: assetMap['assets/M9A/panel-frame.png'],
}

export const M9B_ASSETS = {
  forestBackground: ancientForest,
  spriteAtlas: ancientProps,
  groundTexture: ancientGround,
  elderAtlas: ancientElders,
  playerPortrait: assetMap['assets/M9b/player-reference.png'],
}

export const M9C_ASSETS = {
  bowlsImage: assetMap['assets/M9C/shop1bowls.png'],
  threadsImage: assetMap['assets/M9C/shop2threads.png'],
  riceImage: assetMap['assets/M9C/shop3rice.png'],
  woodImage: assetMap['assets/M9C/shop4wood.png'],
  mirrorsImage: assetMap['assets/M9C/shop5mirrors.png'],
  spoonsImage: assetMap['assets/M9C/shop6spoons.png'],
  saltImage: assetMap['assets/M9C/shop7salt.png'],
  mugsImage: assetMap['assets/M9C/shop8mugs.png'],
  basketsImage: assetMap['assets/M9C/shop9baskets.png'],
}

export const M9D_ASSETS = {
  backgroundImg: assetMap['assets/M9D/background.png'],
  boatImg: assetMap['assets/M9D/boat.png'],
  boatsmanImg: assetMap['assets/M9D/BOATSMAN.png'] || assetMap['assets/M9D/boatsman.png'],
  priestImg: assetMap['assets/M9D/priest.png'],
  tribalImg: assetMap['assets/M9D/tribal.png'],
}

export const M9F_ASSETS = {
  bgImage: assetMap['assets/M9F/bg.png'] || assetMap['M9F/bg.png'],
  movesButtonImg: assetMap['assets/M9F/movesbutton.png'] || assetMap['M9F/movesbutton.png'],
  hintsButtonImg: assetMap['assets/M9F/hintsbutton.png'] || assetMap['M9F/hintsbutton.png'],
  resetButtonImg: assetMap['assets/M9F/resetbutton.png'] || assetMap['M9F/resetbutton.png'],
  rotateButtonImg: assetMap['assets/M9F/rotatebutton.png'] || assetMap['M9F/rotatebutton.png'],
  bluePot1Img: assetMap['assets/M9F/bluepot1.png'] || assetMap['M9F/bluepot1.png'],
  bluePot2Img: assetMap['assets/M9F/bluepot2.png'] || assetMap['M9F/bluepot2.png'],
  bluePot3Img: assetMap['assets/M9F/bluepot3_bottom.png'] || assetMap['assets/M9F/bluepot3.png'] || assetMap['M9F/bluepot3.png'],
  redPot1Img: assetMap['assets/M9F/redpot1.png'] || assetMap['M9F/redpot1.png'],
  redPot2Img: assetMap['assets/M9F/redpot2.png'] || assetMap['M9F/redpot2.png'],
  redPot3Img: assetMap['assets/M9F/redpot3_bottom.png'] || assetMap['assets/M9F/redpot3.png'] || assetMap['M9F/redpot3.png'],
  stickImg: assetMap['assets/M9F/stick.png'] || assetMap['assets/M9F/sticks.png'] || assetMap['M9F/stick.png'],
}

export const M12_ASSETS = {
  mazeBackground: assetMap['assets/M12/FINAL MAZE.png'],
  floodMeter: m12FloodMeterEmpty,
  gameStartVideo: assetMap['assets/M12/video_without_watermark.mp4'],
  background: assetMap['assets/M12/m12_bg.png'] || assetMap['M12/m12_bg.png'] || assetMap['m12_bg.png'],
}

export const M14_ASSETS = {
  background: assetMap['assets/M14/Background.png'] || assetMap['M14/Background.png'] || assetMap['assets/M14/background.png'] || assetMap['M14/background.png'],
  backgroundNew: assetMap['assets/M14/backgroundNew.png'] || assetMap['M14/backgroundNew.png'],
  saffronFlask: assetMap['assets/M14/Saffron_flask.png'] || assetMap['M14/Saffron_flask.png'],
  lapisAlembic: assetMap['assets/M14/Lapis_Alembic.png'] || assetMap['M14/Lapis_Alembic.png'],
  verdigrisMortar: assetMap['assets/M14/Verdigris_Mortar.png'] || assetMap['M14/Verdigris_Mortar.png'],
  amethystRetort: assetMap['assets/M14/Amethyst_Retort.png'] || assetMap['M14/Amethyst_Retort.png'],
  cinnabarCrucible: assetMap['assets/M14/Cinnabar_Crucible.png'] || assetMap['M14/Cinnabar_Crucible.png'],
  amethystFlask: assetMap['assets/M14/Amethyst_Flask.png'] || assetMap['M14/Amethyst_Flask.png'],
  saffronAlembic: assetMap['assets/M14/Saffron_Alembic.png'] || assetMap['M14/Saffron_Alembic.png'],
  lapisMortar: assetMap['assets/M14/Lapis_Mortar.png'] || assetMap['M14/Lapis_Mortar.png'],
  verdigrisRetort: assetMap['assets/M14/Verdigris_Retort.png'] || assetMap['M14/Verdigris_Retort.png'],
  amethystCrucible: assetMap['assets/M14/Amethyst_Crucible.png'] || assetMap['M14/Amethyst_Crucible.png'],
  cinnabarFlask: assetMap['assets/M14/Cinnabar_Flask.png'] || assetMap['M14/Cinnabar_Flask.png'],
  verdigrisAlembic: assetMap['assets/M14/Verdigris_Alembic.png'] || assetMap['M14/Verdigris_Alembic.png'],
  rivalHand: assetMap['assets/M14/alchemisthand.png'] || assetMap['M14/alchemisthand.png'],
  playerHand: assetMap['assets/M14/playerhand.png'] || assetMap['M14/playerhand.png'],
}

export const M19_ASSETS = {
  room: m19Room,
  radio: m19Radio,
  clockVideo: m19ClockVideo,
  boxLocked: m19HowBoxLooks,
  boxOpen: m19BoxOpen,
  radioAudio: m19RadioAudio,
  bgAudio: m19BgAudio,
  symbols: {
    moon: m19Moon,
    trident: m19Trident,
    wave: m19Wave,
    peacock: m19Peacock,
    elephant: m19Elephant,
    knot: m19Knot,
    tree: m19Tree,
    bow: m19Bow,
    star: m19Star,
    flame: m19Flame,
    sun: m19Sun,
    lotus: m19Lotus,
  },
}

export const M10_ASSETS = {
  background: assetMap['assets/M10/M10_bg_no_watermark.jpeg'],
  balanceEqual: assetMap['assets/M10/M10_scale_balanced.png'],
  balanceUserHeavier: assetMap['assets/M10/M10_scale_heavy.png'],
  balanceTargetHeavier: assetMap['assets/M10/M10_scale_light_default.png'],
  moonWeight: assetMap['assets/M10/M10_wtmoon.png'],
  diamondWeight: assetMap['assets/M10/M10_wtdiamond.png'],
  scrollImg: assetMap['assets/M10/M10_rulescroll.png'],
}

export const M11_ASSETS = {
  fireflyImg: assetMap['assets/M11/MG_11_firefly.png'] || assetMap['M11/MG_11_firefly.png'],
  stoneImg: assetMap['assets/M11/MG_11_stone.png'] || assetMap['M11/MG_11_stone.png'],
  starImg: assetMap['assets/M11/MG_11_star.png'] || assetMap['M11/MG_11_star.png'],
  stargazerImg: assetMap['assets/M11/MG_11_stargazer.png'] || assetMap['M11/MG_11_stargazer.png'],
  navigationImg: assetMap['assets/M11/MG_11_navigation.png'] || assetMap['M11/MG_11_navigation.png'],
  lightImg: assetMap['assets/M11/MG_11_light.png'] || assetMap['M11/MG_11_light.png'],
  energyImg: assetMap['assets/M11/MG_11_energy.png'] || assetMap['M11/MG_11_energy.png'],
  lanternImg: assetMap['assets/M11/MG_11_lantern.png'] || assetMap['M11/MG_11_lantern.png'],
  telescopeImg: assetMap['assets/M11/MG_11_telescope.png'] || assetMap['M11/MG_11_telescope.png'],
  compassImg: assetMap['assets/M11/MG_11_compass.png'] || assetMap['M11/MG_11_compass.png'],
  workbenchBg: assetMap['assets/M11/WorkbenchBG.png'] || assetMap['M11/WorkbenchBG.png'],
}

export const M13_ASSETS = {
  stage1Background: assetMap['assets/M13/assets/stage1-background.png'] || assetMap['assets/M13/stage1-background.png'] || assetMap['stage1-background.png'],
  stage1Revealed: assetMap['assets/M13/assets/stage1-revealed.png'] || assetMap['assets/M13/stage1-revealed.png'] || assetMap['stage1-revealed.png'],
  stage2Background: assetMap['assets/M13/assets/stage2-background.png'] || assetMap['assets/M13/stage2-background.png'] || assetMap['stage2-background.png'],
  gearSystemBackground: assetMap['assets/M13/assets/gearsystem.png'] || assetMap['assets/M13/gearsystem.png'] || assetMap['gearsystem.png'],
  magnetsImage: assetMap['assets/M13/assets/magnetslol.png'] || assetMap['assets/M13/magnetslol.png'] || assetMap['magnetslol.png'],
  gearImage1: assetMap['assets/M13/assets/gear1.png'] || assetMap['assets/M13/gear1.png'] || assetMap['gear1.png'],
  gearImage2: assetMap['assets/M13/assets/gear2.png'] || assetMap['assets/M13/gear2.png'] || assetMap['gear2.png'],
  gearImage3: assetMap['assets/M13/assets/gear3.png'] || assetMap['assets/M13/gear3.png'] || assetMap['gear3.png'],
  gearImage4: assetMap['assets/M13/assets/gear4.png'] || assetMap['assets/M13/gear4.png'] || assetMap['gear4.png'],
  gearImage5: assetMap['assets/M13/assets/gear5.png'] || assetMap['assets/M13/gear5.png'] || assetMap['gear5.png'],
  gearImage6: assetMap['assets/M13/assets/gear6.png'] || assetMap['assets/M13/gear6.png'] || assetMap['gear6.png'],
  gearImage7: assetMap['assets/M13/assets/gear7.png'] || assetMap['assets/M13/gear7.png'] || assetMap['gear7.png'],
  gearImage8: assetMap['assets/M13/assets/gear8.png'] || assetMap['assets/M13/gear8.png'] || assetMap['gear8.png'],
  gearImage9: assetMap['assets/M13/assets/gear9.png'] || assetMap['assets/M13/gear9.png'] || assetMap['gear9.png'],
  gearImage10: assetMap['assets/M13/assets/gear10.png'] || assetMap['assets/M13/gear10.png'] || assetMap['gear10.png'],
  gearImage11: assetMap['assets/M13/assets/gear11.png'] || assetMap['assets/M13/gear11.png'] || assetMap['gear11.png'],
  lotus: assetMap['assets/M13/assets/lotus.png'] || assetMap['assets/M13/lotus.png'] || assetMap['M13/lotus.png'],
  hero: assetMap['assets/M13/assets/hero.png'] || assetMap['assets/M13/hero.png'] || assetMap['M13/hero.png'],
  transitionVideo: assetMap['assets/M13/assets/gemini_generated_video_d8f027d0 (online-video-cutter.com).mp4'] || assetMap['M13/assets/gemini_generated_video_d8f027d0 (online-video-cutter.com).mp4'],
  finalVideo: assetMap['assets/M13/assets/gemini_generated_video_877b5e0c (1) (online-video-cutter.com) (1).mp4'] || assetMap['M13/assets/gemini_generated_video_877b5e0c (1) (online-video-cutter.com) (1).mp4'],
}

export const ERROR_ASSETS = {
  catError,
}

export const MINIGAME_ASSET_URLS = {
  MG1A: Object.values(M1A_ASSETS).filter(Boolean),
  MG1B: Object.values(M1B_ASSETS).filter(Boolean),
  MG1BD: Object.values(M1B_ASSETS).filter(Boolean),
  MG2: [
    M2_ASSETS.background,
    M2_ASSETS.cipherParchment,
    M2_ASSETS.finalPoem,
    M2_ASSETS.parchmentScene,
    ...M2_ASSETS.lineScenes,
  ].filter(Boolean),
  MG3: Object.values(M3_ASSETS).filter(Boolean),
  MG4A: Object.values(M4A_ASSETS).filter(Boolean),
  MG4B: Object.values(M4B_ASSETS).filter(Boolean),
  MG4C: [
    M4C_ASSETS.sudokuGrid,
    M4C_ASSETS.sudokuBackground,
    M4C_ASSETS.hallway,
    M4C_ASSETS.win,
    ...Object.values(M4C_ASSETS.symbols),
  ].filter(Boolean),
  MG5: Object.values(M5_ASSETS).filter(Boolean),
  MG6: [
    M6_ASSETS.backgroundImage,
    M6_ASSETS.mainImage,
    ...Object.values(M6_ASSETS.fragments),
  ].filter(Boolean),
  MG7: [],
  MG16: Object.values(M16_ASSETS).filter(Boolean),
  M9A: Object.values(M9A_ASSETS).filter(Boolean),
  MG9A: Object.values(M9A_ASSETS).filter(Boolean),
  MG9B: Object.values(M9B_ASSETS).filter(Boolean),
  MG9C: Object.values(M9C_ASSETS).filter(Boolean),
  MG9D: Object.values(M9D_ASSETS).filter(Boolean),
  MG9F: Object.values(M9F_ASSETS).filter(Boolean),
  MG10: Object.values(M10_ASSETS).filter(Boolean),
  MG11: Object.values(M11_ASSETS).filter(Boolean),
  MG12: Object.values(M12_ASSETS).filter(Boolean),
  MG19: [
    M19_ASSETS.room,
    M19_ASSETS.radio,
    M19_ASSETS.clockVideo,
    M19_ASSETS.boxLocked,
    M19_ASSETS.boxOpen,
    M19_ASSETS.radioAudio,
    M19_ASSETS.bgAudio,
    ...Object.values(M19_ASSETS.symbols),
  ].filter(Boolean),
  MG13: Object.values(M13_ASSETS).filter(Boolean),
  M13: Object.values(M13_ASSETS).filter(Boolean),
  MG14: Object.values(M14_ASSETS).filter(Boolean),
  M14: Object.values(M14_ASSETS).filter(Boolean),
}


/**
 * Preloads a single image and decodes it off-thread to eliminate rendering latency.
 */
function preloadImage(url) {
  return new Promise((resolve) => {
    if (!url || typeof url !== 'string') {
      return resolve()
    }
    // Skip video files from Image constructor
    if (url.endsWith('.mp4') || url.includes('/video/upload/')) {
      return resolve()
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'
    let settled = false

    const done = () => {
      if (!settled) {
        settled = true
        resolve()
      }
    }

    img.onload = () => {
      if ('decode' in img) {
        img.decode().then(done).catch(done)
      } else {
        done()
      }
    }
    img.onerror = done

    // Set src to trigger load
    img.src = url

    // Extra fallback if already cached
    if (img.complete) {
      if ('decode' in img) {
        img.decode().then(done).catch(done)
      } else {
        done()
      }
    }
  })
}

/**
 * Preload all assets for a given minigame id (e.g. 'MG1A', 'MG2').
 * Reports incremental percentage to onProgress callback.
 */
export function preloadMinigameAssets(gameId, onProgress) {
  const key = (gameId || '').toUpperCase()
  const urls = MINIGAME_ASSET_URLS[key] || []

  if (!urls.length) {
    if (onProgress) onProgress(100)
    return Promise.resolve()
  }

  let completed = 0
  const total = urls.length

  const handleItemLoaded = () => {
    completed += 1
    const pct = Math.min(100, Math.round((completed / total) * 100))
    if (onProgress) onProgress(pct)
  }

  const loadPromises = urls.map((url) =>
    preloadImage(url).then(handleItemLoaded)
  )

  // Maximum 7 seconds timeout so player is never stuck indefinitely on slow network
  const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 7000))

  return Promise.race([Promise.all(loadPromises), timeoutPromise])
}
