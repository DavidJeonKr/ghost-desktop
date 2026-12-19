import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const engine = readFileSync(new URL('../City/engine.js', import.meta.url), 'utf8')

function city({ native = false, reduced = false } = {}) {
  let time = 0
  let tick
  let visibility
  const messages = []
  const document = {
    hidden: false,
    getElementById: id => assert.equal(id, 'city'),
    addEventListener: (name, callback) => { if (name === 'visibilitychange') visibility = callback }
  }
  const world = {
    messages,
    setupPanel(actions) {
      world.controls = actions
      return state => { world.panel = { ...state } }
    },
    paints: 0,
    paintCity(canvas, state) { world.paints++; world.frame = { ...state } },
    get ticking() { return !!tick },
    advance(frames) {
      for (let i = 0; i < frames; i++) {
        time += 100
        const next = tick
        tick = undefined
        next?.()
      }
    },
    hide(hidden) { document.hidden = hidden; visibility() }
  }
  if (native) world.webkit = { messageHandlers: { ghost: { postMessage: data => messages.push(data) } } }
  runInNewContext(engine, {
    window: world, document, matchMedia: () => ({ matches: reduced }),
    performance: { now: () => time },
    setTimeout: callback => { assert.equal(tick, undefined); tick = callback; return 1 },
    clearTimeout: () => { tick = undefined }
  })
  return world
}

test('browser demo toggles simulated load, sky, rain and temporary effects only', () => {
  const c = city()
  assert.equal(c.panel.native, false)
  const normal = c.frame.traffic
  c.controls.boost()
  c.controls.theme('night')
  c.controls.theme('invalid')
  c.controls.rain()
  c.controls.truck()
  c.controls.build()
  c.advance(10)
  assert.ok(c.frame.traffic > normal && c.frame.cpu > 0.9)
  assert.equal(c.frame.theme, 'night')
  assert.equal(c.frame.rain, true)
  assert.ok(c.frame.delivery > 0 && c.frame.build > 0)
  c.advance(100)
  assert.equal(c.frame.delivery, -1)
  assert.equal(c.frame.build, -1)
  assert.equal(c.frame.commits, 0)
  assert.equal(c.messages.length, 0)
})

test('native frames use only live samples; wallpaper and preview switch back without faking data', () => {
  const c = city({ native: true })
  const sample = { init: true, theme: 'day', rain: false, wallpaper: false, watchGit: true, watchFolder: true,
    commits: 2, apps: 5, cpu: 0.12, down: 1234, up: 400, delivery: true, construction: true }
  assert.equal(c.messages[0].type, 'ready')
  c.ghost.update(sample)
  c.controls.boost()
  c.advance(11)
  for (const key of ['cpu', 'down', 'up', 'apps', 'commits', 'theme']) assert.equal(c.frame[key], sample[key])
  assert.ok(c.frame.delivery > 0 && c.frame.build > 0)
  c.controls.wallpaper()
  assert.equal(c.messages.at(-1).type, 'wallpaper')
  c.ghost.update({ ...sample, wallpaper: true })
  assert.equal(c.panel.wallpaper, true)
  c.ghost.update(sample)
  assert.equal(c.panel.wallpaper, false)
})

test('reduce motion starts paused and hidden pages stop drawing without a time jump', () => {
  const c = city({ reduced: true })
  c.advance(100)
  assert.equal(c.frame.time, 0)
  c.controls.pause()
  c.advance(2)
  const before = c.frame.time
  assert.ok(before > 0)
  c.hide(true)
  c.advance(200)
  c.hide(false)
  assert.equal(c.frame.time, before)
})

test('automatic sky, season, activity and weather respond without overriding explicit choices', () => {
  const c = city({ native: true })
  const data = { wallpaper: false, clock: 'auto', sky: 'night', seasonMode: 'auto', season: 'winter',
    moodMode: 'auto', weather: 'clear', level: 2, progress: 40, liveCity: 'London', weatherStatus: 'live' }
  c.ghost.update({ ...data, init: true, coding: true })
  assert.equal(c.frame.mood, 'code')
  assert.equal(c.panel.theme, 'night')
  assert.equal(c.panel.season, 'winter')
  assert.equal(c.panel.level, 2)
  for (const [input, expected] of [[{ audio: true }, 'music'], [{ weather: 'snow' }, 'umbrella'],
    [{ idle: true, weather: 'rain' }, 'sleep'], [{ construction: true }, 'celebrate']]) {
    c.ghost.update({ ...data, ...input })
    assert.equal(c.panel.mood, expected)
  }
  c.controls.season('spring')
  c.controls.theme('day')
  c.controls.weather('storm')
  c.controls.mood('walk')
  c.controls.mood('bad')
  assert.equal(c.panel.mood, 'walk')
  assert.equal(c.panel.season, 'spring')
  assert.equal(c.panel.theme, 'day')
  assert.equal(c.panel.rain, true)
  assert.equal(c.panel.liveCity, '')
  assert.equal(c.messages.at(-1).key, 'moodMode')
})

test('occluded screens stop and resume independently of manual pause', () => {
  const c = city({ native: true })
  c.ghost.update({ wallpaper: true, paused: false, suspended: true })
  const start = c.frame.time
  c.advance(90)
  assert.equal(c.frame.time, start)
  c.ghost.update({ wallpaper: true, paused: true, suspended: false, clock: 'day' })
  c.advance(20)
  assert.equal(c.frame.time, start)
  assert.equal(c.frame.theme, 'day')
  c.ghost.update({ wallpaper: true, paused: false, suspended: false })
  c.advance(2)
  assert.ok(c.frame.time > start)
})

test('paused wallpaper redraws town upgrades without advancing the animation', () => {
  const c = city({ native: true, reduced: true })
  c.ghost.update({ wallpaper: true, init: true, paused: true, level: 0, commits: 0 })
  c.ghost.update({ wallpaper: true, paused: true, level: 1, commits: 0 })
  assert.equal(c.frame.level, 1)
  c.ghost.update({ wallpaper: true, paused: true, level: 1, commits: 1 })
  assert.equal(c.frame.commits, 1)
  c.advance(20)
  assert.equal(c.frame.time, 0)
})

test('event mode idles without timers or activity repaints, then settles after a single burst', () => {
  const c = city({ native: true })
  const frame = { wallpaper: true, motion: 'events', level: 2, commits: 3 }
  c.ghost.update({ ...frame, init: true })
  const paints = c.paints
  c.advance(120)
  c.ghost.update({ ...frame, audio: true, down: 15000, cpu: 0.95, apps: 48 })
  assert.equal(c.paints, paints)
  assert.equal(c.ticking, false)
  c.ghost.update({ ...frame, construction: true, level: 3 })
  c.advance(5)
  assert.equal(c.frame.level, 3)
  assert.equal(c.frame.mood, 'celebrate')
  assert.ok(c.frame.build > 0)
  c.advance(55)
  assert.equal(c.frame.build, -1)
  assert.notEqual(c.frame.mood, 'celebrate')
  assert.equal(c.ticking, false)
  c.ghost.update({ ...frame, level: 3, delivery: true })
  c.advance(2)
  assert.ok(c.frame.delivery > 0)
  c.advance(95)
  assert.equal(c.frame.delivery, -1)
  assert.equal(c.ticking, false)
})

test('returning from occlusion shows the latest town and coalesced event once', () => {
  const c = city({ native: true })
  const input = { wallpaper: true, motion: 'events', weather: 'clear' }
  c.ghost.update({ ...input, init: true, suspended: true })
  const paints = c.paints
  c.advance(500)
  assert.equal(c.paints, paints)
  c.ghost.update({ ...input, level: 4, commits: 6, construction: true })
  assert.equal(c.frame.commits, 6)
  assert.equal(c.frame.level, 4)
  assert.equal(c.frame.build, 0)
  c.advance(8)
  c.hide(true)
  const time = c.frame.time
  c.advance(300)
  c.hide(false)
  assert.equal(c.frame.time, time)
  c.advance(60)
  c.ghost.update({ ...input, level: 4, commits: 6, init: true })
  assert.equal(c.ticking, false)
  assert.equal(c.frame.build, -1)
})

test('static cancels effects, keeps persistent changes and never replays skipped events', () => {
  const c = city({ native: true })
  c.ghost.update({ wallpaper: true, motion: 'live', construction: true, delivery: true })
  c.advance(4)
  c.ghost.update({ wallpaper: true, motion: 'static' })
  const time = c.frame.time
  c.ghost.update({ wallpaper: true, motion: 'static', construction: true, delivery: true, level: 3, commits: 9 })
  c.advance(60)
  assert.equal(c.frame.level, 3)
  assert.equal(c.frame.commits, 9)
  assert.equal(c.frame.time, time)
  assert.equal(c.frame.build, -1)
  assert.equal(c.frame.delivery, -1)
  assert.equal(c.ticking, false)
  c.controls.motion('events')
  c.controls.motion('bad')
  assert.equal(c.messages.at(-1).key, 'motion')
  assert.equal(c.messages.at(-1).value, 'events')
  assert.equal(c.ticking, false)
  c.controls.motion('live')
  c.advance(5)
  assert.ok(c.frame.time > time)
})

test('a new delivery plays after a hidden mode change cancels the previous truck', () => {
  const c = city({ native: true })
  const update = data => c.ghost.update({ wallpaper: true, ...data })
  update({ motion: 'live', delivery: true })
  c.advance(25)
  assert.ok(c.frame.delivery > 0)
  update({ motion: 'static', suspended: true })
  update({ motion: 'events', suspended: true })
  update({ motion: 'events', delivery: true })
  assert.equal(c.frame.delivery, 0)
  c.advance(10)
  assert.ok(c.frame.delivery > 0)
})

test('demo events respect reduced motion, resume explicitly, and do not spawn demo traffic', () => {
  const c = city({ reduced: true })
  c.controls.motion('events')
  assert.equal(c.panel.paused, true)
  c.controls.pause()
  assert.equal(c.ticking, false)
  c.controls.build()
  c.advance(3)
  assert.equal(c.frame.mood, 'celebrate')
  c.controls.pause()
  c.advance(60)
  assert.equal(c.ticking, false)
  c.controls.pause()
  c.advance(55)
  assert.equal(c.frame.delivery, -1)
  assert.equal(c.ticking, false)
  c.controls.motion('static')
  c.controls.truck()
  c.controls.build()
  assert.equal(c.ticking, false)
})
