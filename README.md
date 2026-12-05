# Skyline

A night-skyline look for the Claude desktop app: a drawn city at dusk behind the conversation, thin dark glass panels over it, and a sunset-amber accent. Windows switch on and off slowly, a beacon pulses on the tallest tower, and a few stars twinkle.

The look is dark only, and it draws in the desktop and mobile apps. The terminal and editors draw no look, so there it does nothing.

## Install

At the prompt of a terminal session:

```
/plugin install skyline --marketplace Nauman2005/claude-skyline-theme
```

Answer `y` to add the marketplace, then pick a scope. The user scope turns the look on in every session started after that.

From a shell:

```
claude plugin install skyline --marketplace Nauman2005/claude-skyline-theme
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Nauman2005/claude-skyline-theme`, then Add plugin.

## What is in it

- `hooks/register.tsx` sets the look once when a session starts: the colors, the backdrop and its glass, and the style of messages and tool rows. It also draws the backdrop when the app asks for it.
- `hooks/scene.js` is the skyline, one pure-vector SVG. `tools/make-scene.js` generates it: `node tools/make-scene.js preview.svg hooks/scene.js`.
- `hooks/make-colors.js` builds the palette from a few anchor colors.

## Changing it

The panels over the city are set by `glass` in `hooks/register.tsx`: `blur` from 0 to 64 and `opacity` from 0 to 1. The city is dark and fine grained, so a heavy frost hides it; raise either a little at a time.

The accent and the surface colors are the `roles` and `anchors` passed to `makeColors` in the same file.
