// Single source for every visual value. Screens import from here; no hard-coded colours or sizes.
// Light theme only in release 1. Colours come from the logo and match the website.

export const colors = {
  navy: '#133B5F', // logo navy: primary buttons, headings
  navyPressed: '#0C2A45',
  blue: '#0096FF', // logo blue: accents only, never body text
  blueText: '#006FC7', // links and blue text on light backgrounds
  blueTint: '#E3F1FF',
  unreadTint: '#F2F8FF', // background of a new, unread notification

  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1F4',
  border: '#E6EAEF',
  borderStrong: '#CFD8E1',

  text: '#0B1F33',
  textMuted: '#5B6B7B',
  textFaint: '#8794A1',
  onPrimary: '#FFFFFF',
  onNavyMuted: '#B9C8D8', // secondary text on navy cards
  onNavyTint: 'rgba(255,255,255,0.12)', // buttons on navy cards
  onNavyTintPressed: 'rgba(255,255,255,0.22)',

  // Admin website
  adminSidebar: '#0E2236',
  adminSidebarActive: 'rgba(255,255,255,0.09)',
  adminSidebarText: '#C5D2DF',
  adminCanvas: '#F4F6F8',
  rowHover: '#F7F9FB',
  scrim: 'rgba(11,31,51,0.35)',
  skeleton: '#E7EBF0',

  danger: '#B42318',
  dangerPressed: '#8F1C13',
  dangerTint: '#FDECEA',
  warningTint: '#FDF3DF',
  warningText: '#7A4E00',
  successText: '#17663A',
  successTint: '#EAF6EE',

  status: {
    recruiting_now: { bg: '#DDF3E5', fg: '#17663A', dot: '#22A559' },
    opens_soon: { bg: '#FDEFCF', fg: '#8A5600', dot: '#E0A11B' },
    open_all_year: { bg: '#DDF3E5', fg: '#17663A', dot: '#22A559' },
    closed: { bg: '#EEF1F4', fg: '#5B6B7B', dot: '#B4BEC8' },
    info_coming: { bg: '#EEF1F4', fg: '#5B6B7B', dot: '#B4BEC8' },
  },

  // Monogram tiles for clubs and notices (soft background + strong foreground).
  hues: [
    { bg: '#DDF3E5', fg: '#17663A' }, // green
    { bg: '#FCE2E7', fg: '#A2324A' }, // pink
    { bg: '#FDEFCF', fg: '#8A5600' }, // amber
    { bg: '#DFEEFF', fg: '#0B5FA5' }, // blue
    { bg: '#E1E8F0', fg: '#133B5F' }, // navy
    { bg: '#D9F2F0', fg: '#0F6460' }, // teal
  ],
} as const;

// 8-point scale
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const layout = {
  screenPadding: 18,
  minTouch: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

// General Sans (Indian Type Foundry, ITF Free Font License, see assets/fonts/FFL.txt)
export const fonts = {
  regular: 'GeneralSans-Regular',
  medium: 'GeneralSans-Medium',
  semibold: 'GeneralSans-Semibold',
  bold: 'GeneralSans-Bold',
} as const;

export const type = {
  largeTitle: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -0.9 },
  display: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 33, letterSpacing: -0.8 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 27, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  smallMedium: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
} as const;

export type TypeVariant = keyof typeof type;

export const shadow = {
  card: {
    shadowColor: '#0B1F33',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
} as const;

export const borderWidth = 1;

/** Stable hue for a name, so a club always gets the same monogram colour. */
export function hueFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return colors.hues[h % colors.hues.length];
}
