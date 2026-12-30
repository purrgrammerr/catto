(function () {
  'use strict';

  window.Catto = window.Catto || {};

  // Offscreen canvas sprite cache for ultra-crisp pixel art
  var spriteCache = {};

  function buildSpriteCanvas(key, matrix, palette) {
    if (spriteCache[key]) return spriteCache[key];
    var h = matrix.length;
    var w = matrix[0].length;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (var y = 0; y < h; y++) {
      var row = matrix[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        var col = palette[ch];
        if (col) {
          g.fillStyle = col;
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    spriteCache[key] = c;
    return c;
  }

  function drawCached(ctx, canvas, x, y, w, h) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.restore();
  }

  // =========================================================================
  // CAT SPRITES (20x16 ginger-and-cream tabby pixel cat facing RIGHT)
  // =========================================================================
  var CAT_PALETTE = {
    'K': '#26140c', // dark brown outline
    'O': '#f58b2a', // main ginger fur
    'L': '#ffb85c', // bright ginger highlight
    'D': '#c45a16', // tabby stripe / dark ginger
    'C': '#fff3d8', // soft cream belly / muzzle / paws
    'S': '#e6d2b0', // shaded cream
    'P': '#ff8ea8', // cute pink inner ear & nose
    'E': '#1a1210', // eye pupil
    'G': '#4be36d', // bright emerald iris
    'W': '#ffffff', // eye shine / whisker highlight
    'R': '#ff4b5c'  // hurt blush / ouch accent
  };

  var CAT_FRAMES = {
    run0: [
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '.........KPKKKKPK...',
      '........KOOLOODOK...',
      '..KK....KOEWOOEWOK..',
      '.KOK....KOGWOOGWOK..',
      '.KDK...KOOCCCPCCK...',
      '..KOKKKOODOOOCCKW...',
      '...KOOODLOOOOOOK....',
      '...KOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KOCSKKKSOCK.....',
      '...KCKK....KKCK.....',
      '..KCK........KCK....',
      '..KK..........KK....',
      '....................'
    ],
    run1: [
      '....................',
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '...KK....KPKKKKPK...',
      '..KOK...KOOLOODOK...',
      '..KDK...KOEWOOEWOK..',
      '...KOK..KOGWOOGWOK..',
      '...KOOKKOOCCCPCCK...',
      '...KOOODLOOOOCCKW...',
      '...KOOOOOODLOOOK....',
      '....KOCCCCCCCOOK....',
      '.....KCSKKKSCCK.....',
      '.....KCK...KCK......',
      '.....KCK...KCK......',
      '......KK....KK......',
      '....................'
    ],
    run2: [
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '.........KPKKKKPK...',
      '........KOOLOODOK...',
      '........KOEWOOEWOK..',
      '.KK.....KOGWOOGWOK..',
      'KOK....KOOCCCPCCK...',
      '.KOKKKKOODOOOCCKW...',
      '..KOOOODLOOOOOOK....',
      '...KOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KKOCKKKCSOK.....',
      '.....KCK..KCK.......',
      '....KCK....KCK......',
      '....KK......KK......',
      '....................'
    ],
    run3: [
      '....................',
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '.........KPKKKKPK...',
      '..KK....KOOLOODOK...',
      '.KOK....KOEWOOEWOK..',
      '.KDK....KOGWOOGWOK..',
      '..KOKKKOOOCCCPCCK...',
      '...KOOODLOOOOCCKW...',
      '...KOOOOOODLOOOK....',
      '....KOCCCCCCCOOK....',
      '....KCSKKKKKCSK.....',
      '...KCK......KCK.....',
      '....KK......KK......',
      '....................',
      '....................'
    ],
    jump: [
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '.........KPKKKKPK...',
      '........KOOLOODOK...',
      '........KOEWOOEWOK..',
      '........KOGWOOGWOK..',
      '.......KOOCCCPCCK...',
      '....KKKOODOOOCCKW...',
      '...KOOODLOOOOOOKCK..',
      '..KOOOOOOODLOOOKCK..',
      '.KOKOOCCCCCCCCKK....',
      '.KDK.KCSKKKKKK......',
      'KOK.KCK.............',
      'KK..KCK.............',
      '.....KK.............',
      '....................'
    ],
    fall: [
      '..KK......KK...KK...',
      '.KOK.....KOKK.KKOK..',
      '.KDK.....KPKKKKPK...',
      '..KOK...KOOLOODOK...',
      '..KOK...KOEWOOEWOK..',
      '...KOK..KOGWOOGWOK..',
      '...KOOKKOOCCCPCCK...',
      '...KOOODLOOOOCCKW...',
      '...KOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KCSKKKKKCSK.....',
      '...KCK.......KCK....',
      '..KCK.........KCK...',
      '..KCK.........KCK...',
      '...KK.........KK....',
      '....................'
    ],
    hurt: [
      '....................',
      '........KK.....KK...',
      '.......KOKK...KKOK..',
      '........KPKKKKPK....',
      '..KK...KOOLOODOK....',
      '.KOK...KOKOKKOKOK...',
      '..KOK..KORKOORKOK...',
      '...KOKKOOCCCPCCK....',
      '...KOOODLOOOOCCK....',
      '..KOOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KCSKKKKKCSK.....',
      '...KCK.......KCK....',
      '...KK.........KK....',
      '....................',
      '....................'
    ],
    idle0: [
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '.........KPKKKKPK...',
      '........KOOLOODOK...',
      '..KK....KOEWOOEWOK..',
      '.KOK....KOGWOOGWOK..',
      '.KDK...KOOCCCPCCK...',
      '..KOKKKOODOOOCCKW...',
      '...KOOODLOOOOOOK....',
      '...KOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KCSKKKKKCSK.....',
      '....KCK.....KCK.....',
      '....KCK.....KCK.....',
      '....KKK.....KKK.....',
      '....................'
    ],
    idle1: [
      '....................',
      '..........KK...KK...',
      '.........KOKK.KKOK..',
      '...KK....KPKKKKPK...',
      '..KOK...KOOLOODOK...',
      '..KDK...KOOKKOOKOK..',
      '...KOK.KOOCCCPCCK...',
      '...KOOKKOODOOCCKW...',
      '...KOOODLOOOOOOK....',
      '...KOOOOOODLOOOK....',
      '...KOOCCCCCCCOOK....',
      '....KCSKKKKKCSK.....',
      '....KCK.....KCK.....',
      '....KCK.....KCK.....',
      '....KKK.....KKK.....',
      '....................'
    ]
  };

  function drawCat(ctx, x, y, w, h, state, animTime) {
    var t = animTime || 0;
    var key = 'idle0';
    if (state === 'run') {
      key = 'run' + (Math.floor(t * 11) % 4);
    } else if (state === 'jump') {
      key = 'jump';
    } else if (state === 'fall') {
      key = 'fall';
    } else if (state === 'hurt') {
      key = 'hurt';
    } else {
      // Gentle idle blink every ~3 seconds
      var cycle = t % 3.2;
      key = (cycle > 2.95) ? 'idle1' : 'idle0';
    }
    var sprite = buildSpriteCanvas('cat_' + key, CAT_FRAMES[key], CAT_PALETTE);
    drawCached(ctx, sprite, x, y, w, h);
  }

  // =========================================================================
  // MOUSE SPRITES (14x10 cute mini mouse, normal gray & shimmering golden)
  // =========================================================================
  var MOUSE_GRAY_PALETTE = {
    'K': '#232634', // outline
    'B': '#9aa4b8', // gray body
    'L': '#cfd8e8', // light highlight
    'D': '#687185', // shadow
    'P': '#ff8eb3', // pink ear / nose / tail
    'R': '#ffbfd4', // light pink inner ear
    'E': '#11121a', // eye
    'W': '#ffffff'  // eye sparkle
  };

  var MOUSE_GOLD_PALETTE = {
    'K': '#593300', // warm brown-gold outline
    'B': '#ffd22b', // bright gold body
    'L': '#fff6a8', // gleaming highlight
    'D': '#d68900', // rich amber shadow
    'P': '#ff77aa', // rosy pink ear / nose / tail
    'R': '#ffd6e7', // soft pink inner ear
    'E': '#1e1000', // eye
    'W': '#ffffff'  // bright shine
  };

  var MOUSE_FRAMES = [
    [
      '.......KK.....',
      '......KPRK....',
      '......KPPKK...',
      '.KK..KLLBBBK..',
      'KPKKKLBBBBWKK.',
      '.KKKBBBBBBBEPK',
      '...KBBBBBBBPK.',
      '...KDDDDDDKK..',
      '....KK...KK...',
      '..............'
    ],
    [
      '..............',
      '.......KK.....',
      '......KPRK....',
      'KK....KPPKK...',
      '.PK.KKLLBBBK..',
      '..KKKLBBBBWKK.',
      '...KBBBBBBBEPK',
      '...KDDDDDDDPK.',
      '.....KK.KK....',
      '..............'
    ]
  ];

  function drawMouse(ctx, x, y, w, h, isGolden, animTime) {
    var t = animTime || 0;
    var frame = Math.floor(t * 10) % 2;
    var pal = isGolden ? MOUSE_GOLD_PALETTE : MOUSE_GRAY_PALETTE;
    var key = (isGolden ? 'mouse_gold_' : 'mouse_gray_') + frame;
    var sprite = buildSpriteCanvas(key, MOUSE_FRAMES[frame], pal);

    // Subtle golden aura & animated pixel sparkles when golden
    if (isGolden) {
      ctx.save();
      var pulse = 0.22 + 0.14 * Math.sin(t * 8);
      ctx.fillStyle = 'rgba(255, 224, 71, ' + pulse.toFixed(3) + ')';
      var cx = x + w * 0.5;
      var cy = y + h * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(w, h) * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCached(ctx, sprite, x, y, w, h);

    if (isGolden) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      var px = Math.max(2, Math.round(w / 10));
      var phase = Math.floor(t * 8) % 4;
      var sparkles = [
        { ox: 0.15, oy: 0.10, p: 0 },
        { ox: 0.88, oy: 0.12, p: 1 },
        { ox: 0.55, oy: -0.10, p: 2 },
        { ox: 0.95, oy: 0.72, p: 3 }
      ];
      for (var i = 0; i < sparkles.length; i++) {
        var sp = sparkles[i];
        var active = ((phase + sp.p) % 2) === 0;
        var sx = Math.round(x + sp.ox * w);
        var sy = Math.round(y + sp.oy * h);
        ctx.fillStyle = active ? '#ffffff' : '#ffe45c';
        ctx.fillRect(sx, sy, px, px);
        if (active) {
          ctx.fillStyle = 'rgba(255, 245, 160, 0.85)';
          ctx.fillRect(sx - px, sy, px, px);
          ctx.fillRect(sx + px, sy, px, px);
          ctx.fillRect(sx, sy - px, px, px);
          ctx.fillRect(sx, sy + px, px, px);
        }
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // OBSTACLE SPRITES (16 distinct pixel-art types)
  // =========================================================================
  var OBSTACLE_DATA = {
    box: {
      palette: {
        'K': '#361e0c',
        'W': '#c88342',
        'L': '#e6a863',
        'D': '#965a24',
        'N': '#575c6b'
      },
      frames: [[
        'KKKKKKKKKKKKKK',
        'KLLLLLLLLLLLLK',
        'KLNKWWWWWWKNLK',
        'KLKKWWWWWKKWLK',
        'KLWKKWWWKKWWLK',
        'KLWWKKWKKWWWLK',
        'KLWWWKKKWWWWLK',
        'KLWWWKKKWWWWLK',
        'KLWWKKWKKWWWLK',
        'KLWKKWWWKKWWLK',
        'KLKKWWWWWKKWLK',
        'KLNKDDDDDDKNLK',
        'KDDDDDDDDDDDDK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    bush: {
      palette: {
        'K': '#143318',
        'G': '#2fa83e',
        'L': '#69d959',
        'D': '#1d7329',
        'R': '#ff4757',
        'Y': '#ffd93d'
      },
      frames: [[
        '.....KKKK.....',
        '...KKLLLLKK...',
        '..KLLGGGGLLK..',
        '.KLGGRGGLLGLK.',
        'KKGGGGGGLGGLKK',
        'KLGGLGGLGGYGGK',
        'KGGGGGGGGGGGGK',
        'KGGRGGGGGGGRGK',
        'KDDGGDGGDGGDDK',
        'KDDDDDDDDDDDDK',
        '.KKKKKKKKKKKK.'
      ]]
    },

    fence: {
      palette: {
        'K': '#382a22',
        'W': '#f5efe6',
        'L': '#ffffff',
        'S': '#cfc3b4',
        'N': '#7a6c60'
      },
      frames: [[
        '..KK....KK....',
        '.KLWK..KLWK...',
        '.KLWK..KLWK...',
        'KKLWKKKKLWKKKK',
        'KLWWWWWWWWWWWK',
        'KSWNWSSSWNWSWK',
        'KKLWKKKKLWKKKK',
        '.KLWK..KLWK...',
        '.KLWK..KLWK...',
        'KKLWKKKKLWKKKK',
        'KLWWWWWWWWWWWK',
        'KSWNWSSSWNWSWK',
        'KKLWKKKKLWKKKK',
        '.KSWK..KSWK...'
      ]]
    },

    mushroom: {
      palette: {
        'K': '#2e1616',
        'R': '#e63232',
        'L': '#ff6666',
        'D': '#a61b22',
        'W': '#fff7eb',
        'C': '#f2dfc4',
        'S': '#cfb693'
      },
      frames: [[
        '....KKKKKK....',
        '..KKRRWWRRKK..',
        '.KLRRRWWRRRLK.',
        'KLRWWWRRRRWWLK',
        'KRRWWWRRRRWWKK',
        'KRRRRRRRRRDRRK',
        'KDDDDDDDDDDDDK',
        '.KKKKKKKKKKKK.',
        '....KCCCCK....',
        '....KCCCSK....',
        '....KCCCSK....',
        '...KCCCCSSK...',
        '...KKKKKKKK...'
      ]]
    },

    stump: {
      palette: {
        'K': '#29170b',
        'T': '#e8c189',
        'R': '#b5844a',
        'B': '#7d4b24',
        'L': '#9e6334',
        'D': '#543014',
        'G': '#4ec940'
      },
      frames: [[
        '...........KK.',
        '..........KGGK',
        '..KKKKKKKKKKK.',
        '.KTTRRTTTTTK..',
        '.KTTTRRTTTK...',
        '.KKKKKKKKKK...',
        '..KLBBDLBLBK..',
        '..KLBBDLBBBK..',
        '..KBBBDLBBBK..',
        '.KKBBBDLBBBKK.',
        'KLBBBBDDDBBBDK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    trashcan: {
      palette: {
        'K': '#1d222b',
        'M': '#8d99ae',
        'L': '#c7d1e0',
        'D': '#586375',
        'H': '#39414f'
      },
      frames: [[
        '....KKKKKK....',
        '...KHHHHHHK...',
        '.KKKKKKKKKKKK.',
        'KLLLLLLLLLLLLK',
        'KKKKKKKKKKKKKK',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KLMDMDMDMDMK.',
        '.KDDDDDDDDDDK.',
        '.KKKKKKKKKKKK.'
      ]]
    },

    hydrant: {
      palette: {
        'K': '#2b0d11',
        'R': '#e62e3d',
        'L': '#ff6b78',
        'D': '#9e1924',
        'Y': '#ffd166',
        'S': '#c4c9d4'
      },
      frames: [[
        '.....KKKK.....',
        '....KLLLLK....',
        '...KLRRRRDK...',
        '..KKKKKKKKKK..',
        '..KLLLLLLLLK..',
        'KKKLRRYYRRDKKK',
        'KSLRRRRRRRDSK.',
        'KKKLRRRRRRDKKK',
        '...KLRRRRDK...',
        '...KLRRRRDK...',
        '...KLRRRRDK...',
        '..KLLRRRRDDK..',
        '.KDDDDDDDDDDK.',
        '.KKKKKKKKKKKK.'
      ]]
    },

    cactus: {
      palette: {
        'K': '#113019',
        'G': '#2ca84b',
        'L': '#63d96b',
        'D': '#1c7333',
        'P': '#ff6b9d',
        'Y': '#ffe066'
      },
      frames: [[
        '.....KPK......',
        '....KPYPK.....',
        '....KKKKK.....',
        '....KLGGK..KK.',
        '.KK.KLGDK.KGGK',
        'KGGKKLGDK.KGDK',
        'KGDKKLGDK.KGDK',
        'KGDKKLGDKKKGDK',
        'KGGDDLGDGGDDK.',
        '.KKKKLGDKKKK..',
        '....KLGDK.....',
        '....KLGDK.....',
        '....KLGDK.....',
        '....KLGDK.....',
        '...KLLGDDK....',
        '...KKKKKKK....'
      ]]
    },

    rock: {
      palette: {
        'K': '#21242e',
        'G': '#7b8499',
        'L': '#b1bacf',
        'D': '#4e5566',
        'S': '#383d4a'
      },
      frames: [[
        '.....KKKK.....',
        '...KKLLLLKK...',
        '..KLLGGGGGLK..',
        '.KLGGGGGGDDLK.',
        '.KGGGDGGDDDDK.',
        'KLLGDDGGDDSSDK',
        'KGGDDDGGDSSSSK',
        'KDDDDDDDDSSSSK',
        'KSSSSSSSSSSSSK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    snowdrift: {
      palette: {
        'K': '#3c6382',
        'W': '#ffffff',
        'L': '#e3f6ff',
        'B': '#9ad6f5',
        'D': '#68b2db'
      },
      frames: [[
        '.....KKKK.....',
        '...KKWWWWKK...',
        '..KWWWWWWWWK..',
        '.KWWWWWWLLWWK.',
        '.KWWWWWLLLLBK.',
        'KWWWWLLLLBBBDK',
        'KWWLLLLBBBBDDK',
        'KLLLLBBBBDDDDK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    icicle: {
      palette: {
        'K': '#1b4965',
        'W': '#ffffff',
        'C': '#90e0ef',
        'B': '#48cae4',
        'D': '#0096c7'
      },
      frames: [[
        '......KK......',
        '.....KWWK.....',
        '.....KWCK.....',
        '..KK.KWCK.....',
        '.KWWKKWCBK.KK.',
        '.KWCKKWCBKKWWK',
        '.KWCBKWCBKKWCK',
        '.KWCBKWCDKKWBK',
        'KKWCBKWCDKKBDK',
        'KWWCBKWCDKWBDK',
        'KCCBBKBDDKBDDK',
        'KDDDDDDDDDDDDK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    crystal: {
      palette: {
        'K': '#2b0d47',
        'M': '#e040fb',
        'L': '#ffb3ff',
        'D': '#8e24aa',
        'C': '#40f5ff',
        'W': '#ffffff'
      },
      frames: [[
        '......KK......',
        '.....KWLK.....',
        '.....KLMK.....',
        '..KK.KLMK.....',
        '.KWCKKLMDK.KK.',
        '.KCMKKLMDKKWLK',
        '.KCMDKLMDKKLMK',
        '.KCMDKLMDKKMDK',
        'KKCMDKLMDKKMDK',
        'KWCMDKLMDKLMDK',
        'KCMDDKMDDKMDDK',
        'KDDDDDDDDDDDDK',
        'KKKKKKKKKKKKKK'
      ]]
    },

    // Aerial obstacles (2-frame animated!)
    bird: {
      palette: {
        'K': '#1c1d2b',
        'B': '#3b9eff',
        'L': '#8cd0ff',
        'D': '#1f64b8',
        'Y': '#ffd13b',
        'W': '#ffffff',
        'R': '#ff5c5c'
      },
      frames: [
        [
          '.....KKK......',
          '....KLLLK.....',
          '....KBBBK.....',
          '..KKKBBBK.....',
          '.KWLKBBBBKK...',
          'KYYKBBBBBBBK..',
          '.KKKBBBBBBBDK.',
          '...KRRRRBBDDKK',
          '....KKKKKKDDK.',
          '..........KK..'
        ],
        [
          '..............',
          '..............',
          '..KKK.........',
          '.KWLKBBBBKK...',
          'KYYKBBBBBBBK..',
          '.KKKBBLLBBBDK.',
          '...KRRLLBBDDKK',
          '....KKBBKKDDK.',
          '.....KDDK.KK..',
          '......KK......'
        ]
      ]
    },

    bat: {
      palette: {
        'K': '#160d24',
        'P': '#593380',
        'L': '#8856b8',
        'D': '#341c4d',
        'Y': '#ffe047',
        'W': '#ffffff'
      },
      frames: [
        [
          'KK..........KK',
          'KPK..K..K..KPK',
          'KLPKKPKKPKKPLK',
          'KLLPPPLPPPLLLK',
          '.KPPPYPPYPPPK.',
          '..KKPPWWPPKK..',
          '....KDDDDK....',
          '.....KKKK.....'
        ],
        [
          '.....K..K.....',
          '....KPKKPK....',
          '...KPPPLPPK...',
          '.KKPPYPPYPPKK.',
          'KLLPPPWWPPPLLK',
          'KPPKDDDDDDKPPK',
          'KDK..KKKK..KDK',
          'KK..........KK'
        ]
      ]
    },

    plane: {
      palette: {
        'K': '#1e2433',
        'R': '#e83f48',
        'L': '#ff7a80',
        'W': '#f0f5ff',
        'C': '#6be0ff',
        'Y': '#ffd447',
        'G': '#a3b1c6'
      },
      frames: [
        [
          '........KKKK..',
          '.......KLLLLK.',
          '..K....KRRRRK.',
          '.KYKK..KKRKK..',
          'KGYKWWKCCKKKK.',
          '.KYKRRRRRRRRWK',
          '..K.KRRRRRRWWK',
          '.....KKKKKKK..',
          '......K..K....'
        ],
        [
          '........KKKK..',
          '.......KLLLLK.',
          '.......KRRRRK.',
          '.K.KK..KKRKK..',
          'KGYKWWKCCKKKK.',
          '.K.KRRRRRRRRWK',
          '....KRRRRRRWWK',
          '.....KKKKKKK..',
          '......K..K....'
        ]
      ]
    },

    ufo: {
      palette: {
        'K': '#151226',
        'C': '#66f7ff',
        'W': '#e8ffff',
        'G': '#57f26b',
        'M': '#949eb8',
        'L': '#cfd8eb',
        'D': '#576078',
        'P': '#ff4fd8',
        'Y': '#ffe44d'
      },
      frames: [
        [
          '.....KKKK.....',
          '...KKCWWCKK...',
          '..KCCGGGGCCK..',
          '..KCCGGGGCCK..',
          '.KKLLLLLLLLKK.',
          'KMMYMMMPMMYMMK',
          'KDDDDDDDDDDDDK',
          '.KKKKKKKKKKKK.',
          '....C....C....'
        ],
        [
          '.....KKKK.....',
          '...KKCWWCKK...',
          '..KCCGGGGCCK..',
          '..KCCGGGGCCK..',
          '.KKLLLLLLLLKK.',
          'KMMPMMMYMMPMMK',
          'KDDDDDDDDDDDDK',
          '.KKKKKKKKKKKK.',
          '..C...CC...C..'
        ]
      ]
    }
  };

  function drawObstacle(ctx, x, y, w, h, type, animTime) {
    var t = animTime || 0;
    var data = OBSTACLE_DATA[type] || OBSTACLE_DATA.box;
    var frameIdx = 0;
    if (data.frames.length > 1) {
      var rate = (type === 'plane') ? 14 : 7;
      frameIdx = Math.floor(t * rate) % data.frames.length;
    }

    // Subtle glow for crystal & ufo
    if (type === 'crystal' || type === 'ufo') {
      ctx.save();
      var glowAlpha = 0.18 + 0.10 * Math.sin(t * 6);
      ctx.fillStyle = (type === 'crystal')
        ? 'rgba(224, 64, 251, ' + glowAlpha.toFixed(3) + ')'
        : 'rgba(102, 247, 255, ' + glowAlpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var sprite = buildSpriteCanvas('obs_' + type + '_' + frameIdx, data.frames[frameIdx], data.palette);
    drawCached(ctx, sprite, x, y, w, h);
  }

  // =========================================================================
  // HEART ICON (11x10 crisp pixel heart)
  // =========================================================================
  var HEART_FULL_PALETTE = {
    'K': '#4a0b1a',
    'R': '#ff3659',
    'L': '#ff8aa0',
    'W': '#ffe8ee',
    'D': '#bd1536'
  };

  var HEART_EMPTY_PALETTE = {
    'K': '#2d263b',
    'R': '#49405c',
    'L': '#5c5273',
    'W': '#5c5273',
    'D': '#39314a'
  };

  var HEART_MATRIX = [
    '.KKK...KKK.',
    'KLRRK.KRRDK',
    'KLWWRKRRRRK',
    'KLWRRRRRRDK',
    'KRRRRRRRRDK',
    '.KRRRRRRDK.',
    '..KRRRRDK..',
    '...KRRDK...',
    '....KDK....',
    '.....K.....'
  ];

  function drawHeart(ctx, x, y, size, full) {
    var key = full ? 'heart_full' : 'heart_empty';
    var pal = full ? HEART_FULL_PALETTE : HEART_EMPTY_PALETTE;
    var sprite = buildSpriteCanvas(key, HEART_MATRIX, pal);
    drawCached(ctx, sprite, x, y, size, Math.round(size * (10 / 11)));
  }

  window.Catto.Sprites = {
    drawCat: drawCat,
    drawMouse: drawMouse,
    drawObstacle: drawObstacle,
    drawHeart: drawHeart
  };
})();
