// Vulnesis theme: the keleustes palette (Vulnesis/keleustes crates/kls-ui/src/theme.rs).
// Near-black blue panels, canary gold primary, cyan/violet/green/red accents.
// Light mode uses the darkened text accents keleustes uses so text keeps 4.5:1
// on white: gold text is #8A5300, the #FFC400 fill sits behind dark ink.
//   dark  bg #05080D  panel #0B111A  panel2 #101824  line #1F2B3A  text #F4F7FB
//   light bg #F4F6F9  panel #FFFFFF  panel2 #EAEEF4  line #D5DCE6  text #0A111A


export const staticPrimaryColor = '#FFC400'

// The stored choice only applies under /resolve (see src/shared/app-theme.ts).
// Reading the URL here avoids a flash of the wrong theme on a hard load.
const theme = {
    defaultTheme: 'light',
    themes: {
        light: {
            dark: false,
            colors: {
                'primary': '#8A5300',        // keleustes gold_text (light)
                'on-primary': '#FFFFFF',
                'primary-darken-1': '#6E4200',
                'primary-darken-2': '#523100',
                'primary-darken-3': '#362000',
                'secondary': '#FFC400',      // keleustes gold fill
                'on-secondary': '#05080D',
                'secondary-lighten-1': '#FFD54D',
                'secondary-lighten-2': '#FFE38A',
                'success': '#08734C',        // keleustes green (light)
                'on-success': '#ffffff',
                'info': '#1769D1',           // keleustes blue (light)
                'on-info': '#ffffff',
                'warning': '#B35F00',        // keleustes amber (light)
                'on-warning': '#ffffff',
                'error': '#B3121E',          // keleustes red (light)
                'on-error': '#ffffff',
                'background': '#F4F6F9',     // keleustes bg (light)
                'on-background': '#0A111A',
                'surface': '#FFFFFF',        // keleustes panel (light)
                'on-surface': '#0A111A',
                'surface-variant': '#EAEEF4', // keleustes panel2 (light)
                'on-surface-variant': '#0A111A',
                'accent-purple': '#6B4FD8',  // keleustes violet (light)
                'accent-purple-dark': '#2E2466',
                'accent-amber': '#B35F00',
                'accent-brown': '#0B111A',
                'accent-cyan': '#076D7C',    // keleustes cyan (light)
                'neutral-tan': '#8E9BAC',
                'neutral-beige': '#EAEEF4',
                'grey-50': '#FFFFFF',
                'grey-100': '#F4F6F9',
                'grey-200': '#EAEEF4',
                'grey-300': '#D5DCE6',
                'grey-400': '#B3BECC',
                'grey-500': '#8E9BAC',
                'grey-600': '#6E7B8C',
                'grey-700': '#4F5D6D',
                'grey-800': '#1F2B3A',
                'grey-900': '#0A111A',
                'perfect-scrollbar-thumb': '#D5DCE6',
                'skin-bordered-background': '#FFFFFF',
                'skin-bordered-surface': '#FFFFFF',
            },
            variables: {
                'code-color': '#0A111A',
                'overlay-scrim-background': '#05080D',
                'overlay-scrim-opacity': 0.5,
                'border-color': '#D5DCE6',
                'snackbar-background': '#0B111A',
                'snackbar-color': '#F4F7FB',
                'tooltip-background': '#0B111A',
                'tooltip-opacity': 0.95,
                'table-header-background': '#FFFFFF',

                'shadow-key-umbra-opacity': 'rgba(5, 8, 13, 0.08)',
                'shadow-key-penumbra-opacity': 'rgba(5, 8, 13, 0.05)',
                'shadow-key-ambient-opacity': 'rgba(5, 8, 13, 0.03)',
            },
        },
        dark: {
            dark: true,
            colors: {
                'primary': '#FFC400',        // keleustes gold
                'on-primary': '#05080D',
                'primary-darken-1': '#E0AC00',
                'primary-darken-2': '#B38900',
                'primary-darken-3': '#5C4A10', // keleustes gold_edge
                'secondary': '#11D9F2',      // keleustes cyan
                'on-secondary': '#05080D',
                'secondary-lighten-1': '#5CE6F7',
                'secondary-lighten-2': '#A3F1FA',
                'success': '#2BE39B',        // keleustes green
                'on-success': '#05080D',
                'info': '#2188FF',           // keleustes blue
                'on-info': '#05080D',
                'warning': '#FF8A00',        // keleustes amber
                'on-warning': '#05080D',
                'error': '#FF6B73',          // keleustes red
                'on-error': '#05080D',
                // Dark only renders on /resolve (src/shared/app-theme.ts), so these
                // match the Resolve shell's dark tokens (src/styles/_app-shell.scss).
                'background': '#05080D',     // keleustes bg
                'on-background': '#F4F7FB',
                'surface': '#0B111A',        // keleustes panel
                'on-surface': '#F4F7FB',
                'surface-variant': '#101824', // keleustes panel2
                'on-surface-variant': '#C3CCD8',
                // Switch thumbs and other bright chips.
                'surface-bright': '#F4F7FB',
                'on-surface-bright': '#05080D',
                'accent-purple': '#9D7CFF',  // keleustes violet
                'accent-purple-dark': '#2E2466',
                'accent-amber': '#FF8A00',
                'accent-brown': '#1F2B3A',
                'accent-cyan': '#11D9F2',
                'neutral-tan': '#8E9BAC',
                'neutral-beige': '#4F5D6D',
                'grey-50': '#05080D',
                'grey-100': '#0B111A',
                'grey-200': '#101824',
                'grey-300': '#1F2B3A',
                'grey-400': '#4F5D6D',
                'grey-500': '#8E9BAC',
                'grey-600': '#B3BECC',
                'grey-700': '#D5DCE6',
                'grey-800': '#EAEEF4',
                'grey-900': '#FFFFFF',
                'perfect-scrollbar-thumb': '#1F2B3A',
                'skin-bordered-background': '#0B111A',
                'skin-bordered-surface': '#0B111A',
            },
            variables: {
                'code-color': '#FFC400',
                'overlay-scrim-background': '#020305',
                'overlay-scrim-opacity': 0.7,
                'border-color': '#1F2B3A',   // keleustes line
                'snackbar-background': '#F4F7FB',
                'snackbar-color': '#05080D',
                'tooltip-background': '#101824',
                'tooltip-opacity': 0.95,
                'table-header-background': '#0B111A',

                'shadow-key-umbra-opacity': 'rgba(0, 0, 0, 0.3)',
                'shadow-key-penumbra-opacity': 'rgba(0, 0, 0, 0.2)',
                'shadow-key-ambient-opacity': 'rgba(0, 0, 0, 0.16)',
            },
        },
    },
}

export default theme
