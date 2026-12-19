(() => {
  const en = {
    live: 'Live', demo: 'Demo', wallpaper: 'Use as wallpaper',
    controls: 'City controls and activity', sky: 'Time of day', effects: 'Test effects',
    day: 'Day', dusk: 'Dusk', night: 'Night', rain: 'Rain', pause: 'Pause', resume: 'Resume',
    paused: 'Paused · Press ▶ to play',
    truck: 'Test delivery truck', build: 'Test construction', boost: 'Simulate high activity',
    network: 'Network', apps: 'Apps', commits: 'Commits',
    guide: 'How it works', close: 'Close', heading: 'How the city works',
    settings: 'Settings', auto: 'Auto', season: 'Season', weather: 'Weather', mood: 'Ghost',
    motion: 'Motion', motionLive: 'Live', motionEvents: 'Event-driven', motionStatic: 'Static',
    motionHelp: {
      live: 'The city moves continuously.',
      events: 'Commits, town upgrades and deliveries trigger short animations. If the city is hidden, they play when you return.',
      static: 'No animations. You can still change the scene by hand.'
    },
    activeTime: 'Active time on your Mac still grows the town.',
    spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter',
    clear: 'Clear', cloudy: 'Cloudy', snow: 'Snow', storm: 'Storm',
    idle: 'Idle', walk: 'Walk', code: 'Laptop', music: 'Headphones', sleep: 'Sleep', umbrella: 'Umbrella', celebrate: 'Celebrate',
    town: 'Town growth', level: 'Level', max: 'Max', loading: 'Updating', error: 'Update failed', off: 'Off',
    weatherHelp: 'For live weather, choose a city in the Ghost menu on Mac. Choosing weather here or pressing the rain button turns off live weather.',
    growthHelp: 'Active minutes on your Mac and new commits grow the town to level 5. The tower reaches its full height at 99 commits.',
    behaviorHelp: 'On Auto, the ghost responds to idle time, supported editors in the foreground and audio output. Headphones can mean any sound, not just music.',
    macHelp: 'In the Ghost menu on Mac, you can launch at login, choose displays, set a different sky on each and pick a city for live weather. The rain button switches back to manual weather.',
    simulated: 'Demo mode uses simulated activity. The lightning bolt turns up the load.',
    actual: 'Activity data comes from your Mac.',
    mapping: 'CPU use feeds the factory smoke. Network traffic (downloads + uploads) puts cars on the road. Open more apps to light up more windows.',
    demoWatch: 'In the Mac app, new Git commits grow the tower and new files in a watched folder send a delivery truck.',
    git: 'Git repository connected. New commits grow the tower.',
    noGit: 'Choose “Watch Git Repository…” in the menu bar to grow the tower with each new commit.',
    folder: 'Folder connected. New files send a delivery truck.',
    noFolder: 'Choose “Watch Folder…” in the menu bar and select Downloads to send a truck when a file arrives.',
    tests: 'While playing, use the truck and crane to test animations without adding commits. If paused, press ▶ first.',
    back: 'To return from wallpaper mode, choose “Show Preview” in the menu bar.'
  };
  const ko = {
    live: '실시간', demo: '데모', wallpaper: '배경화면으로 설정',
    controls: '도시 설정 및 활동', sky: '시간대', effects: '효과 미리보기',
    day: '낮', dusk: '노을', night: '밤', rain: '비', pause: '일시 정지', resume: '재생',
    paused: '일시 정지 중 · ▶로 재생',
    truck: '배달 트럭 미리보기', build: '건설 미리보기', boost: '높은 부하 시뮬레이션',
    network: '네트워크', apps: '앱', commits: '커밋',
    guide: '사용 방법', close: '닫기', heading: '도시가 움직이는 원리',
    settings: '설정', auto: '자동', season: '계절', weather: '날씨', mood: '유령 행동',
    motion: '움직임', motionLive: '항상 움직임', motionEvents: '이벤트만', motionStatic: '정적',
    motionHelp: {
      live: '도시가 계속 움직여요.',
      events: '커밋하거나 마을이 자라거나 파일이 도착할 때만 잠깐 움직여요. 화면이 가려져 있었다면 다시 보일 때 변화를 보여 줘요.',
      static: '애니메이션 없이 도시를 보여 줘요. 장면은 직접 바꿀 수 있어요.'
    },
    activeTime: 'Mac을 사용한 시간만큼 마을은 계속 자라요.',
    spring: '봄', summer: '여름', autumn: '가을', winter: '겨울',
    clear: '맑음', cloudy: '흐림', snow: '눈', storm: '폭풍',
    idle: '쉬기', walk: '산책', code: '노트북', music: '헤드폰', sleep: '잠자기', umbrella: '우산', celebrate: '축하',
    town: '마을 성장', level: '레벨', max: '최고', loading: '업데이트 중', error: '업데이트 실패', off: '꺼짐',
    weatherHelp: 'Mac 메뉴 막대의 Ghost 메뉴에서 도시를 선택하면 실시간 날씨가 켜져요. 여기서 날씨를 고르거나 비 버튼을 누르면 실시간 날씨가 꺼져요.',
    growthHelp: 'Mac을 사용한 시간(분)과 새 커밋이 쌓이면 마을이 레벨 5까지 자라요. 타워는 커밋 99개에서 가장 높아져요.',
    behaviorHelp: '자동 모드에서는 Mac을 쓰지 않은 시간, 맨 앞에 열린 지원 편집기, 오디오 출력에 따라 유령이 행동해요. 음악이 아닌 소리에도 헤드폰을 써요.',
    macHelp: 'Mac 메뉴 막대의 Ghost 메뉴에서 로그인 시 실행을 켜고, 디스플레이를 골라 화면마다 하늘을 다르게 설정할 수 있어요. 도시를 고르면 실시간 날씨가 켜지고 비 버튼을 누르면 수동으로 바뀌어요.',
    simulated: '데모에서는 가상 데이터를 사용해요. 번개 버튼을 누르면 활동량이 늘어나요.',
    actual: 'Mac의 실제 활동을 실시간으로 보여 줘요.',
    mapping: 'CPU 사용량에 따라 공장 연기가 늘어나요. 네트워크 전송량(다운로드 + 업로드)이 많으면 차가 많아지고, 실행 중인 앱이 많으면 더 많은 창문에 불이 켜져요.',
    demoWatch: 'Mac 앱에서는 Git 커밋이 쌓일 때마다 타워가 높아지고, 선택한 폴더에 새 파일이 생기면 배달 트럭이 출발해요.',
    git: 'Git 저장소가 연결되어 있어요. 새 커밋이 쌓일 때마다 타워가 높아져요.',
    noGit: '메뉴 막대에서 ‘Git 저장소 선택…’을 누르면 새 커밋이 쌓일 때마다 타워가 높아져요.',
    folder: '폴더가 연결되어 있어요. 새 파일이 생기면 배달 트럭이 출발해요.',
    noFolder: '메뉴 막대의 ‘폴더 선택…’에서 다운로드 폴더를 고르면 새 파일이 생길 때 배달 트럭이 출발해요.',
    tests: '재생 중에 트럭과 크레인 버튼으로 애니메이션을 미리 볼 수 있어요. 커밋 수는 바뀌지 않아요. 일시 정지 중이라면 먼저 ▶를 누르세요.',
    back: '배경화면에서 돌아오려면 메뉴 막대에서 ‘미리보기 열기’를 누르세요.'
  };

  function rate(bytes) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let unit = 0;
    while (bytes >= 999.5 && unit < units.length - 1) {
      bytes /= 1000;
      unit++;
    }
    return `${bytes.toFixed(unit && bytes < 100 ? 1 : 0)} ${units[unit]}/s`;
  }

  window.setupPanel = (actions) => {
    const byId = id => document.getElementById(id);
    const main = document.querySelector('main');
    const dialogs = main.querySelectorAll('dialog');
    const hint = byId('hint');
    const notice = byId('paused-notice');
    const tips = main.querySelectorAll('[data-tip]');
    const themes = main.querySelectorAll('[data-theme]');
    const actionButtons = main.querySelectorAll('[data-action]');
    const pause = main.querySelector('[data-action="pause"]');
    const motion = byId('motion');
    const motionHelp = byId('motion-help');
    let lastMotion;
    motion.addEventListener('change', () => actions.motion(motion.value));
    const boost = main.querySelector('[data-action="boost"]');
    let copy = navigator.language.toLowerCase().startsWith('ko') ? ko : en;
    let current;
    let visibleTip;

    function field(id, action, values) {
      const select = byId(id);
      for (const value of values) {
        const option = new Option('', value);
        option.dataset.text = value;
        select.add(option);
      }
      select.addEventListener('change', () => actions[action](select.value));
      let lastValue;
      return (value, resolved) => {
        const first = select.options[0];
        const label = value === first.value ? `${copy[value]} · ${copy[resolved]}` : copy[first.value];
        if (first.text !== label) first.text = label;
        if (value !== lastValue) {
          select.value = value;
          lastValue = value;
        }
      };
    }

    const clock = field('clock', 'theme', ['auto', 'day', 'dusk', 'night']);
    const season = field('season', 'season', ['auto', 'spring', 'summer', 'autumn', 'winter']);
    const mood = field('mood', 'mood', ['auto', 'idle', 'walk', 'code', 'music', 'sleep', 'umbrella', 'celebrate']);
    const weather = field('weather', 'weather', ['live', 'clear', 'cloudy', 'rain', 'snow', 'storm']);
    const liveWeather = byId('weather').options[0];
    liveWeather.disabled = true;

    function renderSettings(state) {
      if (lastMotion !== state.motion) {
        motion.value = state.motion;
        lastMotion = state.motion;
      }
      const paused = state.motion !== 'static' && state.paused;
      const help = [copy.motionHelp[state.motion], copy.activeTime, paused && copy.paused].filter(Boolean).join(' ');
      if (motionHelp.textContent !== help) motionHelp.textContent = help;
      clock(state.clock, state.theme);
      season(state.seasonMode, state.season);
      mood(state.moodMode, state.mood);
      const connected = Boolean(state.liveCity);
      if (liveWeather.hidden === connected) liveWeather.hidden = !connected;
      weather(connected ? 'live' : state.weather, state.weather);
      const status = connected ? `${state.liveCity} · ${copy[state.weatherStatus]} · Open-Meteo (CC BY 4.0)` : '';
      if (byId('weather-status').textContent !== status) byId('weather-status').textContent = status;
      const max = state.level === 5;
      byId('level').textContent = `${copy.level} ${state.level} · ${max ? copy.max : `${Math.floor(state.progress)}%`}`;
      byId('growth').value = max ? 100 : state.progress;
    }

    function hideTip() {
      hint.hidden = true;
      visibleTip = null;
    }

    function showTip(button) {
      visibleTip = button;
      hint.textContent = button.getAttribute('aria-label');
      hint.hidden = false;
      const rect = button.getBoundingClientRect();
      const x = rect.left + (rect.width - hint.offsetWidth) / 2;
      hint.style.left = `${Math.max(6, Math.min(x, innerWidth - hint.offsetWidth - 6))}px`;
      const top = notice.textContent ? notice.getBoundingClientRect().top : rect.top;
      hint.style.top = `${button.closest('header') ? rect.bottom + 10 : top - hint.offsetHeight - 10}px`;
    }

    function render(state) {
      current = state;
      main.hidden = state.wallpaper;
      if (state.wallpaper) {
        for (const dialog of dialogs) if (dialog.open) dialog.close();
        hideTip();
        return;
      }
      byId('status').textContent = state.native ? copy.live : copy.demo;
      byId('status').classList.toggle('live', state.native);
      byId('wallpaper').hidden = !state.native;
      boost.hidden = state.native;
      const isStatic = state.motion === 'static';
      const focused = document.activeElement;
      for (const button of themes) button.setAttribute('aria-pressed', button.dataset.theme === state.theme);
      for (const button of actionButtons) {
        const key = button.dataset.action;
        if (key === 'pause') button.disabled = isStatic;
        if (key === 'truck' || key === 'build') button.disabled = isStatic || state.paused;
        if (key === 'rain' || key === 'boost') button.setAttribute('aria-pressed', state[key]);
      }
      if (visibleTip?.disabled) hideTip();
      pause.classList.toggle('paused', state.paused);
      pause.setAttribute('aria-label', state.paused ? copy.resume : copy.pause);
      const message = !isStatic && state.paused ? copy.paused : '';
      if (notice.textContent !== message) {
        notice.textContent = message;
        if (visibleTip) showTip(visibleTip);
      }
      if (focused?.disabled && focused.matches('[data-action="truck"], [data-action="build"], [data-action="pause"]')) {
        (isStatic ? byId('settings') : pause).focus({ preventScroll: true });
      }
      byId('cpu').textContent = `${Math.round(state.cpu * 100)}%`;
      byId('network').textContent = rate(state.down + state.up);
      byId('apps').textContent = state.apps;
      byId('commits').textContent = state.commits;
      byId('source').textContent = state.native ? copy.actual : copy.simulated;
      byId('watch').textContent = state.native
        ? `${state.watchGit ? copy.git : copy.noGit} ${state.watchFolder ? copy.folder : copy.noFolder}`
        : copy.demoWatch;
      byId('tests').textContent = isStatic ? copy.motionHelp.static : copy.tests;
      byId('back').textContent = state.native ? copy.back : '';
      renderSettings(state);
    }

    function translate() {
      document.documentElement.lang = copy === ko ? 'ko' : 'en';
      const language = byId('language');
      language.lang = copy === ko ? 'en' : 'ko';
      language.textContent = copy === ko ? 'EN' : '한국어';
      language.setAttribute('aria-label', copy === ko ? 'English' : '한국어');
      for (const el of main.querySelectorAll('[data-text]')) el.textContent = copy[el.dataset.text];
      for (const el of main.querySelectorAll('[data-label]')) el.setAttribute('aria-label', copy[el.dataset.label]);
      for (const button of tips) button.setAttribute('aria-label', copy[button.dataset.tip]);
      if (current) render(current);
    }

    for (const button of tips) {
      if (button.closest('dialog')) continue;
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && !button.disabled) showTip(button);
      });
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) showTip(button);
      });
      button.addEventListener('pointerleave', hideTip);
      button.addEventListener('blur', hideTip);
    }
    window.addEventListener('resize', hideTip);
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') hideTip();
    });
    for (const button of themes) button.addEventListener('click', () => actions.theme(button.dataset.theme));
    for (const button of actionButtons) button.addEventListener('click', () => actions[button.dataset.action]());
    byId('wallpaper').addEventListener('click', () => actions.wallpaper());
    for (const id of ['guide', 'settings']) {
      const dialog = byId(`${id}-dialog`);
      byId(id).addEventListener('click', () => {
        hideTip();
        dialog.showModal();
      });
      dialog.querySelector('button').addEventListener('click', () => dialog.close());
    }
    byId('language').addEventListener('click', () => {
      copy = copy === ko ? en : ko;
      translate();
    });
    translate();
    return render;
  };
})();
