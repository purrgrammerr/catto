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

  // Crisp pixel rectangle helper
  function pxRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }

  function drawPixelCloud(ctx, x, y, scale, mainCol, shadeCol) {
    var s = scale;
    pxRect(ctx, x + 2 * s, y, 6 * s, 2 * s, mainCol);
    pxRect(ctx, x + s, y + s, 9 * s, 2 * s, mainCol);
    pxRect(ctx, x, y + 2 * s, 11 * s, 2 * s, mainCol);
    pxRect(ctx, x + s, y + 3 * s, 9 * s, s, shadeCol);
  }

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

  function drawStars(ctx, w, skyH, time, count, colors) {
    for (var i = 0; i < count; i++) {
      var sx = Math.floor(hash(i * 3 + 1) * w);
      var sy = Math.floor(hash(i * 3 + 2) * skyH);
      var twinkle = Math.sin(time * (1.8 + hash(i * 3 + 3) * 3.2) + i * 1.7);
      if (twinkle < -0.55) continue;
      var size = (twinkle > 0.68 && (i % 4 === 0)) ? 4 : 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(sx, sy, size, size);
    }
  }

  function drawAurora(ctx, w, time) {
    var aurStep = 14;
    for (var ax = 0; ax < w; ax += aurStep) {
      var wave1 = Math.sin(ax * 0.012 + time * 1.2) * 18;
      var wave2 = Math.cos(ax * 0.02 - time * 0.8) * 12;
      var ay = Math.floor((44 + wave1 + wave2) / 4) * 4;
      var ah = 34 + Math.floor(Math.sin(ax * 0.018 + time * 1.8) * 12);
      pxRect(ctx, ax, ay, aurStep, ah, 'rgba(64, 245, 180, 0.20)');
      pxRect(ctx, ax, ay + 10, aurStep, Math.floor(ah * 0.55), 'rgba(92, 225, 255, 0.20)');
      pxRect(ctx, ax, ay - 6, aurStep, 8, 'rgba(179, 102, 255, 0.14)');
    }
  }

  // =========================================================================
  // VEXILLOLOGICALLY ACCURATE NATIONAL FLAGS (48x32 cached offscreen canvases)
  // =========================================================================
  var flagCache = {};

  function drawMiniStar(g, cx, cy, r, color) {
    g.fillStyle = color;
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = (i % 2 === 0) ? r : r * 0.44;
      var ang = -Math.PI / 2 + i * (Math.PI / 5);
      var px = cx + Math.cos(ang) * rad;
      var py = cy + Math.sin(ang) * rad;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }

  function drawUnionJack(g, x, y, w, h) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();

    // Royal blue field
    g.fillStyle = '#012169';
    g.fillRect(x, y, w, h);

    // White diagonal saltires
    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(2, h * 0.20);
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h);
    g.moveTo(x + w, y); g.lineTo(x, y + h);
    g.stroke();

    // Red diagonal saltires
    g.strokeStyle = '#c8102e';
    g.lineWidth = Math.max(1, h * 0.09);
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h);
    g.moveTo(x + w, y); g.lineTo(x, y + h);
    g.stroke();

    // White-fimbriated central cross
    var cw = Math.max(3, Math.round(h * 0.30));
    var rw = Math.max(2, Math.round(h * 0.18));
    g.fillStyle = '#ffffff';
    g.fillRect(x + Math.round((w - cw) / 2), y, cw, h);
    g.fillRect(x, y + Math.round((h - cw) / 2), w, cw);

    // Red St George's cross
    g.fillStyle = '#c8102e';
    g.fillRect(x + Math.round((w - rw) / 2), y, rw, h);
    g.fillRect(x, y + Math.round((h - rw) / 2), w, rw);

    g.restore();
  }

  function buildFlagCanvas(code) {
    if (flagCache[code]) return flagCache[code];
    var W = 48;
    var H = 32;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    var i;
    if (code === 'CZ') {
      // Top white, bottom red, blue hoist triangle reaching w/2
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#d7141a'; g.fillRect(0, 16, W, 16);
      g.fillStyle = '#11457e';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 16); g.lineTo(0, 32); g.closePath(); g.fill();
    } else if (code === 'SK') {
      // White / Blue / Red horizontal + coat of arms left of center
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#0b4ea2'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#ee1c25'; g.fillRect(0, 21, W, 11);
      // Shield left-center
      g.fillStyle = '#ffffff'; g.fillRect(10, 9, 10, 13);
      g.fillStyle = '#ee1c25'; g.fillRect(11, 10, 8, 11);
      g.fillStyle = '#0b4ea2'; g.fillRect(11, 17, 8, 4);
      g.fillStyle = '#ffffff';
      g.fillRect(14, 11, 2, 7);
      g.fillRect(12, 12, 6, 1);
      g.fillRect(12, 14, 6, 1);
    } else if (code === 'IT') {
      g.fillStyle = '#009246'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ce2b37'; g.fillRect(32, 0, 16, H);
    } else if (code === 'FR') {
      g.fillStyle = '#002395'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ed2939'; g.fillRect(32, 0, 16, H);
    } else if (code === 'CH') {
      // Red field with centered white Greek cross NOT touching edges
      g.fillStyle = '#d52b1e'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.fillRect(21, 6, 6, 20);
      g.fillRect(14, 13, 20, 6);
    } else if (code === 'AT') {
      g.fillStyle = '#ed2939'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#ed2939'; g.fillRect(0, 21, W, 11);
    } else if (code === 'JP') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#bc002d';
      g.beginPath(); g.arc(24, 16, 9, 0, Math.PI * 2); g.fill();
    } else if (code === 'EG') {
      g.fillStyle = '#ce1126'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#000000'; g.fillRect(0, 21, W, 11);
      // Tiny gold Eagle of Saladin center
      g.fillStyle = '#c09300';
      g.fillRect(22, 13, 4, 6);
      g.fillRect(20, 14, 8, 3);
      g.fillRect(23, 12, 2, 1);
    } else if (code === 'GR') {
      // 9 blue/white stripes + blue top-left canton with white cross
      for (i = 0; i < 9; i++) {
        g.fillStyle = (i % 2 === 0) ? '#0d5eaf' : '#ffffff';
        var y0 = Math.round(i * H / 9);
        var y1 = Math.round((i + 1) * H / 9);
        g.fillRect(0, y0, W, y1 - y0);
      }
      var ch = Math.round(5 * H / 9);
      g.fillStyle = '#0d5eaf'; g.fillRect(0, 0, 18, ch);
      g.fillStyle = '#ffffff';
      g.fillRect(7, 0, 4, ch);
      g.fillRect(0, Math.round(ch / 2) - 2, 18, 4);
    } else if (code === 'DE') {
      g.fillStyle = '#000000'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#dd0000'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#ffce00'; g.fillRect(0, 21, W, 11);
    } else if (code === 'GB') {
      drawUnionJack(g, 0, 0, W, H);
    } else if (code === 'NL') {
      g.fillStyle = '#ae1c28'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#21468b'; g.fillRect(0, 21, W, 11);
    } else if (code === 'ES') {
      // Red / Yellow(2x) / Red + crest left-center
      g.fillStyle = '#aa151b'; g.fillRect(0, 0, W, 8);
      g.fillStyle = '#f1bf00'; g.fillRect(0, 8, W, 16);
      g.fillStyle = '#aa151b'; g.fillRect(0, 24, W, 8);
      // Small Spanish crest left-center
      g.fillStyle = '#aa151b'; g.fillRect(12, 12, 6, 8);
      g.fillStyle = '#f1bf00'; g.fillRect(13, 10, 4, 2);
      g.fillStyle = '#ffffff'; g.fillRect(10, 13, 1, 6); g.fillRect(19, 13, 1, 6);
      g.fillStyle = '#0039a6'; g.fillRect(14, 15, 2, 2);
    } else if (code === 'NO') {
      // Red field with white-bordered dark-blue Nordic cross offset left
      g.fillStyle = '#ba0c2f'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.fillRect(13, 0, 8, H); g.fillRect(0, 12, W, 8);
      g.fillStyle = '#00205b'; g.fillRect(15, 0, 4, H); g.fillRect(0, 14, W, 4);
    } else if (code === 'SE') {
      g.fillStyle = '#006aa7'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fecc00'; g.fillRect(14, 0, 6, H); g.fillRect(0, 13, W, 6);
    } else if (code === 'FI') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#003580'; g.fillRect(14, 0, 7, H); g.fillRect(0, 12, W, 7);
    } else if (code === 'IS') {
      g.fillStyle = '#02529c'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.fillRect(13, 0, 8, H); g.fillRect(0, 12, W, 8);
      g.fillStyle = '#dc1e35'; g.fillRect(15, 0, 4, H); g.fillRect(0, 14, W, 4);
    } else if (code === 'US') {
      // 13 red/white stripes + blue canton top-left with white stars
      for (i = 0; i < 13; i++) {
        g.fillStyle = (i % 2 === 0) ? '#b22234' : '#ffffff';
        var sy0 = Math.round(i * H / 13);
        var sy1 = Math.round((i + 1) * H / 13);
        g.fillRect(0, sy0, W, Math.max(1, sy1 - sy0));
      }
      var uh = Math.round(7 * H / 13);
      g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 21, uh);
      g.fillStyle = '#ffffff';
      for (var sr = 0; sr < 4; sr++) {
        for (var sc = 0; sc < 5; sc++) {
          g.fillRect(2 + sc * 4 + (sr % 2), 2 + sr * 4, 1, 1);
        }
      }
    } else if (code === 'CA') {
      // Red / White(2x) / Red vertical + red maple leaf center
      g.fillStyle = '#ff0000'; g.fillRect(0, 0, 12, H);
      g.fillStyle = '#ffffff'; g.fillRect(12, 0, 24, H);
      g.fillStyle = '#ff0000'; g.fillRect(36, 0, 12, H);
      // Crisp pixel maple leaf
      g.fillStyle = '#ff0000';
      g.fillRect(23, 6, 2, 16);
      g.fillRect(21, 9, 6, 9);
      g.fillRect(17, 12, 14, 5);
      g.fillRect(19, 10, 10, 8);
      g.fillRect(23, 22, 2, 4);
    } else if (code === 'MX') {
      g.fillStyle = '#006847'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ce1126'; g.fillRect(32, 0, 16, H);
      // Small brown/gold coat of arms center
      g.fillStyle = '#7a4b24'; g.fillRect(21, 12, 6, 6);
      g.fillStyle = '#2d8a4e'; g.fillRect(20, 18, 8, 2);
      g.fillStyle = '#d4af37'; g.fillRect(23, 14, 2, 2);
    } else if (code === 'BR') {
      g.fillStyle = '#009c3b'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffdf00';
      g.beginPath(); g.moveTo(24, 3); g.lineTo(43, 16); g.lineTo(24, 29); g.lineTo(5, 16); g.closePath(); g.fill();
      g.fillStyle = '#002776';
      g.beginPath(); g.arc(24, 16, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(18, 15, 12, 2);
    } else if (code === 'PE') {
      g.fillStyle = '#d91023'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#d91023'; g.fillRect(32, 0, 16, H);
    } else if (code === 'CN') {
      g.fillStyle = '#de2910'; g.fillRect(0, 0, W, H);
      drawMiniStar(g, 9, 9, 4.2, '#ffde00');
      drawMiniStar(g, 16, 4, 1.5, '#ffde00');
      drawMiniStar(g, 19, 7, 1.5, '#ffde00');
      drawMiniStar(g, 19, 12, 1.5, '#ffde00');
      drawMiniStar(g, 16, 15, 1.5, '#ffde00');
    } else if (code === 'KR') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      // Taegeuk (red top, blue bottom)
      g.fillStyle = '#cd2e3a';
      g.beginPath(); g.arc(24, 16, 7, Math.PI, 0); g.fill();
      g.fillStyle = '#0047a0';
      g.beginPath(); g.arc(24, 16, 7, 0, Math.PI); g.fill();
      // 4 black corner trigrams
      g.fillStyle = '#000000';
      g.fillRect(7, 5, 6, 1); g.fillRect(7, 7, 6, 1); g.fillRect(7, 9, 6, 1);
      g.fillRect(35, 5, 6, 1); g.fillRect(35, 7, 2, 1); g.fillRect(39, 7, 2, 1); g.fillRect(35, 9, 6, 1);
      g.fillRect(7, 22, 6, 1); g.fillRect(7, 24, 2, 1); g.fillRect(11, 24, 2, 1); g.fillRect(7, 26, 6, 1);
      g.fillRect(35, 22, 2, 1); g.fillRect(39, 22, 2, 1); g.fillRect(35, 24, 2, 1); g.fillRect(39, 24, 2, 1); g.fillRect(35, 26, 2, 1); g.fillRect(39, 26, 2, 1);
    } else if (code === 'IN') {
      g.fillStyle = '#ff9933'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#138808'; g.fillRect(0, 21, W, 11);
      // Dark-blue Ashoka Chakra wheel center
      g.strokeStyle = '#000080'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(24, 16, 3.8, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#000080'; g.fillRect(23, 15, 2, 2);
    } else if (code === 'TR') {
      g.fillStyle = '#e30a17'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(19, 16, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e30a17';
      g.beginPath(); g.arc(21.5, 16, 6.4, 0, Math.PI * 2); g.fill();
      drawMiniStar(g, 30, 16, 3.2, '#ffffff');
    } else if (code === 'MA') {
      g.fillStyle = '#c1272d'; g.fillRect(0, 0, W, H);
      drawMiniStar(g, 24, 16, 6.2, '#006233');
    } else if (code === 'AU') {
      g.fillStyle = '#00008b'; g.fillRect(0, 0, W, H);
      drawUnionJack(g, 0, 0, 24, 16);
      // Commonwealth star + Southern Cross white stars
      drawMiniStar(g, 12, 24, 3.2, '#ffffff');
      drawMiniStar(g, 36, 7, 2.0, '#ffffff');
      drawMiniStar(g, 31, 14, 2.0, '#ffffff');
      drawMiniStar(g, 41, 13, 2.0, '#ffffff');
      drawMiniStar(g, 36, 24, 2.2, '#ffffff');
      g.fillStyle = '#ffffff'; g.fillRect(38, 18, 2, 2);
    } else if (code === 'NZ') {
      g.fillStyle = '#00247d'; g.fillRect(0, 0, W, H);
      drawUnionJack(g, 0, 0, 24, 16);
      // 4 red stars with white borders
      var nzStars = [[36, 7], [31, 14], [41, 13], [36, 24]];
      for (i = 0; i < nzStars.length; i++) {
        drawMiniStar(g, nzStars[i][0], nzStars[i][1], 2.7, '#ffffff');
        drawMiniStar(g, nzStars[i][0], nzStars[i][1], 1.7, '#cc142b');
      }
    } else if (code === 'PL') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#dc143c'; g.fillRect(0, 16, W, 16);
    } else {
      g.fillStyle = '#56c2ff'; g.fillRect(0, 0, W, H);
    }

    // Subtle 1px dark border along outer edge so white stripes remain crisp against bright skies
    g.strokeStyle = 'rgba(20, 24, 40, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, W - 1, H - 1);

    flagCache[code] = c;
    return c;
  }

  function drawWavingFlag(ctx, x, y, w, h, code, time) {
    if (!code || code === 'SPACE') return;
    var t = time || 0;
    var flagCanvas = buildFlagCanvas(code);
    var poleX = Math.floor(x);
    var poleTop = Math.floor(y);
    var poleH = Math.floor(h * 2.55);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Flagpole with base collar & gold finial knob
    pxRect(ctx, poleX - 2, poleTop, 4, poleH, '#576078');
    pxRect(ctx, poleX - 1, poleTop, 2, poleH, '#cfd8eb');
    pxRect(ctx, poleX - 3, poleTop - 4, 6, 5, '#ffd22b');
    pxRect(ctx, poleX - 5, poleTop + poleH - 6, 10, 6, '#39415e');

    // Horizontal waving slices (pinned at hoist col=0, waving gently toward fly edge)
    var cols = 16;
    var srcColW = flagCanvas.width / cols;
    var dstColW = w / cols;
    for (var col = 0; col < cols; col++) {
      var waveFactor = col / (cols - 1);
      var dy = Math.round(Math.sin(t * 4 + col * 0.28) * waveFactor * 3.5);
      var dx = Math.floor(poleX + 2 + col * dstColW);
      var dw = Math.ceil(dstColW);
      ctx.drawImage(
        flagCanvas,
        Math.floor(col * srcColW), 0, Math.ceil(srcColW), flagCanvas.height,
        dx, poleTop + 2 + dy, dw, Math.round(h)
      );
      // Subtle cloth shading on wave crest/trough
      var crest = Math.cos(t * 4 + col * 0.28) * waveFactor;
      if (crest > 0.35) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(dx, poleTop + 2 + dy, dw, Math.round(h));
      } else if (crest < -0.35) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(dx, poleTop + 2 + dy, dw, Math.round(h));
      }
    }

    ctx.restore();
  }

  // Plant waving national flags at calm mid-ground intervals
  function drawCountryFlags(ctx, w, groundY, scrollX, code, time) {
    if (!code || code === 'SPACE') return;
    var period = 430;
    var start = Math.floor((scrollX * 0.28) / period) - 1;
    var count = Math.ceil(w / period) + 3;
    for (var i = start; i < start + count; i++) {
      var fx = Math.floor(i * period - scrollX * 0.28) + 120;
      if (fx < -70 || fx > w + 30) continue;
      drawWavingFlag(ctx, fx, groundY - 82, 48, 32, code, time + i * 0.9);
    }
  }

  // =========================================================================
  // REUSABLE LANDMARK & SCENERY RENDERERS
  // =========================================================================
  function drawSky(ctx, w, groundY, stops, sunMode, time) {
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    for (var i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    if (sunMode === 'sun') {
      var sx = Math.floor(w * 0.82), sy = Math.floor(groundY * 0.22);
      pxRect(ctx, sx - 28, sy - 28, 56, 56, 'rgba(255, 240, 140, 0.24)');
      pxRect(ctx, sx - 18, sy - 18, 36, 36, '#ffe55c');
      pxRect(ctx, sx - 12, sy - 12, 24, 24, '#fff7b2');
    } else if (sunMode === 'sunset') {
      var sx2 = Math.floor(w * 0.74), sy2 = Math.floor(groundY - 94);
      pxRect(ctx, sx2 - 36, sy2 - 36, 72, 72, 'rgba(255, 200, 100, 0.22)');
      pxRect(ctx, sx2 - 24, sy2 - 24, 48, 48, '#ffbe55');
      pxRect(ctx, sx2 - 16, sy2 - 16, 32, 32, '#fff0a8');
    } else if (sunMode === 'night' || sunMode === 'aurora') {
      drawStars(ctx, w, groundY * 0.58, time, 28, ['#ffffff', '#c7e6ff', '#ffe89c']);
      if (sunMode === 'aurora') {
        drawAurora(ctx, w, time);
      } else {
        var mx = Math.floor(w * 0.80), my = Math.floor(groundY * 0.20);
        pxRect(ctx, mx - 26, my - 26, 52, 52, 'rgba(180, 220, 255, 0.16)');
        pxRect(ctx, mx - 18, my - 18, 36, 36, '#fff7cc');
        pxRect(ctx, mx - 10, my - 10, 6, 6, '#e3d598');
      }
    }

    // Calm clouds for daytime/sunset skies
    if (sunMode === 'sun' || sunMode === 'sunset') {
      var cMain = sunMode === 'sunset' ? '#ffc299' : '#ffffff';
      var cShade = sunMode === 'sunset' ? '#d97b66' : '#d6f0ff';
      var span = w + 240;
      for (var c = 0; c < 4; c++) {
        var cx = span - posMod(time * 7 + c * 290, span) - 100;
        var cy = 26 + (c % 3) * 28;
        drawPixelCloud(ctx, cx, cy, 5, cMain, cShade);
      }
    }
  }

  function drawMountainRange(ctx, w, groundY, scrollX, speedFactor, period, baseCol, shadeCol, snowCap, hookMatterhorn) {
    var start = Math.floor((scrollX * speedFactor) / period) - 1;
    for (var m = start; m < start + Math.ceil(w / period) + 3; m++) {
      var mx = Math.floor(m * period - scrollX * speedFactor);
      var mh = 110 + Math.floor(hash(m * 11 + 5) * 65);
      var base = groundY - 18;
      for (var row = 0; row < mh; row += 6) {
        var frac = row / mh;
        var halfW = Math.floor((1 - frac) * mh * 0.78);
        var bend = (hookMatterhorn && frac > 0.55) ? Math.floor((frac - 0.55) * 28) : 0;
        var ry = base - row;
        var isCap = snowCap && frac > 0.62;
        pxRect(ctx, mx - halfW + bend, ry, halfW, 6, isCap ? '#ffffff' : baseCol);
        pxRect(ctx, mx + bend, ry, halfW, 6, isCap ? '#bfe6fa' : shadeCol);
      }
    }
  }

  function drawLandmark(ctx, w, groundY, scrollX, landmark, time) {
    var period, start, i, x, h;

    if (landmark === 'prague') {
      drawPixelHills(ctx, w, groundY - 46, scrollX, 0.14, 24, 150, 8, '#79c983', '#9be3a0');
      period = 280; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        // Prague Castle spires & red terracotta roofs
        pxRect(ctx, x, groundY - 62, 68, 62, '#e6d5b8');
        pxRect(ctx, x - 4, groundY - 74, 76, 14, '#c94c38');
        pxRect(ctx, x + 12, groundY - 118, 12, 56, '#d9c5a3');
        pxRect(ctx, x + 14, groundY - 134, 8, 18, '#2b6b59');
        pxRect(ctx, x + 42, groundY - 108, 12, 46, '#d9c5a3');
        pxRect(ctx, x + 44, groundY - 122, 8, 16, '#2b6b59');
      }
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.30, 14, 115, 8, '#55b559', '#77d96c');
    } else if (landmark === 'tatras' || landmark === 'tyrol' || landmark === 'matterhorn' || landmark === 'nz') {
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 180, '#4a6f94', '#2e4e70', true, landmark === 'matterhorn');
      if (landmark === 'nz') {
        drawPixelHills(ctx, w, groundY - 22, scrollX, 0.28, 22, 120, 8, '#3ca34b', '#66cc66');
      } else {
        // Alpine pines & cozy chalets
        period = 150; start = Math.floor((scrollX * 0.30) / period) - 1;
        for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
          x = Math.floor(i * period - scrollX * 0.30);
          if (Math.abs(i) % 2 === 0) {
            pxRect(ctx, x + 12, groundY - 14, 6, 14, '#472c1d');
            pxRect(ctx, x, groundY - 36, 30, 14, '#1f5e4d');
            pxRect(ctx, x + 4, groundY - 48, 22, 12, '#2a7560');
            pxRect(ctx, x + 6, groundY - 48, 18, 4, '#ffffff');
          } else {
            // Alpine chalet
            pxRect(ctx, x, groundY - 34, 44, 34, '#8c552b');
            pxRect(ctx, x - 6, groundY - 46, 56, 14, '#59331d');
            pxRect(ctx, x - 4, groundY - 48, 52, 4, '#ffffff');
            pxRect(ctx, x + 8, groundY - 24, 10, 10, '#ffe478');
            pxRect(ctx, x + 26, groundY - 24, 10, 10, '#ffe478');
          }
        }
      }
    } else if (landmark === 'rome') {
      drawPixelHills(ctx, w, groundY - 34, scrollX, 0.14, 20, 150, 8, '#8eb86b', '#b2d687');
      period = 320; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        // Colosseum arches
        pxRect(ctx, x, groundY - 72, 92, 72, '#e6cfa3');
        pxRect(ctx, x + 56, groundY - 84, 36, 14, '#d9be8c');
        for (var a = 0; a < 4; a++) {
          pxRect(ctx, x + 8 + a * 20, groundY - 58, 10, 16, '#8c6f4a');
          pxRect(ctx, x + 8 + a * 20, groundY - 32, 10, 18, '#755b3b');
        }
        // Cypress tree beside
        pxRect(ctx, x + 124, groundY - 56, 10, 56, '#2d6336');
        pxRect(ctx, x + 126, groundY - 64, 6, 10, '#3e7d47');
      }
    } else if (landmark === 'paris') {
      period = 340; start = Math.floor((scrollX * 0.18) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.18);
        // Eiffel Tower pixel silhouette
        pxRect(ctx, x + 28, groundY - 156, 6, 48, '#5c4b51');
        pxRect(ctx, x + 22, groundY - 108, 18, 36, '#6e5a61');
        pxRect(ctx, x + 14, groundY - 72, 34, 24, '#5c4b51');
        pxRect(ctx, x + 4, groundY - 48, 16, 48, '#4a3b40');
        pxRect(ctx, x + 42, groundY - 48, 16, 48, '#4a3b40');
        pxRect(ctx, x + 14, groundY - 48, 34, 12, '#6e5a61');
        // Parisian mansard roofs
        pxRect(ctx, x + 110, groundY - 54, 64, 54, '#d9cbb8');
        pxRect(ctx, x + 106, groundY - 66, 72, 12, '#4f5d75');
      }
    } else if (landmark === 'fuji') {
      // Iconic symmetrical Mt. Fuji
      var fx = Math.floor(w * 0.62 - posMod(scrollX * 0.05, w + 300) * 0.2);
      for (var fr = 0; fr < 138; fr += 6) {
        var ff = fr / 138;
        var fhw = Math.floor((1 - ff * 0.85) * 145);
        pxRect(ctx, fx - fhw, groundY - 14 - fr, fhw * 2, 6, ff > 0.66 ? '#ffffff' : '#5e6b9c');
      }
      // Red Torii gates in mid-ground
      period = 280; start = Math.floor((scrollX * 0.26) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.26);
        pxRect(ctx, x + 8, groundY - 62, 8, 62, '#d92626');
        pxRect(ctx, x + 44, groundY - 62, 8, 62, '#d92626');
        pxRect(ctx, x - 4, groundY - 70, 68, 8, '#e83838');
        pxRect(ctx, x - 6, groundY - 74, 72, 4, '#241818');
        pxRect(ctx, x + 4, groundY - 52, 52, 6, '#c41e1e');
      }
      // Subtle falling sakura petals (calm count = 6)
      for (var sk = 0; sk < 6; sk++) {
        var sx = w - posMod(scrollX * 0.4 + time * 26 + sk * 167, w + 30) + 15;
        var sy = posMod(time * 28 + sk * 73, groundY - 10);
        pxRect(ctx, sx, sy, 4, 4, '#ffb3d1');
      }
    } else if (landmark === 'pyramids' || landmark === 'morocco') {
      period = 280; start = Math.floor((scrollX * 0.12) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.12);
        if (landmark === 'pyramids') {
          var sz = (Math.abs(i) % 2 === 0) ? 104 : 76;
          for (var pr = 0; pr < sz; pr += 6) {
            var phw = Math.floor(((sz - pr) / sz) * sz * 0.9);
            pxRect(ctx, x - phw, groundY - 34 - pr, phw, 6, '#e6a145');
            pxRect(ctx, x, groundY - 34 - pr, phw, 6, '#b56e28');
          }
        } else {
          // Moroccan horseshoe arches & kasbah tower
          pxRect(ctx, x, groundY - 76, 62, 76, '#d98a4e');
          pxRect(ctx, x + 8, groundY - 96, 20, 22, '#c4743b');
          pxRect(ctx, x + 16, groundY - 46, 28, 46, '#6e3419');
          pxRect(ctx, x + 20, groundY - 52, 20, 8, '#6e3419');
        }
      }
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.28, 16, 130, 8, '#d98829', '#f5b84c');
    } else if (landmark === 'santorini') {
      // Deep Aegean blue sea horizon
      pxRect(ctx, 0, groundY - 44, w, 44, '#1b6ca8');
      pxRect(ctx, 0, groundY - 44, w, 4, '#56b4e8');
      period = 240; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        // Whitewashed Santorini cubes & iconic blue domes
        pxRect(ctx, x, groundY - 62, 58, 62, '#f5f7fa');
        pxRect(ctx, x + 10, groundY - 82, 38, 20, '#0d6efd');
        pxRect(ctx, x + 16, groundY - 88, 26, 8, '#3d8bfd');
        pxRect(ctx, x + 26, groundY - 94, 6, 8, '#ffffff');
        pxRect(ctx, x + 14, groundY - 44, 12, 16, '#0d5eaf');
        pxRect(ctx, x + 36, groundY - 44, 12, 16, '#0d5eaf');
      }
    } else if (landmark === 'bavaria' || landmark === 'krakow') {
      drawPixelHills(ctx, w, groundY - 40, scrollX, 0.14, 24, 145, 8, landmark === 'bavaria' ? '#6e384b' : '#79c983', landmark === 'bavaria' ? '#995366' : '#a0e3a5');
      period = 300; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        // Fairy-tale castle / medieval Krakow towers
        pxRect(ctx, x + 10, groundY - 72, 64, 72, landmark === 'bavaria' ? '#f0ebe1' : '#c96b4b');
        pxRect(ctx, x, groundY - 114, 18, 114, landmark === 'bavaria' ? '#e8e0d0' : '#b3593d');
        pxRect(ctx, x + 2, groundY - 134, 14, 22, '#284b8c');
        pxRect(ctx, x + 64, groundY - 102, 18, 102, landmark === 'bavaria' ? '#e8e0d0' : '#b3593d');
        pxRect(ctx, x + 66, groundY - 120, 14, 20, '#284b8c');
      }
    } else if (landmark === 'london' || landmark === 'nyc' || landmark === 'seoul') {
      // City skyline
      var bw = 68;
      start = Math.floor((scrollX * 0.24) / bw) - 1;
      for (i = start; i < start + Math.ceil(w / bw) + 3; i++) {
        x = Math.floor(i * bw - scrollX * 0.24);
        var bh = 68 + Math.floor(hash(i * 19 + 3) * 95);
        pxRect(ctx, x, groundY - bh, bw - 8, bh, '#1a2347');
        pxRect(ctx, x, groundY - bh, bw - 8, 4, '#364882');
        // Iconic landmark tower every 4th building
        if (Math.abs(i) % 4 === 0) {
          if (landmark === 'london') {
            // Big Ben clocktower
            pxRect(ctx, x + 14, groundY - 144, 26, 144, '#c7a46b');
            pxRect(ctx, x + 18, groundY - 166, 18, 22, '#3d4c66');
            pxRect(ctx, x + 20, groundY - 132, 14, 14, '#fff7cc');
          } else if (landmark === 'nyc') {
            // Statue of Liberty silhouette
            pxRect(ctx, x + 18, groundY - 120, 18, 120, '#48a894');
            pxRect(ctx, x + 22, groundY - 142, 6, 24, '#5ec2ac');
            pxRect(ctx, x + 22, groundY - 148, 6, 6, '#ffe066');
          } else {
            // N Seoul Tower
            pxRect(ctx, x + 24, groundY - 148, 8, 148, '#cfd8eb');
            pxRect(ctx, x + 14, groundY - 132, 28, 16, '#ff6b8a');
            pxRect(ctx, x + 26, groundY - 168, 4, 20, '#7af7ff');
          }
        } else {
          // Steady windows
          for (var wy = groundY - bh + 12; wy < groundY - 14; wy += 16) {
            for (var wx = x + 8; wx < x + bw - 16; wx += 14) {
              if (hash(i * 97 + wy + wx) > 0.5) {
                pxRect(ctx, wx, wy, 6, 6, '#e6cf73');
              }
            }
          }
        }
      }
    } else if (landmark === 'holland') {
      drawPixelHills(ctx, w, groundY - 20, scrollX, 0.22, 12, 140, 8, '#4eb849', '#77d96c');
      // Tulip rows & Dutch windmills
      period = 260; start = Math.floor((scrollX * 0.26) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.26);
        pxRect(ctx, x + 16, groundY - 82, 26, 82, '#8c4a2b');
        pxRect(ctx, x + 12, groundY - 94, 34, 14, '#592e1a');
        // Rotating-feel windmill sails
        var spin = Math.floor(time * 2) % 2;
        var cx = x + 29, cy = groundY - 82;
        if (spin === 0) {
          pxRect(ctx, cx - 28, cy - 2, 56, 4, '#f5efe6');
          pxRect(ctx, cx - 2, cy - 28, 4, 56, '#f5efe6');
        } else {
          pxRect(ctx, cx - 22, cy - 22, 8, 8, '#f5efe6');
          pxRect(ctx, cx + 14, cy + 14, 8, 8, '#f5efe6');
          pxRect(ctx, cx + 14, cy - 22, 8, 8, '#f5efe6');
          pxRect(ctx, cx - 22, cy + 14, 8, 8, '#f5efe6');
        }
        // Colorful tulip strips
        var tCols = ['#ff3b5c', '#ffd93d', '#ff77aa', '#ff8c2b'];
        for (var tl = 0; tl < 5; tl++) {
          pxRect(ctx, x + 76 + tl * 14, groundY - 10, 8, 6, tCols[(Math.abs(i) + tl) % tCols.length]);
        }
      }
    } else if (landmark === 'spain') {
      drawPixelHills(ctx, w, groundY - 30, scrollX, 0.16, 18, 150, 8, '#d98c4a', '#f2b872');
      period = 280; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        pxRect(ctx, x, groundY - 64, 84, 64, '#f5dfc0');
        pxRect(ctx, x - 4, groundY - 74, 92, 12, '#c94c2e');
        for (var spA = 0; spA < 3; spA++) {
          pxRect(ctx, x + 8 + spA * 26, groundY - 40, 14, 40, '#8c3b20');
        }
      }
    } else if (landmark === 'norway' || landmark === 'sweden' || landmark === 'finland' || landmark === 'iceland') {
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 175, landmark === 'iceland' ? '#46a3c7' : '#335980', landmark === 'iceland' ? '#256c8a' : '#1f3b5c', true, false);
      period = 140; start = Math.floor((scrollX * 0.30) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.30);
        if (landmark === 'sweden' && Math.abs(i) % 2 === 0) {
          // Falun red cottage with white trim
          pxRect(ctx, x, groundY - 36, 46, 36, '#a82323');
          pxRect(ctx, x - 4, groundY - 46, 54, 12, '#2b2d38');
          pxRect(ctx, x - 2, groundY - 48, 50, 4, '#ffffff');
          pxRect(ctx, x + 8, groundY - 26, 10, 10, '#ffe478');
          pxRect(ctx, x + 28, groundY - 26, 10, 10, '#ffe478');
          pxRect(ctx, x, groundY - 36, 3, 36, '#ffffff');
          pxRect(ctx, x + 43, groundY - 36, 3, 36, '#ffffff');
        } else {
          pxRect(ctx, x + 12, groundY - 14, 6, 14, '#362d3d');
          pxRect(ctx, x, groundY - 36, 30, 12, '#1f5463');
          pxRect(ctx, x + 4, groundY - 48, 22, 12, '#1f5463');
          pxRect(ctx, x + 6, groundY - 48, 18, 4, '#e6f7ff');
        }
      }
      // Gentle snow (calm count = 10)
      for (var sf = 0; sf < 10; sf++) {
        var snx = w - posMod(scrollX * 0.35 + time * 24 + sf * 149, w + 20) + 10;
        var sny = posMod(time * 38 + sf * 67, groundY);
        pxRect(ctx, snx, sny, 3, 3, '#ffffff');
      }
    } else if (landmark === 'canada') {
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 180, '#4d6580', '#314459', true, false);
      period = 140; start = Math.floor((scrollX * 0.32) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.32);
        // Vivid red Canadian maple trees
        pxRect(ctx, x + 16, groundY - 38, 8, 38, '#4a2518');
        pxRect(ctx, x, groundY - 68, 40, 32, '#c92a2a');
        pxRect(ctx, x + 4, groundY - 76, 32, 20, '#ff4d4d');
      }
    } else if (landmark === 'mexico' || landmark === 'peru') {
      if (landmark === 'peru') {
        drawMountainRange(ctx, w, groundY, scrollX, 0.12, 170, '#4f7a5a', '#355941', true, false);
      }
      period = 280; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        // Stepped Mayan pyramid / Andean stone terraces
        for (var st = 0; st < 5; st++) {
          var sw = 96 - st * 16;
          pxRect(ctx, x + st * 8, groundY - 14 - st * 14, sw, 14, st % 2 === 0 ? '#c4b49a' : '#a8967c');
        }
        pxRect(ctx, x + 36, groundY - 94, 24, 14, '#8f7d64');
      }
    } else if (landmark === 'rio') {
      drawPixelHills(ctx, w, groundY - 46, scrollX, 0.14, 48, 120, 8, '#287d4f', '#42a86c');
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.28, 20, 100, 8, '#1e633e', '#34945c');
      period = 170; start = Math.floor((scrollX * 0.32) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.32);
        // Palm tree silhouette
        pxRect(ctx, x + 14, groundY - 58, 6, 58, '#5c3c24');
        pxRect(ctx, x - 4, groundY - 64, 42, 8, '#269447');
        pxRect(ctx, x + 2, groundY - 70, 30, 8, '#42b862');
      }
    } else if (landmark === 'china') {
      drawPixelHills(ctx, w, groundY - 42, scrollX, 0.14, 28, 160, 8, '#5e735c', '#7f997c');
      // Great Wall battlements & watchtowers
      var wallOff = posMod(scrollX * 0.24, 36);
      pxRect(ctx, 0, groundY - 32, w, 32, '#a89f91');
      for (var wx2 = -wallOff; wx2 < w + 36; wx2 += 36) {
        pxRect(ctx, wx2, groundY - 40, 18, 8, '#c2b9aa');
      }
      period = 280; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        pxRect(ctx, x, groundY - 76, 44, 76, '#968d80');
        pxRect(ctx, x - 6, groundY - 84, 56, 10, '#c9382e');
        pxRect(ctx, x + 16, groundY - 52, 12, 16, '#2b2623');
      }
    } else if (landmark === 'india') {
      // Iconic white marble Taj Mahal at warm sunset
      period = 340; start = Math.floor((scrollX * 0.18) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.18);
        pxRect(ctx, x + 14, groundY - 56, 86, 56, '#fff5e6');
        pxRect(ctx, x + 34, groundY - 84, 46, 30, '#ffffff');
        pxRect(ctx, x + 44, groundY - 96, 26, 14, '#fff5e6');
        pxRect(ctx, x + 54, groundY - 106, 6, 12, '#ffd24d');
        pxRect(ctx, x + 44, groundY - 40, 26, 40, '#8c6e5a');
        // Side minarets
        pxRect(ctx, x, groundY - 82, 8, 82, '#f2e6d5');
        pxRect(ctx, x + 106, groundY - 82, 8, 82, '#f2e6d5');
      }
    } else if (landmark === 'turkey') {
      drawPixelHills(ctx, w, groundY - 26, scrollX, 0.18, 22, 130, 8, '#c98850', '#e6ad75');
      // Cappadocia hot air balloons drifting calmly in sky
      var bCols = ['#ff4d6d', '#38b6ff', '#ffd166', '#9b5de5'];
      for (var b = 0; b < 4; b++) {
        var bx = w - posMod(scrollX * 0.10 + time * 8 + b * 250, w + 120) + 40;
        var by = 54 + (b % 2) * 34 + Math.floor(Math.sin(time * 1.4 + b) * 6);
        pxRect(ctx, bx, by, 24, 24, bCols[b]);
        pxRect(ctx, bx + 4, by - 4, 16, 4, bCols[b]);
        pxRect(ctx, bx + 6, by + 24, 12, 4, '#fff3d8');
        pxRect(ctx, bx + 9, by + 30, 6, 6, '#7d4e2d');
      }
    } else if (landmark === 'australia') {
      // Red Uluru rock + white Sydney Opera House sails
      period = 340; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        if (Math.abs(i) % 2 === 0) {
          // Uluru flat-topped red rock
          pxRect(ctx, x, groundY - 52, 110, 52, '#c94c2e');
          pxRect(ctx, x + 12, groundY - 62, 86, 12, '#e06643');
        } else {
          // Sydney Opera House sails
          for (var s = 0; s < 3; s++) {
            var sx = x + s * 30;
            for (var r = 0; r < 42; r += 6) {
              pxRect(ctx, sx, groundY - 10 - r, Math.max(6, 28 - r * 0.55), 6, '#f5f8ff');
            }
          }
          pxRect(ctx, x - 6, groundY - 12, 102, 12, '#c7b8a3');
        }
      }
    }
  }

  // =========================================================================
  // GROUND RENDERERS (by platformStyle / theme)
  // =========================================================================
  function drawThemedGround(ctx, w, h, scrollX, theme) {
    var y = h - GROUND_HEIGHT;
    var tile = 32;
    var off = posMod(scrollX, tile);

    if (theme === 'snow') {
      pxRect(ctx, 0, y + 16, w, GROUND_HEIGHT - 16, '#395a7a');
      pxRect(ctx, 0, y + 44, w, GROUND_HEIGHT - 44, '#253e59');
      pxRect(ctx, 0, y, w, 16, '#dff5ff');
      pxRect(ctx, 0, y, w, 6, '#ffffff');
      for (var xs = -off; xs < w + tile; xs += tile) {
        pxRect(ctx, xs + 4, y + 16, 8, 6, '#9ad6f5');
        pxRect(ctx, xs + 20, y + 16, 8, 4, '#dff5ff');
        pxRect(ctx, xs + 4, y + 32, 14, 6, '#4b7399');
      }
    } else if (theme === 'city') {
      var cTile = 40;
      var cOff = posMod(scrollX, cTile);
      pxRect(ctx, 0, y, w, 14, '#5a6582');
      pxRect(ctx, 0, y, w, 4, '#8b99bd');
      pxRect(ctx, 0, y + 14, w, GROUND_HEIGHT - 14, '#262d47');
      for (var xc = -cOff; xc < w + cTile; xc += cTile) {
        pxRect(ctx, xc, y + 10, 20, 4, '#ffd23f');
        pxRect(ctx, xc + 20, y + 10, 20, 4, '#1b2036');
        pxRect(ctx, xc + 6, y + 26, 26, 10, '#1b2138');
        pxRect(ctx, xc + 4, y + 48, 14, 8, '#323c5e');
      }
    } else if (theme === 'desert') {
      var dTile = 36;
      var dOff = posMod(scrollX, dTile);
      pxRect(ctx, 0, y, w, 14, '#f2b84b');
      pxRect(ctx, 0, y, w, 4, '#ffe184');
      pxRect(ctx, 0, y + 14, w, 28, '#cc812b');
      pxRect(ctx, 0, y + 42, w, GROUND_HEIGHT - 42, '#a35b1d');
      for (var xd = -dOff; xd < w + dTile; xd += dTile) {
        pxRect(ctx, xd + 4, y + 6, 14, 4, '#ffe184');
        pxRect(ctx, xd, y + 18, 32, 2, '#b0681e');
        pxRect(ctx, xd + 16, y + 18, 2, 24, '#b0681e');
      }
    } else if (theme === 'autumn') {
      pxRect(ctx, 0, y + 14, w, GROUND_HEIGHT - 14, '#59331d');
      pxRect(ctx, 0, y + 42, w, GROUND_HEIGHT - 42, '#402212');
      pxRect(ctx, 0, y, w, 14, '#d96b27');
      pxRect(ctx, 0, y, w, 4, '#f5a638');
      for (var xa = -off; xa < w + tile; xa += tile) {
        pxRect(ctx, xa + 2, y + 4, 8, 4, '#c9382e');
        pxRect(ctx, xa + 16, y + 6, 10, 4, '#f2c14e');
        pxRect(ctx, xa + 8, y + 14, 8, 4, '#b84c1d');
      }
    } else if (theme === 'galaxy') {
      var gTile = 36;
      var gOff = posMod(scrollX, gTile);
      pxRect(ctx, 0, y + 12, w, GROUND_HEIGHT - 12, '#1d1038');
      pxRect(ctx, 0, y + 40, w, GROUND_HEIGHT - 40, '#110724');
      pxRect(ctx, 0, y, w, 12, '#7d2ae8');
      pxRect(ctx, 0, y, w, 4, '#7af7ff');
      for (var xg = -gOff; xg < w + gTile; xg += gTile) {
        pxRect(ctx, xg + 4, y + 6, 12, 4, '#b86bff');
        pxRect(ctx, xg + 12, y + 24, 8, 4, '#7af7ff');
      }
    } else {
      // Lush meadow grass & dirt
      pxRect(ctx, 0, y + 16, w, GROUND_HEIGHT - 16, '#8c552b');
      pxRect(ctx, 0, y + 40, w, GROUND_HEIGHT - 40, '#6e401d');
      pxRect(ctx, 0, y, w, 16, '#3eb540');
      pxRect(ctx, 0, y, w, 4, '#7be866');
      for (var xm = -off; xm < w + tile; xm += tile) {
        pxRect(ctx, xm + 4, y + 16, 8, 4, '#3eb540');
        pxRect(ctx, xm + 20, y + 16, 8, 6, '#2a8f31');
        pxRect(ctx, xm + 6, y + 28, 6, 4, '#a86b3a');
      }
    }
  }

  // Dedicated Cosmic Galaxy Finale renderer (Level 31)
  function drawGalaxyBg(ctx, w, h, scrollX, time) {
    var groundY = h - GROUND_HEIGHT;
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#0a041f');
    grad.addColorStop(0.45, '#1d0d47');
    grad.addColorStop(0.82, '#2d1563');
    grad.addColorStop(1, '#15425e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY);

    var nebStep = 16;
    for (var nx = 0; nx < w; nx += nebStep) {
      var ny = Math.floor(75 + Math.sin(nx * 0.009 + time * 0.5) * 28);
      pxRect(ctx, nx, ny, nebStep, 34, 'rgba(217, 70, 239, 0.14)');
      pxRect(ctx, nx, ny + 18, nebStep, 26, 'rgba(56, 239, 255, 0.13)');
    }
    drawStars(ctx, w, groundY - 12, time, 48, ['#ffffff', '#ff99ff', '#7af7ff', '#ffe680']);

    var shootCycle = time % 4.5;
    if (shootCycle < 0.7) {
      var prog = shootCycle / 0.7;
      var shX = Math.floor(w * 0.85 - prog * w * 0.55);
      var shY = Math.floor(24 + prog * 95);
      pxRect(ctx, shX, shY, 6, 6, '#ffffff');
      pxRect(ctx, shX + 6, shY - 3, 10, 4, '#7af7ff');
    }

    var plX = Math.floor(w * 0.76 - posMod(scrollX * 0.03, w + 160) * 0.25);
    var plY = Math.floor(h * 0.23);
    pxRect(ctx, plX - 42, plY - 4, 84, 6, 'rgba(102, 247, 255, 0.65)');
    pxRect(ctx, plX - 20, plY - 24, 40, 48, '#a838e8');
    pxRect(ctx, plX - 24, plY - 18, 48, 36, '#a838e8');
    pxRect(ctx, plX - 18, plY - 16, 36, 8, '#d96bff');
    pxRect(ctx, plX - 44, plY + 2, 88, 6, '#7af7ff');

    var islPeriod = 220;
    var iStart = Math.floor((scrollX * 0.20) / islPeriod) - 1;
    for (var isl = iStart; isl < iStart + Math.ceil(w / islPeriod) + 3; isl++) {
      var ix = Math.floor(isl * islPeriod - scrollX * 0.20);
      var iy = groundY - 62 - (Math.abs(isl * 17) % 34) + Math.floor(Math.sin(time * 1.8 + isl) * 5);
      pxRect(ctx, ix, iy, 52, 10, '#6a2ba8');
      pxRect(ctx, ix + 8, iy + 10, 36, 8, '#451873');
      pxRect(ctx, ix + 20, iy - 16, 8, 16, '#ff59e6');
    }
  }

  // =========================================================================
  // 31 WORLD TOUR DEFINITIONS (30 Countries + Cosmic Galaxy Finale)
  // =========================================================================
  var COUNTRY_SPECS = [
    { code: 'CZ', name: 'Česko', subtitle: 'Praha a louky', isMountain: false, style: 'meadow', landmark: 'prague', sky: [[0,'#46b8ff'],[0.6,'#92e2ff'],[1,'#dcf7c8']], sun: 'sun', gObs: ['bush','box','fence'], aObs: [], accent: '#4cc938' },
    { code: 'SK', name: 'Slovensko', subtitle: 'Vysoké Tatry', isMountain: true, style: 'snow', landmark: 'tatras', sky: [[0,'#2b7cd3'],[0.6,'#7dc6f5'],[1,'#e0f4ff']], sun: 'sun', gObs: ['snowdrift','rock','stump'], aObs: ['bird'], accent: '#56c2ff' },
    { code: 'IT', name: 'Itálie', subtitle: 'Řím a Toskánsko', isMountain: false, style: 'meadow', landmark: 'rome', sky: [[0,'#47a8ff'],[0.55,'#ffd28c'],[1,'#fff0c4']], sun: 'sun', gObs: ['bush','fence','box'], aObs: ['bird'], accent: '#45b864' },
    { code: 'FR', name: 'Francie', subtitle: 'Paříž', isMountain: false, style: 'city', landmark: 'paris', sky: [[0,'#3b4b8c'],[0.55,'#b86b8a'],[1,'#ffbe8c']], sun: 'sunset', gObs: ['trashcan','hydrant','box'], aObs: ['bird','plane'], accent: '#ff7a99' },
    { code: 'CH', name: 'Švýcarsko', subtitle: 'Alpy', isMountain: true, style: 'snow', landmark: 'matterhorn', sky: [[0,'#2374d1'],[0.6,'#80d0ff'],[1,'#eef9ff']], sun: 'sun', gObs: ['snowdrift','icicle','rock'], aObs: ['bird'], accent: '#ff4d5a' },
    { code: 'AT', name: 'Rakousko', subtitle: 'Tyrolsko', isMountain: true, style: 'snow', landmark: 'tyrol', sky: [[0,'#2f6db8'],[0.6,'#8ecae6'],[1,'#e6f7ff']], sun: 'sun', gObs: ['snowdrift','stump','rock'], aObs: ['bird','plane'], accent: '#ff6b6b' },
    { code: 'JP', name: 'Japonsko', subtitle: 'Kjóto a Fudži', isMountain: true, style: 'autumn', landmark: 'fuji', sky: [[0,'#5d73b8'],[0.55,'#ffb8d0'],[1,'#ffe8f0']], sun: 'sunset', gObs: ['mushroom','fence','rock'], aObs: ['bird'], accent: '#ff77aa' },
    { code: 'EG', name: 'Egypt', subtitle: 'Gíza', isMountain: false, style: 'desert', landmark: 'pyramids', sky: [[0,'#ff8e3c'],[0.5,'#ffbe55'],[1,'#fff0b8']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#f5b027' },
    { code: 'GR', name: 'Řecko', subtitle: 'Santorini', isMountain: false, style: 'meadow', landmark: 'santorini', sky: [[0,'#1f85ff'],[0.6,'#7ad4ff'],[1,'#e8f8ff']], sun: 'sun', gObs: ['box','bush','rock'], aObs: ['bird'], accent: '#38b6ff' },
    { code: 'DE', name: 'Německo', subtitle: 'Bavorsko', isMountain: false, style: 'autumn', landmark: 'bavaria', sky: [[0,'#5c2a6b'],[0.5,'#c95c4c'],[1,'#ffd275']], sun: 'sunset', gObs: ['mushroom','stump','fence'], aObs: ['bird'], accent: '#f59e2d' },
    { code: 'GB', name: 'Velká Británie', subtitle: 'Londýn', isMountain: false, style: 'city', landmark: 'london', sky: [[0,'#121b3d'],[0.55,'#2a3a6b'],[1,'#4d5c8a']], sun: 'night', gObs: ['hydrant','trashcan','box'], aObs: ['bat','plane'], accent: '#66c2ff' },
    { code: 'NL', name: 'Nizozemsko', subtitle: 'Tulipány', isMountain: false, style: 'meadow', landmark: 'holland', sky: [[0,'#45b3ff'],[0.6,'#9ee4ff'],[1,'#e2fad2']], sun: 'sun', gObs: ['fence','bush','box'], aObs: ['bird'], accent: '#ff6b35' },
    { code: 'ES', name: 'Španělsko', subtitle: 'Andalusie', isMountain: false, style: 'desert', landmark: 'spain', sky: [[0,'#e86f38'],[0.55,'#ffba5c'],[1,'#ffe8a3']], sun: 'sunset', gObs: ['box','rock','cactus'], aObs: ['bird'], accent: '#ff9f1c' },
    { code: 'NO', name: 'Norsko', subtitle: 'Fjordy', isMountain: true, style: 'snow', landmark: 'norway', sky: [[0,'#0a1633'],[0.5,'#13315c'],[1,'#2b6187']], sun: 'aurora', gObs: ['snowdrift','icicle','rock'], aObs: ['bird','plane'], accent: '#5ce1a6' },
    { code: 'SE', name: 'Švédsko', subtitle: 'Laponsko', isMountain: true, style: 'snow', landmark: 'sweden', sky: [[0,'#0d1e42'],[0.5,'#1d4473'],[1,'#4d88b5']], sun: 'aurora', gObs: ['snowdrift','stump','icicle'], aObs: ['bird'], accent: '#ffd93d' },
    { code: 'FI', name: 'Finsko', subtitle: 'Zimní les', isMountain: true, style: 'snow', landmark: 'finland', sky: [[0,'#0c1a38'],[0.55,'#204878'],[1,'#6ba7cc']], sun: 'aurora', gObs: ['snowdrift','icicle','stump'], aObs: ['bird','plane'], accent: '#7af7ff' },
    { code: 'IS', name: 'Island', subtitle: 'Ledovce', isMountain: true, style: 'snow', landmark: 'iceland', sky: [[0,'#08142e'],[0.5,'#13385e'],[1,'#2c7596']], sun: 'aurora', gObs: ['icicle','rock','snowdrift'], aObs: ['bird','bat'], accent: '#66f0ff' },
    { code: 'US', name: 'USA', subtitle: 'New York', isMountain: false, style: 'city', landmark: 'nyc', sky: [[0,'#090d26'],[0.55,'#16204a'],[1,'#28366b']], sun: 'night', gObs: ['trashcan','hydrant','box'], aObs: ['bat','plane'], accent: '#56c2ff' },
    { code: 'CA', name: 'Kanada', subtitle: 'Skalisté hory', isMountain: true, style: 'autumn', landmark: 'canada', sky: [[0,'#3b5998'],[0.55,'#d97855'],[1,'#ffd285']], sun: 'sunset', gObs: ['stump','rock','mushroom'], aObs: ['bird'], accent: '#ff4d4d' },
    { code: 'MX', name: 'Mexiko', subtitle: 'Yucatán', isMountain: false, style: 'desert', landmark: 'mexico', sky: [[0,'#e87a30'],[0.55,'#ffbf59'],[1,'#fff0b5']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#2ec4b6' },
    { code: 'BR', name: 'Brazílie', subtitle: 'Rio', isMountain: false, style: 'meadow', landmark: 'rio', sky: [[0,'#26a6ff'],[0.6,'#80e5ff'],[1,'#d8fcc7']], sun: 'sun', gObs: ['bush','rock','box'], aObs: ['bird'], accent: '#38c958' },
    { code: 'PE', name: 'Peru', subtitle: 'Andy', isMountain: true, style: 'desert', landmark: 'peru', sky: [[0,'#3a6ea5'],[0.55,'#8cc0de'],[1,'#f2e2ba']], sun: 'sun', gObs: ['rock','cactus','stump'], aObs: ['bird'], accent: '#f5b027' },
    { code: 'CN', name: 'Čína', subtitle: 'Velká zeď', isMountain: false, style: 'autumn', landmark: 'china', sky: [[0,'#6e324a'],[0.5,'#c9594b'],[1,'#ffd68a']], sun: 'sunset', gObs: ['box','rock','fence'], aObs: ['bird','plane'], accent: '#ff5252' },
    { code: 'KR', name: 'Jižní Korea', subtitle: 'Soul', isMountain: false, style: 'city', landmark: 'seoul', sky: [[0,'#131436'],[0.55,'#3b2b6b'],[1,'#8c4a82']], sun: 'night', gObs: ['hydrant','trashcan','box'], aObs: ['bat','plane'], accent: '#ff77aa' },
    { code: 'IN', name: 'Indie', subtitle: 'Agra', isMountain: false, style: 'desert', landmark: 'india', sky: [[0,'#6b2c5c'],[0.5,'#e06e43'],[1,'#ffd980']], sun: 'sunset', gObs: ['box','rock','bush'], aObs: ['bird'], accent: '#ff9933' },
    { code: 'TR', name: 'Turecko', subtitle: 'Kappadokie', isMountain: false, style: 'desert', landmark: 'turkey', sky: [[0,'#4688d9'],[0.55,'#ffb870'],[1,'#ffe8b0']], sun: 'sunset', gObs: ['rock','cactus','box'], aObs: ['bird'], accent: '#ff5c5c' },
    { code: 'MA', name: 'Maroko', subtitle: 'Sahara', isMountain: false, style: 'desert', landmark: 'morocco', sky: [[0,'#e0632b'],[0.55,'#ffad4d'],[1,'#ffe49e']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#f59e2d' },
    { code: 'AU', name: 'Austrálie', subtitle: 'Sydney a Outback', isMountain: false, style: 'desert', landmark: 'australia', sky: [[0,'#2b92ff'],[0.6,'#8cd8ff'],[1,'#ffe4b5']], sun: 'sun', gObs: ['rock','cactus','bush'], aObs: ['bird','plane'], accent: '#ff7b3b' },
    { code: 'NZ', name: 'Nový Zéland', subtitle: 'Jižní Alpy', isMountain: true, style: 'meadow', landmark: 'nz', sky: [[0,'#2e8cff'],[0.6,'#8de0ff'],[1,'#dcfae0']], sun: 'sun', gObs: ['rock','bush','fence'], aObs: ['bird'], accent: '#4be36d' },
    { code: 'PL', name: 'Polsko', subtitle: 'Krakov', isMountain: false, style: 'meadow', landmark: 'krakow', sky: [[0,'#47b2ff'],[0.6,'#9ee0ff'],[1,'#e8f7cc']], sun: 'sun', gObs: ['fence','box','bush'], aObs: ['bird'], accent: '#ff4d6d' },
    { code: 'SPACE', name: 'Kouzelná galaxie', subtitle: 'Vesmírná tečka', isMountain: false, style: 'galaxy', landmark: 'galaxy', sky: [], sun: 'night', gObs: ['crystal','rock','icicle'], aObs: ['ufo','bat'], accent: '#d96bff' }
  ];

  function createCountryRenderer(spec) {
    if (spec.code === 'SPACE') {
      return {
        drawBackground: drawGalaxyBg,
        drawGround: function (ctx, w, h, scrollX) { drawThemedGround(ctx, w, h, scrollX, 'galaxy'); }
      };
    }
    return {
      drawBackground: function (ctx, w, h, scrollX, time) {
        var groundY = h - GROUND_HEIGHT;
        drawSky(ctx, w, groundY, spec.sky, spec.sun, time);
        drawLandmark(ctx, w, groundY, scrollX, spec.landmark, time);
        drawCountryFlags(ctx, w, groundY, scrollX, spec.code, time);
      },
      drawGround: function (ctx, w, h, scrollX) {
        drawThemedGround(ctx, w, h, scrollX, spec.style);
      }
    };
  }

  var LEVELS = COUNTRY_SPECS.map(function (spec, idx) {
    var lvl = idx + 1;
    var renderers = createCountryRenderer(spec);
    var speed = Math.min(445, Math.round(240 + (lvl - 1) * 14.6));
    var spawnMin = Math.max(0.95, Number((1.65 - (lvl - 1) * 0.045).toFixed(2)));
    var spawnMax = Math.max(1.50, Number((2.45 - (lvl - 1) * 0.06).toFixed(2)));
    var aerialChance = (lvl === 1 || spec.aObs.length === 0) ? 0 : Math.min(0.22, Number((0.05 + (lvl - 2) * 0.014).toFixed(3)));
    var doubleChance = (lvl <= 2) ? 0 : Math.min(0.24, Number((0.05 + (lvl - 3) * 0.016).toFixed(3)));
    var miceGoal = (lvl === 1) ? 15 : Math.min(45, 14 + lvl * 2);

    return {
      level: lvl,
      countryCode: spec.code,
      name: spec.name,
      subtitle: spec.subtitle,
      isMountain: !!spec.isMountain,
      miceGoal: miceGoal,
      speed: speed,
      spawnIntervalMin: spawnMin,
      spawnIntervalMax: spawnMax,
      mouseIntervalMin: Math.max(0.84, Number((1.15 - (lvl - 1) * 0.015).toFixed(2))),
      mouseIntervalMax: Math.max(1.40, Number((1.85 - (lvl - 1) * 0.02).toFixed(2))),
      groundObstacles: spec.gObs.slice(),
      aerialObstacles: spec.aObs.slice(),
      aerialChance: aerialChance,
      doubleObstacleChance: doubleChance,
      goldenMouseChance: Math.min(0.26, Number((0.14 + (lvl - 1) * 0.005).toFixed(3))),
      groundHeight: GROUND_HEIGHT,
      accentColor: spec.accent,
      platformStyle: spec.style,
      drawBackground: renderers.drawBackground,
      drawGround: renderers.drawGround
    };
  });

  function getLevelConfig(levelNumber) {
    var lvl = Math.max(1, Math.floor(levelNumber || 1));
    if (lvl <= LEVELS.length) {
      var base = LEVELS[lvl - 1];
      return {
        level: base.level,
        countryCode: base.countryCode,
        name: base.name,
        subtitle: base.subtitle,
        isMountain: base.isMountain,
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

    // Level 32+: cycle the World Tour with master-tier challenge
    var idx = (lvl - 1) % LEVELS.length;
    var extra = lvl - LEVELS.length;
    var cycle = Math.floor((lvl - 1) / LEVELS.length) + 1;
    var tmpl = LEVELS[idx];
    var aerialObs = tmpl.aerialObstacles.length > 0 ? tmpl.aerialObstacles.slice() : ['bird'];

    return {
      level: lvl,
      countryCode: tmpl.countryCode,
      name: tmpl.name,
      subtitle: tmpl.subtitle + ' • Cyklus ' + cycle,
      isMountain: tmpl.isMountain,
      miceGoal: 45,
      speed: Math.min(470, 445 + extra * 5),
      spawnIntervalMin: 0.92,
      spawnIntervalMax: 1.45,
      mouseIntervalMin: 0.82,
      mouseIntervalMax: 1.38,
      groundObstacles: tmpl.groundObstacles.slice(),
      aerialObstacles: aerialObs,
      aerialChance: 0.22,
      doubleObstacleChance: 0.24,
      goldenMouseChance: 0.26,
      groundHeight: GROUND_HEIGHT,
      accentColor: tmpl.accentColor,
      platformStyle: tmpl.platformStyle,
      drawBackground: tmpl.drawBackground,
      drawGround: tmpl.drawGround
    };
  }

  window.Catto.Biomes = {
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig,
    drawWavingFlag: drawWavingFlag
  };
})();
