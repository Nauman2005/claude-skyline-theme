import type { Register, ThemeMessageRule, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// Skyline: a city at dusk behind the conversation. Night-sky navy and dusk
// indigo for the surfaces, sunset amber for the accent. The scene is dark, so
// the look is dark only.
const { theme, problems } = makeColors({
  label: 'Skyline',
  only: 'dark',
  roles: { accent: '#ffb25c', danger: '#ff6b6b', success: '#4fd1a1', warning: '#f2c94c', pro: '#a89af0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0c1c',
        'surface-1': '#0f1228',
        'surface-2': '#131731',
        'surface-3': '#161a38',
        'text-primary': '#f1f2ff',
        'text-secondary': '#c3c7e6',
        'text-muted': '#9da2c6',
      },
    },
  },
})

const SCENE_NAME = 'skyline'

// The scene and the colors: what every build that draws a look can take.
const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: {
    scene: SCENE_NAME,
    // The app's panels cover the whole window, and the city is dark and fine
    // grained: a heavy frost leaves only a navy smear. So the panels are a thin
    // night-sky veil with next to no blur, and the skyline reads through them.
    glass: { blur: 1, tint: '#0b0e22', opacity: 0.28 },
  },
}

// A reply sits on the bare backdrop, where a lit window can be behind any
// word, so each one gets a nearly solid card of night glass.
const nightGlass: ThemeMessageRule = {
  color: 'text-primary',
  backgroundColor: '#0c0f26e0',
  borderColor: '#ffffff17',
  borderWidth: 1,
  radius: 16,
  paddingX: 16,
  paddingY: 12,
  shadow: { y: 8, blur: 24, color: '#00000055' },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    // The person's bubble: sunset warming into dusk.
    UserMessage: {
      color: '#fff6e8',
      backgroundColor: '#33293d',
      fill: {
        gradient: {
          angle: 135,
          stops: [
            { at: 0, color: '#5a4136' },
            { at: 0.7, color: '#232650' },
            { at: 1, color: '#232650' },
          ],
        },
      },
      borderColor: '#ffffff21',
      borderWidth: 1,
      radius: 18,
      shadow: { y: 8, blur: 24, color: '#00000055' },
    },
    AssistantMessage: nightGlass,
    ToolUse: {
      color: 'text-secondary',
      backgroundColor: '#0c0f26d9',
      borderColor: '#ffffff14',
      borderWidth: 1,
      radius: 10,
      paddingX: 10,
      paddingY: 4,
    },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // The one kind of palette problem that would stop Desktop painting the look.
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set

    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      // A build that doesn't take `style` refuses the whole set: keep the scene and colors.
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }

    if (!set.isDrawn) {
      // The terminal and editors draw no look; say why once, out of the way.
      $.ui.log(`Skyline: ${set.reason}`)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    // Every mod's hook hears every backdrop: draw only this one.
    if (e.props.scene !== SCENE_NAME) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={SCENE}
        alt="A city skyline at dusk: lit windows under a deep blue sky, with the last of the sunset on the horizon"
        isInteractive
      />
    )
  })
}
