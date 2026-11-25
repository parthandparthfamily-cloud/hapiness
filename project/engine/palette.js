// Exact forensic color palette measured from all 1,232 frames of reference.mp4
// Preserves Steve Cutts's unmistakable sickly olive-sage palette & pop-art neon contrast.

export const PALETTE = {
  // Opening void
  white: '#ffffff',

  // Rat anatomy (measured from F0130, F0165, F0580, F0730)
  ink: '#2b3228',           // Deep greenish-charcoal nib ink (slightly warmer/softer than pure black)
  inkDark: '#1a2018',       // Heavy crevice ink
  eyeBlack: '#070907',      // Solid black bead eye
  furMid: '#869181',        // Primary olive-sage body wash
  furHighlight: '#b7bfb2',  // Dorsal spine lit highlight
  furShadow: '#586353',     // Belly/thigh deep fur shadow
  furDark: '#475142',       // Background / darker rat variant
  furPale: '#9ea898',       // Pale/sickly interior rat variant
  furWarmLit: '#d8d0a3',    // Warm incandescent train-interior lit rat fur
  furWarmMid: '#b9b186',    // Interior rat midtone
  earOuter: '#7d8677',
  earInner: '#cfb8ac',      // Dusty rose-beige inner ear
  earCrease: '#9c8a7c',     // Inner ear shadow
  noseTip: '#c4aba0',
  tailBase: '#958e83',      // Warmer brownish-taupe segmented tail
  tailLight: '#bfb5a8',
  tailShadow: '#645f57',
  pawBase: '#8f877d',
  groundShadow: '#9faa9a',  // Flat cool olive-gray cast shadow (~38% alpha over white)

  // Uniforms & School Attire (muted desaturated institutional tones matching F0355/F0580/F0730)
  shirtWhite: '#d5d6cc',
  shirtPink: '#9e8e86',     // Stained dusty-pink hero shirt (F0730)
  shirtCream: '#c9c8b4',
  blazerOlive: '#5c6a55',
  blazerSlate: '#536264',
  blazerCharcoal: '#3c403a',
  blazerBrown: '#5a5143',
  cardiganBurgundy: '#68454f',
  cardiganPlum: '#543c47',
  vestTeal: '#54706c',
  sweaterMoss: '#6e7b56',
  tieCrimson: '#8c3734',
  tieNavy: '#354354',
  tieGreen: '#3b5941',
  tieMustard: '#9b813b',
  tiePurple: '#605275',
  trouserDark: '#363a35',
  backpackOlive: '#4f5c47',
  backpackBrown: '#6d5742',
  backpackSlate: '#4c5459',
  backpackGrey: '#5b5e58',
  scarfOchre: '#a89149',
  phoneGlow: '#9fd4e8',
  phoneBody: '#2b3033',

  // Subway / Exam Station Environment (measured from F0730, F0865, F1120)
  tunnelArchLight: '#6e8b5c',
  tunnelArchMid: '#5a764b',
  tunnelArchDark: '#35492b',
  tunnelDeep: '#131b12',
  concreteLight: '#7b8473',
  concreteMid: '#5e6856',
  concreteDark: '#3c4536',
  trackPit: '#222b20',
  railSteel: '#7a8478',
  trainRedLit: '#b55348',
  trainRedMid: '#9a463d',
  trainRedShadow: '#682d24',
  trainMustard: '#8a7a3e',
  trainWindowWarm: '#dfd59e',
  trainWindowMid: '#b5a458',
  doorMetalLight: '#737963',
  doorMetalMid: '#5a604c',
  doorMetalDark: '#3a4031',

  // Opposite Wall & LED Title (measured from F1120)
  titleWallBg: '#202e1e',
  titleWallDark: '#162114',
  ledCore: '#ffcb38',
  ledMid: '#f1a818',
  ledHalo: '#9e500a',
  ledDim: '#3f3611',
  grungeWallRight: '#5a664b',

  // Posters (satirical vintage Fleischer & propaganda accents)
  posterOchre: '#b89f54',
  posterRed: '#9e3e36',
  posterCream: '#cfc8a8',
  posterPlum: '#563c4b',
  posterYellow: '#d6c356',
  posterMint: '#7db19e',

  // Upper Escalator Neon Pop-Art Climax (measured from F1220)
  neonPink: '#ee9ea0',
  neonHotPink: '#e66c8e',
  neonCyan: '#75b8b4',
  neonYellow: '#e5dc83',
  neonOrange: '#ec8d52',
  neonPurple: '#a774b8',
  neonLime: '#a5cc6b',
  neonBlue: '#5685c4',
  neonWhite: '#f4f1e6',
};
