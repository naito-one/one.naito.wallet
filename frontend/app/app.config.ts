const boxedButtonVariants = ['solid', 'outline', 'soft', 'subtle', 'ghost']
// only for buttons with a background of their own, since on a transparent one the overlay shows as a box
const opaqueDisabled =
  'disabled:opacity-100 aria-disabled:opacity-100 disabled:faded aria-disabled:faded'

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'wallet-primary',
      secondary: 'wallet-secondary',
      neutral: 'mauve',
    },
    icons: {
      arrowDown: 'i-material-symbols-arrow-downward-rounded',
      arrowLeft: 'i-material-symbols-arrow-back-rounded',
      arrowRight: 'i-material-symbols-arrow-forward-rounded',
      arrowUp: 'i-material-symbols-arrow-upward-rounded',
      caution: 'i-material-symbols-error-outline-rounded',
      check: 'i-material-symbols-check-rounded',
      chevronDoubleLeft:
        'i-material-symbols-keyboard-double-arrow-left-rounded',
      chevronDoubleRight:
        'i-material-symbols-keyboard-double-arrow-right-rounded',
      chevronDown: 'i-material-symbols-keyboard-arrow-down-rounded',
      chevronLeft: 'i-material-symbols-chevron-left-rounded',
      chevronRight: 'i-material-symbols-chevron-right-rounded',
      chevronUp: 'i-material-symbols-keyboard-arrow-up-rounded',
      close: 'i-material-symbols-close-rounded',
      copy: 'i-material-symbols-content-copy-outline-rounded',
      copyCheck: 'i-material-symbols-inventory-rounded',
      dark: 'i-material-symbols-dark-mode-outline-rounded',
      drag: 'i-material-symbols-drag-indicator',
      ellipsis: 'i-material-symbols-more-horiz',
      error: 'i-material-symbols-cancel-outline-rounded',
      external: 'i-material-symbols-arrow-outward-rounded',
      eye: 'i-material-symbols-visibility-outline-rounded',
      eyeOff: 'i-material-symbols-visibility-off-outline-rounded',
      file: 'i-material-symbols-description-outline-rounded',
      folder: 'i-material-symbols-folder-outline-rounded',
      folderOpen: 'i-material-symbols-folder-open-outline-rounded',
      hash: 'i-material-symbols-tag-rounded',
      info: 'i-material-symbols-info-outline-rounded',
      light: 'i-material-symbols:light-mode-outline-rounded',
      loading: 'i-material-symbols-progress-activity',
      menu: 'i-material-symbols-menu-rounded',
      minus: 'i-material-symbols-remove-rounded',
      panelClose: 'i-material-symbols-left-panel-close-outline-rounded',
      panelOpen: 'i-material-symbols-left-panel-open-outline-rounded',
      plus: 'i-material-symbols-add-rounded',
      reload: 'i-material-symbols-refresh-rounded',
      search: 'i-material-symbols-search-rounded',
      stop: 'i-material-symbols-stop-outline-rounded',
      star: 'i-material-symbols-star-outline-rounded',
      success: 'i-material-symbols-check-circle-outline-rounded',
      system: 'i-material-symbols-desktop-windows-outline-rounded',
      tip: 'i-material-symbols-lightbulb-outline-rounded',
      upload: 'i-material-symbols-upload-rounded',
      warning: 'i-material-symbols-warning-outline-rounded',
    },
    button: {
      slots: {
        base: 'relative font-normal transition-[background-position,color]',
        leadingIcon: 'size-4!',
      },
      variants: {
        size: {
          md: {
            base: 'px-4 py-2 text-base gap-1.5 leading-5',
          },
        },
        color: {
          success: '[--button-color:var(--ui-success)]',
          info: '[--button-color:var(--ui-info)]',
          warning: '[--button-color:var(--ui-warning)]',
          error: '[--button-color:var(--ui-error)]',
        },
      },
      // link buttons keep Nuxt UI's look. UInputNumber uses them for its plus and minus, inside the input
      compoundVariants: [
        {
          color: 'primary',
          variant: boxedButtonVariants,
          class: `wallet-primary hover:wallet-primary-hover ${opaqueDisabled}`,
        },
        {
          color: 'secondary',
          variant: boxedButtonVariants,
          class: `wallet-secondary hover:wallet-secondary-hover ${opaqueDisabled}`,
        },
        {
          variant: ['solid', 'soft', 'subtle'],
          class: opaqueDisabled,
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: opaqueDisabled,
        },
        {
          size: 'md',
          square: true,
          variant: boxedButtonVariants,
          class: 'p-2.5',
        },
        // opaque, so a button over other content doesn't show it through
        {
          color: ['success', 'info', 'warning', 'error'],
          variant: 'solid',
          class:
            'hover:bg-[color-mix(in_oklab,var(--button-color)_75%,var(--ui-bg))] active:bg-[color-mix(in_oklab,var(--button-color)_75%,var(--ui-bg))]',
        },
        {
          color: ['success', 'info', 'warning', 'error'],
          variant: ['soft', 'subtle'],
          class:
            'bg-[color-mix(in_oklab,var(--button-color)_10%,var(--ui-bg))] hover:bg-[color-mix(in_oklab,var(--button-color)_15%,var(--ui-bg))] active:bg-[color-mix(in_oklab,var(--button-color)_15%,var(--ui-bg))] disabled:bg-[color-mix(in_oklab,var(--button-color)_10%,var(--ui-bg))] aria-disabled:bg-[color-mix(in_oklab,var(--button-color)_10%,var(--ui-bg))]',
        },
        // in light mode, neutral-900 reads as black
        {
          color: 'neutral',
          variant: 'solid',
          class:
            '[--ui-bg-inverted:var(--ui-color-neutral-500)] dark:[--ui-bg-inverted:var(--ui-color-neutral-100)] hover:bg-[color-mix(in_oklab,var(--ui-bg-inverted)_90%,var(--ui-bg))] active:bg-[color-mix(in_oklab,var(--ui-bg-inverted)_90%,var(--ui-bg))]',
        },
        {
          color: 'neutral',
          variant: ['soft', 'subtle'],
          class: 'hover:bg-accented active:bg-accented',
        },
        {
          color: 'neutral',
          variant: 'ghost',
          class:
            'hover:bg-transparent hover:brightness-150 active:bg-transparent active:brightness-75',
        },
      ],
    },
    input: {
      defaultVariants: {
        fixed: true,
      },
      slots: {
        root: 'flex [anchor-name:--field]',
      },
      variants: {
        variant: {
          outline: 'bg-transparent',
        },
        size: {
          md: {
            base: 'text-base',
          },
        },
      },
    },
    formField: {
      slots: {
        // Nuxt UI makes the container relative only under a label or description, so without one the error would sit against a wider ancestor
        root: 'relative',
        label: 'font-normal text-base',
        // inside the input, past its trailing icon or stepper when it has one. Every input names itself --field, so the error follows the input's end even with a button beside it
        error:
          'absolute top-1/2 -translate-y-1/2 inset-e-[calc(anchor(end,0px)+1rem)] [position-anchor:--field] m-0 pointer-events-none [:has([data-slot=trailing],[data-slot=trailingIcon],[data-slot=increment])>&]:inset-e-[calc(anchor(end,0px)+2.5rem)]',
      },
      variants: {
        orientation: {
          vertical: {
            container: 'mt-2',
          },
        },
      },
    },
    checkbox: {
      slots: {
        label: 'font-normal',
      },
    },
    radioGroup: {
      variants: {
        size: {
          md: {
            legend: 'text-base',
            item: 'text-base',
            // as tall as a text-base line, so the radio stays centred on the label's first line
            container: 'h-6',
          },
        },
      },
    },
    tooltip: {
      slots: {
        content: 'text-sm md:max-w-[90vw] max-w-xs h-auto py-1.5',
        text: 'whitespace-normal wrap-break-word text-center',
      },
    },
    alert: {
      slots: {
        title: 'text-base',
        description: 'text-base',
      },

      compoundVariants: [
        {
          color: 'primary',
          class: { root: '[--alert-color:var(--ui-primary)]' },
        },
        {
          color: 'secondary',
          class: { root: '[--alert-color:var(--ui-secondary)]' },
        },
        {
          color: 'success',
          class: { root: '[--alert-color:var(--ui-success)]' },
        },
        { color: 'info', class: { root: '[--alert-color:var(--ui-info)]' } },
        {
          color: 'warning',
          class: { root: '[--alert-color:var(--ui-warning)]' },
        },
        { color: 'error', class: { root: '[--alert-color:var(--ui-error)]' } },
        {
          color: 'neutral',
          class: { root: '[--alert-color:var(--ui-text-highlighted)]' },
        },
        // opaque, so an alert over other content doesn't show it through
        {
          variant: ['soft', 'subtle'],
          class: {
            root: 'bg-[color-mix(in_oklab,var(--alert-color)_10%,var(--ui-bg))] text-(--alert-color)',
          },
        },
        // in light mode, the 500 shades are too pale to read on the tinted background
        {
          color: 'success',
          variant: ['soft', 'subtle'],
          class: {
            root: 'text-success-700 dark:text-(--alert-color)',
          },
        },
        {
          color: 'warning',
          variant: ['soft', 'subtle'],
          class: {
            root: 'text-warning-700 dark:text-(--alert-color)',
          },
        },
        {
          color: 'error',
          variant: ['soft', 'subtle'],
          class: {
            root: 'text-error-700 dark:text-(--alert-color)',
          },
        },
        {
          color: 'neutral',
          variant: ['soft', 'subtle'],
          class: {
            root: 'bg-accented',
          },
        },
        // a link in the text takes the alert's colour, and stands out by its underline. it stays primary on a neutral alert. the action buttons keep their own colours
        {
          color: [
            'primary',
            'secondary',
            'success',
            'info',
            'warning',
            'error',
          ],
          class: { description: '[&_a]:text-current' },
        },
        { variant: 'outline', class: { root: 'bg-default' } },
        // the close button is a neutral link button, which keeps its muted text on the solid colour
        {
          variant: 'solid',
          class: { close: 'text-inverted hover:text-inverted/75' },
        },
      ],
    },
    badge: {
      variants: {
        color: {
          primary: 'wallet-primary',
          secondary: 'wallet-secondary',
        },
      },
    },
    sidebar: {
      slots: {
        header: 'hidden',
        container: 'bg-default',
        // the status bar covers the top of the screen, and the home indicator the bottom
        inner: 'pt-(--safe-top) pb-(--safe-bottom)',
        body: 'p-0 gap-6',
      },
    },
    selectMenu: {
      defaultVariants: {
        fixed: true,
      },
      slots: {
        base: 'w-full [anchor-name:--field]',
      },
      variants: {
        size: {
          md: {
            base: 'text-base',
            item: 'text-base',
            empty: 'text-base',
            input: 'text-base',
          },
        },
      },
    },
    navigationMenu: {
      slots: {
        link: 'transition-[background-position,color] wallet-secondary hover:wallet-secondary-hover',
      },
    },
    select: {
      defaultVariants: {
        fixed: true,
      },
      slots: {
        base: 'w-full text-base [anchor-name:--field]',
      },
      variants: {
        size: {
          md: {
            item: 'text-base',
            empty: 'text-base',
          },
          xl: {
            base: 'px-6 py-3 text-4xl font-bold gap-6 justify-center',
            leading: 'ps-3',
            trailing: 'pe-3',
            leadingIcon: 'size-6',
            leadingAvatarSize: 'xs',
            trailingIcon: 'size-6',
            label: 'p-2 text-sm gap-2',
            item: 'p-2 text-base gap-2',
            itemLeadingIcon: 'size-6',
            itemLeadingAvatarSize: 'xs',
            itemLeadingChip: 'size-6',
            itemLeadingChipSize: 'lg',
            itemTrailingIcon: 'size-6',
            empty: 'px-6 py-3 text-4xl ',
          },
        },
      },
    },
    drawer: {
      slots: {
        handle: 'mb-4',
        // the phone's navigation bar covers the bottom of the screen
        content: 'pb-(--safe-bottom)',
      },
    },
    modal: {
      variants: {
        fullscreen: {
          // the phone's status bar covers the top of the screen. the body scrolls behind the navigation bar, and ends with room to scroll its last line past it
          true: {
            content: 'pt-(--safe-top)',
            // positioned against the content's border, so its padding doesn't move it
            close: 'top-[calc(1rem+var(--safe-top))]',
            body: 'pb-[calc(1rem+var(--safe-bottom))] sm:pb-[calc(1.5rem+var(--safe-bottom))]',
          },
        },
      },
      compoundVariants: [
        {
          // a centred modal stays between the phone's status bar and navigation bar, and above the keyboard
          scrollable: false,
          fullscreen: false,
          class: {
            content:
              'top-[calc(var(--visible-top)+var(--visible-height)/2+(var(--safe-top)-var(--safe-bottom))/2)] max-h-[calc(var(--visible-height)-2rem-var(--safe-top)-var(--safe-bottom))] sm:max-h-[calc(var(--visible-height)-4rem-var(--safe-top)-var(--safe-bottom))]',
          },
        },
      ],
    },
    // the colour solidToast fills the toast with
    toast: {
      variants: {
        color: {
          primary: { root: '[--toast-color:var(--ui-primary)]' },
          secondary: { root: '[--toast-color:var(--ui-secondary)]' },
          success: { root: '[--toast-color:var(--ui-success)]' },
          info: { root: '[--toast-color:var(--ui-info)]' },
          warning: { root: '[--toast-color:var(--ui-warning)]' },
          error: { root: '[--toast-color:var(--ui-error)]' },
          neutral: { root: '[--toast-color:var(--ui-bg-inverted)]' },
        },
      },
    },
    toaster: {
      slots: {
        // the phone's status bar covers the top of the screen, and its navigation bar the bottom
        viewport: 'mt-(--safe-top) mb-(--safe-bottom)',
      },
    },
    tabs: {
      slots: {
        trigger: 'font-normal ',
        indicator:
          'transition-[background-position,color,translate,width] disabled:opacity-50 aria-disabled:opacity-50',
        leadingIcon: 'size-4!',
      },
      variants: {
        size: {
          md: {
            trigger: 'px-4 py-2 text-base gap-1.5 leading-5',
          },
        },
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'pill',
          class: {
            trigger:
              'data-[state=active]:text-emerald-50! data-[state=active]:hover:text-white',
            indicator: 'wallet-primary hover:wallet-primary-hover',
          },
        },
        {
          color: 'secondary',
          variant: 'pill',
          class: {
            trigger:
              'data-[state=active]:text-wallet-secondary-950! data-[state=active]:hover:text-black',
            indicator: 'wallet-secondary hover:wallet-secondary-hover',
          },
        },
      ],
    },
    inputNumber: {
      slots: {
        root: '[anchor-name:--field]',
      },
      variants: {
        size: {
          // the line height has to fit Public Sans' ascent and descent, or the browser scrolls the text inside the input when it gets focus
          xl: 'px-6 py-2 text-4xl/12 font-bold gap-6',
        },
      },
      compoundVariants: [
        {
          decrement: true,
          size: 'xl',
          class: 'ps-11',
        },
        {
          increment: true,
          size: 'xl',
          class: 'pe-11',
        },
      ],
    },
  },
})
