(function (global) {
  'use strict';

  global.Catto = global.Catto || {};

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAP_W = 1000;
  var MAP_H = 500;

  // Exact Equirectangular projection: lon [-180..180] -> [0..1000], lat [90..-90] -> [0..500]
  function project(lon, lat) {
    return [
      Math.round(((lon + 180) / 360) * MAP_W * 10) / 10,
      Math.round(((90 - lat) / 180) * MAP_H * 10) / 10
    ];
  }

  function polyToPath(coords) {
    var parts = [];
    for (var i = 0; i < coords.length; i++) {
      var pt = project(coords[i][0], coords[i][1]);
      parts.push((i === 0 ? 'M' : 'L') + pt[0] + ',' + pt[1]);
    }
    parts.push('Z');
    return parts.join(' ');
  }

  // Real-world continent & major island coastlines in [lon, lat] degrees
  var LANDMASSES = [
    // North America (Alaska, Hudson Bay, Labrador, Florida, Yucatan, Central America, Baja, Pacific coast)
    [
      [-166, 65], [-163, 70], [-156, 71], [-141, 70], [-130, 70], [-115, 69],
      [-95, 69], [-82, 66], [-80, 63], [-90, 62], [-95, 58], [-88, 55],
      [-80, 52], [-78, 56], [-77, 62], [-68, 61], [-64, 59], [-56, 52],
      [-60, 46], [-66, 44], [-70, 42], [-74, 40], [-76, 35], [-81, 31],
      [-80, 25], [-82, 25], [-83, 29], [-89, 30], [-97, 26], [-97, 19],
      [-91, 18], [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-78, 8],
      [-80, 8], [-85, 10], [-92, 14], [-100, 17], [-105, 20], [-108, 24],
      [-112, 28], [-114, 31], [-112, 27], [-110, 23], [-111, 23], [-114, 27],
      [-117, 32], [-121, 35], [-123, 38], [-124, 42], [-124, 48], [-130, 54],
      [-138, 59], [-148, 60], [-154, 57], [-162, 55], [-165, 59], [-162, 63]
    ],
    // Greenland
    [
      [-44, 60], [-52, 65], [-54, 72], [-68, 77], [-60, 82], [-35, 83],
      [-18, 81], [-20, 74], [-25, 68], [-37, 65]
    ],
    // Baffin Island
    [
      [-80, 72], [-72, 72], [-64, 67], [-66, 63], [-75, 65], [-82, 69]
    ],
    // Cuba
    [
      [-85, 22], [-81, 23], [-75, 21], [-74, 20], [-78, 20], [-82, 22]
    ],
    // Hispaniola
    [
      [-74, 19], [-71, 20], [-68, 18.5], [-71, 18], [-74, 18.5]
    ],
    // South America
    [
      [-78, 8], [-75, 11], [-70, 12], [-62, 10], [-51, 2], [-49, 0],
      [-41, -3], [-35, -6], [-35, -9], [-39, -15], [-41, -22], [-48, -26],
      [-53, -34], [-58, -38], [-65, -42], [-67, -50], [-67, -55], [-72, -54],
      [-75, -48], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5],
      [-79, 1]
    ],
    // Eurasia (Europe + Asia continuous coastline: Iberia, France, Denmark, Scandinavia, Arctic Russia, Kamchatka, Korea, China, Indochina, India, Arabia, Turkey, Black Sea, Greece, Italy)
    [
      [-6, 36], [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51],
      [5, 53], [8, 54], [8, 57], [10, 57], [11, 55], [14, 54],
      [19, 55], [21, 57], [24, 59], [28, 60], [21, 61], [21, 64],
      [25, 66], [20, 63], [18, 60], [16, 56], [13, 56], [11, 59],
      [5, 59], [5, 62], [10, 64], [15, 68], [20, 70], [28, 71],
      [37, 69], [42, 66], [45, 68], [60, 70], [72, 72], [88, 74],
      [105, 77], [125, 73], [145, 71], [170, 69], [178, 66], [170, 62],
      [162, 56], [157, 51], [156, 57], [145, 59], [138, 54], [141, 50],
      [135, 44], [131, 42], [129, 35], [126, 35], [126, 39], [122, 40],
      [119, 38], [122, 37], [120, 34], [122, 30], [120, 25], [114, 22],
      [108, 21], [109, 13], [105, 9], [100, 13], [103, 1], [100, 5],
      [98, 16], [92, 21], [88, 22], [80, 13], [77, 8], [73, 16],
      [72, 22], [68, 23], [62, 25], [56, 26], [50, 29], [55, 24],
      [60, 22], [52, 16], [44, 12], [39, 21], [34, 29], [32, 31],
      [35, 33], [36, 37], [27, 37], [26, 40], [31, 41], [41, 41],
      [38, 45], [33, 45], [30, 46], [28, 42], [26, 40], [23, 37],
      [20, 40], [16, 44], [13, 46], [13, 44], [16, 41], [18, 40],
      [16, 38], [13, 41], [9, 44], [5, 43], [3, 42], [0, 39], [-2, 37]
    ],
    // Great Britain
    [
      [-5, 50], [-3, 53], [-5, 56], [-4, 58.5], [-1.5, 58.5], [-1, 55],
      [1.5, 52.5], [1, 51]
    ],
    // Ireland
    [
      [-10, 51.5], [-10, 54.5], [-6, 55], [-6, 52]
    ],
    // Iceland
    [
      [-24, 64], [-22, 66], [-14, 66], [-14, 64], [-19, 63.5]
    ],
    // Sicily
    [
      [12.5, 38], [15.5, 38], [15, 36.8], [12.5, 37.5]
    ],
    // Africa
    [
      [32, 31], [34, 27], [38, 20], [43, 12], [51, 11], [49, 5],
      [41, -2], [40, -11], [35, -18], [33, -26], [28, -33], [18, -34],
      [15, -26], [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5],
      [-16, 12], [-17, 15], [-16, 21], [-10, 30], [-6, 35], [0, 36],
      [10, 37], [12, 33], [20, 32], [25, 31]
    ],
    // Madagascar
    [
      [49, -12], [50, -16], [47, -25], [44, -25], [44, -18], [47, -14]
    ],
    // Sri Lanka
    [
      [80, 9.5], [81.8, 7.5], [80.5, 6], [79.7, 7.5]
    ],
    // Japan - Honshu & Kyushu
    [
      [130, 31], [132, 34], [136, 34.5], [140, 35.5], [141.5, 38],
      [141, 41], [139, 39], [136, 36], [131, 34]
    ],
    // Japan - Hokkaido
    [
      [140, 42], [142, 45], [145.5, 43.5], [143, 42]
    ],
    // Taiwan
    [
      [120.5, 22], [122, 25], [121, 25], [120, 23]
    ],
    // Philippines
    [
      [120, 18], [122.5, 17], [123, 13], [126, 8], [124, 6.5], [122, 9], [120, 14]
    ],
    // Sumatra
    [
      [95.5, 5.5], [99, 3], [105.5, -5.5], [103.5, -5.5], [98, 0]
    ],
    // Java
    [
      [105.5, -6.5], [114.5, -8], [114, -8.5], [106, -7.5]
    ],
    // Borneo
    [
      [109, 1], [116, 6.5], [119, 4], [117, -3.5], [111, -3]
    ],
    // New Guinea
    [
      [131, -1], [141, -2.5], [150, -10], [146, -9], [138, -6], [132, -3]
    ],
    // Australia
    [
      [114, -22], [122, -18], [131, -12], [136, -12], [136, -15], [141, -17],
      [142.5, -11], [146, -18], [153, -27], [150, -37], [144, -38], [138, -35],
      [131, -32], [122, -34], [115, -34], [114, -26]
    ],
    // Tasmania
    [
      [145, -41], [148, -41], [147, -43.5], [145, -42.5]
    ],
    // New Zealand - North Island
    [
      [173, -35], [178, -38], [175, -41.5], [174, -39]
    ],
    // New Zealand - South Island
    [
      [172, -41], [174, -42], [170, -46], [167, -46], [170, -43]
    ]
  ];

  // Subtle polar ice shelf strip at bottom for authentic atlas framing
  var ANTARCTICA = [
    [-180, -79], [-120, -74], [-70, -72], [-60, -64], [-55, -65],
    [-30, -75], [20, -70], [70, -68], [120, -67], [165, -72],
    [180, -79], [180, -90], [-180, -90]
  ];

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function getWorldCountries() {
    var biomes = global.Catto && global.Catto.Biomes;
    var levels = biomes && Array.isArray(biomes.LEVELS) ? biomes.LEVELS : [];
    var countries = [];
    for (var i = 0; i < levels.length; i++) {
      var lvl = levels[i];
      if (!lvl || lvl.countryCode === 'SPACE') continue;
      countries.push({
        level: i + 1,
        countryCode: lvl.countryCode || '',
        name: lvl.name || ('Země ' + (i + 1)),
        subtitle: lvl.subtitle || '',
        isMountain: !!lvl.isMountain,
        lat: typeof lvl.lat === 'number' ? lvl.lat : 0,
        lon: typeof lvl.lon === 'number' ? lvl.lon : 0
      });
      if (countries.length >= 50) break;
    }
    return countries;
  }

  function drawMiniFlag(canvas, code) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var biomes = global.Catto && global.Catto.Biomes;
    if (biomes && typeof biomes.drawStaticFlag === 'function') {
      biomes.drawStaticFlag(ctx, 0, 0, canvas.width, canvas.height, code);
      return;
    }
    if (biomes && typeof biomes.drawWavingFlag === 'function') {
      biomes.drawWavingFlag(ctx, 2, 2, canvas.width - 4, canvas.height - 4, code, 0);
      return;
    }
    // Simple fallback badge
    ctx.fillStyle = '#29406e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(code || '?'), canvas.width / 2, canvas.height / 2);
  }

  function render(containerEl, bestLevel) {
    if (!containerEl) return;

    var countries = getWorldCountries();
    var totalCount = countries.length;
    var reached = Math.max(0, Math.min(totalCount, Math.floor(Number(bestLevel) || 0)));

    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'world-map-wrap';

    // 1. Summary header + progress bar
    var header = document.createElement('div');
    header.className = 'world-map-header';

    var countText = document.createElement('div');
    countText.className = 'world-map-count';
    countText.textContent = 'Procestováno: ' + reached + ' / ' + totalCount + ' zemí';

    var pct = totalCount > 0 ? Math.round((reached / totalCount) * 100) : 0;
    var barOuter = document.createElement('div');
    barOuter.className = 'world-map-progress';
    barOuter.setAttribute('role', 'progressbar');
    barOuter.setAttribute('aria-valuenow', String(reached));
    barOuter.setAttribute('aria-valuemin', '0');
    barOuter.setAttribute('aria-valuemax', String(totalCount));

    var barFill = document.createElement('div');
    barFill.className = 'world-map-progress-fill';
    barFill.style.width = pct + '%';
    barOuter.appendChild(barFill);

    header.appendChild(countText);
    header.appendChild(barOuter);
    wrap.appendChild(header);

    // 2. Authentic SVG World Map
    var svgWrap = document.createElement('div');
    svgWrap.className = 'world-map-stage';

    var svg = createSvgEl('svg', {
      viewBox: '0 0 ' + MAP_W + ' ' + MAP_H,
      class: 'world-map-svg',
      role: 'img',
      'aria-label': 'Mapa světa s 50 zeměmi'
    });

    // Defs: ocean gradient, land gradient, pin glow
    var defs = createSvgEl('defs');

    var oceanGrad = createSvgEl('linearGradient', {
      id: 'cattoOceanGrad',
      x1: '0%', y1: '0%', x2: '0%', y2: '100%'
    });
    oceanGrad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#0b2247' }));
    oceanGrad.appendChild(createSvgEl('stop', { offset: '50%', 'stop-color': '#103566' }));
    oceanGrad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': '#091c3a' }));
    defs.appendChild(oceanGrad);

    var landGrad = createSvgEl('linearGradient', {
      id: 'cattoLandGrad',
      x1: '0%', y1: '0%', x2: '0%', y2: '100%'
    });
    landGrad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#3f8a6e' }));
    landGrad.appendChild(createSvgEl('stop', { offset: '55%', 'stop-color': '#2f725b' }));
    landGrad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': '#255c4b' }));
    defs.appendChild(landGrad);

    svg.appendChild(defs);

    // Ocean backdrop
    svg.appendChild(createSvgEl('rect', {
      x: 0, y: 0, width: MAP_W, height: MAP_H,
      fill: 'url(#cattoOceanGrad)'
    }));

    // Subtle cartographic graticule lines (meridians every 30°, parallels every 30°, Equator, Tropics)
    var gridGroup = createSvgEl('g', { class: 'world-map-graticule', 'pointer-events': 'none' });
    var lons = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
    for (var gLon = 0; gLon < lons.length; gLon++) {
      var gx = project(lons[gLon], 0)[0];
      gridGroup.appendChild(createSvgEl('line', {
        x1: gx, y1: 0, x2: gx, y2: MAP_H,
        stroke: lons[gLon] === 0 ? 'rgba(130, 195, 255, 0.22)' : 'rgba(130, 195, 255, 0.10)',
        'stroke-width': lons[gLon] === 0 ? 1.1 : 0.8
      }));
    }
    var lats = [-60, -30, 0, 30, 60];
    for (var gLat = 0; gLat < lats.length; gLat++) {
      var gy = project(0, lats[gLat])[1];
      gridGroup.appendChild(createSvgEl('line', {
        x1: 0, y1: gy, x2: MAP_W, y2: gy,
        stroke: lats[gLat] === 0 ? 'rgba(155, 215, 255, 0.28)' : 'rgba(130, 195, 255, 0.10)',
        'stroke-width': lats[gLat] === 0 ? 1.2 : 0.8,
        'stroke-dasharray': lats[gLat] === 0 ? '4 4' : ''
      }));
    }
    // Tropics (Cancer & Capricorn)
    var tropics = [23.5, -23.5];
    for (var t = 0; t < tropics.length; t++) {
      var ty = project(0, tropics[t])[1];
      gridGroup.appendChild(createSvgEl('line', {
        x1: 0, y1: ty, x2: MAP_W, y2: ty,
        stroke: 'rgba(255, 224, 130, 0.12)',
        'stroke-width': 0.8,
        'stroke-dasharray': '3 6'
      }));
    }
    svg.appendChild(gridGroup);

    // Continents & Islands
    var landGroup = createSvgEl('g', { class: 'world-map-land' });
    for (var l = 0; l < LANDMASSES.length; l++) {
      landGroup.appendChild(createSvgEl('path', {
        d: polyToPath(LANDMASSES[l]),
        fill: 'url(#cattoLandGrad)',
        stroke: '#16352e',
        'stroke-width': 1.25,
        'stroke-linejoin': 'round'
      }));
    }
    // Antarctica
    landGroup.appendChild(createSvgEl('path', {
      d: polyToPath(ANTARCTICA),
      fill: '#7fa8bf',
      'fill-opacity': '0.32',
      stroke: '#355973',
      'stroke-width': 1
    }));
    svg.appendChild(landGroup);

    // Golden dashed travel route connecting unlocked countries 1 -> 2 -> ... -> reached
    if (reached >= 2) {
      var routeParts = [];
      for (var r = 0; r < reached; r++) {
        var rPt = project(countries[r].lon, countries[r].lat);
        routeParts.push((r === 0 ? 'M' : 'L') + rPt[0] + ',' + rPt[1]);
      }
      svg.appendChild(createSvgEl('path', {
        d: routeParts.join(' '),
        class: 'world-map-route',
        fill: 'none',
        stroke: '#ffd84d',
        'stroke-width': 2,
        'stroke-dasharray': '5 4',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: '0.88',
        'pointer-events': 'none'
      }));
    }

    // 3. Country detail bar & passport grid references
    var detailBar = document.createElement('div');
    detailBar.className = 'world-map-detail';

    var passportGrid = document.createElement('div');
    passportGrid.className = 'world-map-passport';

    var pinEls = {};
    var cardEls = {};
    var selectedLevel = reached > 0 ? reached : (totalCount > 0 ? 1 : 0);

    function selectCountry(country) {
      if (!country) return;
      selectedLevel = country.level;

      // Update pin & passport highlights
      for (var i = 0; i < countries.length; i++) {
        var lvl = countries[i].level;
        if (pinEls[lvl]) {
          pinEls[lvl].classList.toggle('selected', lvl === selectedLevel);
        }
        if (cardEls[lvl]) {
          cardEls[lvl].classList.toggle('selected', lvl === selectedLevel);
        }
      }

      var unlocked = country.level <= reached;
      detailBar.innerHTML = '';
      detailBar.className = 'world-map-detail ' + (unlocked ? 'unlocked' : 'locked');

      if (unlocked) {
        var flagCanvas = document.createElement('canvas');
        flagCanvas.width = 48;
        flagCanvas.height = 32;
        flagCanvas.className = 'world-map-detail-flag';
        drawMiniFlag(flagCanvas, country.countryCode);

        var info = document.createElement('div');
        info.className = 'world-map-detail-info';

        var title = document.createElement('div');
        title.className = 'world-map-detail-title';
        title.textContent = 'Level ' + country.level + ' • ' + country.name;

        var sub = document.createElement('div');
        sub.className = 'world-map-detail-sub';
        sub.textContent = country.subtitle || '';

        var badges = document.createElement('div');
        badges.className = 'world-map-detail-badges';

        var doneBadge = document.createElement('span');
        doneBadge.className = 'world-map-badge visited';
        doneBadge.textContent = '✓ Procestováno';
        badges.appendChild(doneBadge);

        if (country.isMountain) {
          var mtnBadge = document.createElement('span');
          mtnBadge.className = 'world-map-badge mountain';
          mtnBadge.textContent = '🎿 Horská země';
          badges.appendChild(mtnBadge);
        }

        info.appendChild(title);
        if (country.subtitle) info.appendChild(sub);
        info.appendChild(badges);

        detailBar.appendChild(flagCanvas);
        detailBar.appendChild(info);
      } else {
        var lockIcon = document.createElement('div');
        lockIcon.className = 'world-map-detail-lock';
        lockIcon.textContent = '🔒';

        var lockText = document.createElement('div');
        lockText.className = 'world-map-detail-info';
        lockText.textContent =
          '🔒 Level ' + country.level + ' • ' + country.name +
          ' — Dosáhni Levelu ' + country.level + ' pro odemknutí!';

        detailBar.appendChild(lockIcon);
        detailBar.appendChild(lockText);
      }
    }

    // Plot all 50 country pins (locked first so unlocked pins sit cleanly on top)
    var pinsGroup = createSvgEl('g', { class: 'world-map-pins' });

    function appendPin(country) {
      var pt = project(country.lon, country.lat);
      var unlocked = country.level <= reached;
      var isCurrent = unlocked && country.level === reached;

      var g = createSvgEl('g', {
        class: 'world-map-pin ' + (unlocked ? 'unlocked' : 'locked') + (isCurrent ? ' current' : ''),
        transform: 'translate(' + pt[0] + ',' + pt[1] + ')',
        tabindex: '0',
        role: 'button',
        'data-level': country.level,
        'data-code': country.countryCode,
        'aria-label': (unlocked ? '' : 'Zamčeno: ') + 'Level ' + country.level + ' ' + country.name
      });

      var titleEl = createSvgEl('title');
      titleEl.textContent = (unlocked ? '✓ ' : '🔒 ') + 'Level ' + country.level + ' • ' + country.name;
      g.appendChild(titleEl);

      // Generous invisible touch/click target
      g.appendChild(createSvgEl('circle', {
        r: 10,
        fill: 'transparent'
      }));

      if (unlocked) {
        g.appendChild(createSvgEl('circle', {
          r: isCurrent ? 9.5 : 7.2,
          fill: isCurrent ? 'rgba(255, 224, 71, 0.36)' : 'rgba(255, 210, 77, 0.24)',
          class: 'world-map-pin-halo'
        }));
        g.appendChild(createSvgEl('circle', {
          r: isCurrent ? 5.2 : 4.2,
          fill: isCurrent ? '#fff078' : '#ffd24d',
          stroke: '#161b33',
          'stroke-width': 1.4,
          class: 'world-map-pin-dot'
        }));
      } else {
        g.appendChild(createSvgEl('circle', {
          r: 4,
          fill: '#2b3654',
          stroke: '#7e8db3',
          'stroke-width': 1.1,
          class: 'world-map-pin-dot'
        }));
        // Tiny lock shackle/dot indicator
        g.appendChild(createSvgEl('rect', {
          x: -1.6, y: -1.1, width: 3.2, height: 2.5, rx: 0.5,
          fill: '#9aa8cc'
        }));
      }

      g.addEventListener('click', function () {
        selectCountry(country);
      });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectCountry(country);
        }
      });

      pinEls[country.level] = g;
      pinsGroup.appendChild(g);
    }

    var idx;
    for (idx = 0; idx < countries.length; idx++) {
      if (countries[idx].level > reached) appendPin(countries[idx]);
    }
    for (idx = 0; idx < countries.length; idx++) {
      if (countries[idx].level <= reached) appendPin(countries[idx]);
    }
    svg.appendChild(pinsGroup);
    svgWrap.appendChild(svg);
    wrap.appendChild(svgWrap);

    // Detail bar sits right below the map
    wrap.appendChild(detailBar);

    // Compact 50-Country Passport Grid
    for (idx = 0; idx < countries.length; idx++) {
      (function (country) {
        var unlocked = country.level <= reached;
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'passport-item ' + (unlocked ? 'unlocked' : 'locked');
        card.setAttribute('data-level', String(country.level));
        card.setAttribute('data-code', country.countryCode);

        var num = document.createElement('span');
        num.className = 'passport-num';
        num.textContent = '#' + country.level;
        card.appendChild(num);

        if (unlocked) {
          var miniCanvas = document.createElement('canvas');
          miniCanvas.width = 24;
          miniCanvas.height = 16;
          miniCanvas.className = 'passport-flag';
          drawMiniFlag(miniCanvas, country.countryCode);
          card.appendChild(miniCanvas);
        } else {
          var lockSpan = document.createElement('span');
          lockSpan.className = 'passport-lock';
          lockSpan.textContent = '🔒';
          card.appendChild(lockSpan);
        }

        var label = document.createElement('span');
        label.className = 'passport-name';
        label.textContent = country.name;
        card.appendChild(label);

        card.addEventListener('click', function () {
          selectCountry(country);
        });

        cardEls[country.level] = card;
        passportGrid.appendChild(card);
      })(countries[idx]);
    }
    wrap.appendChild(passportGrid);

    containerEl.appendChild(wrap);

    // Select initial country
    if (countries.length > 0) {
      var initial = countries[Math.max(0, Math.min(countries.length - 1, selectedLevel - 1))];
      selectCountry(initial);
    }
  }

  global.Catto.WorldMap = {
    render: render,
    project: project
  };
})(typeof window !== 'undefined' ? window : globalThis);
