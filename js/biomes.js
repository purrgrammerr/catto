(function () {
  'use strict';

  window.Catto = window.Catto || {};

  var GROUND_HEIGHT = 76;

  // Positive modulo helper for seamless parallax scrolling
  function posMod(v, m) {
    return ((v % m) + m) % m;
  }

  // Deterministic pseudo-random [0..1) from integer seed
  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // Crisp pixel rectangle helper (snapped to pixel grid)
  function pxRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }

  // Draw a stepped pixel cloud
  function drawPixelCloud(ctx, x, y, scale, mainCol, shadeCol) {
    var s = scale;
    pxRect(ctx, x + 2 * s, y, 6 * s, 2 * s, mainCol);
    pxRect(ctx, x + s, y + s, 9 * s, 2 * s, mainCol);
    pxRect(ctx, x, y + 2 * s, 11 * s, 2 * s, mainCol);
    pxRect(ctx, x + s, y + 3 * s, 9 * s, s, shadeCol);
  }

  // Draw a stepped pixel hill band
  function drawPixelHills(ctx, w, baseY, scrollX, speedFactor, amp, period, step, color, highlightColor) {
    var offset = scrollX * speedFactor;
    ctx.fillStyle = color;
    for (var x = 0; x < w + step; x += step) {
      var worldX = x + offset;
      var hVal = Math.sin(worldX / period) * amp + Math.sin(worldX / (period * 0.47) + 1.3) * (amp * 0.35);
      var topY = Math.floor((baseY - hVal) / 4) * 4;
      ctx.fillRect(x, topY, step + 1, baseY + amp * 2 - topY + 120);
      if (highlightColor) {
        ctx.fillStyle = highlightColor;
        ctx.fillRect(x, topY, step + 1, 4);
        ctx.fillStyle = color;
      }
    }
  }

  // Draw twinkling pixel stars
  function drawStars(ctx, w, skyH, time, count, colors) {
    for (var i = 0; i < count; i++) {
      var sx = Math.floor(hash(i * 3 + 1) * w);
      var sy = Math.floor(hash(i * 3 + 2) * skyH);
      var twinkle = Math.sin(time * (2 + hash(i * 3 + 3) * 4) + i * 1.7);
      if (twinkle < -0.55) continue;
      var size = (twinkle > 0.65 && (i % 4 === 0)) ? 4 : 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(sx, sy, size, size);
      if (size === 4 && twinkle > 0.82) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(sx - 2, sy + 1, 8, 2);
        ctx.fillRect(sx + 1, sy - 2, 2, 8);
      }
    }
  }

  // =========================================================================
  // BIOME 1: Slunečná louka (Sunny Meadow)
  // =========================================================================
  function drawMeadowBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#46b8ff');
    grad.addColorStop(0.55, '#8ee0ff');
    grad.addColorStop(1, '#dcf7c8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Pixel sun with pulsing rays
    var sunX = Math.floor(w * 0.82);
    var sunY = Math.floor(h * 0.19);
    var rayPulse = Math.floor((Math.sin(time * 3) + 1) * 2);
    pxRect(ctx, sunX - 30 - rayPulse, sunY - 30 - rayPulse, 60 + rayPulse * 2, 60 + rayPulse * 2, 'rgba(255, 240, 120, 0.25)');
    pxRect(ctx, sunX - 22, sunY - 22, 44, 44, '#ffe55c');
    pxRect(ctx, sunX - 16, sunY - 16, 32, 32, '#fff7a8');
    // Cardinal sunbeams
    pxRect(ctx, sunX - 4, sunY - 34 - rayPulse, 8, 8, '#ffe55c');
    pxRect(ctx, sunX - 4, sunY + 26 + rayPulse, 8, 8, '#ffe55c');
    pxRect(ctx, sunX - 34 - rayPulse, sunY - 4, 8, 8, '#ffe55c');
    pxRect(ctx, sunX + 26 + rayPulse, sunY - 4, 8, 8, '#ffe55c');

    // Parallax clouds
    var cloudSpan = w + 220;
    for (var i = 0; i < 6; i++) {
      var cx = cloudSpan - posMod(scrollX * 0.08 + time * 10 + i * 210, cloudSpan) - 100;
      var cy = 28 + (i % 3) * 34 + Math.floor(hash(i + 11) * 16);
      drawPixelCloud(ctx, cx, cy, (i % 2 === 0) ? 6 : 5, '#ffffff', '#d6f0ff');
    }

    // Distant blue-green rolling hills
    drawPixelHills(ctx, w, groundY - 58, scrollX, 0.14, 34, 150, 8, '#79c983', '#9be3a0');

    // Mid-ground vibrant meadow hills
    drawPixelHills(ctx, w, groundY - 24, scrollX, 0.30, 22, 110, 8, '#55b559', '#77d96c');

    // Mid-ground cute pixel trees & wildflowers
    var treePeriod = 190;
    var firstTree = Math.floor((scrollX * 0.35) / treePeriod) - 1;
    for (var t = firstTree; t < firstTree + Math.ceil(w / treePeriod) + 3; t++) {
      var tx = Math.floor(t * treePeriod - scrollX * 0.35);
      var ty = groundY - 8;
      if (t % 2 === 0) {
        // Pixel leafy tree
        pxRect(ctx, tx + 10, ty - 24, 8, 24, '#7d4e2d');
        pxRect(ctx, tx, ty - 48, 28, 24, '#2d943c');
        pxRect(ctx, tx + 4, ty - 54, 20, 10, '#4bc452');
        pxRect(ctx, tx + 6, ty - 44, 6, 6, '#7be874');
      } else {
        // Little flower patch
        var flowerCols = ['#ff5c8a', '#ffe047', '#ffffff', '#ff8c42'];
        for (var f = 0; f < 3; f++) {
          var fx = tx + f * 14;
          pxRect(ctx, fx + 2, ty - 8, 2, 8, '#2d943c');
          pxRect(ctx, fx, ty - 12, 6, 6, flowerCols[(Math.abs(t) + f) % flowerCols.length]);
          pxRect(ctx, fx + 2, ty - 10, 2, 2, '#ffe047');
        }
      }
    }

    // Floating sunlit pollen / butterflies
    for (var p = 0; p < 10; p++) {
      var px = w - posMod(scrollX * 0.45 + time * (18 + p * 3) + p * 113, w + 40) + 20;
      var py = groundY - 26 - (p * 19) % 120 + Math.sin(time * 4 + p) * 8;
      pxRect(ctx, px, py, 4, 4, (p % 3 === 0) ? '#fff59d' : '#ffffff');
    }
  }

  function drawMeadowGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 32;
    var off = posMod(scrollX, tile);

    // Rich dirt base
    pxRect(ctx, 0, y + 16, w, GROUND_HEIGHT - 16, '#8c552b');
    pxRect(ctx, 0, y + 40, w, GROUND_HEIGHT - 40, '#6e401d');

    // Top grass strip
    pxRect(ctx, 0, y, w, 16, '#3eb540');
    pxRect(ctx, 0, y, w, 4, '#7be866');

    for (var x = -off; x < w + tile; x += tile) {
      // Grass overhangs & blades
      pxRect(ctx, x + 4, y + 16, 8, 4, '#3eb540');
      pxRect(ctx, x + 20, y + 16, 8, 6, '#2a8f31');
      pxRect(ctx, x + 12, y + 4, 4, 4, '#7be866');
      // Dirt pebbles
      pxRect(ctx, x + 6, y + 28, 6, 4, '#a86b3a');
      pxRect(ctx, x + 20, y + 48, 8, 4, '#593215');
      pxRect(ctx, x + 10, y + 58, 4, 4, '#a86b3a');
    }
  }

  // =========================================================================
  // BIOME 2: Podzimní les (Autumn Forest)
  // =========================================================================
  function drawAutumnBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#5c2a6b');
    grad.addColorStop(0.45, '#c94c4c');
    grad.addColorStop(0.82, '#f59842');
    grad.addColorStop(1, '#ffd275');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Low warm sunset sun
    var sunX = Math.floor(w * 0.72);
    var sunY = Math.floor(groundY - 96);
    pxRect(ctx, sunX - 38, sunY - 38, 76, 76, 'rgba(255, 200, 90, 0.22)');
    pxRect(ctx, sunX - 26, sunY - 26, 52, 52, '#ffbe55');
    pxRect(ctx, sunX - 18, sunY - 18, 36, 36, '#fff0a8');

    // Sunset clouds
    var cloudSpan = w + 220;
    for (var i = 0; i < 5; i++) {
      var cx = cloudSpan - posMod(scrollX * 0.06 + time * 8 + i * 240, cloudSpan) - 100;
      var cy = 34 + (i % 3) * 28;
      drawPixelCloud(ctx, cx, cy, 5, '#ffb37b', '#d46657');
    }

    // Distant pine ridge
    drawPixelHills(ctx, w, groundY - 62, scrollX, 0.12, 30, 140, 8, '#592944', '#7a3b57');

    // Layered pine silhouettes
    var pinePeriod = 76;
    var pStart = Math.floor((scrollX * 0.22) / pinePeriod) - 1;
    for (var p = pStart; p < pStart + Math.ceil(w / pinePeriod) + 3; p++) {
      var px = Math.floor(p * pinePeriod - scrollX * 0.22);
      var ph = 54 + Math.floor(hash(p + 31) * 32);
      pxRect(ctx, px + 14, groundY - 20, 6, 20, '#3d1c2e');
      for (var tier = 0; tier < 4; tier++) {
        var tw = 34 - tier * 6;
        var tx = px + Math.floor((34 - tw) / 2);
        pxRect(ctx, tx, groundY - 26 - tier * Math.floor(ph / 4.5), tw, 14, '#703044');
      }
    }

    // Mid-ground autumn orange/red/gold trees
    var treePeriod = 135;
    var tStart = Math.floor((scrollX * 0.38) / treePeriod) - 1;
    var leafCols = ['#e65c2e', '#f59e2d', '#c92a3e', '#f2c14e'];
    var shadeCols = ['#a83619', '#ba6b14', '#8c192b', '#c28b25'];
    for (var t = tStart; t < tStart + Math.ceil(w / treePeriod) + 3; t++) {
      var tx2 = Math.floor(t * treePeriod - scrollX * 0.38);
      var ci = Math.abs(t) % leafCols.length;
      var trunkH = 38 + (Math.abs(t * 7) % 18);
      pxRect(ctx, tx2 + 16, groundY - trunkH, 10, trunkH, '#4a2518');
      pxRect(ctx, tx2, groundY - trunkH - 34, 42, 32, shadeCols[ci]);
      pxRect(ctx, tx2 + 4, groundY - trunkH - 42, 34, 26, leafCols[ci]);
      pxRect(ctx, tx2 + 10, groundY - trunkH - 38, 12, 8, '#ffe082');
    }

    // Falling swirling pixel autumn leaves
    var fallCols = ['#ff6b35', '#ffd166', '#d62828', '#f77f00'];
    for (var lf = 0; lf < 18; lf++) {
      var lx = w - posMod(scrollX * 0.55 + time * (32 + (lf % 4) * 9) + lf * 97, w + 40) + 20;
      var ly = posMod(time * (36 + (lf % 3) * 14) + lf * 47, groundY - 8);
      lx += Math.sin(time * 3 + lf) * 10;
      pxRect(ctx, lx, ly, 6, 4, fallCols[lf % fallCols.length]);
    }
  }

  function drawAutumnGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 32;
    var off = posMod(scrollX, tile);

    pxRect(ctx, 0, y + 14, w, GROUND_HEIGHT - 14, '#59331d');
    pxRect(ctx, 0, y + 42, w, GROUND_HEIGHT - 42, '#402212');

    // Fallen leaf carpet top
    pxRect(ctx, 0, y, w, 14, '#d96b27');
    pxRect(ctx, 0, y, w, 4, '#f5a638');

    for (var x = -off; x < w + tile; x += tile) {
      pxRect(ctx, x + 2, y + 4, 8, 4, '#c9382e');
      pxRect(ctx, x + 16, y + 6, 10, 4, '#f2c14e');
      pxRect(ctx, x + 8, y + 14, 8, 4, '#b84c1d');
      pxRect(ctx, x + 22, y + 14, 6, 4, '#d96b27');
      // Woodland roots & stones
      pxRect(ctx, x + 4, y + 30, 12, 4, '#78472a');
      pxRect(ctx, x + 18, y + 52, 8, 4, '#2e170b');
    }
  }

  // =========================================================================
  // BIOME 3: Noční město (Starry City Rooftops)
  // =========================================================================
  function drawCityBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#090d26');
    grad.addColorStop(0.55, '#16204a');
    grad.addColorStop(1, '#28366b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Twinkling stars
    drawStars(ctx, w, groundY * 0.65, time, 40, ['#ffffff', '#c7e6ff', '#ffe89c']);

    // Glowing pixel moon
    var moonX = Math.floor(w * 0.80);
    var moonY = Math.floor(h * 0.18);
    pxRect(ctx, moonX - 30, moonY - 30, 60, 60, 'rgba(180, 220, 255, 0.16)');
    pxRect(ctx, moonX - 20, moonY - 20, 40, 40, '#fff7cc');
    pxRect(ctx, moonX - 12, moonY - 12, 8, 8, '#e3d598');
    pxRect(ctx, moonX + 4, moonY + 2, 10, 8, '#e3d598');

    // Far skyline silhouette
    var farW = 56;
    var fStart = Math.floor((scrollX * 0.12) / farW) - 1;
    for (var fb = fStart; fb < fStart + Math.ceil(w / farW) + 3; fb++) {
      var bx = Math.floor(fb * farW - scrollX * 0.12);
      var bh = 68 + Math.floor(hash(fb * 13 + 7) * 95);
      pxRect(ctx, bx, groundY - bh, farW - 4, bh, '#111838');
      pxRect(ctx, bx, groundY - bh, farW - 4, 4, '#212d5e');
    }

    // Mid-ground detailed skyscrapers with steady lit windows & gentle beacons
    var midW = 76;
    var mStart = Math.floor((scrollX * 0.28) / midW) - 1;
    var blinkOn = Math.floor(time * 0.9) % 2 === 0;
    for (var mb = mStart; mb < mStart + Math.ceil(w / midW) + 3; mb++) {
      var mx = Math.floor(mb * midW - scrollX * 0.28);
      var mh = 72 + Math.floor(hash(mb * 19 + 3) * 110);
      var bw = midW - 8;
      var topY = groundY - mh;

      pxRect(ctx, mx, topY, bw, mh, '#1a2347');
      pxRect(ctx, mx, topY, bw, 4, '#364882');

      // Rooftop antenna (gentle slow beacon)
      if (Math.abs(mb) % 3 === 0) {
        pxRect(ctx, mx + Math.floor(bw / 2) - 2, topY - 22, 4, 22, '#4a5a8f');
        pxRect(ctx, mx + Math.floor(bw / 2) - 2, topY - 24, 4, 4, blinkOn ? '#e85d75' : '#4f1b2b');
      }

      // Steady lit pixel windows (seeded by building-local col/row, NOT screen x!)
      var rowIdx = 0;
      for (var wy = topY + 12; wy < groundY - 14; wy += 16) {
        var colIdx = 0;
        for (var wx = mx + 8; wx < mx + bw - 10; wx += 14) {
          var seed = mb * 97 + rowIdx * 17 + colIdx * 31;
          var lit = hash(seed) > 0.48;
          if (lit) {
            var winCol = (hash(seed + 5) > 0.72) ? '#5bb8d9' : '#d9c26b';
            pxRect(ctx, wx, wy, 8, 8, winCol);
          } else {
            pxRect(ctx, wx, wy, 8, 8, '#121833');
          }
          colIdx++;
        }
        rowIdx++;
      }
    }

    // Subtle calm city stars reflection
    for (var sp = 0; sp < 4; sp++) {
      var sx = w - posMod(scrollX * 0.25 + time * 10 + sp * 231, w + 40) + 20;
      var sy = groundY - 24 - (sp * 29) % 80;
      pxRect(ctx, sx, sy, 2, 2, 'rgba(180,220,255,0.35)');
    }
  }

  function drawCityGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 40;
    var off = posMod(scrollX, tile);

    // Concrete rooftop ledge
    pxRect(ctx, 0, y, w, 14, '#5a6582');
    pxRect(ctx, 0, y, w, 4, '#8b99bd');
    // Dark brick building wall underneath
    pxRect(ctx, 0, y + 14, w, GROUND_HEIGHT - 14, '#262d47');

    for (var x = -off; x < w + tile; x += tile) {
      // Yellow/black urban curb stripe
      pxRect(ctx, x, y + 10, 20, 4, '#ffd23f');
      pxRect(ctx, x + 20, y + 10, 20, 4, '#1b2036');
      // Rooftop panel seam
      pxRect(ctx, x, y + 4, 2, 6, '#39415e');
      // Brick/vent facade
      pxRect(ctx, x + 6, y + 24, 26, 12, '#1b2138');
      pxRect(ctx, x + 10, y + 28, 18, 4, '#3a466e');
      pxRect(ctx, x + 4, y + 48, 14, 8, '#323c5e');
      pxRect(ctx, x + 22, y + 48, 14, 8, '#323c5e');
    }
  }

  // =========================================================================
  // BIOME 4: Zlatá poušť (Golden Desert)
  // =========================================================================
  function drawDesertBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#ff8e3c');
    grad.addColorStop(0.45, '#ffbe55');
    grad.addColorStop(0.85, '#ffe699');
    grad.addColorStop(1, '#fff3c4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Big blazing desert sun with shimmering heat halo
    var sunX = Math.floor(w * 0.78);
    var sunY = Math.floor(h * 0.22);
    var shimmer = Math.floor(Math.sin(time * 4) * 3);
    pxRect(ctx, sunX - 38 - shimmer, sunY - 38 - shimmer, 76 + shimmer * 2, 76 + shimmer * 2, 'rgba(255, 245, 160, 0.25)');
    pxRect(ctx, sunX - 26, sunY - 26, 52, 52, '#fff07c');
    pxRect(ctx, sunX - 18, sunY - 18, 36, 36, '#ffffff');

    // Distant pixel pyramids (slow parallax)
    var pyrPeriod = 280;
    var pStart = Math.floor((scrollX * 0.10) / pyrPeriod) - 1;
    for (var p = pStart; p < pStart + Math.ceil(w / pyrPeriod) + 3; p++) {
      var px = Math.floor(p * pyrPeriod - scrollX * 0.10);
      var size = (Math.abs(p) % 2 === 0) ? 104 : 76;
      var base = groundY - 38;
      // Stepped pixel pyramid: sunlit left face, shadowed right face
      for (var row = 0; row < size; row += 6) {
        var halfW = Math.floor(((size - row) / size) * size * 0.9);
        var ry = base - row;
        pxRect(ctx, px - halfW, ry, halfW, 6, '#e6a145');
        pxRect(ctx, px, ry, halfW, 6, '#b56e28');
      }
    }

    // Far warm sand dunes
    drawPixelHills(ctx, w, groundY - 36, scrollX, 0.18, 22, 160, 8, '#e8a243', '#ffd275');

    // Near golden dunes
    drawPixelHills(ctx, w, groundY - 14, scrollX, 0.34, 16, 120, 8, '#d98829', '#f5b84c');

    // Drifting golden sand motes
    for (var s = 0; s < 16; s++) {
      var sx = w - posMod(scrollX * 0.6 + time * (65 + (s % 4) * 18) + s * 83, w + 30) + 15;
      var sy = groundY - 10 - (s * 17) % 130 + Math.sin(time * 5 + s) * 4;
      pxRect(ctx, sx, sy, 4, 2, 'rgba(255, 240, 175, 0.75)');
    }
  }

  function drawDesertGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 36;
    var off = posMod(scrollX, tile);

    // Rippled golden sand top
    pxRect(ctx, 0, y, w, 14, '#f2b84b');
    pxRect(ctx, 0, y, w, 4, '#ffe184');
    // Sandstone strata
    pxRect(ctx, 0, y + 14, w, 28, '#cc812b');
    pxRect(ctx, 0, y + 42, w, GROUND_HEIGHT - 42, '#a35b1d');

    for (var x = -off; x < w + tile; x += tile) {
      // Sand wave ripples
      pxRect(ctx, x + 4, y + 6, 14, 4, '#ffe184');
      pxRect(ctx, x + 20, y + 10, 12, 4, '#d99530');
      // Sandstone block lines
      pxRect(ctx, x, y + 18, 32, 2, '#b0681e');
      pxRect(ctx, x + 16, y + 18, 2, 24, '#b0681e');
      pxRect(ctx, x + 6, y + 50, 10, 4, '#854512');
      pxRect(ctx, x + 22, y + 58, 8, 4, '#c47629');
    }
  }

  // =========================================================================
  // BIOME 5: Zasněžené hory (Snowy Peaks)
  // =========================================================================
  function drawSnowBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#0a1633');
    grad.addColorStop(0.45, '#13315c');
    grad.addColorStop(0.85, '#2b6187');
    grad.addColorStop(1, '#79b8d1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Stars
    drawStars(ctx, w, groundY * 0.5, time, 32, ['#ffffff', '#a8f0ff', '#d9b3ff']);

    // Animated aurora borealis pixel curtains
    var aurStep = 12;
    for (var ax = 0; ax < w; ax += aurStep) {
      var wave1 = Math.sin(ax * 0.012 + time * 1.4) * 20;
      var wave2 = Math.cos(ax * 0.02 - time * 0.9) * 14;
      var ay = Math.floor((48 + wave1 + wave2) / 4) * 4;
      var ah = 36 + Math.floor(Math.sin(ax * 0.018 + time * 2) * 14);
      pxRect(ctx, ax, ay, aurStep, ah, 'rgba(64, 245, 180, 0.22)');
      pxRect(ctx, ax, ay + 12, aurStep, Math.floor(ah * 0.6), 'rgba(92, 225, 255, 0.24)');
      pxRect(ctx, ax, ay - 6, aurStep, 10, 'rgba(179, 102, 255, 0.16)');
    }

    // Distant towering snow-capped mountain peaks
    var mtnPeriod = 180;
    var mStart = Math.floor((scrollX * 0.12) / mtnPeriod) - 1;
    for (var m = mStart; m < mStart + Math.ceil(w / mtnPeriod) + 3; m++) {
      var mx = Math.floor(m * mtnPeriod - scrollX * 0.12);
      var mh = 115 + Math.floor(hash(m * 11 + 5) * 65);
      var base = groundY - 22;
      for (var row = 0; row < mh; row += 6) {
        var frac = row / mh;
        var halfW = Math.floor((1 - frac) * mh * 0.78);
        var ry = base - row;
        var isCap = frac > 0.64;
        pxRect(ctx, mx - halfW, ry, halfW, 6, isCap ? '#ffffff' : '#3a628a');
        pxRect(ctx, mx, ry, halfW, 6, isCap ? '#b8e3fa' : '#224266');
      }
    }

    // Mid-ground frosted pine trees
    var pinePeriod = 96;
    var pStart = Math.floor((scrollX * 0.34) / pinePeriod) - 1;
    for (var p = pStart; p < pStart + Math.ceil(w / pinePeriod) + 3; p++) {
      var px = Math.floor(p * pinePeriod - scrollX * 0.34);
      var ph = 42 + (Math.abs(p * 13) % 24);
      pxRect(ctx, px + 14, groundY - 14, 6, 14, '#362d3d');
      for (var tier = 0; tier < 3; tier++) {
        var tw = 34 - tier * 8;
        var tx = px + Math.floor((34 - tw) / 2);
        var ty = groundY - 24 - tier * Math.floor(ph / 3.2);
        pxRect(ctx, tx, ty, tw, 12, '#1f5463');
        pxRect(ctx, tx + 2, ty, tw - 4, 4, '#e6f7ff');
      }
    }

    // Falling pixel snow (two parallax depths)
    for (var sf = 0; sf < 28; sf++) {
      var depth = (sf % 2 === 0) ? 1 : 0.6;
      var sx = w - posMod(scrollX * 0.35 * depth + time * (26 * depth) + sf * 73, w + 20) + 10;
      var sy = posMod(time * (48 * depth + (sf % 3) * 10) + sf * 41, groundY);
      sx += Math.sin(time * 2.5 + sf) * 6;
      var sz = (depth === 1) ? 4 : 2;
      pxRect(ctx, sx, sy, sz, sz, depth === 1 ? '#ffffff' : '#bfeaff');
    }
  }

  function drawSnowGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 32;
    var off = posMod(scrollX, tile);

    // Frozen slate stone base
    pxRect(ctx, 0, y + 16, w, GROUND_HEIGHT - 16, '#395a7a');
    pxRect(ctx, 0, y + 44, w, GROUND_HEIGHT - 44, '#253e59');

    // Crisp snow crust
    pxRect(ctx, 0, y, w, 16, '#dff5ff');
    pxRect(ctx, 0, y, w, 6, '#ffffff');

    for (var x = -off; x < w + tile; x += tile) {
      // Hanging snow/icicle trim
      pxRect(ctx, x + 4, y + 16, 8, 6, '#9ad6f5');
      pxRect(ctx, x + 6, y + 22, 4, 4, '#68b2db');
      pxRect(ctx, x + 20, y + 16, 8, 4, '#dff5ff');
      // Stone blocks
      pxRect(ctx, x + 2, y + 32, 14, 6, '#4b7399');
      pxRect(ctx, x + 18, y + 52, 10, 6, '#1a2f45');
    }
  }

  // =========================================================================
  // BIOME 6: Kouzelná galaxie (Cosmic Dreamland)
  // =========================================================================
  function drawGalaxyBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#0a041f');
    grad.addColorStop(0.45, '#1d0d47');
    grad.addColorStop(0.82, '#2d1563');
    grad.addColorStop(1, '#15425e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    // Nebula pixel bands
    var nebStep = 16;
    for (var nx = 0; nx < w; nx += nebStep) {
      var ny = Math.floor(75 + Math.sin(nx * 0.009 + time * 0.5) * 28);
      pxRect(ctx, nx, ny, nebStep, 34, 'rgba(217, 70, 239, 0.14)');
      pxRect(ctx, nx, ny + 18, nebStep, 26, 'rgba(56, 239, 255, 0.13)');
    }

    // Multi-colored twinkling starfield
    drawStars(ctx, w, groundY - 12, time, 55, ['#ffffff', '#ff99ff', '#7af7ff', '#ffe680']);

    // Periodic pixel shooting star
    var shootCycle = time % 4.5;
    if (shootCycle < 0.7) {
      var prog = shootCycle / 0.7;
      var shX = Math.floor(w * 0.85 - prog * w * 0.55);
      var shY = Math.floor(24 + prog * 95);
      pxRect(ctx, shX, shY, 6, 6, '#ffffff');
      pxRect(ctx, shX + 6, shY - 3, 10, 4, '#7af7ff');
      pxRect(ctx, shX + 16, shY - 6, 12, 2, 'rgba(217, 107, 255, 0.7)');
    }

    // Floating ringed pixel planet
    var plX = Math.floor(w * 0.76 - posMod(scrollX * 0.03, w + 160) * 0.25);
    var plY = Math.floor(h * 0.23);
    // Back ring
    pxRect(ctx, plX - 42, plY - 4, 84, 6, 'rgba(102, 247, 255, 0.65)');
    // Planet sphere (pixelated)
    pxRect(ctx, plX - 20, plY - 24, 40, 48, '#a838e8');
    pxRect(ctx, plX - 24, plY - 18, 48, 36, '#a838e8');
    pxRect(ctx, plX - 18, plY - 16, 36, 8, '#d96bff');
    pxRect(ctx, plX - 20, plY + 4, 40, 8, '#6e1cb3');
    pxRect(ctx, plX - 14, plY - 20, 12, 6, '#ffb8ff');
    // Front ring highlight
    pxRect(ctx, plX - 44, plY + 2, 88, 6, '#7af7ff');
    pxRect(ctx, plX - 36, plY + 6, 72, 4, '#ffe680');

    // Second small floating moon
    var m2X = Math.floor(w * 0.24);
    var m2Y = Math.floor(h * 0.17 + Math.sin(time * 1.2) * 5);
    pxRect(ctx, m2X - 12, m2Y - 12, 24, 24, '#59e8d8');
    pxRect(ctx, m2X - 8, m2Y - 8, 6, 6, '#b8fff6');
    pxRect(ctx, m2X + 2, m2Y + 2, 6, 6, '#2bb3a6');

    // Distant floating crystal islands
    var islPeriod = 220;
    var iStart = Math.floor((scrollX * 0.20) / islPeriod) - 1;
    for (var isl = iStart; isl < iStart + Math.ceil(w / islPeriod) + 3; isl++) {
      var ix = Math.floor(isl * islPeriod - scrollX * 0.20);
      var iy = groundY - 62 - (Math.abs(isl * 17) % 34) + Math.floor(Math.sin(time * 1.8 + isl) * 5);
      pxRect(ctx, ix, iy, 52, 10, '#6a2ba8');
      pxRect(ctx, ix + 8, iy + 10, 36, 8, '#451873');
      pxRect(ctx, ix + 18, iy + 18, 16, 6, '#2c0d4d');
      // Glowing mini crystal spire on island
      pxRect(ctx, ix + 20, iy - 16, 8, 16, '#ff59e6');
      pxRect(ctx, ix + 22, iy - 20, 4, 6, '#ffffff');
      pxRect(ctx, ix + 12, iy - 10, 6, 10, '#59f2ff');
    }

    // Floating stardust particles
    for (var st = 0; st < 16; st++) {
      var sx = w - posMod(scrollX * 0.5 + time * (24 + st * 2) + st * 89, w + 30) + 15;
      var sy = groundY - 18 - (st * 23) % 140 + Math.sin(time * 3 + st) * 8;
      pxRect(ctx, sx, sy, 4, 4, (st % 2 === 0) ? '#7af7ff' : '#ff80f7');
    }
  }

  function drawGalaxyGround(ctx, w, h, scrollX) {
    var y = h - GROUND_HEIGHT;
    var tile = 36;
    var off = posMod(scrollX, tile);
    var neonCol = '#7af7ff';

    // Deep obsidian crystal base
    pxRect(ctx, 0, y + 12, w, GROUND_HEIGHT - 12, '#1d1038');
    pxRect(ctx, 0, y + 40, w, GROUND_HEIGHT - 40, '#110724');

    // Steady crystal top rim (no harsh flashing)
    pxRect(ctx, 0, y, w, 12, '#7d2ae8');
    pxRect(ctx, 0, y, w, 4, neonCol);

    for (var x = -off; x < w + tile; x += tile) {
      pxRect(ctx, x + 4, y + 6, 12, 4, '#b86bff');
      pxRect(ctx, x + 22, y + 6, 8, 4, '#59d6e8');
      // Geometric crystal tiles & energy veins
      pxRect(ctx, x, y + 12, 2, GROUND_HEIGHT - 12, '#2d1854');
      pxRect(ctx, x + 8, y + 24, 18, 4, '#4e208c');
      pxRect(ctx, x + 12, y + 24, 8, 4, '#7af7ff');
      pxRect(ctx, x + 6, y + 48, 12, 8, '#28134d');
      pxRect(ctx, x + 22, y + 54, 8, 4, '#a838e8');
    }
  }

  // =========================================================================
  // LEVEL DEFINITIONS (6 distinct Czech-named biomes, smooth fair pacing)
  // =========================================================================
  var LEVELS = [
    {
      level: 1,
      name: 'Slunečná louka',
      subtitle: 'Klidný start • skákej i po obláčcích!',
      miceGoal: 6,
      speed: 235,
      spawnIntervalMin: 1.55,
      spawnIntervalMax: 2.35,
      mouseIntervalMin: 1.15,
      mouseIntervalMax: 1.85,
      groundObstacles: ['bush', 'box', 'fence'],
      aerialObstacles: [],
      aerialChance: 0,
      doubleObstacleChance: 0,
      goldenMouseChance: 0.14,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#4cc938',
      platformStyle: 'meadow',
      drawBackground: drawMeadowBg,
      drawGround: drawMeadowGround
    },
    {
      level: 2,
      name: 'Podzimní les',
      subtitle: 'Šustící listí a dřevěné lávky',
      miceGoal: 8,
      speed: 265,
      spawnIntervalMin: 1.40,
      spawnIntervalMax: 2.15,
      mouseIntervalMin: 1.10,
      mouseIntervalMax: 1.80,
      groundObstacles: ['mushroom', 'stump', 'fence'],
      aerialObstacles: ['bird'],
      aerialChance: 0.12,
      doubleObstacleChance: 0.06,
      goldenMouseChance: 0.15,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#f58b2a',
      platformStyle: 'autumn',
      drawBackground: drawAutumnBg,
      drawGround: drawAutumnGround
    },
    {
      level: 3,
      name: 'Noční město',
      subtitle: 'Klidná noc • střešní terasy a nebeská stezka',
      miceGoal: 10,
      speed: 295,
      spawnIntervalMin: 1.28,
      spawnIntervalMax: 2.00,
      mouseIntervalMin: 1.05,
      mouseIntervalMax: 1.75,
      groundObstacles: ['trashcan', 'hydrant', 'box'],
      aerialObstacles: ['bat', 'plane'],
      aerialChance: 0.18,
      doubleObstacleChance: 0.10,
      goldenMouseChance: 0.16,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#56c2ff',
      platformStyle: 'city',
      drawBackground: drawCityBg,
      drawGround: drawCityGround
    },
    {
      level: 4,
      name: 'Zlatá poušť',
      subtitle: 'Horké duny a pískovcové můstky',
      miceGoal: 12,
      speed: 325,
      spawnIntervalMin: 1.18,
      spawnIntervalMax: 1.88,
      mouseIntervalMin: 1.00,
      mouseIntervalMax: 1.70,
      groundObstacles: ['cactus', 'rock', 'box'],
      aerialObstacles: ['bird'],
      aerialChance: 0.22,
      doubleObstacleChance: 0.15,
      goldenMouseChance: 0.17,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#f5b027',
      platformStyle: 'desert',
      drawBackground: drawDesertBg,
      drawGround: drawDesertGround
    },
    {
      level: 5,
      name: 'Zasněžené hory',
      subtitle: 'Polární záře a ledové římsy',
      miceGoal: 14,
      speed: 355,
      spawnIntervalMin: 1.08,
      spawnIntervalMax: 1.74,
      mouseIntervalMin: 0.95,
      mouseIntervalMax: 1.65,
      groundObstacles: ['snowdrift', 'icicle', 'rock'],
      aerialObstacles: ['bird', 'plane'],
      aerialChance: 0.25,
      doubleObstacleChance: 0.18,
      goldenMouseChance: 0.19,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#66f0ff',
      platformStyle: 'snow',
      drawBackground: drawSnowBg,
      drawGround: drawSnowGround
    },
    {
      level: 6,
      name: 'Kouzelná galaxie',
      subtitle: 'Vesmírné ostrůvky a létající talíře',
      miceGoal: 16,
      speed: 385,
      spawnIntervalMin: 1.00,
      spawnIntervalMax: 1.62,
      mouseIntervalMin: 0.92,
      mouseIntervalMax: 1.58,
      groundObstacles: ['crystal', 'rock', 'icicle'],
      aerialObstacles: ['ufo', 'bat'],
      aerialChance: 0.28,
      doubleObstacleChance: 0.22,
      goldenMouseChance: 0.22,
      groundHeight: GROUND_HEIGHT,
      accentColor: '#d96bff',
      platformStyle: 'galaxy',
      drawBackground: drawGalaxyBg,
      drawGround: drawGalaxyGround
    }
  ];

  function getLevelConfig(levelNumber) {
    var lvl = Math.max(1, Math.floor(levelNumber || 1));
    if (lvl <= LEVELS.length) {
      var base = LEVELS[lvl - 1];
      return {
        level: base.level,
        name: base.name,
        subtitle: base.subtitle,
        miceGoal: base.miceGoal,
        speed: base.speed,
        spawnIntervalMin: base.spawnIntervalMin,
        spawnIntervalMax: base.spawnIntervalMax,
        mouseIntervalMin: base.mouseIntervalMin,
        mouseIntervalMax: base.mouseIntervalMax,
        groundObstacles: base.groundObstacles.slice(),
        aerialObstacles: base.aerialObstacles.slice(),
        aerialChance: base.aerialChance,
        doubleObstacleChance: base.doubleObstacleChance,
        goldenMouseChance: base.goldenMouseChance,
        groundHeight: base.groundHeight,
        accentColor: base.accentColor,
        platformStyle: base.platformStyle,
        drawBackground: base.drawBackground,
        drawGround: base.drawGround
      };
    }

    // Level 7+: cycle biomes with smooth, fair escalation (capped so it stays polished!)
    var idx = (lvl - 1) % LEVELS.length;
    var extra = lvl - LEVELS.length;
    var cycle = Math.floor((lvl - 1) / LEVELS.length) + 1;
    var tmpl = LEVELS[idx];

    var aerialObs = tmpl.aerialObstacles.length > 0 ? tmpl.aerialObstacles.slice() : ['bird'];

    return {
      level: lvl,
      name: tmpl.name,
      subtitle: 'Mistrovská výzva • Cyklus ' + cycle,
      miceGoal: 16 + extra * 2,
      speed: Math.min(465, 385 + extra * 14),
      spawnIntervalMin: Math.max(0.84, 1.00 - extra * 0.025),
      spawnIntervalMax: Math.max(1.38, 1.62 - extra * 0.03),
      mouseIntervalMin: Math.max(0.82, 0.92 - extra * 0.015),
      mouseIntervalMax: Math.max(1.38, 1.58 - extra * 0.02),
      groundObstacles: tmpl.groundObstacles.slice(),
      aerialObstacles: aerialObs,
      aerialChance: Math.min(0.38, 0.28 + extra * 0.018),
      doubleObstacleChance: Math.min(0.30, 0.22 + extra * 0.015),
      goldenMouseChance: Math.min(0.28, 0.22 + extra * 0.01),
      groundHeight: GROUND_HEIGHT,
      accentColor: tmpl.accentColor,
      platformStyle: tmpl.platformStyle,
      drawBackground: tmpl.drawBackground,
      drawGround: tmpl.drawGround
    };
  }

  window.Catto.Biomes = {
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig
  };
})();
