(() => {
  'use strict';
  const W = 640, H = 360;
  const { floor, round, sin, cos, abs, sqrt, max, min, PI } = Math;
  const themes = {
    dusk: [
      '#806bb4 #be83be #fb90a0 #ffac77 #ffdf91 #ffbd83',
      '#ba7db0 #ef91a2 #ffb18e #ffe29e #fffac9 #d38aa1 #ab7598 #805f88 #e98f92 #ffcf87 #fff7b3',
      '#221e40 #342749 #503659 #775173 #a16778 #d88977 #ffc783 #fc7660 #b64054 #4b5269 #548184 #8cb599 #ffe392 #fff7d5 #e6c8e0'
    ],
    night: [
      '#111535 #1c2451 #323678 #51569a #a36ca3 #e88692',
      '#24255b #383576 #514887 #956ea7 #fffde1 #55538b #403e79 #302f59 #434885 #948ad8 #ffe9c8',
      '#101329 #191c39 #28294f #414071 #655583 #946081 #e39782 #ff695e #982f55 #263357 #336078 #60a3a4 #ffcb66 #fff3c0 #b3bae7'
    ],
    day: [
      '#458bd2 #64b5e8 #87d6ef #b5e9f5 #fff4d4 #ffd4bc',
      '#a2cff0 #cae5fb #e4f5ff #fffef4 #fffedc #88b2cc #6598b8 #536f96 #429ac0 #86d8e3 #fffada',
      '#242740 #333858 #515579 #747b98 #b59496 #efa881 #ffdfa0 #fa7055 #bd4056 #456684 #3c918e #91c779 #ffe89f #fff9dc #ced7ec'
    ]
  };
  let c, seed, sky, air, night, day, cache, key, distance = 0, lastTime;
  let ink, deep, plum, slate, mauve, clay, peach, coral, red, tile, pine, leaf, lamp, milk, shade;
  let season, frost, foliage;
  const greenery = {
    spring: ['#783f68','#cc6389','#ff93ae','#ffbfcb','#fff1da'],
    summer: ['#164456','#1a7166','#36a66b','#85cd58','#daeb79'],
    autumn: ['#752d43','#be3b33','#f35c26','#ff982c','#ffda66'],
    winter: ['#485484','#8399bc','#b1ccea','#d5efff','#fffef3']
  };
  const rand = n => floor((seed = seed * 16807 % 2147483647) * n / 2147483647);
  const mod = (v, n) => (v % n + n) % n;
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), w, h);
  }
  function line(x, y, u, v, color, width = 1) {
    const steps = max(abs(u - x), abs(v - y), 1);
    for (let i = 0; i <= steps; i++) box(x + (u - x) * i / steps, y + (v - y) * i / steps, width, width, color);
  }
  function oval(x, y, rx, ry, color) {
    for (let j = -ry; j <= ry; j++) {
      const w = round(rx * sqrt(1 - (j / (ry + .2)) ** 2));
      box(x - w, y + j, 2 * w + 1, 1, color);
    }
  }
  function glow(x, y, r, color, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    box(x - r, y - r, 2 * r, 2 * r, g);
    c.globalAlpha = 1;
  }
  function mix(a, b, t) {
    const rgb = [1, 3, 5].map(i => round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t));
    return `rgb(${rgb})`;
  }
  function cable(x, y, u, v, sag, color) {
    for (let i = x; i <= u; i++) {
      const t = (i - x) / (u - x);
      box(i, y + (v - y) * t + sag * 4 * t * (1 - t), 1, 1, color);
    }
  }
  function cloud(x, y, w, h) {
    const peaks = [];
    for (let i = 0; i < w; i += 5 + rand(10)) {
      const r = round((.35 + rand(75) / 100) * h * sin(PI * i / w));
      peaks.push([i, r, 5 + rand(16)]);
    }
    for (let l = 3; l >= 0; l--) {
      for (const [i, r, a] of peaks) {
        const v = max(1, r - (3 - l) * 3);
        const top = y - v - l * 2;
        for (let j = 0; j <= v; j += 2) {
          const span = round(a * sqrt(1 - (1 - j / v) ** 2));
          box(x + i - span, top + j, 2 * span + 3, 2, air[l]);
        }
        box(x + i - a - rand(15), y - l * 2, a * 2 + rand(19), 2, air[l]);
      }
    }
    for (let i = 0; i < 30; i++) box(x + rand(w) - 15, y + rand(12) - 6, 9 + rand(27), 1 + rand(2), air[rand(3)]);
  }
  function ridge(points, color, lit) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i];
      for (let j = x; j < u; j += 2) {
        const top = round(y + (v - y) * (j - x) / (u - x) + sin(j * .36) + rand(3));
        box(j, top, 2, 166 - top, color);
        if ((v - y) * (260 - j) > 0 && rand(4)) line(j, top, j + (j < 260 ? 6 : -6), top + rand(10), lit, 2);
      }
    }
  }
  function heavens() {
    for (let y = 0; y < 170; y += 3) {
      const i = floor(y / 36);
      box(0, y, W, 3, mix(sky[i], sky[i + 1], y / 36 - i));
    }
    if (night) for (let i = 0; i < 210; i++) box(rand(W), rand(127), 1, 1, [shade, slate, milk][rand(3)]);
    const sy = night ? 79 : day ? 71 : 105;
    glow(260, sy, 148, night ? shade : air[3], night ? .36 : .75);
    glow(260, sy, 61, air[4], .56);
    oval(260, sy, night ? 22 : 30, night ? 22 : 30, air[4]);
    if (night) for (const [x,y,r] of [[-10,7,5],[-5,13,2],[11,-8,3]]) oval(260+x,sy+y,r,r,'#f1eacd');
    cloud(-46, 78, 194, 45); cloud(112, 88, 77, 14);
    cloud(432, 74, 232, 46); cloud(337, 89, 99, 21);
    cloud(296, 103, 59, 5); cloud(13, 117, 176, 20);
    for (let i = 0; i < 58; i++) {
      const x = rand(W), y = 68 + rand(67);
      if (abs(x - 250) > 55 || y > 112) box(x, y, 5 + rand(44), rand(2) + 1, air[2 + rand(2)]);
    }
  }
  function cloudBank(weather) {
    const saved = seed;
    seed = 381;
    cloud(42, 52, 115, 17); cloud(221, 87, 76, 11); cloud(388, 43, 166, 22);
    if (weather !== 'clear') {
      cloud(45, 78, 215, 46); cloud(211, 60, 203, 54); cloud(376, 92, 179, 39);
      seed = 542; cloud(-115, 66, 190, 36); seed = 542; cloud(W - 115, 66, 190, 36);
    }
    seed = saved;
  }
  function lightning(t) {
    const phase = mod(t + 1, 13);
    if (phase > 2.8) return;
    const x = floor((t + 1) / 13) % 2 ? 432 : 209;
    c.globalAlpha = .72 * sin(PI * phase / 2.8);
    let u = x, v = 38;
    for (const [dx, y] of [[-9,54],[-6,60],[-21,80],[-10,77],[-19,97],[-15,96],[-26,115]]) {
      line(u, v, x + dx, y, '#ffefcd', y < 81 ? 2 : 1);
      u = x + dx; v = y;
    }
    line(x - 8, 63, x + 6, 69, shade); line(x + 6, 69, x + 12, 82, shade);
    c.globalAlpha = 1;
  }
  function horizon(apps) {
    ridge([[0,81],[76,113],[124,94],[178,126],[203,117],[250,143],[295,130],[322,134],[402,97],[431,111],[487,80],[550,115],[640,87]], air[5], frost || air[2]);
    ridge([[0,104],[75,119],[109,110],[159,134],[187,132],[212,144],[258,155],[310,142],[357,144],[415,117],[445,123],[509,105],[640,101]], air[6], air[5]);
    for (let x = 0; x < W;) {
      const w = 4 + rand(12), y = 153 - rand(min(27, abs(x - 260) / 6 + 4));
      box(x, y, w, 160 - y, air[7]); box(x + 2, y - 2, 3, 2, air[7]);
      box(x < 260 ? x + w - 2 : x, y, 2, 160 - y, air[6]);
      for (let j = y + 2; j < 158; j += 3) for (let k = 1; k < w - 2; k += 3) {
        const score = rand(70);
        box(x + k, j, 2, 1, score < 5 + apps ? lamp : air[5]);
      }
      x += w;
    }
    box(0, 159, W, 3, air[7]);
    for (let y = 162; y < 244; y++) {
      box(0, y, W, 1, mix(air[8], air[7], (y - 162) / 78));
      for (let i = 0; i < 23; i++) box(rand(W), y, 2 + rand(15), 1, [air[6], air[9], air[8]][rand(3)]);
      const span = 19 + floor((y - 162) / 2);
      for (let i = 0; i < 4; i++) box(255 + rand(span) - rand(span), y, 3 + rand(15), 1, i ? air[9] : air[10]);
    }
    glow(260, 148, 72, air[9], .43);
    for (const [x, y] of [[199,169],[304,180],[235,191]]) {
      box(x, y, 15, 2, air[7]); box(x + 2, y + 2, 10, 1, air[7]);
      box(x + 4, y - 3, 6, 3, milk); box(x + 5, y - 2, 4, 1, air[7]); box(x + 7, y - 8, 1, 5, air[7]);
    }
  }
  function tower(commits, build, t) {
    const progress = min(1, max(0, commits / 99));
    const y = 143 - round(69 * sqrt(progress)), x = 127;
    box(x, y, 40, 23, air[7]);
    for (let j = y; j < 164; j += 7) {
      box(x, j, 40, 7, tile); box(x, j, 12, 7, plum); box(x - 1, j, 42, 1, mauve);
      for (let i = 2; i < 40; i += 5) box(x + i, j + 2, 3, 4, (j + i) % 13 < 3 ? lamp : deep);
      box(x + 38, j, 2, 7, clay);
    }
    for (let i = x; i <= x + 40; i += 8) box(i, y - 5, 1, 6, plum);
    const top = y - 25;
    for (let j = top; j < 165; j += 5) {
      box(168, j, 1, 5, plum); box(173, j, 1, 5, clay);
      line(168, j, 173, j + 5, red); line(173, j, 168, j + 5, red);
    }
    line(105, top, 170, top - 13, plum); line(170, top - 13, 193, top, plum);
    box(169, top - 13, 3, 15, red); box(103, top, 92, 4, red);
    for (let i = 104; i < 192; i += 5) line(i, top, i + 4, top + 3, clay);
    box(103, top, 92, 1, peach); box(184, top + 3, 10, 6, plum);
    box(163, top + 3, 10, 7, red); box(164, top + 4, 4, 4, lamp);
    if (sin(t * 3) > 0) box(169, top - 14, 2, 2, coral);
    const hook = build < 0 ? 115 : 112 + round(39 * min(1, build * 2));
    const end = build < 0 ? y + 2 : y - 15 + round(max(0, build - .5) * 20);
    box(hook, top + 4, 1, end - top - 4, plum); box(hook - 1, end, 3, 3, plum);
    if (build >= 0) box(hook - 8, end + 2, 17, 3, peach);
  }
  function works(cpu, t) {
    for (const [x, y] of [[509, 117],[531, 94],[552, 108]]) {
      const density = 5 + round(cpu * 14);
      for (let j = density; j >= 0; j--) {
        const a = mod(j + t * (1 + cpu * 3), density + 1);
        const r = round(3 + a * .65);
        c.globalAlpha = .8 * (1 - a / (density + 1));
        oval(x + 4 + a * 4, y - 3 - a * 3 + sin(a + x) * 2, r + 1, r, shade);
      }
      c.globalAlpha = 1;
      box(x, y, 8, 160 - y, plum);
      for (let j = y; j < 153; j += 8) box(x + 2, j, 6, 8, (j - y) % 16 ? red : mauve);
      box(x, y, 1, 160 - y, peach); box(x - 1, y, 10, 2, deep);
      box(x + 5, y, 1, 45, plum);
      for (let j = y; j < 149; j += 4) box(x + 5, j, 3, 1, plum);
    }
    box(455, 153, 185, 22, plum);
    for (let x = 460; x < 630; x += 24) {
      for (let i = 0; i < 10; i++) box(x + i * 2, 151 - i, 2, 17 + i, tile);
      line(x, 151, x + 20, 141, clay);
      for (let i = 0; i < 4; i++) box(x + 2 + 5 * i, 153, 3, 7, sin(x + i + t * 3) < cpu * 2 - 1 ? lamp : deep);
    }
    for (let j = 0; j < 3; j++) {
      box(438, 162 + j * 4, 190, 3, deep); box(438, 162 + j * 4, 190, 1, mauve);
    }
  }
  function railway() {
    for (let x = 0; x < W; x += 83) {
      box(x, 178, 2, 39, plum); box(x - 4, 179, 13, 2, plum);
      line(x, 188, x + 7, 181, plum); cable(x, 179, x + 83, 179, 5, plum);
      for (let j = 0; j < 80; j += 20) box(x + j, 184, 1, 5, slate);
      box(x - 6, 222, 15, 22, plum); box(x + 5, 222, 4, 22, mauve);
      for (let i = 0; i < 6; i++) box(x - 12 + i, 222 + i, 27 - 2 * i, 1, deep);
    }
    box(0, 188, W, 1, plum); box(0, 214, W, 10, deep); box(0, 214, W, 1, peach);
    for (let x = 0; x < W; x += 10) {
      box(x, 216, 9, 5, tile); line(x, 216, x + 8, 220, plum, 2); box(x, 216, 1, 5, mauve);
    }
    box(0, 222, W, 1, mauve);
  }
  function train(t) {
    const lead = round(mod(t * 21 + 295, 992) - 40);
    for (let i = 0; i < 4; i++) {
      const x = lead - 68 * i - 65;
      box(x + 3, 211, 64, 3, ink); box(x, 196, 66, 16, deep);
      box(x + 2, 194, 62, 3, shade); box(x + 1, 197, 64, 13, milk);
      box(x + 1, 205, 64, 4, coral); box(x + 1, 209, 64, 2, red);
      for (let j = 0; j < 8; j++) {
        const u = x + j * 8 + 2;
        if (j === 1 || j === 6) { box(u, 197, 7, 13, mauve); box(u + 1, 198, 5, 11, shade); }
        box(u + 1, 198, 5, 6, tile); box(u + 1, 199, 5, 4, day ? air[8] : lamp);
        if ((j + i) % 3) box(u + 2, 201, 2, 3, plum);
      }
      box(x + 14, 192, 15, 2, slate); box(x + 38, 192, 13, 2, slate);
      line(x + 32, 193, x + 36, 189, deep); line(x + 36, 189, x + 28, 189, deep);
      if (!i) { box(x + 59, 197, 7, 7, deep); box(x + 63, 206, 3, 2, milk); glow(x + 66, 206, 9, lamp, .6); }
    }
  }
  function bush(x, y, r, dark = false) {
    const colors = foliage ? (dark ? [ink, ...foliage] : [deep, ...foliage.slice(1)])
      : dark ? [ink, deep, tile, pine] : [deep, tile, pine, leaf];
    oval(x, y, r, round(r * .78), colors[0]);
    for (let i = 0; i < r * 5; i++) {
      const a = rand(628) / 100, f = sqrt(rand(100) / 100) * r;
      const u = round(x + cos(a) * f), v = round(y + sin(a) * f * .8);
      const tone = max(0, min(3, floor((y - v) / r * 2.4) + rand(3)));
      box(u - 2, v, 4 + rand(4), 2, colors[tone]); box(u, v - 2, 3, 3, colors[tone]);
      if (tone > 1 && !rand(5)) {
        box(u + 1, v - 2, 2, 1, foliage ? foliage[4] : dark ? leaf : peach);
        if (season === 'spring') {
          box(u, v - 3, 1, 3, foliage[4]); box(u - 1, v - 2, 1, 1, foliage[4]);
          box(u, v - 2, 1, 1, coral);
        }
      }
    }
  }
  function snowcap(x, y, w) {
    if (!frost) return;
    box(x, y - 1, w, 3, foliage[2]); box(x, y - 2, w, 2, frost);
    for (let j = 1; j < w - 7; j += 11) {
      box(x + j, y - 3, 6, 2, frost);
      box(x + j + 4, y, 2, 2 + j % 4, foliage[3]);
    }
  }
  function steps() {
    box(0, 239, W, 56, deep);
    for (let j = 0; j < 12; j++) {
      box(180, 239 + 4 * j, 146, 4, j % 2 ? slate : tile); box(180, 239 + 4 * j, 146, 1, mauve);
      box(222 + rand(30), 239 + 4 * j, rand(27), 1, peach);
    }
    for (let x = 190; x < 312; x += 8) box(x, 230, 1, 10, deep);
    box(190, 229, 125, 2, deep); box(190, 229, 125, 1, clay);
    for (const x of [220, 262]) {
      const dir = x === 220 ? -1 : 1;
      for (let j = 0; j < 4; j++) box(x + j * dir * 8, 231 + j * 15, 2, 13, deep);
      line(x, 230, x + 25 * dir, 276, deep, 2); line(x, 230, x + 25 * dir, 276, clay);
    }
    for (let j = 0; j < 5; j++) {
      bush(195 + rand(18), 237 + j * 10, 11); bush(277 + rand(14), 237 + j * 10, 12);
    }
  }
  function fan(x, y) {
    box(x, y, 18, 13, ink); box(x + 1, y + 1, 16, 10, mauve);
    box(x + 1, y + 1, 16, 1, shade); oval(x + 7, y + 6, 4, 4, plum);
    for (let i = 3; i < 10; i += 2) box(x + 4, y + i, 7, 1, slate);
    box(x + 13, y + 4, 3, 2, deep);
  }
  function windowPane(x, y, w, h, lit) {
    box(x, y, w, h, ink); box(x + 2, y + 2, w - 4, h - 4, lit ? clay : tile);
    box(x + 2, y + 4, w - 4, h - 7, lit ? lamp : slate);
    box(x + 2, y + 5, 3, h - 7, lit ? peach : tile);
    box(x + 1, y + 6, w - 2, 1, plum); box(x + floor(w / 2), y + 1, 1, h - 2, deep);
    box(x - 1, y + h, w + 2, 2, plum); box(x, y + h, w, 1, mauve);
    if (lit) glow(x + w / 2, y + h / 2, 21, lamp, .24);
  }
  function block(x, y, w, floors, apps, face) {
    box(x, y, w, 286 - y, ink); box(x + 2, y + 2, w - 4, 282 - y, face);
    box(x + w - 13, y, 11, 284 - y, plum);
    box(x + 3, y - 8, 19, 8, plum); box(x + 3, y - 9, 19, 2, mauve);
    box(x + w - 15, y - 22, 1, 24, deep);
    for (let j = 0; j < 3; j++) box(x + w - 20, y - 21 + j * 3, 12 - 2 * j, 1, deep);
    box(x - 2, y, w + 4, 4, deep); box(x - 2, y, w + 4, 1, peach);
    for (let i = 0; i < floors; i++) {
      const v = y + 7 + i * 24;
      for (let j = 4; j + 15 < w - 10; j += 18) windowPane(x + j, v, 15, 15, rand(68) < apps + 12);
      box(x - 1, v + 15, w + 2, 4, deep); box(x - 1, v + 15, w + 2, 1, mauve);
      if (i % 2 === 0) {
        for (let j = 0; j < w - 12; j += 4) box(x + j, v + 8, 1, 8, deep);
        box(x, v + 8, w - 10, 1, deep);
        box(x + 8, v + 8, 6, 7, coral); box(x + 15, v + 8, 8, 5, shade);
      }
    }
    box(x + w - 9, y + 4, 3, 269 - y, deep); box(x + w - 9, y + 4, 1, 269 - y, mauve);
    fan(x + w - 22, y + 11);
    snowcap(x - 2, y, w + 4); snowcap(x + 3, y - 9, 19);
  }
  function awning(x, y, w, color, stripe) {
    box(x, y + 3, w, 14, ink);
    for (let j = 0; j < w; j += 7) {
      const tone = j % 2 ? stripe : color;
      box(x + j, y, 7, 11, tone); box(x + j + 1, y + 11, 5, 2, tone);
      box(x + j, y, 7, 2, j % 2 ? milk : peach); box(x + j, y + 8, 7, 1, plum);
    }
    snowcap(x, y, w);
  }
  function vending(x) {
    box(x, 252, 22, 36, ink); box(x + 1, 253, 20, 33, red); box(x + 2, 253, 17, 32, coral);
    box(x + 3, 255, 15, 15, lamp);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
      box(x + 4 + i * 3, 256 + j * 5, 2, 3, [pine, red, tile, milk][rand(4)]);
      box(x + 3, 259 + j * 5, 15, 1, deep);
    }
    box(x + 12, 272, 6, 4, ink); box(x + 13, 273, 3, 1, leaf);
    box(x + 5, 280, 11, 4, red); box(x + 5, 280, 11, 2, ink);
    glow(x + 10, 263, 19, lamp, .25);
  }
  function storefront(x, y, w, color, stripe) {
    box(x, y, w, 286 - y, ink);
    for (let u = x + 4; u < x + w - 14; u += 17) {
      windowPane(u, y + 10, 16, 273 - y, true);
      for (let j = 0; j < 5; j++) box(u + 2 + j * 2, 277 - rand(4), 2, 4, [red, plum, pine][rand(3)]);
    }
    awning(x - 2, y, w + 4, color, stripe);
    box(x + 2, 281, w - 4, 2, slate);
  }
  function lantern(x, y) {
    box(x - 2, y - 6, 5, 18, deep); oval(x, y + 3, 5, 7, red); oval(x, y + 2, 4, 6, coral);
    for (let j = -2; j < 8; j += 3) box(x - 3, y + j, 7, 1, clay);
    box(x - 2, y - 1, 2, 6, lamp); box(x, y + 11, 1, 4, coral);
    glow(x, y + 3, 17, coral, .5);
  }
  function roof(x, y, w, h, depth) {
    for (let i = 0; i < h; i++) {
      const dx = floor(depth * (1 - i / h));
      box(x + dx, y + i, w - dx * 2, 1, i % 4 ? tile : deep);
      for (let j = x + dx + 1; j < x + w - dx - 1; j++) {
        const p = mod(j + round((x + w / 2 - j) * i / (w * 2)), 6);
        if (p === 0 || p === 1) box(j, y + i, 1, 1, p ? slate : plum);
      }
      box(x + dx, y + i, 3, 1, clay);
      if (frost && i < h - 3) {
        box(x + dx, y + i, w - dx * 2, 1, i < h / 2 ? foliage[3] : foliage[2]);
        for (let j = 0; j < 3; j++) box(x + dx + (i * 17 + j * 31) % (w - dx * 2 - 9), y + i, 9, 1, frost);
      }
    }
    box(x + depth - 3, y - 2, w - 2 * depth + 6, 3, deep); box(x + depth - 3, y - 2, w - 2 * depth + 6, 1, peach);
    box(x - 2, y + h, w + 4, 6, ink);
    for (let i = x; i < x + w; i += 5) {
      box(i, y + h, 4, 3, plum); box(i, y + h, 3, 1, mauve); box(i + 1, y + h + 4, 2, 1, clay);
    }
    snowcap(x + depth - 3, y - 2, w - 2 * depth + 6); snowcap(x, y + h - 2, w);
  }
  function teahouse() {
    box(299, 208, 125, 78, ink); box(305, 211, 111, 33, clay);
    box(305, 213, 111, 6, plum);
    for (let i = 0; i < 6; i++) windowPane(309 + i * 18, 218, 15, 18, i !== 1 && i !== 4);
    for (let x = 301; x < 420; x += 5) box(x, 230, 2, 10, deep);
    box(300, 229, 120, 2, deep); box(300, 229, 120, 1, mauve);
    roof(291, 192, 139, 17, 18);
    for (let i = 0; i < 3; i++) {
      const x = 305 + i * 38;
      windowPane(x, 250, 34, 34, true);
      for (let j = 5; j < 33; j += 5) box(x + j, 252, 1, 31, plum);
      box(x, 274, 34, 2, plum); box(x, 279, 34, 4, deep);
    }
    roof(293, 238, 136, 7, 7);
    for (let i = 0; i < 5; i++) {
      box(338 + i * 10, 251, 9, 14 + i % 2, red); box(338 + i * 10, 251, 9, 2, coral);
      box(338 + i * 10, 263, 9, 1, clay);
    }
    oval(362, 258, 4, 4, milk); box(357, 258, 11, 2, red);
    box(337, 284, 50, 3, mauve); box(332, 287, 60, 2, slate);
    for (const x of [302, 327, 397, 420]) lantern(x, 256);
    box(290, 214, 18, 26, ink); box(292, 216, 14, 22, coral); box(293, 217, 12, 20, red);
    oval(299, 226, 4, 4, lamp); box(295, 226, 9, 5, lamp);
    box(297, 225, 1, 2, ink); box(301, 225, 1, 2, ink); box(298, 230, 2, 2, red);
    glow(299, 226, 15, coral, .35);
  }
  function pole(x, y) {
    box(x - 3, y, 6, 289 - y, ink); box(x - 3, y + 1, 1, 285 - y, mauve);
    for (const j of [y + 6, y + 21, y + 57]) {
      box(x - 17, j, 35, 3, ink); line(x - 12, j, x, j + 12, ink); line(x + 12, j, x, j + 12, ink);
      for (const k of [-14,-7,7,14]) { box(x + k, j - 5, 3, 6, deep); box(x + k, j - 4, 3, 1, slate); }
    }
    for (const i of [-12, 5]) {
      box(x + i, y + 33, 9, 18, ink); box(x + i + 1, y + 35, 6, 15, slate);
      box(x + i + 2, y + 36, 1, 12, mauve); box(x + i, y + 38, 9, 2, deep);
    }
    for (let j = 0; j < 5; j++) box(x - 3, 261 + j * 5, 6, 2, peach);
    box(x - 22, 219, 22, 2, ink); line(x - 15, 220, x, 232, ink, 2);
    box(x - 26, 220, 11, 4, deep); box(x - 25, 223, 9, 2, milk); glow(x - 21, 225, 21, lamp, .48);
  }
  function waterfront(level) {
    if (level >= 3) {
      box(83, 153, 26, 10, plum);
      for (let j = 0; j < 44; j++) {
        const dx = floor(j / 11);
        box(90 - dx, 110 + j, 12 + dx * 2, 1, deep);
        box(91 - dx, 110 + j, 10 + dx * 2, 1, dx % 2 ? coral : milk);
        box(91 - dx, 110 + j, 4, 1, dx % 2 ? red : shade);
      }
      box(86, 108, 20, 3, plum); box(89, 96, 14, 12, deep); box(91, 98, 10, 9, lamp);
      for (let i = 0; i < 8; i++) box(87 + i, 96 - i, 18 - 2 * i, 1, i < 2 ? plum : red);
      box(95, 84, 2, 6, deep); glow(96, 102, 19, lamp, .7);
    }
    if (level >= 4) {
      box(429, 111, 29, 52, deep); box(431, 112, 23, 50, clay);
      for (let j = 0; j < 20; j++) box(443 - j, 90 + j, 1 + 2 * j, 1, j % 5 ? tile : plum);
      line(443, 90, 424, 109, peach); box(442, 83, 2, 9, deep); box(444, 83, 8, 4, coral);
      oval(442, 123, 11, 11, plum); oval(442, 123, 9, 9, lamp);
      line(442, 123, 446, 118, deep, 2); line(442, 123, 438, 120, deep, 2);
      for (let i = 0; i < 3; i++) {
        box(433 + i * 7, 139, 5, 15, deep); box(434 + i * 7, 141, 3, 11, lamp);
      }
      snowcap(424, 109, 39);
    }
    if (level >= 5) {
      for (const d of [-1, 1]) line(218, 128, 218 + 14 * d, 160, plum, 3);
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 6, x = round(218 + 23 * cos(a)), y = round(128 + 23 * sin(a));
        line(x, y, 218, 128, slate); line(x, y, round(218 + 23 * cos(a + PI / 6)), round(128 + 23 * sin(a + PI / 6)), plum, 2);
        box(x - 3, y, 7, 6, deep); box(x - 2, y + 1, 5, 3, lamp); box(x - 2, y + 4, 5, 2, i % 2 ? pine : coral);
      }
      oval(218, 128, 5, 5, red); oval(218, 128, 3, 3, milk);
    }
  }
  function street(apps, level) {
    steps();
    block(-9, 122, 75, 5, apps, mauve); block(62, 163, 57, 3, apps, tile);
    block(109, 221, 78, 1, apps, clay);
    roof(106, 211, 83, 9, 8);
    if (level >= 2) {
      box(126, 182, 37, 28, deep); box(128, 183, 33, 25, clay);
      windowPane(131, 187, 10, 16, true); windowPane(146, 187, 12, 16, true);
      roof(120, 172, 49, 9, 7); box(140, 160, 2, 11, plum); box(142, 160, 10, 6, coral);
    }
    storefront(0, 241, 66, coral, peach); storefront(65, 239, 45, pine, leaf);
    storefront(111, 245, 73, coral, milk); vending(183);
    block(549, 127, 80, 5, apps, mauve); block(597, 157, 57, 3, apps, tile);
    block(492, 182, 65, 2, apps, clay); block(422, 208, 73, 1, apps, slate);
    storefront(425, 240, 66, pine, milk); storefront(494, 237, 59, red, coral);
    storefront(553, 243, 94, pine, leaf); vending(432);
    teahouse();
    if (level >= 1) {
      cable(179, 223, 295, 216, 10, deep);
      for (let j = 1; j <= 6; j++) {
        const p = j / 7;
        lantern(round(179 + 116 * p), round(228 - 7 * p + 40 * p * (1 - p)));
      }
    }
    for (const x of [16,88,114,171,284,314,407,459,524,591]) {
      box(x - 5, 280, 10, 8, red); box(x - 6, 280, 12, 2, clay); bush(x, 276, 6 + rand(4));
    }
    for (let i = 0; i < 3; i++) {
      box(128 + i * 14, 279, 13, 9, plum); box(129 + i * 14, 280, 11, 6, clay);
      box(129 + i * 14, 282, 11, 2, deep);
      for (let j = 0; j < 4; j++) oval(130 + i * 14 + j * 3, 278 - rand(3), 2, 2, [coral, leaf, peach][i]);
    }
    box(0, 289, W, 8, slate); box(0, 295, W, 3, deep); box(0, 294, W, 1, mauve);
    for (let x = 0; x < W; x += 17) box(x, 289, 1, 7, plum);
    box(0, 298, W, 62, plum); box(0, 300, W, 1, mauve); box(0, 329, W, 1, mauve);
    for (let x = 0; x < W; x += 35) box(x, 314, 17, 2, mauve);
    for (let j = 0; j < 7; j++) box(223 - j, 302 + j * 4, 34, 2, shade);
    for (let j = 0; j < 290; j++) box(rand(W), 298 + rand(36), rand(8), 1, rand(2) ? deep : slate);
    for (const [x,y,u,v] of [[-36,55,71,22],[71,22,476,47],[476,47,668,-9]]) {
      for (const [offset,sag] of [[0,23],[6,28],[17,19],[54,34]]) {
        if (x === 71 && offset === 54) continue;
        cable(x, y + offset, u, v + offset, sag, ink);
        if (offset === 54) cable(x, y + offset + 1, u, v + offset + 1, sag, ink);
      }
    }
    cable(0, 164, 71, 78, 11, deep); cable(476, 104, 640, 162, 17, ink);
    pole(71, 20); pole(476, 45);
    for (let i = 0; i < 4; i++) {
      const x = 388 + 10 * i, f = (x - 71) / 405, y = round(22 + 25 * f + 92 * f * (1 - f));
      oval(x, y - 3, 3, 2, ink); oval(x + 2, y - 5, 1, 2, ink); line(x - 2, y - 2, x - 5, y, ink);
    }
  }
  function frame() {
    box(0, 335, W, 25, deep);
    for (let x = 0; x < W; x += 47) box(x, 329, 4, 17, ink);
    box(0, 330, W, 4, ink); box(0, 330, W, 1, mauve);
    for (let i = 0; i < 50; i++) {
      const x = rand(W);
      bush(x, 354 + rand(15) - round(32 * (abs(x - 320) / 320) ** 4), 12 + rand(19), true);
    }
    for (const d of [-1, 1]) {
      const x = d > 0 ? 0 : W;
      line(x, 244, x + d * 28, 9, ink, 10);
      line(x, 127, x + d * 90, 4, ink, 5);
      for (let i = 0; i < 24; i++) {
        const y = rand(175) - 15;
        if (frost) {
          const u = x + d * (30 + rand(max(16, 103 - y))), v = y - 30;
          const start = x + d * round(28 - y / 9);
          line(start, y + 28, u, v, ink, 3); line(start, y + 27, u, v - 1, foliage[2]);
          line(u, v, u + d * 16, v - 6, deep); line(u, v, u - d * 3, v - 16, ink);
          line(u - d * 7, v + 8, u + d * 18, v + 5, deep, 2);
          line(u - d * 7, v + 7, u + d * 15, v + 4, frost);
        } else bush(x + d * rand(max(12, 119 - y)), y, 13 + rand(26), true);
      }
      for (let j = 0; j < 12; j++) bush(x + d * rand(74), 251 + rand(100), 14 + rand(22), true);
    }
  }
  const aqua = '#6cfff1', pink = '#ff6599', gold = '#ffce4a';
  function heart(x, y, color) {
    box(x - 3, y - 2, 3, 2, color); box(x + 1, y - 2, 3, 2, color);
    for (let j = 0; j < 4; j++) box(x - 3 + j, y + j, 7 - 2 * j, 1, color);
    box(x - 2, y - 1, 1, 1, milk);
  }
  function laptop(t) {
    glow(0, 3, 26, aqua, .29);
    box(-19, 21, 44, 4, ink); box(-18, 21, 42, 2, shade);
    for (let j = 0; j < 17; j++) {
      const x = -9 - floor(j / 4);
      box(x, 5 + j, 34, 1, ink);
      if (j > 0 && j < 16) box(x + 2, 5 + j, 30, 1, j === 1 ? aqua : '#536394');
    }
    line(0, 13, 3, 10, aqua, 2); line(0, 13, 3, 16, aqua, 2);
    line(13, 13, 10, 10, aqua, 2); line(13, 13, 10, 16, aqua, 2);
    line(8, 9, 5, 17, milk);
    box(14, 19, 3, 1, sin(t * 6) > 0 ? aqua : pine);
    const y = 15 + round(2 * sin(t * 10));
    oval(-16, y, 6, 4, deep); oval(-16, y - 1, 5, 3, milk);
  }
  function headphones(t) {
    for (let j = -21; j <= 21; j++) {
      const y = -6 - round(sqrt(441 - j * j));
      box(j, y, 1, 6, deep); box(j, y + 1, 1, 3, aqua);
    }
    for (const d of [-1, 1]) {
      const x = d * 20;
      oval(x, -5, 7, 10, ink); oval(x, -5, 5, 8, pink);
      oval(x + d, -5, 4, 6, '#794fab'); box(x - 1, -8, 3, 7, aqua);
    }
    for (let i = 0; i < 4; i++) {
      const p = mod(t * .42 + i / 4, 1), x = round((i % 2 ? -1 : 1) * (30 + p * 14 + sin(t * 3 + i) * 3));
      const y = round(2 - 45 * p);
      c.globalAlpha = min(1, p * 7, (1 - p) * 7);
      for (const b of [1, 0]) {
        const color = b ? deep : [gold, aqua, pink, milk][i];
        oval(x, y, 3 + b, 2 + b, color); box(x + 1 - b, y - 10 - b, 2 + b * 2, 10, color);
        box(x + 2, y - 10 - b, 6 + b, 3 + 2 * b, color);
        if (i % 2) { box(x + 6 - b, y - 9, 2 + b * 2, 8, color); oval(x + 5, y - 1, 3 + b, 2 + b, color); }
      }
    }
    c.globalAlpha = 1;
  }
  function snores(t) {
    for (let i = 0; i < 3; i++) {
      const p = mod(t * .25 + i / 3, 1), x = round(21 + p * 23 + sin(t * 2 + i) * 2), y = round(-9 - 39 * p), w = 4 + round(p * 6);
      c.globalAlpha = min(1, p * 6, (1 - p) * 6);
      for (const b of [1, 0]) {
        const color = b ? deep : milk;
        for (const j of [0, w]) box(x - b, y + j - b, w + 2 + b * 2, 2 + b * 2, color);
        line(x - b, y + w - b, x + w - b, y - b, color, 2 + b * 2);
      }
    }
    c.globalAlpha = 1;
  }
  function parasol() {
    line(5, -47, 23, 12, deep, 3); line(6, -47, 24, 12, gold);
    oval(21, 12, 5, 5, deep); oval(21, 11, 4, 4, milk);
    box(3, -54, 5, 7, deep); box(4, -53, 3, 5, gold);
    for (let j = -38; j <= 38; j++) {
      const top = -27 - round(23 * sqrt(1 - (j / 38) ** 2)), bottom = -26 + round(2 * cos(j * PI / 10));
      box(j + 5, top, 1, bottom - top + 3, deep);
      box(j + 5, top + 2, 1, bottom - top, abs(j) < 30 ? '#ffbc50' : red);
      if (abs(j) < 35) box(j + 5, top + 2, 1, 2, peach);
    }
    for (let j = 0; j < 23; j++) {
      const r = round(14 * sqrt(j / 22));
      box(5 - r, -48 + j, 2 * r + 1, 1, red);
      box(6 - r, -48 + j, 2 * r - 1, 1, '#ff5652');
    }
    box(-18, -40, 7, 2, milk); box(-15, -42, 6, 2, milk);
  }
  function confetti(t) {
    for (let i = 0; i < 30; i++) {
      const p = mod(t * .56 + i * .37, 1), x = round((i % 2 ? 1 : -1) * (19 + p * (21 + i % 17)));
      const y = round(-8 - (31 + i % 13) * sin(p * PI) + p * 27), color = [gold, pink, aqua, milk, coral][i % 5];
      c.globalAlpha = min(1, (1 - p) * 6);
      if (i % 6 === 0 || i % 6 === 3) heart(x, y, i % 2 ? pink : coral);
      else line(x, y, x + round(sin(t * 8 + i) * 3), y + 2, color, 2);
    }
    c.globalAlpha = 1;
  }
  function ghost(t, mood) {
    const walking = mood === 'walk', asleep = mood === 'sleep', happy = mood === 'celebrate';
    const stride = sin(t * 6), pace = sin(t * .7);
    const x = 0, y = 0;
    const bob = walking ? 165 - abs(stride) * 2 : happy ? 158 - abs(sin(t * 4)) * 18
      : asleep ? 165 + sin(t * 1.5) * 2 : 154 + sin(t * (mood === 'music' ? 5 : 2)) * 4;
    c.save(); c.translate(363 + round(walking ? pace * 32 : sin(t * .85) * 3), round(bob));
    if (walking) {
      if (cos(t * .7) < 0) c.scale(-1, 1);
      for (const d of [-1, 1]) {
        const u = d * (9 + round(4 * cos(t * 6))), v = 22 - round(max(0, stride * d) * 4);
        oval(u, v, 6, 4, ink); oval(u, v - 1, 5, 3, milk);
      }
    }
    glow(x, y, 50, milk, .34);
    for (let j = 0; j < 36; j++) {
      const v = y + 8 + sin(j * .21 - t * 4) * (j / 7) - j * .28;
      box(x - 9 - j, v, 1, 8 - floor(j / 10), deep);
      box(x - 9 - j, v + 1, 1, 6 - floor(j / 10), coral);
    }
    for (let i = 0; i < 3; i++) {
      const r = 19 - i, color = [deep, shade, '#fffdf0'][i];
      oval(x, y - 3, r, r, color);
      for (let j = -r; j <= r; j++) {
        const h = round(19 - 2 * i + 2.4 * cos(j * .34 + sin(t * 3)) - abs(j) * .14);
        box(x + j, y - 3, 1, h + 3, color);
      }
      for (const dir of [-1,1]) oval(x + dir * 18, happy ? -9 : y + 6 + dir * 2, 6 - i, 5 - i, color);
    }
    for (const dir of [-1,1]) {
      const u = (walking ? 3 : -2) + dir * 7;
      if (asleep || happy) {
        const v = happy ? -8 : -5;
        box(u - 3, v, 7, 2, ink);
        for (const d of [-1, 1]) box(u + d * 3, v + (happy ? 2 : -2), 2, 2, ink);
      } else if (mod(t, 5) < .18) box(u - 2, y - 4, 5, 1, ink);
      else { oval(u, y - 6, 2, 3, ink); box(u, y - 8, 1, 2, milk); }
      oval(u + dir * 3, y, 3, 1, '#ffa398');
    }
    if (asleep) oval(-2, 0, 1, 1, deep);
    else {
      const mouth = walking ? 3 : -2;
      box(mouth - 2, y - 2, 5, 3, deep); box(mouth - 1, y, 3, 2, coral);
    }
    for (let j = -18; j <= 18; j++) {
      const v = y + 6 - floor(j * j / 95);
      box(x + j, v, 1, 6, red); box(x + j, v, 1, 4, '#ff583e'); box(x + j, v, 1, 1, '#ff9874');
    }
    oval(x - 16, y + 6, 4, 4, red); oval(x - 16, y + 5, 3, 3, coral);
    if (mood === 'code') laptop(t);
    if (mood === 'music') headphones(t);
    if (mood === 'umbrella') parasol();
    if (asleep) snores(t);
    if (happy) confetti(t);
    c.restore();
  }
  function tiny(x, y, t) {
    y = round(y + sin(t * 3 + x) * 2);
    oval(x, y, 5, 6, ink); box(x - 5, y, 11, 7, ink);
    oval(x, y, 4, 5, milk); box(x - 4, y, 9, 6, milk);
    for (let j = -3; j < 5; j += 3) box(x + j, y + 5, 2, 2, milk);
    box(x - 2, y - 1, 1, 2, ink); box(x + 2, y - 1, 1, 2, ink); box(x - 4, y + 3, 9, 1, coral);
  }
  function car(x, y, dir, color, truck) {
    c.save(); c.translate(round(x), y); c.scale(dir, 1);
    const w = truck ? 54 : 32;
    box(-2, -1, w + 4, 2, deep); box(0, -10, w, 9, ink); box(1, -9, w - 2, 6, color);
    if (truck) {
      box(0, -25, 37, 22, ink); box(1, -24, 35, 20, milk); box(1, -7, 35, 3, coral);
      box(38, -18, 13, 14, coral); box(40, -16, 10, 6, tile); box(47, -16, 2, 6, shade);
      tiny(18, -16, 0);
    } else {
      box(5, -15, 18, 7, ink); box(6, -14, 16, 6, color); box(8, -13, 13, 5, tile);
      box(14, -13, 2, 5, deep); box(18, -13, 2, 5, shade); box(2, -9, 27, 1, peach);
    }
    for (const j of [6, w - 6]) { oval(j, -2, 3, 3, ink); box(j - 1, -3, 3, 3, slate); }
    box(0, -7, 3, 2, coral); box(w - 3, -8, 3, 3, milk); glow(w, -6, 11, lamp, .56);
    c.restore();
  }
  function drifting(t, snow) {
    const count = snow ? 216 : season === 'summer' ? 22 : 42;
    seed = 590;
    for (let i = 0; i < count; i++) {
      const a = t * (1 + i % 4 * .28) + i;
      const x = round(mod(rand(W) + t * (snow ? -6 : 10) + 9 * sin(a), W));
      const y = round(mod(rand(H) + t * ((snow ? 12 : 7) + i % 13) + 3 * cos(a), H));
      if (abs(x - 363) < 38 && y > 100 && y < 185) continue;
      if (snow) {
        box(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 4 ? '#fffef5' : shade);
        if (i % 13 === 0) { box(x - 1, y, 3, 1, milk); box(x, y - 1, 1, 3, milk); }
      } else if (season === 'summer') {
        if (sin(a) > .2) { box(x, y, 2, 2, lamp); glow(x, y, 6, lamp, .6 * sin(a)); }
      } else {
        const dx = round(cos(a) * 2);
        line(x, y, x + dx, y + 1, foliage[2 + i % 2], 2);
        box(x + dx, y + 2, 2, 1, foliage[4]);
      }
    }
  }
  function layer(draw) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    c = canvas.getContext('2d'); draw(); return canvas;
  }
  window.paintCity = (canvas, state) => {
    const {time: t, theme, cpu, traffic, apps, commits, delivery, build, level = 0, mood = 'idle', weather} = state;
    const storm = weather === 'storm', rain = weather ? storm || weather === 'rain' : state.rain;
    const cacheKey = [theme, apps, state.season, level, weather].join(':');
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    if (key !== cacheKey) {
      night = theme === 'night'; day = theme === 'day';
      const palette = themes[theme].map(s => s.split(' '));
      [sky, air] = palette;
      [ink, deep, plum, slate, mauve, clay, peach, coral, red, tile, pine, leaf, lamp, milk, shade] = palette[2];
      season = state.season;
      foliage = greenery[season]?.map(color => night ? mix(color, deep, .32) : color);
      frost = season === 'winter' && foliage[4];
      seed = 245;
      cache = {
        sky: layer(heavens), clouds: weather && layer(() => cloudBank(weather)),
        harbor: layer(() => { horizon(apps); waterfront(level); }),
        rail: layer(railway), street: layer(() => street(apps, level)), frame: layer(frame)
      };
      key = cacheKey;
    }
    c = canvas.getContext('2d'); c.imageSmoothingEnabled = false;
    c.drawImage(cache.sky, 0, 0);
    if (cache.clouds) {
      const offset = floor(mod(t * (storm ? 7 : weather === 'clear' ? 1 : 3), W));
      c.globalAlpha = weather === 'clear' ? .48 : .88;
      c.drawImage(cache.clouds, -offset, 0); c.drawImage(cache.clouds, W - offset, 0);
      c.globalAlpha = 1;
      if (weather !== 'clear') box(0, 0, W, 165, storm ? '#2325468a' : '#36467333');
      if (storm) lightning(t);
    }
    c.drawImage(cache.harbor, 0, 0);
    seed = 17;
    for (let i = 0; i < 70; i++) {
      const x = rand(230) + 157, y = 163 + rand(50);
      if (sin(t * 3 + i * 13) > .2) box(x + sin(t + i) * 4, y, 2 + i % 7, 1, abs(x - 260) < 40 ? air[10] : air[9]);
    }
    for (let i = 0; i < 6; i++) {
      const x = round(mod(983 + i * 10 - t * 4, 700) - 30), y = round(85 + sin(i * 3 + t * .4) * 7 + i * 2);
      const flap = round(sin(t * 4 + i) * 2);
      line(x - 3, y + flap, x, y + 1, plum); line(x, y + 1, x + 3, y + flap, plum);
    }
    tower(commits, build, t); works(cpu, t);
    c.drawImage(cache.rail, 0, 0); train(t); c.drawImage(cache.street, 0, 0);
    tiny(161, level >= 2 ? 160 : 199, t); tiny(446, 242, t); tiny(253, 269, t);
    for (const [x,y] of [[329,133],[398,151],[381,119],[339,176],[404,173]]) {
      const size = round(1 + sin(t * 3 + x));
      box(x - size, y, 2 * size + 1, 1, milk); box(x, y - size, 1, 2 * size + 1, milk);
    }
    for (const x of [302,327,397,420,193,443,299]) glow(x, x === 299 ? 225 : 258, 18, lamp, .19 + .11 * sin(t * 3 + x));
    if (rain) {
      box(0, 0, W, H, '#2a38664d');
      for (let i = 0; i < 85; i++) box(280 + rand(180), 299 + rand(31), 1 + rand(6), 1, i % 2 ? clay : mauve);
    }
    ghost(t, mood);
    distance += max(0, t - (lastTime ?? 0)) * (21 + 34 * traffic); lastTime = t;
    for (let lane = 0; lane < 2; lane++) {
      for (let i = 0; i <= round(traffic * 3); i++) {
        const x = mod(distance * (lane ? 1 : .85) + i * 176 + (lane ? 240 : 186), 704) - 32;
        car(lane ? W - x : x, 309 + lane * 16, lane ? -1 : 1, [milk, coral, pine, clay, leaf][i + lane], false);
      }
    }
    if (delivery >= 0) car(delivery * 748 - 54, 309, 1, coral, true);
    c.drawImage(cache.frame, 0, 0);
    if (weather === 'snow' || (foliage && !frost && !rain)) drifting(t, weather === 'snow');
    if (rain) {
      c.globalAlpha = .43;
      for (let i = 0; i < (storm ? 470 : 330); i++) {
        const x = round(mod(rand(W) - t * (storm ? 60 : 30), W)), y = round(mod(rand(H) + t * 135, H));
        const length = 3 + rand(5);
        if (mood === 'umbrella' && x > 332 && x < 402 && y > 115 && y < 182) continue;
        line(x, y, x - (storm ? 3 : 1), y + length, shade);
      }
      c.globalAlpha = 1;
    }
  };
})();
