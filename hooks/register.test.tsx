import type { ThemeSetArgs } from 'claude-code'
import { expect, test } from 'claude-code/testing'

const GLASS = { blur: 1, tint: '#0b0e22', opacity: 0.28 }

const BACKDROP = {
  plugin: 'skyline',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'skyline', plugin: 'skyline', glass: GLASS },
} as const

test('session start sends the whole look in one call', async ($, on) => {
  // Each hook here stands for the engine beneath the mod.
  const sent: ThemeSetArgs[] = []
  on('theme.set', (_, e) => {
    sent.push(e)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(sent.length).toBe(1)
  expect(sent[0]?.backdrop).toEqual({ scene: 'skyline', glass: GLASS })
  expect(Object.keys(sent[0]?.colors?.inputs ?? {})).toEqual(['dark'])
  expect(Object.keys(sent[0]?.style ?? {})).toEqual(['UserMessage', 'AssistantMessage', 'ToolUse'])
})

test('a build that refuses the style still gets the scene and colors', async ($, on) => {
  const sent: ThemeSetArgs[] = []
  on('theme.set', (_, e) => {
    sent.push(e)

    if (e.style !== undefined) {
      throw new Error('style is not taken by this build')
    }

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(sent.length).toBe(2)
  expect(sent[1]?.style).toBeUndefined()
  expect(sent[1]?.backdrop).toEqual({ scene: 'skyline', glass: GLASS })
})

test('the backdrop draws the skyline where a look draws', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    const svg = await ui.find({ type: 'Svg' })

    expect(svg === undefined).toBe(false)
    await ui.unmount()
  }
})

test("another mod's backdrop is left to it", async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>theirs</Text>
  })

  const ui = await $.ui.mount({
    ...BACKDROP,
    surface: 'desktop',
    props: { ...BACKDROP.props, scene: 'harbour', plugin: 'other' },
  })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /theirs/ }))?.text).toBe('theirs')
  await ui.unmount()
})
