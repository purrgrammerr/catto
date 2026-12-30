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

  function buildOutlinedSpriteCanvas(key, matrix, palette, outlineColor) {
    if (spriteCache[key]) return spriteCache[key];
    var h = matrix.length;
    var w = matrix[0].length;
    var c = document.createElement('canvas');
    c.width = w + 2;
    c.height = h + 2;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    function isFilled(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      var ch = matrix[y][x];
      return ch !== '.' && ch !== ' ' && !!palette[ch];
    }

    // 1px bright pixel contour directly around the silhouette (4-connected)
    g.fillStyle = outlineColor;
    for (var oy = -1; oy <= h; oy++) {
      for (var ox = -1; ox <= w; ox++) {
        if (isFilled(ox, oy)) continue;
        if (isFilled(ox - 1, oy) || isFilled(ox + 1, oy) || isFilled(ox, oy - 1) || isFilled(ox, oy + 1)) {
          g.fillRect(ox + 1, oy + 1, 1, 1);
        }
      }
    }

    // Draw sprite pixels inside the contour
    for (var y = 0; y < h; y++) {
      var row = matrix[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        var col = palette[ch];
        if (col) {
          g.fillStyle = col;
          g.fillRect(x + 1, y + 1, 1, 1);
        }
      }
    }
    spriteCache[key] = c;
    return c;
  }

  function buildRedOutlinedSprite(key, matrix, palette) {
    return buildOutlinedSpriteCanvas(key, matrix, palette, '#ff3b5c');
  }

  function drawCached(ctx, canvas, x, y, w, h) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.restore();
  }

  // =========================================================================
  // CAT SPRITES (20x16 pixel cat facing RIGHT — 4 skins + Tomcat partner!)
  // =========================================================================
  var CAT_PALETTES = {
    ginger: {
      'K': '#26140c', 'O': '#f58b2a', 'L': '#ffb85c', 'D': '#c45a16',
      'C': '#fff3d8', 'S': '#e6d2b0', 'P': '#ff8ea8', 'E': '#1a1210',
      'G': '#4be36d', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    black: {
      'K': '#090910', 'O': '#272a3b', 'L': '#444963', 'D': '#161824',
      'C': '#41465e', 'S': '#2f3347', 'P': '#ff8eb3', 'E': '#0d0d14',
      'G': '#ffd95a', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    white: {
      'K': '#3c4054', 'O': '#f7f9ff', 'L': '#ffffff', 'D': '#d5dcf0',
      'C': '#ffffff', 'S': '#dce3f5', 'P': '#ff99bb', 'E': '#181c2e',
      'G': '#56c2ff', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    calico: {
      'K': '#261914', 'O': '#fff7eb', 'L': '#ff9c3b', 'D': '#2e262b',
      'C': '#ffffff', 'S': '#e6dac8', 'P': '#ff8ea8', 'E': '#141010',
      'G': '#5ce1a6', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    tomcat: {
      'K': '#101422', 'O': '#46516e', 'L': '#6f7ea3', 'D': '#2b3347',
      'C': '#f2f6ff', 'S': '#cfd9ed', 'P': '#ff8ea8', 'E': '#10121a',
      'G': '#66e0ff', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    siamese: {
      'K': '#3b2316', 'O': '#f2e6d0', 'L': '#fff6e6', 'D': '#593825',
      'C': '#6b452e', 'S': '#3b2316', 'P': '#d98c8c', 'E': '#101828',
      'G': '#4dc3ff', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    sakura: {
      'K': '#591c3b', 'O': '#ffd1e3', 'L': '#ff9ec4', 'D': '#e8649b',
      'C': '#fff5f9', 'S': '#f5bfd4', 'P': '#ff77aa', 'E': '#1f101a',
      'G': '#5ce1a6', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    cosmic: {
      'K': '#14082b', 'O': '#46247a', 'L': '#7c4dff', 'D': '#2c1354',
      'C': '#66f7ff', 'S': '#3bb8d9', 'P': '#ff77e9', 'E': '#0d061c',
      'G': '#ffe047', 'W': '#ffffff', 'R': '#ff4b5c'
    },
    golden: {
      'K': '#593300', 'O': '#ffd22b', 'L': '#fff3a1', 'D': '#d68900',
      'C': '#fff9d6', 'S': '#f0c44d', 'P': '#ff8eb3', 'E': '#1c1000',
      'G': '#4be36d', 'W': '#ffffff', 'R': '#ff4b5c'
    }
  };

  var CAT_PALETTE = CAT_PALETTES.ginger;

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

  var BOW_PALETTE = {
    'K': '#4a0d26',
    'P': '#ff4f93',
    'L': '#ff9ec8',
    'D': '#c42364',
    'W': '#ffe8f3'
  };

  var BOW_MATRIX = [
    '.KK...KK.',
    'KLPKKKPLK',
    'KWPKDKPWK',
    'KPPKKKPPK',
    '.KPK.KPK.',
    '.KK...KK.'
  ];

  function drawCatAccessory(ctx, x, y, w, h, accessory, animTime) {
    if (!accessory || accessory === 'none') return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var t = animTime || 0;
    var px = Math.max(2, Math.round(w / 20));
    var hx = Math.round(x + w * 0.56);
    var hy = Math.round(y - px * 0.5);

    if (accessory === 'bow') {
      // Crisp 9x6 pixel-art ribbon bow neatly positioned near the cat's ear
      var bowSprite = buildSpriteCanvas('acc_bow', BOW_MATRIX, BOW_PALETTE);
      var bw = Math.round(px * 9);
      var bh = Math.round(px * 6);
      ctx.drawImage(bowSprite, Math.round(hx - bw * 0.45), Math.round(y - px * 1.6), bw, bh);
    } else if (accessory === 'crown') {
      // Golden pixel crown
      var cy = Math.round(y - px * 2.2);
      ctx.fillStyle = '#593300';
      ctx.fillRect(hx - px * 2, cy, px * 5, px * 3);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(hx - px * 2 + 1, cy + px, px * 5 - 2, px * 2 - 1);
      ctx.fillRect(hx - px * 2 + 1, cy + 1, px, px);
      ctx.fillRect(hx, cy, px, px * 2);
      ctx.fillRect(hx + px * 2 - 1, cy + 1, px, px);
      ctx.fillStyle = '#ff4b72';
      ctx.fillRect(hx, cy + px + 1, px, px - 1);
    } else if (accessory === 'hat') {
      // Cozy retro explorer hat
      var hatY = Math.round(y - px * 2.4);
      ctx.fillStyle = '#24140b';
      ctx.fillRect(hx - px * 3, hatY + px * 2, px * 7, px + 1);
      ctx.fillRect(hx - px * 2, hatY, px * 5, px * 2);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(hx - px * 2 + 1, hatY + 1, px * 5 - 2, px * 2);
      ctx.fillStyle = '#c47c3e';
      ctx.fillRect(hx - px * 3 + 1, hatY + px * 2, px * 7 - 2, px);
      ctx.fillStyle = '#5ce1a6';
      ctx.fillRect(hx - px * 2 + 1, hatY + px + 1, px * 5 - 2, Math.max(2, Math.round(px * 0.6)));
    } else if (accessory === 'glasses') {
      // Cool retro dark pixel sunglasses with cyan/white shine across the cat's eyes
      var gx = Math.round(x + w * 0.45);
      var gy = Math.round(y + h * 0.25);
      // Frame & temple bar
      ctx.fillStyle = '#0e101c';
      ctx.fillRect(gx - px, gy, px * 9, px);
      // Left & right lenses
      ctx.fillRect(gx, gy, px * 3, px * 2 + Math.round(px * 0.4));
      ctx.fillRect(gx + px * 4, gy, px * 3, px * 2 + Math.round(px * 0.4));
      // Inner dark-tinted lens glass
      ctx.fillStyle = '#1e2742';
      ctx.fillRect(gx + 1, gy + 1, px * 3 - 2, px * 2 - 1);
      ctx.fillRect(gx + px * 4 + 1, gy + 1, px * 3 - 2, px * 2 - 1);
      // Crisp cyan & white diagonal pixel shine
      ctx.fillStyle = '#66f7ff';
      ctx.fillRect(gx + 1, gy + 1, px, px);
      ctx.fillRect(gx + px * 4 + 1, gy + 1, px, px);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx + px, gy + px, Math.max(1, px - 1), Math.max(1, px - 1));
      ctx.fillRect(gx + px * 5, gy + px, Math.max(1, px - 1), Math.max(1, px - 1));
    } else if (accessory === 'scarf') {
      // Cozy striped red-and-cream pixel scarf around the neck with a fluttering tail
      var sx = Math.round(x + w * 0.40);
      var sy = Math.round(y + h * 0.44);
      var flutter = Math.round(Math.sin(t * 10) * (px * 0.6));
      // Fluttering scarf tail behind the neck
      ctx.fillStyle = '#5c0e1c';
      ctx.fillRect(sx - px * 3, sy + flutter, px * 3, px * 2);
      ctx.fillStyle = '#e8384f';
      ctx.fillRect(sx - px * 3 + 1, sy + flutter + 1, px * 3 - 1, px * 2 - 2);
      ctx.fillStyle = '#fff3d8';
      ctx.fillRect(sx - px * 2, sy + flutter + 1, px, px * 2 - 2);
      // Neck wrap
      ctx.fillStyle = '#5c0e1c';
      ctx.fillRect(sx, sy - 1, px * 6, px * 2 + 1);
      ctx.fillStyle = '#e8384f';
      ctx.fillRect(sx + 1, sy, px * 6 - 2, px * 2 - 1);
      // Cozy cream stripes
      ctx.fillStyle = '#fff3d8';
      ctx.fillRect(sx + px, sy, px, px * 2 - 1);
      ctx.fillRect(sx + px * 3, sy, px, px * 2 - 1);
      ctx.fillRect(sx + px * 5 - 1, sy, Math.max(1, px - 1), px * 2 - 1);
    } else if (accessory === 'star') {
      // Glowing floating golden pixel star hovering gently above the cat's head
      var bob = Math.round(Math.sin(t * 5) * px);
      var stX = Math.round(hx);
      var stY = Math.round(y - px * 3.4) + bob;
      // Soft golden glow aura
      var glowAlpha = 0.25 + 0.14 * Math.sin(t * 7);
      ctx.fillStyle = 'rgba(255, 224, 71, ' + glowAlpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(stX + px * 0.5, stY + px * 0.5, px * 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Star dark outline
      ctx.fillStyle = '#593300';
      ctx.fillRect(stX, stY - px * 2, px, px * 5);
      ctx.fillRect(stX - px * 2, stY, px * 5, px);
      ctx.fillRect(stX - px, stY - px, px * 3, px * 3);
      // Bright gold star body
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(stX, stY - px * 2 + 1, px, px * 5 - 2);
      ctx.fillRect(stX - px * 2 + 1, stY, px * 5 - 2, px);
      ctx.fillStyle = '#fff6a8';
      ctx.fillRect(stX - px + 1, stY - px + 1, px * 3 - 2, px * 3 - 2);
      // Sparkling white center
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(stX, stY, px, px);
    }
    ctx.restore();
  }

  function drawCat(ctx, x, y, w, h, state, animTime, skin, accessory) {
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
    var skinId = (skin && CAT_PALETTES[skin]) ? skin : 'ginger';
    var sprite = buildSpriteCanvas('cat_' + skinId + '_' + key, CAT_FRAMES[key], CAT_PALETTES[skinId]);
    drawCached(ctx, sprite, x, y, w, h);

    // Subtle little bandana on Tomcat so he's immediately recognizable as the partner
    if (skinId === 'tomcat') {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      var bx = Math.round(x + w * 0.56);
      var by = Math.round(y + h * 0.48);
      ctx.fillStyle = '#ff6b7a';
      ctx.fillRect(bx, by, Math.round(w * 0.16), Math.max(4, Math.round(h * 0.1)));
      ctx.restore();
    }

    if (accessory && accessory !== 'none') {
      drawCatAccessory(ctx, x, y, w, h, accessory, t);
    }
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
    var outlineCol = isGolden ? '#fff08a' : '#f7fff9';
    var key = (isGolden ? 'mouse_gold_out_' : 'mouse_gray_out_') + frame;
    var sprite = buildOutlinedSpriteCanvas(key, MOUSE_FRAMES[frame], pal, outlineCol);

    // Draw slightly expanded by 1 sprite pixel so the contour wraps cleanly around the silhouette
    var padX = Math.max(1, Math.round(w / 14));
    var padY = Math.max(1, Math.round(h / 10));
    drawCached(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2);

    if (isGolden) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      var px = Math.max(2, Math.round(w / 12));
      var phase = Math.floor(t * 6) % 2;
      var sx1 = Math.round(x + w * 0.14);
      var sy1 = Math.round(y - px * 0.5);
      var sx2 = Math.round(x + w * 0.88);
      var sy2 = Math.round(y + h * 0.12);
      ctx.fillStyle = phase === 0 ? '#ffffff' : '#ffe45c';
      ctx.fillRect(sx1, sy1, px, px);
      ctx.fillStyle = phase === 1 ? '#ffffff' : '#ffe45c';
      ctx.fillRect(sx2, sy2, px, px);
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
      var rate = (type === 'plane') ? 12 : 6;
      frameIdx = Math.floor(t * rate) % data.frames.length;
    }

    var isAerial = (type === 'bird' || type === 'bat' || type === 'plane' || type === 'ufo');

    // Grounded subtle shadow for ground hazards (no circle halo behind aerials!)
    if (!isAerial) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(15, 5, 10, 0.32)';
      ctx.fillRect(Math.round(x) - 2, Math.round(y + h) - 3, Math.round(w) + 4, 6);
      ctx.restore();
    }

    var mat = data.frames[frameIdx];
    var sprite = buildRedOutlinedSprite('obs_red_' + (OBSTACLE_DATA[type] ? type : 'box') + '_' + frameIdx, mat, data.palette);
    var padX = Math.max(2, Math.round(w / mat[0].length));
    var padY = Math.max(2, Math.round(h / mat.length));
    drawCached(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2);
  }

  // =========================================================================
  // PLATFORMS (Mid Bridges & Sky Cloud Paths "do nebes")
  // =========================================================================
  var PLATFORM_THEMES = {
    meadow: { top: '#6be354', body: '#8f5932', dark: '#5e361a', trim: '#b8ff9e' },
    autumn: { top: '#f5a638', body: '#753f24', dark: '#4a2412', trim: '#ffe082' },
    city:   { top: '#8b99bd', body: '#3b466b', dark: '#222945', trim: '#6be8ff' },
    desert: { top: '#ffe184', body: '#cc812b', dark: '#8f5016', trim: '#fff6c2' },
    snow:   { top: '#ffffff', body: '#68b2db', dark: '#36688f', trim: '#dff5ff' },
    galaxy: { top: '#7af7ff', body: '#5f259c', dark: '#311059', trim: '#ff99ff' }
  };

  function drawPlatform(ctx, x, y, w, h, tier, style) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);

    if (tier === 'sky') {
      // Magical fluffy pixel cloud platform ("Nebeská stezka")
      ctx.fillStyle = 'rgba(255, 240, 160, 0.22)';
      ctx.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);
      // Puff domes along top
      for (var cx = rx + 6; cx < rx + rw - 16; cx += 22) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, ry - 4, 16, 6);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx + 4, ry, rw - 8, rh - 4);
      ctx.fillStyle = '#e3f4ff';
      ctx.fillRect(rx, ry + 4, rw, rh - 6);
      // Soft golden-sky underside
      ctx.fillStyle = '#b9dcff';
      ctx.fillRect(rx + 6, ry + rh - 4, rw - 12, 4);
      // Subtle golden top edge line so landing surface is unmistakable
      ctx.fillStyle = '#ffe57f';
      ctx.fillRect(rx + 4, ry, rw - 8, 2);
    } else {
      // Solid biome-styled mid-level bridge/ledge
      var th = PLATFORM_THEMES[style] || PLATFORM_THEMES.meadow;
      // Outer dark pixel border
      ctx.fillStyle = '#141124';
      ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
      // Main body
      ctx.fillStyle = th.body;
      ctx.fillRect(rx, ry + 5, rw, rh - 5);
      // Bottom shade
      ctx.fillStyle = th.dark;
      ctx.fillRect(rx, ry + rh - 5, rw, 5);
      // Plank/tile seams
      for (var sx = rx + 24; sx < rx + rw - 8; sx += 28) {
        ctx.fillStyle = th.dark;
        ctx.fillRect(sx, ry + 6, 3, rh - 8);
      }
      // Bright landing top surface
      ctx.fillStyle = th.top;
      ctx.fillRect(rx, ry, rw, 6);
      ctx.fillStyle = th.trim;
      ctx.fillRect(rx, ry, rw, 2);
    }
    ctx.restore();
  }

  // =========================================================================
  // BOUNCE PAD (Spring / Trampoline launching cat to the sky!)
  // =========================================================================
  function drawBouncePad(ctx, x, y, w, h, animTime, bounceAnim) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var stretch = bounceAnim > 0 ? Math.round(Math.sin(bounceAnim * Math.PI) * 8) : 0;

    // Soft inviting cyan-gold glow
    ctx.fillStyle = 'rgba(92, 240, 255, 0.22)';
    ctx.fillRect(rx - 4, ry - 6 - stretch, rw + 8, rh + 8 + stretch);

    // Base plate
    ctx.fillStyle = '#23284a';
    ctx.fillRect(rx + 2, ry + rh - 5, rw - 4, 5);
    // Spring coils
    ctx.fillStyle = '#ffd95a';
    ctx.fillRect(rx + 8, ry + 6 - stretch, 4, rh - 10 + stretch);
    ctx.fillRect(rx + rw - 12, ry + 6 - stretch, 4, rh - 10 + stretch);
    // Bouncy cushion top
    ctx.fillStyle = '#18142b';
    ctx.fillRect(rx - 1, ry - 1 - stretch, rw + 2, 9);
    ctx.fillStyle = '#ff5ca8';
    ctx.fillRect(rx, ry - stretch, rw, 7);
    ctx.fillStyle = '#ffb8dc';
    ctx.fillRect(rx + 3, ry - stretch, rw - 6, 3);

    // Gentle floating upward arrow above pad so player knows it launches UP!
    var arrowBob = Math.round(Math.sin((animTime || 0) * 6) * 3);
    var ax = rx + Math.round(rw * 0.5);
    var ay = ry - 12 - stretch + arrowBob;
    ctx.fillStyle = '#66f7ff';
    ctx.fillRect(ax - 2, ay - 4, 4, 3);
    ctx.fillRect(ax - 5, ay - 1, 10, 3);
    ctx.restore();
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

  // =========================================================================
  // POWER-UPS (Milk Bowl = +1 Life, Yarn Ball = Magnet + Shield) & BUTTERFLY
  // =========================================================================
  var MILK_PALETTE = {
    'K': '#1c2340', 'W': '#ffffff', 'C': '#dff5ff', 'B': '#ff6b8a', 'D': '#c9385b', 'L': '#ffb3c6'
  };
  var MILK_MATRIX = [
    '..............',
    '....WW..WW....',
    '..KKWWWWWWKK..',
    '.KWWWWWWWWWWK.',
    'KWWCCCCCCCCWWK',
    'KBBBBBBBBBBBBK',
    '.KBLBBBBBBBDK.',
    '.KBBBBBBBBDDK.',
    '..KDDDDDDDDK..',
    '...KKKKKKKK...'
  ];

  var YARN_PALETTE = {
    'K': '#2b0f3b', 'M': '#ff5ca8', 'L': '#ff99cc', 'D': '#b8256e', 'W': '#ffe6f2'
  };
  var YARN_MATRIX = [
    '....KKKKKK....',
    '..KKLLMMLLKK..',
    '.KLLMWWMLLLLK.',
    'KLMLLMMMDMLLMK',
    'KMMDLLMMDMLLMK',
    'KMDMMDLLMMMDMK',
    'KMMMDMMDLLMDMK',
    '.KDDMMMMDDDMK.',
    '..KKDDDDDDKKK.',
    '....KKKKKK..KK'
  ];

  var BUTTERFLY_PALETTE = {
    'K': '#3b2005', 'G': '#ffd93d', 'L': '#fff7a8', 'O': '#ff9f43', 'W': '#ffffff'
  };
  var BUTTERFLY_FRAMES = [
    [
      '.KKK......KKK.',
      'KLLGK....KGLLK',
      'KGWGGK..KGGWGK',
      'KGGGGKKKKGGGGK',
      '.KOOGGKKGGOOK.',
      '..KKOGKKGOKK..',
      '...KOGKKGOK...',
      '....KKKKKK....'
    ],
    [
      '..............',
      '...KK....KK...',
      '..KLLK..KLLK..',
      '.KGGWKKKKWGGK.',
      '.KGGGGKKGGGGK.',
      '..KOOOKKOOOK..',
      '...KKKKKKKK...',
      '..............'
    ]
  ];

  function drawPowerup(ctx, x, y, w, h, kind, animTime) {
    var t = animTime || 0;
    ctx.save();
    var cx = x + w * 0.5;
    var cy = y + h * 0.5;
    var rad = Math.max(w, h) * 0.72;
    ctx.fillStyle = (kind === 'milk') ? 'rgba(130, 225, 255, 0.28)' : 'rgba(255, 110, 190, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = (kind === 'milk') ? 'rgba(200, 245, 255, 0.85)' : 'rgba(255, 185, 225, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    var sprite = (kind === 'milk')
      ? buildSpriteCanvas('pw_milk', MILK_MATRIX, MILK_PALETTE)
      : buildSpriteCanvas('pw_yarn', YARN_MATRIX, YARN_PALETTE);
    drawCached(ctx, sprite, x, y, w, h);
  }

  function drawButterfly(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    var frame = Math.floor(t * 10) % 2;
    ctx.save();
    var cx = x + w * 0.5;
    var cy = y + h * 0.5;
    ctx.fillStyle = 'rgba(255, 225, 100, 0.26)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(w, h) * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var sprite = buildSpriteCanvas('butterfly_' + frame, BUTTERFLY_FRAMES[frame], BUTTERFLY_PALETTE);
    drawCached(ctx, sprite, x, y, w, h);
  }

  // =========================================================================
  // COZY CAT HOUSE (Level 5 Tomcat Reunion), BURROW ENTRANCE & UNDERGROUND
  // =========================================================================
  var CAT_HOUSE_PALETTE = {
    'K': '#26140c', // dark outline
    'R': '#c94c38', // warm terracotta roof
    'L': '#e87358', // bright roof highlight
    'S': '#8f2d21', // roof shade
    'B': '#7d4430', // chimney brick
    'W': '#e6b87d', // warm wooden wall
    'V': '#c49154', // wall plank shade
    'T': '#6b3e22', // dark wood trim
    'Y': '#ffe478', // glowing warm window
    'H': '#fff7c2', // window bright shine
    'D': '#241410', // cozy arched doorway
    'M': '#d9534f'  // tiny welcome mat
  };

  var CAT_HOUSE_MATRIX = [
    '......KK......KK........',
    '.....KLRK....KLRK..KKK..',
    '....KLRRRKKKKRRRSK.KBK..',
    '...KLRRRRRRRRRRRSSKKBK..',
    '..KLRRRRRRRRRRRRRSSKBK..',
    '.KLRRRRRRRRRRRRRRRSSSK..',
    'KLLLLLLLLLLLLLLLLLLLLSK.',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    '..KWWWWWWWWWWWWWWWWWWK..',
    '..KWVWWKKKWWWWKKKWWVWK..',
    '..KWWWKYYYKWWKDDDKWWWK..',
    '..KWVWKHYHKWKDDDDDKVWK..',
    '..KWWWKYYYKWKDDDDDKWWK..',
    '..KWVWWKKKWWKDDDDDKVWK..',
    '..KWWWWWWWWWKTDDDTKWWK..',
    '..KWVWWWWWWWKTDDDTKVWK..',
    '..KWWWWWWWWWKTDDDTKWWK..',
    '..KTTTTTTTTTKMMMMMKTTK..',
    '.KKKKKKKKKKKKKKKKKKKKKK.'
  ];

  function drawCatHouse(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    var sprite = buildSpriteCanvas('cat_house_cozy', CAT_HOUSE_MATRIX, CAT_HOUSE_PALETTE);
    drawCached(ctx, sprite, x, y, w, h);

    // Gentle rising pixel chimney smoke puffs
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var px = Math.max(3, Math.round(w / 24));
    var chimX = Math.round(x + w * 0.83);
    var chimY = Math.round(y + h * 0.03);
    for (var i = 0; i < 3; i++) {
      var phase = (t * 0.7 + i * 0.33) % 1;
      var puffX = Math.round(chimX + Math.sin(phase * 5 + i) * px * 1.1);
      var puffY = Math.round(chimY - phase * px * 6.5);
      var alpha = (1 - phase) * 0.65;
      var sz = Math.round(px * (1 + phase * 0.7));
      ctx.fillStyle = 'rgba(255, 248, 235, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(puffX, puffY, sz, sz);
    }
    ctx.restore();
  }

  var BURROW_PALETTE = {
    'K': '#24140b', // dark outline
    'W': '#9e6234', // wooden hatch frame
    'L': '#c9884f', // wood highlight
    'D': '#170d08', // dark underground opening
    'G': '#ffcf56', // warm lantern glow inside
    'O': '#d98a2b', // soft orange glow
    'R': '#754420'  // ladder rungs
  };

  var BURROW_MATRIX = [
    '..KKKKKKKKKKKKKKKK..',
    '.KLLLLLLLLLLLLLLLLK.',
    'KWWKKKKKKKKKKKKKKWWK',
    'KWWKDDDDDDDDDDDDKWWK',
    'KWWKDDDRRRRRRDDDKWWK',
    'KWWKDDDDDDDDDDDDKWWK',
    'KWWKDDDRRRRRRDDDKWWK',
    'KWWKDDDOOGGOODDDKWWK',
    'KWWKDDDDGGGGDDDDKWWK',
    'KKKKKKKKKKKKKKKKKKKK'
  ];

  function drawBurrowEntrance(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.max(76, Math.round(h));

    // Real open dark pit carved straight through the ground!
    var pitGrad = ctx.createLinearGradient(0, ry, 0, ry + rh);
    pitGrad.addColorStop(0, '#0e0705');
    pitGrad.addColorStop(0.55, '#1d100a');
    pitGrad.addColorStop(1, '#3b2110');
    ctx.fillStyle = pitGrad;
    ctx.fillRect(rx, ry, rw, rh);

    // Warm underground lantern glow rising softly from the bottom of the hole
    var glowAlpha = 0.24 + 0.08 * Math.sin(t * 4);
    var glowGrad = ctx.createLinearGradient(0, ry + rh, 0, ry + 8);
    glowGrad.addColorStop(0, 'rgba(255, 200, 90, ' + glowAlpha.toFixed(3) + ')');
    glowGrad.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(rx + 6, ry + 8, rw - 12, rh - 8);

    // Left & right earthy/wooden shaft walls with ladder rungs
    ctx.fillStyle = '#3b2212';
    ctx.fillRect(rx - 4, ry, 8, rh);
    ctx.fillRect(rx + rw - 4, ry, 8, rh);
    ctx.fillStyle = '#7d4a26';
    ctx.fillRect(rx - 2, ry, 4, rh);
    ctx.fillRect(rx + rw - 2, ry, 4, rh);

    // Wooden rim lip at ground level
    ctx.fillStyle = '#24140b';
    ctx.fillRect(rx - 6, ry - 4, 12, 8);
    ctx.fillRect(rx + rw - 6, ry - 4, 12, 8);
    ctx.fillStyle = '#c9884f';
    ctx.fillRect(rx - 4, ry - 2, 8, 4);
    ctx.fillRect(rx + rw - 4, ry - 2, 8, 4);

    // Subtle ladder rungs inside the left side of the pit
    ctx.fillStyle = '#8c552b';
    for (var ly = ry + 14; ly < ry + rh - 6; ly += 16) {
      ctx.fillRect(rx + 8, ly, 16, 3);
    }

    // Subtle gentle pixel down-arrow above the pit so it's unmistakable as a friendly shortcut
    var cx = rx + Math.round(rw * 0.5);
    var bob = Math.round(Math.sin(t * 4.5) * 3);
    var ay = ry - 24 + bob;
    ctx.fillStyle = '#24140b';
    ctx.fillRect(cx - 3, ay - 2, 6, 10);
    ctx.fillRect(cx - 7, ay + 6, 14, 4);
    ctx.fillRect(cx - 5, ay + 9, 10, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(cx - 2, ay, 4, 8);
    ctx.fillRect(cx - 5, ay + 7, 10, 2);
    ctx.fillRect(cx - 3, ay + 9, 6, 2);
    ctx.fillRect(cx - 1, ay + 11, 2, 2);
    ctx.restore();
  }

  function drawUndergroundScene(ctx, w, h, scrollX, time) {
    var t = time || 0;
    var groundH = 76;
    var groundY = h - groundH;
    var posMod = function (v, m) { return ((v % m) + m) % m; };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Calm warm dark cavern wall gradient
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#160d0a');
    grad.addColorStop(0.5, '#261712');
    grad.addColorStop(1, '#1c110d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Subtle parallax brick wall bands (calm, low contrast)
    var brickW = 48;
    var brickOff = posMod(scrollX * 0.25, brickW);
    for (var row = 0; row < 8; row++) {
      var by = 52 + row * 48;
      if (by >= groundY) break;
      var shift = (row % 2) * 24;
      for (var bx = -brickOff - shift; bx < w + brickW; bx += brickW) {
        ctx.fillStyle = '#2d1c16';
        ctx.fillRect(Math.floor(bx), by, brickW - 4, 42);
        ctx.fillStyle = '#36221b';
        ctx.fillRect(Math.floor(bx) + 2, by + 2, brickW - 8, 4);
      }
    }

    // Wooden tunnel support beams & cozy hanging lanterns spaced calmly every 240px
    var beamPeriod = 240;
    var beamOff = posMod(scrollX * 0.45, beamPeriod);
    for (var sx = -beamOff; sx < w + beamPeriod; sx += beamPeriod) {
      var ix = Math.floor(sx);
      // Vertical timber post
      ctx.fillStyle = '#3d2415';
      ctx.fillRect(ix, 36, 16, groundY - 36);
      ctx.fillStyle = '#52321e';
      ctx.fillRect(ix + 2, 36, 4, groundY - 36);
      // Angled timber bracket
      ctx.fillStyle = '#472a19';
      ctx.fillRect(ix - 12, 36, 40, 10);

      // Warm hanging pixel lantern midway between beams
      var lx = ix + Math.floor(beamPeriod * 0.5);
      var ly = 54;
      var glow = 0.13 + 0.03 * Math.sin(t * 3 + ix * 0.01);
      ctx.fillStyle = 'rgba(255, 200, 100, ' + glow.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(lx, ly + 12, 54, 0, Math.PI * 2);
      ctx.fill();
      // Chain
      ctx.fillStyle = '#594236';
      ctx.fillRect(lx - 1, 32, 2, 16);
      // Lantern cap & glowing glass
      ctx.fillStyle = '#2b1a12';
      ctx.fillRect(lx - 6, ly - 4, 12, 4);
      ctx.fillRect(lx - 6, ly + 12, 12, 4);
      ctx.fillRect(lx - 5, ly, 10, 12);
      ctx.fillStyle = '#ffbe47';
      ctx.fillRect(lx - 3, ly + 1, 6, 10);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(lx - 1, ly + 3, 2, 6);
    }

    // Earthy tunnel ceiling with hanging pixel roots
    ctx.fillStyle = '#120a07';
    ctx.fillRect(0, 0, w, 32);
    ctx.fillStyle = '#332016';
    ctx.fillRect(0, 28, w, 10);
    var rootPeriod = 84;
    var rootOff = posMod(scrollX * 0.65, rootPeriod);
    for (var rx = -rootOff; rx < w + rootPeriod; rx += rootPeriod) {
      var rix = Math.floor(rx);
      ctx.fillStyle = '#472c1d';
      ctx.fillRect(rix + 8, 36, 4, 14);
      ctx.fillRect(rix + 12, 46, 4, 8);
      ctx.fillRect(rix + 44, 36, 4, 10);
    }

    // Cozy cobblestone tunnel floor (h - 76 .. h)
    var tile = 36;
    var gOff = posMod(scrollX, tile);
    ctx.fillStyle = '#4a3529';
    ctx.fillRect(0, groundY, w, 14);
    ctx.fillStyle = '#694e3e';
    ctx.fillRect(0, groundY, w, 4);
    ctx.fillStyle = '#2b1d16';
    ctx.fillRect(0, groundY + 14, w, groundH - 14);

    for (var gx = -gOff; gx < w + tile; gx += tile) {
      var igx = Math.floor(gx);
      // Cobblestone pavers
      ctx.fillStyle = '#5c4335';
      ctx.fillRect(igx + 2, groundY + 4, 14, 8);
      ctx.fillRect(igx + 18, groundY + 4, 16, 8);
      ctx.fillStyle = '#7d5f4d';
      ctx.fillRect(igx + 4, groundY + 4, 10, 2);
      ctx.fillRect(igx + 20, groundY + 4, 12, 2);
      // Lower earth stones
      ctx.fillStyle = '#3b281f';
      ctx.fillRect(igx + 4, groundY + 24, 16, 10);
      ctx.fillRect(igx + 24, groundY + 28, 10, 8);
      ctx.fillRect(igx + 10, groundY + 48, 14, 10);
    }

    ctx.restore();
  }

  // =========================================================================
  // SECRET ALPINE SKIING EASTER EGG SPRITES & SHOP PREVIEW RENDERER
  // =========================================================================
  var SKI_ITEM_PALETTE = {
    'K': '#18243d', // dark navy outline
    'R': '#ff4757', // bright alpine red ski
    'L': '#ff8a95', // red highlight
    'B': '#38b6ff', // ice blue ski
    'C': '#99e6ff', // cyan highlight
    'W': '#ffffff', // white tip / grip
    'G': '#ffd93d', // gold binding
    'S': '#7f8fa6'  // pole shaft
  };

  var SKI_ITEM_MATRIX = [
    '.KK..........KK.',
    'KWWK........KWWK',
    '.KLRK......KCBK.',
    '..KLRK....KCBK..',
    '...KLRK..KCBK...',
    '....KLRKKCBK....',
    '.....KGGGK......',
    '....KCBKKLRK....',
    '...KCBK..KLRK...',
    '..KCBK....KLRK..',
    '.KCBK.K..K.KLRK.',
    'KSSK..KWWK..KSSK',
    '.KK....KK....KK.'
  ];

  function drawRainbowEasterEgg(ctx, sprite, x, y, w, h, animTime) {
    var t = animTime || 0;
    var hue = Math.floor((t * 160) % 360);

    // Animated rainbow silhouette glow (NO bubble circle!)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = 'hsl(' + hue + ', 100%, 60%)';
    ctx.shadowBlur = 12;
    ctx.drawImage(sprite, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.restore();

    // 4 tiny animated rainbow sparkle pixels orbiting tightly around the collectible
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var px = Math.max(2, Math.round(w / 14));
    var cx = x + w * 0.5;
    var cy = y + h * 0.5;
    var rx = w * 0.54;
    var ry = h * 0.54;
    for (var i = 0; i < 4; i++) {
      var ang = t * 3.2 + i * (Math.PI / 2);
      var sx = Math.round(cx + Math.cos(ang) * rx - px * 0.5);
      var sy = Math.round(cy + Math.sin(ang) * ry - px * 0.5);
      var shue = (hue + i * 90) % 360;
      ctx.fillStyle = 'hsl(' + shue + ', 100%, 68%)';
      ctx.fillRect(sx, sy, px, px);
      if (i % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, Math.max(1, px - 1), Math.max(1, px - 1));
      }
    }
    ctx.restore();
  }

  function drawSkiItem(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    var sprite = buildOutlinedSpriteCanvas('ski_item_out', SKI_ITEM_MATRIX, SKI_ITEM_PALETTE, '#ffffff');
    var padX = Math.max(1, Math.round(w / 16));
    var padY = Math.max(1, Math.round(h / 13));
    drawRainbowEasterEgg(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2, t);
  }

  function drawSkiingCat(ctx, x, y, w, h, skin, accessory, animTime) {
    var t = animTime || 0;
    var px = Math.max(2, Math.round(w / 20));

    // Tiny animated snow spray behind the skis
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var sprayY = Math.round(y + h - px * 2);
    for (var i = 0; i < 4; i++) {
      var phase = (t * 9 + i * 0.25) % 1;
      var sx = Math.round(x - phase * px * 9);
      var sy = Math.round(sprayY - Math.sin(phase * Math.PI) * px * 3.5 + (i % 2) * px);
      var alpha = (1 - phase) * 0.85;
      ctx.fillStyle = (i % 2 === 0)
        ? 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')'
        : 'rgba(175, 235, 255, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(sx, sy, px, px);
    }

    // Soft snow shadow beneath skis
    ctx.fillStyle = 'rgba(25, 65, 115, 0.24)';
    ctx.fillRect(Math.round(x + px), Math.round(y + h - px), Math.round(w + px * 2), px * 2);

    // Back ski (ice blue with upturned tip)
    var skiY = Math.round(y + h - px * 2.2);
    ctx.fillStyle = '#18243d';
    ctx.fillRect(Math.round(x - px), skiY - px, Math.round(w + px * 4), px + 2);
    ctx.fillStyle = '#38b6ff';
    ctx.fillRect(Math.round(x), skiY - px + 1, Math.round(w + px * 2), px);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(x + w + px * 2), skiY - px * 2, px, px + 1);
    ctx.restore();

    // Draw the cat slightly perched on the skis (using dynamic crouch/jump frame)
    drawCat(ctx, x, y - Math.round(px * 1.4), w, h, 'jump', t, skin, accessory);

    // Front ski (bright alpine red with gold stripe & upturned tip)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var fSkiY = Math.round(y + h - px * 1.4);
    ctx.fillStyle = '#18243d';
    ctx.fillRect(Math.round(x - px * 1.5), fSkiY - 1, Math.round(w + px * 5), px + 2);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(Math.round(x - px), fSkiY, Math.round(w + px * 3.5), px);
    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(Math.round(x + w * 0.35), fSkiY, px * 4, px);
    // Upturned front ski tip
    ctx.fillStyle = '#18243d';
    ctx.fillRect(Math.round(x + w + px * 2.5), fSkiY - px * 1.5, px + 2, px * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(x + w + px * 2.5) + 1, fSkiY - px * 1.5 + 1, px, px);
    ctx.restore();
  }

  function drawSkiSlopeScene(ctx, w, h, scrollX, time) {
    var t = time || 0;
    var posMod = function (v, m) { return ((v % m) + m) % m; };
    var skyH = 84;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Crisp bright alpine blue sky strip at top
    var skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
    skyGrad.addColorStop(0, '#2b8cff');
    skyGrad.addColorStop(1, '#99e0ff');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, skyH);

    // Alpine winter sun
    var sunX = Math.floor(w * 0.84);
    ctx.fillStyle = 'rgba(255, 250, 190, 0.35)';
    ctx.fillRect(sunX - 24, 10, 48, 48);
    ctx.fillStyle = '#fff5a8';
    ctx.fillRect(sunX - 14, 18, 28, 28);

    // Distant snow-capped peaks along top horizon
    var peakPeriod = 140;
    var pOff = posMod(scrollX * 0.14, peakPeriod);
    for (var px = -pOff; px < w + peakPeriod; px += peakPeriod) {
      var mx = Math.floor(px);
      for (var row = 0; row < 56; row += 4) {
        var frac = row / 56;
        var halfW = Math.floor((1 - frac) * 58);
        var ry = skyH - row;
        var isCap = frac > 0.45;
        ctx.fillStyle = isCap ? '#ffffff' : '#6ea2cc';
        ctx.fillRect(mx - halfW, ry, halfW, 4);
        ctx.fillStyle = isCap ? '#cfefff' : '#4d7fa8';
        ctx.fillRect(mx, ry, halfW, 4);
      }
    }

    // Wide bright snowy alpine ski piste
    var pisteGrad = ctx.createLinearGradient(0, skyH, 0, h);
    pisteGrad.addColorStop(0, '#e8f8ff');
    pisteGrad.addColorStop(0.5, '#f5fcff');
    pisteGrad.addColorStop(1, '#d6f0ff');
    ctx.fillStyle = pisteGrad;
    ctx.fillRect(0, skyH, w, h - skyH);

    // Subtle groomed corduroy ski tracks & speed lines
    var trackPeriod = 110;
    var trOff = posMod(scrollX * 1.0, trackPeriod);
    ctx.fillStyle = 'rgba(130, 190, 230, 0.28)';
    for (var lane = 0; lane < 7; lane++) {
      var ly = skyH + 34 + lane * 62;
      if (ly > h - 24) break;
      for (var tx = -trOff + (lane % 2) * 44; tx < w + trackPeriod; tx += trackPeriod) {
        ctx.fillRect(Math.floor(tx), ly, 42, 3);
      }
    }

    // Side pine tree borders along top and bottom piste boundaries
    var borderPeriod = 76;
    var bOff = posMod(scrollX * 0.9, borderPeriod);
    for (var bx = -bOff; bx < w + borderPeriod; bx += borderPeriod) {
      var ibx = Math.floor(bx);
      // Top boundary mini snowy pines
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(ibx + 12, skyH - 6, 4, 8);
      ctx.fillStyle = '#1d6b47';
      ctx.fillRect(ibx + 2, skyH - 18, 24, 12);
      ctx.fillRect(ibx + 6, skyH - 28, 16, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ibx + 8, skyH - 28, 12, 4);
      ctx.fillRect(ibx + 4, skyH - 18, 18, 3);

      // Bottom boundary mini snowy pines
      var by = h - 10;
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(ibx + 34, by - 4, 4, 8);
      ctx.fillStyle = '#165438';
      ctx.fillRect(ibx + 24, by - 16, 24, 12);
      ctx.fillRect(ibx + 28, by - 24, 16, 8);
      ctx.fillStyle = '#e8f8ff';
      ctx.fillRect(ibx + 30, by - 24, 12, 3);
    }

    // Gentle snow powder glint
    for (var sp = 0; sp < 8; sp++) {
      var sx = w - posMod(scrollX * 1.05 + sp * 137, w + 20) + 10;
      var sy = skyH + 24 + (sp * 53) % Math.max(40, h - skyH - 48);
      ctx.fillStyle = (Math.floor(t * 4 + sp) % 2 === 0) ? '#ffffff' : '#bfe8ff';
      ctx.fillRect(Math.floor(sx), Math.floor(sy), 3, 3);
    }

    ctx.restore();
  }

  var SKI_OBSTACLE_DATA = {
    pine: {
      palette: {
        'K': '#112922', 'G': '#1f7a4c', 'L': '#36a868', 'D': '#145234',
        'W': '#ffffff', 'C': '#cdeeff', 'B': '#5e3820'
      },
      matrix: [
        '......KK......',
        '.....KWWK.....',
        '....KWCCWK....',
        '...KLLGGLLK...',
        '..KWWGGGGWWK..',
        '.KWCCGGGGCCWK.',
        '.KLLGGGGGGDDK.',
        'KWWGGGGGGGGWWK',
        'KWCCGGGGGGCCWK',
        'KGGGGGGGGGGDDK',
        'KDDDDDDDDDDDDK',
        '.KKKKKBBKKKKK.',
        '.....KBBK.....',
        '.....KKKK.....'
      ]
    },
    slalom_red: {
      palette: {
        'K': '#2b0d14', 'R': '#ff3b4e', 'L': '#ff8592', 'W': '#ffffff', 'S': '#c4d0e0'
      },
      matrix: [
        '..KK..........',
        '..KSKKKKKKKK..',
        '..KSKLLLLLLK..',
        '..KSKRRRRRRK..',
        '..KSKRRWWRRK..',
        '..KSKRRRRRRK..',
        '..KSKKKKKKKK..',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '.KSSSK........',
        '.KKKKK........'
      ]
    },
    slalom_blue: {
      palette: {
        'K': '#0d1b36', 'B': '#2e86ff', 'L': '#7ec0ff', 'W': '#ffffff', 'S': '#c4d0e0'
      },
      matrix: [
        '..KK..........',
        '..KSKKKKKKKK..',
        '..KSKLLLLLLK..',
        '..KSKBBBBBBK..',
        '..KSKBBWWBBK..',
        '..KSKBBBBBBK..',
        '..KSKKKKKKKK..',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '..KSK.........',
        '.KSSSK........',
        '.KKKKK........'
      ]
    },
    snow_rock: {
      palette: {
        'K': '#1f293b', 'W': '#ffffff', 'C': '#cdeeff', 'G': '#77859e', 'D': '#4c576b'
      },
      matrix: [
        '....KKKKKK....',
        '..KKWWWWWWKK..',
        '.KWWWWWWWWCCK.',
        'KWWCCGGGGCCGGK',
        'KGGGGGGGGGDDGK',
        'KGGGDDGGGGDDDK',
        'KDDDDDDDDDDDDK',
        '.KKKKKKKKKKKK.'
      ]
    }
  };

  function drawSkiObstacle(ctx, x, y, w, h, type, animTime) {
    var keyType = SKI_OBSTACLE_DATA[type] ? type : 'pine';
    var data = SKI_OBSTACLE_DATA[keyType];
    // Clear blue snow drop-shadow underneath for crisp Up/Down readability
    ctx.save();
    ctx.fillStyle = 'rgba(28, 72, 128, 0.28)';
    ctx.fillRect(Math.round(x + w * 0.10), Math.round(y + h - 6), Math.round(w * 0.80), 8);
    ctx.restore();

    var sprite = buildRedOutlinedSprite('ski_obs_red_' + keyType, data.matrix, data.palette);
    var padX = Math.max(2, Math.round(w / data.matrix[0].length));
    var padY = Math.max(2, Math.round(h / data.matrix.length));
    drawCached(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2);
  }

  // Upgrade pixel icons (12x12) for Shop previews
  var UPGRADE_ICONS = {
    magnet: {
      palette: { 'K': '#1e1633', 'R': '#ff4757', 'L': '#ff8a95', 'S': '#dfe6f2', 'C': '#66f7ff' },
      matrix: [
        '..C......C..',
        '.KKK....KKK.',
        '.KSK....KSK.',
        '.KKK....KKK.',
        '.KLRK..KLRK.',
        '.KRRK..KRRK.',
        '.KRRK..KRRK.',
        '.KRRKKKKRRK.',
        '..KRRRRRRK..',
        '...KRRRRK...',
        '....KKKK....',
        '............'
      ]
    },
    luck: {
      palette: { 'K': '#12331b', 'G': '#38c958', 'L': '#7ef08a', 'D': '#1e8a38', 'Y': '#ffe45c' },
      matrix: [
        '....KKKK....',
        '...KLGGLK...',
        '.KKKGGGGKKK.',
        'KLGKGYYGKGK.',
        'KGGKGGGGKGGK',
        '.KKKGDDGKKK.',
        '...KGGGGK...',
        '....KDDK....',
        '.....KK.....',
        '.....KD.....',
        '....KK......',
        '............'
      ]
    },
    combo: {
      palette: { 'K': '#3b1c05', 'Y': '#ffe047', 'L': '#fff8a8', 'O': '#ff8c2b', 'R': '#ff4757' },
      matrix: [
        '......KKKK..',
        '.....KLLYK..',
        '....KLYYK...',
        '...KLYYK....',
        '..KLYYYKKKK.',
        '.KLLYYYYYYK.',
        '.KKKKKYYOK..',
        '.....KYOK...',
        '....KYOK....',
        '...KROK.....',
        '..KRRK......',
        '..KKK.......'
      ]
    },
    starter: {
      palette: { 'K': '#14223d', 'C': '#48d1ff', 'L': '#b8f2ff', 'B': '#228be6', 'G': '#ffd93d' },
      matrix: [
        '..KKKKKKKK..',
        '.KGGGGGGGGK.',
        'KGLLLLCCCCGK',
        'KGLCCCCBBBGK',
        'KGLCCGGCCBGK',
        'KGLCGGGGCBGK',
        'KGCCCGGCCBGK',
        '.KGCCBBBBGK.',
        '..KGBBBBGK..',
        '...KGBBGK...',
        '....KGGK....',
        '.....KK.....'
      ]
    }
  };

  var previewCache = {};

  function renderPreviewDataUrl(kind, id) {
    var cacheKey = String(kind) + ':' + String(id);
    if (previewCache[cacheKey]) return previewCache[cacheKey];

    try {
      var c = document.createElement('canvas');
      c.width = 64;
      c.height = 52;
      var g = c.getContext('2d');
      g.imageSmoothingEnabled = false;

      if (kind === 'skin') {
        drawCat(g, 6, 10, 52, 40, 'idle', 0, id, 'none');
      } else if (kind === 'accessory') {
        drawCat(g, 6, 14, 52, 36, 'idle', 0, 'ginger', id);
      } else if (kind === 'upgrade') {
        var iconData = UPGRADE_ICONS[id] || UPGRADE_ICONS.magnet;
        var sp = buildSpriteCanvas('upg_icon_' + id, iconData.matrix, iconData.palette);
        g.drawImage(sp, 14, 8, 36, 36);
      }

      var url = (typeof c.toDataURL === 'function') ? c.toDataURL('image/png') : '';
      previewCache[cacheKey] = url;
      return url;
    } catch (e) {
      return '';
    }
  }

  // =========================================================================
  // WINE CELLAR UNDERGROUND SCENE ("Vinný sklípek" for wine-growing countries)
  // =========================================================================
  function drawWineCellarScene(ctx, w, h, scrollX, time) {
    var t = time || 0;
    var groundH = 76;
    var groundY = h - groundH;
    var posMod = function (v, m) { return ((v % m) + m) % m; };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Warm dark wine-cellar brick backdrop
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#170a0d');
    grad.addColorStop(0.5, '#2b1419');
    grad.addColorStop(1, '#1f0f13');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Subtle parallax cellar brick wall
    var brickW = 44;
    var bOff = posMod(scrollX * 0.22, brickW);
    for (var row = 0; row < 8; row++) {
      var by = 48 + row * 48;
      if (by >= groundY) break;
      var shift = (row % 2) * 22;
      for (var bx = -bOff - shift; bx < w + brickW; bx += brickW) {
        ctx.fillStyle = '#361920';
        ctx.fillRect(Math.floor(bx), by, brickW - 4, 42);
        ctx.fillStyle = '#45222a';
        ctx.fillRect(Math.floor(bx) + 2, by + 2, brickW - 8, 4);
      }
    }

    // Arched brick bays, oak wine barrels, wine bottle racks & warm lanterns
    var bayPeriod = 260;
    var bayOff = posMod(scrollX * 0.42, bayPeriod);
    for (var sx = -bayOff; sx < w + bayPeriod; sx += bayPeriod) {
      var ix = Math.floor(sx);

      // Brick archway pillar
      ctx.fillStyle = '#4a232b';
      ctx.fillRect(ix, 26, 22, groundY - 26);
      ctx.fillStyle = '#63323b';
      ctx.fillRect(ix + 3, 26, 5, groundY - 26);
      // Vaulted arch top curve
      ctx.fillStyle = '#3d1c23';
      ctx.fillRect(ix + 22, 26, bayPeriod - 22, 14);
      ctx.fillRect(ix + 22, 40, 26, 12);
      ctx.fillRect(ix + bayPeriod - 26, 40, 26, 12);

      // Stacked oak wine barrels along back wall (left side of bay)
      for (var b = 0; b < 2; b++) {
        var barX = ix + 38 + b * 48;
        var barY = groundY - 54;
        ctx.fillStyle = '#24110b';
        ctx.fillRect(barX - 2, barY - 2, 44, 56);
        ctx.fillStyle = '#7d4826';
        ctx.fillRect(barX, barY, 40, 52);
        ctx.fillStyle = '#9e5d33';
        ctx.fillRect(barX + 6, barY + 2, 10, 48);
        // Iron barrel hoops
        ctx.fillStyle = '#3b4254';
        ctx.fillRect(barX, barY + 8, 40, 4);
        ctx.fillRect(barX, barY + 38, 40, 4);
        // Wooden wine spigot
        ctx.fillStyle = '#d9b07a';
        ctx.fillRect(barX + 18, barY + 24, 6, 4);
      }

      // Wooden wine bottle rack with ruby-red & golden-white bottles (right side of bay)
      var rkX = ix + 150;
      var rkY = groundY - 88;
      ctx.fillStyle = '#472515';
      ctx.fillRect(rkX, rkY, 82, 88);
      ctx.fillStyle = '#24120b';
      ctx.fillRect(rkX + 4, rkY + 4, 74, 80);
      for (var shelf = 0; shelf < 3; shelf++) {
        var shY = rkY + 26 + shelf * 26;
        ctx.fillStyle = '#6b3a1f';
        ctx.fillRect(rkX + 4, shY, 74, 4);
        for (var bt = 0; bt < 5; bt++) {
          var btX = rkX + 8 + bt * 14;
          var isWhite = ((shelf + bt) % 3 === 0);
          ctx.fillStyle = isWhite ? '#f0d060' : '#b81d38';
          ctx.fillRect(btX, shY - 14, 8, 14);
          ctx.fillStyle = '#2d4a32';
          ctx.fillRect(btX + 2, shY - 19, 4, 6);
          ctx.fillStyle = '#ffe8a8';
          ctx.fillRect(btX + 1, shY - 10, 6, 4);
        }
      }

      // Warm glowing hanging cellar lantern centered in arch
      var lx = ix + Math.floor(bayPeriod * 0.5);
      var ly = 56;
      var glow = 0.14 + 0.03 * Math.sin(t * 2.5 + ix * 0.01);
      ctx.fillStyle = 'rgba(255, 196, 92, ' + glow.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(lx, ly + 12, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a352c';
      ctx.fillRect(lx - 1, 36, 2, 16);
      ctx.fillStyle = '#241410';
      ctx.fillRect(lx - 6, ly - 4, 12, 4);
      ctx.fillRect(lx - 6, ly + 12, 12, 4);
      ctx.fillRect(lx - 5, ly, 10, 12);
      ctx.fillStyle = '#ffb84d';
      ctx.fillRect(lx - 3, ly + 1, 6, 10);
      ctx.fillStyle = '#fff5bd';
      ctx.fillRect(lx - 1, ly + 3, 2, 6);
    }

    // Dark vaulted ceiling band
    ctx.fillStyle = '#12070a';
    ctx.fillRect(0, 0, w, 30);

    // Cozy cobblestone cellar floor (h - 76 .. h)
    var tile = 36;
    var gOff = posMod(scrollX, tile);
    ctx.fillStyle = '#4d3238';
    ctx.fillRect(0, groundY, w, 14);
    ctx.fillStyle = '#704a52';
    ctx.fillRect(0, groundY, w, 4);
    ctx.fillStyle = '#29171b';
    ctx.fillRect(0, groundY + 14, w, groundH - 14);
    for (var gx = -gOff; gx < w + tile; gx += tile) {
      var igx = Math.floor(gx);
      ctx.fillStyle = '#614047';
      ctx.fillRect(igx + 2, groundY + 4, 14, 8);
      ctx.fillRect(igx + 18, groundY + 4, 16, 8);
      ctx.fillStyle = '#825962';
      ctx.fillRect(igx + 4, groundY + 4, 10, 2);
      ctx.fillRect(igx + 20, groundY + 4, 12, 2);
      ctx.fillStyle = '#3b2228';
      ctx.fillRect(igx + 4, groundY + 26, 16, 10);
      ctx.fillRect(igx + 24, groundY + 30, 10, 8);
    }

    ctx.restore();
  }

  // =========================================================================
  // TURKEY CAPPADOCIA HOT AIR BALLOON EASTER EGG SPRITES
  // =========================================================================
  var BALLOON_ITEM_PALETTE = {
    'K': '#2b1420', 'R': '#ff4757', 'Y': '#ffd93d', 'C': '#38b6ff',
    'W': '#ffffff', 'B': '#a86b38', 'D': '#6e401d'
  };

  var BALLOON_ITEM_MATRIX = [
    '....KKKKKK....',
    '..KKRRYYCCKK..',
    '.KRRWYYCCWWRK.',
    'KRRRYCCRRRYCCK',
    'KRRRYCCRRRYCCK',
    'KRRRYCCRRRYCCK',
    '.KRRYYCCRRYYK.',
    '..KKRRYYCCKK..',
    '...KKRYYCKK...',
    '....KKWWKK....',
    '.....K..K.....',
    '....KKKKKK....',
    '....KBBBBK....',
    '....KDDDDK....',
    '.....KKKK.....'
  ];

  function drawBalloonItem(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    var sprite = buildOutlinedSpriteCanvas('balloon_item_gold', BALLOON_ITEM_MATRIX, BALLOON_ITEM_PALETTE, '#ffffff');
    var padX = Math.max(1, Math.round(w / 14));
    var padY = Math.max(1, Math.round(h / 15));
    drawRainbowEasterEgg(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2, t);
  }

  function drawBalloonCat(ctx, x, y, w, h, skin, accessory, animTime, hasTomcat) {
    var t = animTime || 0;
    var px = Math.max(2, Math.round(w / 20));
    var cx = Math.round(x + w * 0.5);
    var bx = Math.round(x - px * 2);
    var by = Math.round(y + h * 0.36);
    var bw = Math.round(w + px * 4);
    var bh = Math.round(h * 0.64);

    // Draw colorful hot air balloon envelope above the basket
    var envW = Math.round(w * 1.18);
    var envH = Math.round(h * 1.05);
    var envX = Math.round(cx - envW * 0.5);
    var envY = Math.round(y - envH + px * 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Suspension ropes from envelope to basket
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(bx + px * 2, envY + envH - px * 2, px, by - (envY + envH - px * 2) + px);
    ctx.fillRect(bx + bw - px * 3, envY + envH - px * 2, px, by - (envY + envH - px * 2) + px);

    // Warm burner flame flicker beneath envelope
    var flameH = px * (2 + (Math.floor(t * 12) % 2));
    ctx.fillStyle = '#ff7726';
    ctx.fillRect(cx - px * 1.5, envY + envH - px, px * 3, flameH);
    ctx.fillStyle = '#fff59d';
    ctx.fillRect(cx - px * 0.5, envY + envH - px, px, Math.max(2, flameH - px));

    // Balloon envelope silhouette (stepped pixel oval with vibrant vertical stripes)
    var stripes = ['#ff4757', '#ffd93d', '#38b6ff', '#ff6b9d', '#ff4757'];
    var stripeW = Math.ceil(envW / stripes.length);
    for (var s = 0; s < stripes.length; s++) {
      var sx = envX + s * stripeW;
      var sw = Math.min(stripeW, envX + envW - sx);
      var edgeTrim = (s === 0 || s === stripes.length - 1) ? px * 3 : (s === 1 || s === stripes.length - 2 ? px : 0);
      ctx.fillStyle = '#2b1420';
      ctx.fillRect(sx - 1, envY + edgeTrim - 1, sw + 2, envH - edgeTrim * 2 + 2);
      ctx.fillStyle = stripes[s];
      ctx.fillRect(sx, envY + edgeTrim, sw, envH - edgeTrim * 2);
    }
    // Specular pixel glint on upper left of balloon
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(envX + px * 4, envY + px * 3, px * 3, px * 5);

    // Basket back wall (behind cats)
    ctx.fillStyle = '#472512';
    ctx.fillRect(bx, by, bw, bh);
    ctx.restore();

    // Draw player's cat (& Tomcat right beside her if active!) peeking happily out of the basket
    if (hasTomcat) {
      var miniW = Math.round(w * 0.68);
      var miniH = Math.round(h * 0.68);
      drawCat(ctx, bx + px, by - Math.round(miniH * 0.45), miniW, miniH, 'idle', t + 0.3, 'tomcat', 'none');
      drawCat(ctx, bx + bw - miniW - px, by - Math.round(miniH * 0.48), miniW, miniH, 'idle', t, skin, accessory);
    } else {
      var catW = Math.round(w * 0.82);
      var catH = Math.round(h * 0.82);
      drawCat(ctx, Math.round(cx - catW * 0.5), by - Math.round(catH * 0.50), catW, catH, 'idle', t, skin, accessory);
    }

    // Woven wicker basket front rim (drawn over lower body so cats sit INSIDE!)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(bx - 2, by, bw + 4, bh + 2);
    ctx.fillStyle = '#c48342';
    ctx.fillRect(bx, by + 2, bw, bh - 2);
    ctx.fillStyle = '#e6a863';
    ctx.fillRect(bx, by + 2, bw, px * 2);
    // Wicker cross-hatch texture
    ctx.fillStyle = '#8c5524';
    for (var wx = bx + px * 2; wx < bx + bw - px * 2; wx += px * 4) {
      ctx.fillRect(wx, by + px * 3, px * 2, bh - px * 4);
    }
    ctx.restore();
  }

  function drawBalloonSkyScene(ctx, w, h, scrollX, time) {
    var t = time || 0;
    var posMod = function (v, m) { return ((v % m) + m) % m; };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Dreamy warm Cappadocia sunrise sky gradient
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a4d9c');
    grad.addColorStop(0.35, '#a8648c');
    grad.addColorStop(0.68, '#ffad66');
    grad.addColorStop(1, '#ffe8a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm sunrise sun low on the horizon
    var sunX = Math.floor(w * 0.78);
    var sunY = Math.floor(h * 0.62);
    ctx.fillStyle = 'rgba(255, 235, 140, 0.25)';
    ctx.fillRect(sunX - 46, sunY - 46, 92, 92);
    ctx.fillStyle = '#ffe478';
    ctx.fillRect(sunX - 28, sunY - 28, 56, 56);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(sunX - 18, sunY - 18, 36, 36);

    // Soft sunrise pixel clouds
    var cloudSpan = w + 240;
    for (var c = 0; c < 5; c++) {
      var cx = cloudSpan - posMod(scrollX * 0.14 + t * 10 + c * 240, cloudSpan) - 100;
      var cy = 44 + (c % 3) * 86;
      ctx.fillStyle = '#ffd9b8';
      ctx.fillRect(Math.floor(cx + 12), cy, 48, 12);
      ctx.fillRect(Math.floor(cx), cy + 10, 72, 14);
      ctx.fillStyle = '#f2a88d';
      ctx.fillRect(Math.floor(cx + 6), cy + 20, 60, 6);
    }

    // Calm colorful background Cappadocia hot air balloons drifting slowly
    var bgCols = ['#ff5c77', '#38b6ff', '#ffd93d', '#9b5de5', '#2ec4b6'];
    for (var b = 0; b < 5; b++) {
      var bx = w - posMod(scrollX * 0.18 + t * 9 + b * 220, w + 120) + 40;
      var by = 80 + (b % 3) * 110 + Math.floor(Math.sin(t * 1.4 + b) * 8);
      ctx.fillStyle = bgCols[b];
      ctx.fillRect(Math.floor(bx), by, 22, 22);
      ctx.fillRect(Math.floor(bx + 4), by - 4, 14, 4);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(Math.floor(bx + 5), by + 22, 12, 4);
      ctx.fillStyle = '#7d4e2d';
      ctx.fillRect(Math.floor(bx + 8), by + 28, 6, 5);
    }

    // Distant Cappadocia fairy-chimney & golden canyon horizon along bottom
    var horY = h - 54;
    ctx.fillStyle = '#b56e3b';
    ctx.fillRect(0, horY, w, 54);
    ctx.fillStyle = '#d98c4a';
    ctx.fillRect(0, horY, w, 6);
    var chimPeriod = 130;
    var chOff = posMod(scrollX * 0.30, chimPeriod);
    for (var kx = -chOff; kx < w + chimPeriod; kx += chimPeriod) {
      var ikx = Math.floor(kx);
      ctx.fillStyle = '#a85e30';
      ctx.fillRect(ikx + 20, horY - 26, 22, 26);
      ctx.fillStyle = '#7a3f1d';
      ctx.fillRect(ikx + 16, horY - 34, 30, 10);
      ctx.fillStyle = '#c47540';
      ctx.fillRect(ikx + 76, horY - 18, 18, 18);
      ctx.fillStyle = '#8c4b23';
      ctx.fillRect(ikx + 72, horY - 24, 26, 8);
    }

    ctx.restore();
  }

  var BALLOON_OBSTACLE_DATA = {
    storm_cloud: {
      palette: {
        'K': '#161a2b', 'D': '#38415c', 'G': '#5a6685', 'L': '#808eb0', 'Y': '#ffe047', 'W': '#ffffff'
      },
      frames: [
        [
          '....KKKKKK....',
          '..KKLLGGLLKK..',
          '.KLLGGGGGGDDK.',
          'KLGGGGDDDDDDDK',
          'KDDDDDDDDDDDDK',
          '.KKKKKKKKKKKK.',
          '.....KYYK.....',
          '....KWWYK.....',
          '.....KKYK.....',
          '......KK......'
        ],
        [
          '....KKKKKK....',
          '..KKLLGGLLKK..',
          '.KLLGGGGGGDDK.',
          'KLGGGGDDDDDDDK',
          'KDDDDDDDDDDDDK',
          '.KKKKKKKKKKKK.',
          '......KYYK....',
          '.....KYYWK....',
          '......KYYK....',
          '.......KK.....'
        ]
      ]
    },
    sky_bird: {
      palette: {
        'K': '#14121c', 'B': '#2d293b', 'L': '#524b69', 'Y': '#ffb830', 'W': '#ffffff', 'R': '#ff4757'
      },
      frames: [
        [
          '.....KKKK.....',
          '....KLLLLK....',
          '...KBBBBBK....',
          '.KKKBBBBBK....',
          'KYYKBBBBBBKK..',
          '.KKKBBBBBBBBK.',
          '...KBBBBBBBBBK',
          '....KKKKKKKKK.'
        ],
        [
          '..............',
          '.KKK..........',
          'KYYKBBBBBBKK..',
          '.KKKBBLLBBBBK.',
          '...KBBLLBBBBBK',
          '....KKBBKKKKK.',
          '.....KBBK.....',
          '......KK......'
        ]
      ]
    }
  };

  function drawBalloonObstacle(ctx, x, y, w, h, type, animTime) {
    var t = animTime || 0;
    var keyType = BALLOON_OBSTACLE_DATA[type] ? type : 'storm_cloud';
    var data = BALLOON_OBSTACLE_DATA[keyType];
    var frameIdx = Math.floor(t * 7) % data.frames.length;
    var mat = data.frames[frameIdx];
    var sprite = buildRedOutlinedSprite('bal_obs_red_' + keyType + '_' + frameIdx, mat, data.palette);
    var padX = Math.max(2, Math.round(w / mat[0].length));
    var padY = Math.max(2, Math.round(h / mat.length));
    drawCached(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2);
  }

  // =========================================================================
  // COASTAL SURF EASTER EGG SPRITES (Surfboard, Surfing Cat, Ocean, Hazards)
  // =========================================================================
  var SURF_ITEM_PALETTE = {
    'K': '#14223d', 'T': '#20e3d6', 'L': '#9efcf4', 'Y': '#ffd93d', 'C': '#ff5e78', 'W': '#ffffff'
  };

  var SURF_ITEM_MATRIX = [
    '.....KKKK.....',
    '....KLLTTK....',
    '...KLTYYTCK...',
    '..KLTWYYCCKK..',
    '..KTTWYYCCCK..',
    '..KTTTYYCCCK..',
    '..KTTTYYCCCK..',
    '..KTTTYYCCCK..',
    '..KTTTYYCCCK..',
    '...KTTYYCCK...',
    '...KTTYYCCK...',
    '....KTYCCK....',
    '....KTTTTK....',
    '.....KKKK.....'
  ];

  function drawSurfItem(ctx, x, y, w, h, animTime) {
    var t = animTime || 0;
    var sprite = buildOutlinedSpriteCanvas('surf_item_out', SURF_ITEM_MATRIX, SURF_ITEM_PALETTE, '#ffffff');
    var padX = Math.max(1, Math.round(w / 14));
    var padY = Math.max(1, Math.round(h / 14));
    drawRainbowEasterEgg(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2, t);
  }

  function drawSurfingCat(ctx, x, y, w, h, skin, accessory, animTime) {
    var t = animTime || 0;
    var px = Math.max(2, Math.round(w / 20));
    var bob = Math.round(Math.sin(t * 7) * (px * 0.6));

    // Frothy white sea-spray pixels trailing behind the surfboard
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var boardY = Math.round(y + h - px * 2.4) + bob;
    for (var i = 0; i < 5; i++) {
      var phase = (t * 8 + i * 0.2) % 1;
      var sx = Math.round(x - phase * px * 11);
      var sy = Math.round(boardY + px - Math.sin(phase * Math.PI) * px * 3.2 + (i % 2) * px);
      var alpha = (1 - phase) * 0.88;
      ctx.fillStyle = (i % 2 === 0)
        ? 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')'
        : 'rgba(150, 245, 255, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(sx, sy, px + 1, px);
    }

    // Colorful pixel surfboard beneath the cat's paws
    ctx.fillStyle = 'rgba(10, 48, 86, 0.32)';
    ctx.fillRect(Math.round(x - px), boardY + px * 2, Math.round(w + px * 5), px * 2);

    ctx.fillStyle = '#14223d';
    ctx.fillRect(Math.round(x - px * 2), boardY - 1, Math.round(w + px * 6), px * 2 + 2);
    ctx.fillStyle = '#20e3d6';
    ctx.fillRect(Math.round(x - px), boardY, Math.round(w + px * 4), px * 2);
    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(Math.round(x + px * 2), boardY, Math.round(w - px * 2), px);
    ctx.fillStyle = '#ff5e78';
    ctx.fillRect(Math.round(x + w * 0.55), boardY, px * 5, px * 2);
    // Pointed white surfboard nose
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(x + w + px * 2.5), boardY, px * 2, px);
    ctx.restore();

    // Cat balanced happily on the surfboard
    drawCat(ctx, x, y - Math.round(px * 1.6) + bob, w, h, 'idle', t, skin, accessory);
  }

  function drawSurfOceanScene(ctx, w, h, scrollX, time) {
    var t = time || 0;
    var posMod = function (v, m) { return ((v % m) + m) % m; };
    var skyH = 84;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Sunny coastal tropical sky strip at top
    var skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
    skyGrad.addColorStop(0, '#1e90ff');
    skyGrad.addColorStop(0.65, '#6ed8ff');
    skyGrad.addColorStop(1, '#c8f7ff');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, skyH);

    // Bright coastal sun
    var sunX = Math.floor(w * 0.82);
    ctx.fillStyle = 'rgba(255, 240, 140, 0.30)';
    ctx.fillRect(sunX - 24, 8, 48, 48);
    ctx.fillStyle = '#ffe55c';
    ctx.fillRect(sunX - 15, 16, 30, 30);
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(sunX - 9, 22, 18, 18);

    // Calm white coastal clouds
    var cloudSpan = w + 220;
    for (var c = 0; c < 4; c++) {
      var cx = cloudSpan - posMod(scrollX * 0.10 + t * 8 + c * 260, cloudSpan) - 90;
      var cy = 14 + (c % 2) * 20;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.floor(cx + 8), cy, 40, 10);
      ctx.fillRect(Math.floor(cx), cy + 8, 56, 10);
    }

    // Sparkling turquoise & deep-blue ocean gradient
    var oceanGrad = ctx.createLinearGradient(0, skyH, 0, h);
    oceanGrad.addColorStop(0, '#00a8cc');
    oceanGrad.addColorStop(0.45, '#0082b3');
    oceanGrad.addColorStop(1, '#005689');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, skyH, w, h - skyH);

    // Bright horizon shimmer line
    ctx.fillStyle = '#7ef7ff';
    ctx.fillRect(0, skyH, w, 4);

    // Smooth scrolling ocean wave bands & crisp white foam wave crests (ZERO flicker)
    var wavePeriod = 120;
    for (var lane = 0; lane < 7; lane++) {
      var speed = 0.72 + lane * 0.08;
      var wOff = posMod(scrollX * speed, wavePeriod);
      var wy = skyH + 34 + lane * 62;
      if (wy > h - 18) break;
      for (var wx = -wOff + (lane % 2) * 52; wx < w + wavePeriod; wx += wavePeriod) {
        var iwx = Math.floor(wx);
        var bob = Math.floor(Math.sin(t * 2.4 + lane) * 3);
        ctx.fillStyle = 'rgba(126, 247, 255, 0.28)';
        ctx.fillRect(iwx, wy + bob, 48, 4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.fillRect(iwx + 6, wy - 3 + bob, 22, 3);
        ctx.fillRect(iwx + 32, wy - 2 + bob, 10, 3);
      }
    }

    ctx.restore();
  }

  var SURF_OBSTACLE_DATA = {
    shark_fin: {
      palette: {
        'K': '#141e2e', 'G': '#6f7e94', 'L': '#a6b4c9', 'D': '#434f61', 'W': '#ffffff', 'C': '#8ce8ff'
      },
      frames: [[
        '.......KK.....',
        '......KLK.....',
        '.....KLLGK....',
        '....KLLGGGK...',
        '...KLGGGGDK...',
        '..KLGGGGDDK...',
        '..KGGGGGDDK...',
        '.KGGGGGGDDDK..',
        'KCCWWGGGGWWCK.',
        'WWWWWWWWWWWWWW'
      ]]
    },
    reef_rock: {
      palette: {
        'K': '#1b2130', 'G': '#636c82', 'L': '#949eb8', 'D': '#3d4454', 'C': '#48d1cc', 'W': '#ffffff'
      },
      frames: [[
        '.....KKKK.....',
        '...KKLLLLKK...',
        '..KLLGGGGGLK..',
        '.KLGGGCGGGGDK.',
        'KLLGGCCGGGDDDK',
        'KGGGGGGGGDDDDK',
        'KDDDDDDDDDDDDK',
        'CWWDDDDDDDDWWC',
        'WWWWWWWWWWWWWW'
      ]]
    },
    jellyfish: {
      palette: {
        'K': '#240b38', 'P': '#b347ff', 'L': '#e2a8ff', 'W': '#ffffff', 'D': '#7018b5', 'C': '#ff77cc'
      },
      frames: [
        [
          '...KKKKKK...',
          '.KKLLLLLLKK.',
          'KLLWWPPPPPPK',
          'KLLPPPPPPDDK',
          'KPPPPPPPPDDK',
          '.KKKKKKKKKK.',
          '..KC.KP.KC..',
          '.KC..KP..KC.',
          '..KC.KP.KC..',
          '..K..K...K..'
        ],
        [
          '...KKKKKK...',
          '.KKLLLLLLKK.',
          'KLLWWPPPPPPK',
          'KLLPPPPPPDDK',
          'KPPPPPPPPDDK',
          '.KKKKKKKKKK.',
          '.KC..KP..KC.',
          '..KC.KP.KC..',
          '.KC..KP..KC.',
          '.K...K....K.'
        ]
      ]
    }
  };

  function drawSurfObstacle(ctx, x, y, w, h, type, animTime) {
    var t = animTime || 0;
    var keyType = SURF_OBSTACLE_DATA[type] ? type : 'shark_fin';
    var data = SURF_OBSTACLE_DATA[keyType];
    var frameIdx = (data.frames.length > 1) ? (Math.floor(t * 5) % data.frames.length) : 0;
    var mat = data.frames[frameIdx];
    var sprite = buildRedOutlinedSprite('surf_obs_red_' + keyType + '_' + frameIdx, mat, data.palette);
    var padX = Math.max(2, Math.round(w / mat[0].length));
    var padY = Math.max(2, Math.round(h / mat.length));
    drawCached(ctx, sprite, x - padX, y - padY, w + padX * 2, h + padY * 2);
  }

  window.Catto.Sprites = {
    drawCat: drawCat,
    drawMouse: drawMouse,
    drawObstacle: drawObstacle,
    drawPlatform: drawPlatform,
    drawBouncePad: drawBouncePad,
    drawPowerup: drawPowerup,
    drawButterfly: drawButterfly,
    drawHeart: drawHeart,
    drawCatHouse: drawCatHouse,
    drawBurrowEntrance: drawBurrowEntrance,
    drawUndergroundScene: drawUndergroundScene,
    drawWineCellarScene: drawWineCellarScene,
    drawSkiItem: drawSkiItem,
    drawSkiingCat: drawSkiingCat,
    drawSkiSlopeScene: drawSkiSlopeScene,
    drawSkiObstacle: drawSkiObstacle,
    drawBalloonItem: drawBalloonItem,
    drawBalloonCat: drawBalloonCat,
    drawBalloonSkyScene: drawBalloonSkyScene,
    drawBalloonObstacle: drawBalloonObstacle,
    drawSurfItem: drawSurfItem,
    drawSurfingCat: drawSurfingCat,
    drawSurfOceanScene: drawSurfOceanScene,
    drawSurfObstacle: drawSurfObstacle,
    renderPreviewDataUrl: renderPreviewDataUrl
  };
})();
