(() => {
  'use strict'
  const canvas = document.getElementById('city')
  const bridge = window.webkit?.messageHandlers?.ghost
  const state = {
    native: !!bridge, wallpaper: !!window.ghostSurface, paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
    motion: 'live', clock: 'dusk', theme: 'dusk', seasonMode: 'auto', season: 'summer', weather: 'clear',
    liveCity: '', weatherStatus: 'off', moodMode: 'auto', mood: 'idle', level: 0, progress: 0,
    rain: false, boost: false, time: 0, cpu: 0, down: 0, up: 0, apps: 0, commits: 0,
    watchGit: false, watchFolder: false, traffic: 0, delivery: -1, build: -1
  }
  let lowPower = false
  let suspended = false
  let signals = {}
  let truckAt = -Infinity
  let buildAt = -Infinity
  const truckDuration = 9
  const buildDuration = 5
  let last = performance.now()
  let timer
  let lastSample = -1
  const choices = {
    motion: ['live', 'events', 'static'],
    clock: ['auto', 'day', 'dusk', 'night'],
    seasonMode: ['auto', 'spring', 'summer', 'autumn', 'winter'],
    weather: ['clear', 'cloudy', 'rain', 'snow', 'storm'],
    moodMode: ['auto', 'idle', 'walk', 'code', 'music', 'sleep', 'umbrella', 'celebrate']
  }

  function resolve() {
    const now = new Date()
    const hour = now.getHours()
    const sky = (hour >= 7 && hour < 17) ? 'day' : [6, 17, 18].includes(hour) ? 'dusk' : 'night'
    state.theme = state.clock === 'auto' ? signals.sky ?? sky : state.clock
    const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((now.getMonth() + 1) % 12 / 3)]
    state.season = state.seasonMode === 'auto' ? signals.season ?? season : state.seasonMode
    state.rain = ['rain', 'storm'].includes(state.weather)
    const natural = state.time - buildAt < buildDuration ? 'celebrate' : signals.idle ? 'sleep'
      : state.rain || state.weather === 'snow' ? 'umbrella' : signals.audio ? 'music'
        : signals.coding || state.boost ? 'code' : state.time % 36 >= 25 ? 'walk' : 'idle'
    state.mood = state.moodMode === 'auto' ? natural : state.moodMode
  }

  function sampleDemo() {
    const wave = 0.5 + 0.5 * Math.sin(state.time / 4)
    state.cpu = state.boost ? 0.94 : 0.1 + wave * 0.47
    state.down = state.boost ? 12000000 : 18000 + wave * 280000
    state.up = Math.round(state.down / 9)
    state.apps = state.boost ? 28 : 8
    if (state.motion === 'live' && Math.floor(state.time) % 28 === 4 && state.delivery < 0) truckAt = state.time
  }

  function setMotion(value) {
    if (state.motion === value) return
    state.motion = value
    truckAt = buildAt = -Infinity
  }

  function choose(key, value) {
    if (!choices[key].includes(value)) return
    if (key === 'motion') setMotion(value)
    else state[key] = value
    if (key === 'weather') {
      state.liveCity = ''
      state.weatherStatus = 'off'
    }
    bridge?.postMessage({ type: 'setting', key, value })
    refresh()
  }
  const actions = {
    motion: value => choose('motion', value),
    theme: value => choose('clock', value),
    season: value => choose('seasonMode', value),
    mood: value => choose('moodMode', value),
    weather: value => choose('weather', value),
    rain() { actions.weather(state.rain ? 'clear' : 'rain') },
    pause() {
      if (state.motion === 'static') return
      state.paused = !state.paused
      bridge?.postMessage({ type: 'pause', value: state.paused })
      refresh()
    },
    truck() { previewEffect('truck') },
    build() { previewEffect('build') },
    boost() {
      if (bridge) return
      state.boost = !state.boost
      sampleDemo()
      refresh()
    },
    wallpaper() { bridge?.postMessage({ type: 'wallpaper' }) }
  }
  const panel = window.setupPanel(actions)

  function previewEffect(effect) {
    if (state.paused || state.motion === 'static') return
    if (effect === 'truck') truckAt = state.time
    else buildAt = state.time
    refresh()
  }

  function animating() {
    return !state.paused && (state.motion === 'live' || (state.motion === 'events' &&
      (state.time - truckAt < truckDuration || state.time - buildAt < buildDuration)))
  }

  function draw() {
    const progress = (start, duration) => state.time - start < duration ? (state.time - start) / duration : -1
    state.delivery = progress(truckAt, truckDuration)
    state.build = progress(buildAt, buildDuration)
    state.traffic = Math.min(1, Math.log1p((state.down + state.up) / 4000) / 7)
    window.paintCity(canvas, state)
  }

  function tick() {
    if (document.hidden || suspended) return
    const now = performance.now()
    state.time += Math.min(0.4, (now - last) / 1000)
    last = now
    if (Math.floor(state.time) !== lastSample || !animating()) {
      lastSample = Math.floor(state.time)
      if (!bridge) sampleDemo()
      resolve()
      if (!state.wallpaper) panel(state)
    }
    draw()
    if (animating()) timer = setTimeout(tick, 1000 / (lowPower ? 5 : 12))
  }

  function refresh() {
    clearTimeout(timer)
    last = performance.now()
    resolve()
    panel(state)
    if (suspended || document.hidden) return
    if (!animating()) draw()
    else tick()
  }

  if (bridge) {
    const stillFrame = () => [state.theme, state.season, state.weather, state.moodMode, state.level, state.commits].join()
    window.ghost = {
      update(data) {
        const changed = state.wallpaper !== data.wallpaper || data.init || suspended !== !!data.suspended ||
          (data.paused !== undefined && state.paused !== data.paused)
        suspended = !!data.suspended
        const before = stillFrame()
        const previousMode = state.motion
        const previousMood = state.mood
        signals = data
        if (typeof data.paused === 'boolean') state.paused = data.paused
        for (const [key, options] of Object.entries(choices)) {
          if (!options.includes(data[key])) continue
          if (key === 'motion') setMotion(data[key])
          else state[key] = data[key]
        }
        if (data.init && data.clock === undefined) {
          if (choices.clock.includes(data.theme)) state.clock = data.theme
          state.weather = data.rain ? 'rain' : 'clear'
        }
        for (const key of ['wallpaper', 'watchGit', 'watchFolder', 'commits', 'cpu', 'down', 'up', 'apps', 'level', 'progress', 'liveCity', 'weatherStatus']) {
          if (data[key] !== undefined) state[key] = data[key]
        }
        lowPower = data.lowPower
        const effect = state.motion !== 'static' && (data.construction || data.delivery)
        if (effect && data.delivery && state.time - truckAt >= truckDuration) truckAt = state.time
        if (effect && data.construction) buildAt = state.time
        resolve()
        if (changed || effect || previousMode !== state.motion || before !== stillFrame() ||
            (state.motion === 'live' && state.paused && previousMood !== state.mood)) refresh()
        else {
          if (!animating()) state.mood = previousMood
          if (!state.wallpaper) panel(state)
        }
      },
      pause: actions.pause,
      rain: actions.rain
    }
  } else {
    sampleDemo()
  }
  document.addEventListener('visibilitychange', refresh)
  refresh()
  bridge?.postMessage({ type: 'ready' })
})()
