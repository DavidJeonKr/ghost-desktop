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
    paintCity(canvas, state) { world.frame = { ...state } },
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
