(() => {
  'use strict'
  const canvas = document.getElementById('city')
  const bridge = window.webkit?.messageHandlers?.ghost
  const state = {
    native: !!bridge, wallpaper: !!window.ghostSurface, paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
    clock: 'dusk', theme: 'dusk', seasonMode: 'auto', season: 'summer', weather: 'clear',
    liveCity: '', weatherStatus: 'off', moodMode: 'auto', mood: 'idle', level: 0, progress: 0,
    rain: false, boost: false, time: 0, cpu: 0, down: 0, up: 0, apps: 0, commits: 0,
    watchGit: false, watchFolder: false, traffic: 0, delivery: -1, build: -1
  }
  let lowPower = false
  let suspended = false
  let signals = {}
  let truckAt = -100
  let buildAt = -100
  let last = performance.now()
  let timer
  let lastSample = -1
  const choices = {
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
    const natural = state.time - buildAt < 5 ? 'celebrate' : signals.idle ? 'sleep'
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
    if (Math.floor(state.time) % 28 === 4 && state.delivery < 0) truckAt = state.time
  }

  function choose(key, value) {
    if (!choices[key].includes(value)) return
    state[key] = value
    if (key === 'weather') {
      state.liveCity = ''
      state.weatherStatus = 'off'
    }
    bridge?.postMessage({ type: 'setting', key, value })
    refresh()
  }
  const actions = {
    theme: value => choose('clock', value),
    season: value => choose('seasonMode', value),
    mood: value => choose('moodMode', value),
    weather: value => choose('weather', value),
    rain() { actions.weather(state.rain ? 'clear' : 'rain') },
    pause() {
      state.paused = !state.paused
      last = performance.now()
      bridge?.postMessage({ type: 'pause', value: state.paused })
      refresh()
    },
    truck() { truckAt = state.time; if (state.paused) actions.pause() },
    build() { buildAt = state.time; if (state.paused) actions.pause() },
    boost() {
      if (bridge) return
      state.boost = !state.boost
      sampleDemo()
      refresh()
    },
    wallpaper() { bridge?.postMessage({ type: 'wallpaper' }) }
  }
  const panel = window.setupPanel(actions)

  function draw() {
    const progress = (start, duration) => state.time - start < duration ? (state.time - start) / duration : -1
    state.delivery = progress(truckAt, 9)
    state.build = progress(buildAt, 5)
    state.traffic = Math.min(1, Math.log1p((state.down + state.up) / 4000) / 7)
    window.paintCity(canvas, state)
  }

  function tick() {
    if (document.hidden || suspended || state.paused) return
    const now = performance.now()
    state.time += Math.min(0.4, (now - last) / 1000)
    last = now
    if (Math.floor(state.time) !== lastSample) {
      lastSample = Math.floor(state.time)
      if (!bridge) sampleDemo()
      resolve()
      if (!bridge) panel(state)
    }
    draw()
    timer = setTimeout(tick, 1000 / (lowPower ? 5 : 12))
  }

  function refresh() {
    clearTimeout(timer)
    resolve()
    panel(state)
    if (suspended) return
    if (state.paused) draw()
    else tick()
  }

  if (bridge) {
    const stillFrame = () => [state.theme, state.season, state.weather, state.mood, state.level, state.commits].join()
    window.ghost = {
      update(data) {
        const changed = state.wallpaper !== data.wallpaper || data.init || suspended !== !!data.suspended ||
          (data.paused !== undefined && state.paused !== data.paused)
        suspended = !!data.suspended
        const before = state.paused && stillFrame()
        signals = data
        if (typeof data.paused === 'boolean') state.paused = data.paused
        for (const [key, options] of Object.entries(choices)) {
          if (options.includes(data[key])) state[key] = data[key]
        }
        if (data.init && data.clock === undefined) {
          if (choices.clock.includes(data.theme)) state.clock = data.theme
          state.weather = data.rain ? 'rain' : 'clear'
        }
        for (const key of ['wallpaper', 'watchGit', 'watchFolder', 'commits', 'cpu', 'down', 'up', 'apps', 'level', 'progress', 'liveCity', 'weatherStatus']) {
          if (data[key] !== undefined) state[key] = data[key]
        }
        lowPower = data.lowPower
        if (data.delivery && state.delivery < 0) truckAt = state.time
        if (data.construction) buildAt = state.time
        resolve()
        if (changed || (state.paused && before !== stillFrame())) refresh()
        else if (!state.wallpaper) panel(state)
      },
      pause: actions.pause,
      rain: actions.rain
    }
  } else {
    sampleDemo()
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); refresh() })
  refresh()
  bridge?.postMessage({ type: 'ready' })
})()
