// Single source for every visual value. Screens import from here; no hard-coded colours or sizes.
// Light theme only in release 1.

export const colors = {
  // Brand (approximate, from the logo — adjust here only)
  navy: '#103858',
  navyPressed: '#0A2840',
  blue: '#0090F8',
  // #0090F8 is too light for text on our background; use this for links and text-on-light
  blueText: '#0068B8',
  blueTint: '#E5F3FE',

  background: '#F6F5F2', // warm light grey, not pure white
  surface: '#FFFFFF',
  surfaceMuted: '#EFEEEA',
  border: '#E2E0DA',
  borderStrong: '#C9C6BE',

  text: '#0E2233', // near-black navy
  textMuted: '#55616D',
  textFaint: '#7A848D',
  onPrimary: '#FFFFFF',
  scrim: 'rgba(14,34,51,0.35)',

  danger: '#B42318',
  dangerTint: '#FDECEA',
  warningTint: '#FDF3DF',
  warningText: '#7A4E00',

  status: {
    recruiting_now: { bg: '#E3F3E7', fg: '#1B6532' },
    opens_soon: { bg: '#FDF1DA', fg: '#7A4E00' },
    open_all_year: { bg: '#E3F3E7', fg: '#1B6532' },
    closed: { bg: '#ECEBE8', fg: '#555B60' },
    info_coming: { bg: '#E6EDF2', fg: '#46607A' },
  },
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
  screenPadding: 16,
  minTouch: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export const fonts = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semibold: 'IBMPlexSans_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  smallMedium: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
} as const;

export type TypeVariant = keyof typeof type;

export const borderWidth = 1;
