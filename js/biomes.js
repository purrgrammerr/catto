(function () {
  'use strict';

  window.Catto = window.Catto || {};

  var GROUND_HEIGHT = 76;

  function posMod(v, m) {
    return ((v % m) + m) % m;
  }

  // Deterministic pseudo-random [0..1) strictly from world-local integer seeds (ZERO flicker)
  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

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
      var twinkle = Math.sin(time * (0.9 + hash(i * 3 + 3) * 1.4) + i * 1.7);
      if (twinkle < -0.65) continue;
      var size = (twinkle > 0.72 && (i % 4 === 0)) ? 3 : 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(sx, sy, size, size);
    }
  }

  function drawAurora(ctx, w, time) {
    var aurStep = 14;
    for (var ax = 0; ax < w; ax += aurStep) {
      var wave1 = Math.sin(ax * 0.012 + time * 1.0) * 18;
      var wave2 = Math.cos(ax * 0.02 - time * 0.7) * 12;
      var ay = Math.floor((42 + wave1 + wave2) / 4) * 4;
      var ah = 36 + Math.floor(Math.sin(ax * 0.018 + time * 1.4) * 10);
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

    g.fillStyle = '#012169';
    g.fillRect(x, y, w, h);

    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(2, h * 0.20);
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h);
    g.moveTo(x + w, y); g.lineTo(x, y + h);
    g.stroke();

    g.strokeStyle = '#c8102e';
    g.lineWidth = Math.max(1, h * 0.09);
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h);
    g.moveTo(x + w, y); g.lineTo(x, y + h);
    g.stroke();

    var cw = Math.max(3, Math.round(h * 0.30));
    var rw = Math.max(2, Math.round(h * 0.18));
    g.fillStyle = '#ffffff';
    g.fillRect(x + Math.round((w - cw) / 2), y, cw, h);
    g.fillRect(x, y + Math.round((h - cw) / 2), w, cw);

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
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#d7141a'; g.fillRect(0, 16, W, 16);
      g.fillStyle = '#11457e';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 16); g.lineTo(0, 32); g.closePath(); g.fill();
    } else if (code === 'SK') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#0b4ea2'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#ee1c25'; g.fillRect(0, 21, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(10, 9, 10, 13);
      g.fillStyle = '#ee1c25'; g.fillRect(11, 10, 8, 11);
      g.fillStyle = '#0b4ea2'; g.fillRect(11, 17, 8, 4);
      g.fillStyle = '#ffffff';
      g.fillRect(14, 11, 2, 7); g.fillRect(12, 12, 6, 1); g.fillRect(12, 14, 6, 1);
    } else if (code === 'IT') {
      g.fillStyle = '#009246'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ce2b37'; g.fillRect(32, 0, 16, H);
    } else if (code === 'FR') {
      g.fillStyle = '#002395'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ed2939'; g.fillRect(32, 0, 16, H);
    } else if (code === 'CH') {
      g.fillStyle = '#d52b1e'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.fillRect(21, 6, 6, 20); g.fillRect(14, 13, 20, 6);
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
      g.fillStyle = '#c09300';
      g.fillRect(22, 13, 4, 6); g.fillRect(20, 14, 8, 3); g.fillRect(23, 12, 2, 1);
    } else if (code === 'GR') {
      for (i = 0; i < 9; i++) {
        g.fillStyle = (i % 2 === 0) ? '#0d5eaf' : '#ffffff';
        var y0 = Math.round(i * H / 9);
        var y1 = Math.round((i + 1) * H / 9);
        g.fillRect(0, y0, W, y1 - y0);
      }
      var ch = Math.round(5 * H / 9);
      g.fillStyle = '#0d5eaf'; g.fillRect(0, 0, 18, ch);
      g.fillStyle = '#ffffff';
      g.fillRect(7, 0, 4, ch); g.fillRect(0, Math.round(ch / 2) - 2, 18, 4);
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
      g.fillStyle = '#aa151b'; g.fillRect(0, 0, W, 8);
      g.fillStyle = '#f1bf00'; g.fillRect(0, 8, W, 16);
      g.fillStyle = '#aa151b'; g.fillRect(0, 24, W, 8);
      g.fillStyle = '#aa151b'; g.fillRect(12, 12, 6, 8);
      g.fillStyle = '#f1bf00'; g.fillRect(13, 10, 4, 2);
      g.fillStyle = '#ffffff'; g.fillRect(10, 13, 1, 6); g.fillRect(19, 13, 1, 6);
      g.fillStyle = '#0039a6'; g.fillRect(14, 15, 2, 2);
    } else if (code === 'NO') {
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
      g.fillStyle = '#ff0000'; g.fillRect(0, 0, 12, H);
      g.fillStyle = '#ffffff'; g.fillRect(12, 0, 24, H);
      g.fillStyle = '#ff0000'; g.fillRect(36, 0, 12, H);
      g.fillStyle = '#ff0000';
      g.fillRect(23, 6, 2, 16); g.fillRect(21, 9, 6, 9);
      g.fillRect(17, 12, 14, 5); g.fillRect(19, 10, 10, 8); g.fillRect(23, 22, 2, 4);
    } else if (code === 'MX') {
      g.fillStyle = '#006847'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ce1126'; g.fillRect(32, 0, 16, H);
      g.fillStyle = '#7a4b24'; g.fillRect(21, 12, 6, 6);
      g.fillStyle = '#2d8a4e'; g.fillRect(20, 18, 8, 2);
      g.fillStyle = '#d4af37'; g.fillRect(23, 14, 2, 2);
    } else if (code === 'BR') {
      g.fillStyle = '#009c3b'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffdf00';
      g.beginPath(); g.moveTo(24, 3); g.lineTo(43, 16); g.lineTo(24, 29); g.lineTo(5, 16); g.closePath(); g.fill();
      g.fillStyle = '#002776';
      g.beginPath(); g.arc(24, 16, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(18, 15, 12, 2);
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
      g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(24, 16, 7, Math.PI, 0); g.fill();
      g.fillStyle = '#0047a0'; g.beginPath(); g.arc(24, 16, 7, 0, Math.PI); g.fill();
      g.fillStyle = '#000000';
      g.fillRect(7, 5, 6, 1); g.fillRect(7, 7, 6, 1); g.fillRect(7, 9, 6, 1);
      g.fillRect(35, 5, 6, 1); g.fillRect(35, 7, 2, 1); g.fillRect(39, 7, 2, 1); g.fillRect(35, 9, 6, 1);
      g.fillRect(7, 22, 6, 1); g.fillRect(7, 24, 2, 1); g.fillRect(11, 24, 2, 1); g.fillRect(7, 26, 6, 1);
      g.fillRect(35, 22, 2, 1); g.fillRect(39, 22, 2, 1); g.fillRect(35, 24, 2, 1); g.fillRect(39, 24, 2, 1); g.fillRect(35, 26, 2, 1); g.fillRect(39, 26, 2, 1);
    } else if (code === 'IN') {
      g.fillStyle = '#ff9933'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#138808'; g.fillRect(0, 21, W, 11);
      g.strokeStyle = '#000080'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(24, 16, 3.8, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#000080'; g.fillRect(23, 15, 2, 2);
    } else if (code === 'TR') {
      g.fillStyle = '#e30a17'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(19, 16, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e30a17'; g.beginPath(); g.arc(21.5, 16, 6.4, 0, Math.PI * 2); g.fill();
      drawMiniStar(g, 30, 16, 3.2, '#ffffff');
    } else if (code === 'MA') {
      g.fillStyle = '#c1272d'; g.fillRect(0, 0, W, H);
      drawMiniStar(g, 24, 16, 6.2, '#006233');
    } else if (code === 'AU') {
      g.fillStyle = '#00008b'; g.fillRect(0, 0, W, H);
      drawUnionJack(g, 0, 0, 24, 16);
      drawMiniStar(g, 12, 24, 3.2, '#ffffff');
      drawMiniStar(g, 36, 7, 2.0, '#ffffff');
      drawMiniStar(g, 31, 14, 2.0, '#ffffff');
      drawMiniStar(g, 41, 13, 2.0, '#ffffff');
      drawMiniStar(g, 36, 24, 2.2, '#ffffff');
      g.fillStyle = '#ffffff'; g.fillRect(38, 18, 2, 2);
    } else if (code === 'NZ') {
      g.fillStyle = '#00247d'; g.fillRect(0, 0, W, H);
      drawUnionJack(g, 0, 0, 24, 16);
      var nzStars = [[36, 7], [31, 14], [41, 13], [36, 24]];
      for (i = 0; i < nzStars.length; i++) {
        drawMiniStar(g, nzStars[i][0], nzStars[i][1], 2.7, '#ffffff');
        drawMiniStar(g, nzStars[i][0], nzStars[i][1], 1.7, '#cc142b');
      }
    } else if (code === 'PL') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#dc143c'; g.fillRect(0, 16, W, 16);
    } else if (code === 'PT') {
      g.fillStyle = '#006600'; g.fillRect(0, 0, 19, H);
      g.fillStyle = '#ff0000'; g.fillRect(19, 0, 29, H);
      g.fillStyle = '#ffcc00'; g.beginPath(); g.arc(19, 16, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff0000'; g.fillRect(16, 13, 6, 6);
      g.fillStyle = '#ffffff'; g.fillRect(17, 14, 4, 4);
      g.fillStyle = '#003399'; g.fillRect(18, 15, 2, 2);
    } else if (code === 'IE') {
      g.fillStyle = '#169b62'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#ffffff'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ff883e'; g.fillRect(32, 0, 16, H);
    } else if (code === 'BE') {
      g.fillStyle = '#000000'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#fae042'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ed2939'; g.fillRect(32, 0, 16, H);
    } else if (code === 'DK') {
      g.fillStyle = '#c60c30'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.fillRect(14, 0, 6, H); g.fillRect(0, 13, W, 6);
    } else if (code === 'HR') {
      g.fillStyle = '#ff0000'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#171796'; g.fillRect(0, 21, W, 11);
      g.fillStyle = '#171796'; g.fillRect(20, 8, 8, 3);
      for (var cr = 0; cr < 4; cr++) {
        for (var cc = 0; cc < 4; cc++) {
          g.fillStyle = ((cr + cc) % 2 === 0) ? '#ff0000' : '#ffffff';
          g.fillRect(20 + cc * 2, 11 + cr * 2, 2, 2);
        }
      }
    } else if (code === 'HU') {
      g.fillStyle = '#cd2a3e'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#436f4d'; g.fillRect(0, 21, W, 11);
    } else if (code === 'RO') {
      g.fillStyle = '#002b7f'; g.fillRect(0, 0, 16, H);
      g.fillStyle = '#fcd116'; g.fillRect(16, 0, 16, H);
      g.fillStyle = '#ce1126'; g.fillRect(32, 0, 16, H);
    } else if (code === 'UA') {
      g.fillStyle = '#0057b7'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#ffd700'; g.fillRect(0, 16, W, 16);
    } else if (code === 'BG') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#00966e'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#d62612'; g.fillRect(0, 21, W, 11);
    } else if (code === 'TH') {
      g.fillStyle = '#a51931'; g.fillRect(0, 0, W, 5);
      g.fillStyle = '#f4f5f8'; g.fillRect(0, 5, W, 5);
      g.fillStyle = '#2d2a4a'; g.fillRect(0, 10, W, 12);
      g.fillStyle = '#f4f5f8'; g.fillRect(0, 22, W, 5);
      g.fillStyle = '#a51931'; g.fillRect(0, 27, W, 5);
    } else if (code === 'VN') {
      g.fillStyle = '#da251d'; g.fillRect(0, 0, W, H);
      drawMiniStar(g, 24, 16, 7.5, '#ffff00');
    } else if (code === 'ID') {
      g.fillStyle = '#ce1126'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#ffffff'; g.fillRect(0, 16, W, 16);
    } else if (code === 'PH') {
      g.fillStyle = '#0038a8'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#ce1126'; g.fillRect(0, 16, W, 16);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(22, 16); g.lineTo(0, 32); g.closePath(); g.fill();
      g.fillStyle = '#fcd116';
      g.beginPath(); g.arc(8, 16, 3.6, 0, Math.PI * 2); g.fill();
      g.fillRect(2, 4, 2, 2); g.fillRect(2, 26, 2, 2); g.fillRect(16, 15, 2, 2);
    } else if (code === 'NP') {
      g.fillStyle = '#003893'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#dc143c'; g.fillRect(3, 3, W - 6, H - 6);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(16, 11, 4.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#dc143c';
      g.beginPath(); g.arc(16, 9.2, 3.6, 0, Math.PI * 2); g.fill();
      drawMiniStar(g, 16, 22, 4.5, '#ffffff');
    } else if (code === 'KE') {
      g.fillStyle = '#000000'; g.fillRect(0, 0, W, 9);
      g.fillStyle = '#ffffff'; g.fillRect(0, 9, W, 2);
      g.fillStyle = '#bb0000'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#ffffff'; g.fillRect(0, 21, W, 2);
      g.fillStyle = '#006600'; g.fillRect(0, 23, W, 9);
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(19, 8); g.lineTo(29, 24); g.moveTo(29, 8); g.lineTo(19, 24); g.stroke();
      g.fillStyle = '#bb0000'; g.fillRect(21, 9, 6, 14);
      g.fillStyle = '#000000'; g.fillRect(22, 11, 4, 10);
      g.fillStyle = '#ffffff'; g.fillRect(23, 14, 2, 4);
    } else if (code === 'ZA') {
      g.fillStyle = '#e03c31'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#001489'; g.fillRect(0, 16, W, 16);
      g.fillStyle = '#ffffff';
      g.fillRect(16, 11, W - 16, 10);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(8, 0); g.lineTo(24, 16); g.lineTo(8, 32); g.lineTo(0, 32); g.closePath(); g.fill();
      g.fillStyle = '#007749';
      g.fillRect(16, 13, W - 16, 6);
      g.beginPath(); g.moveTo(0, 2); g.lineTo(5, 2); g.lineTo(20, 16); g.lineTo(5, 30); g.lineTo(0, 30); g.closePath(); g.fill();
      g.fillStyle = '#ffb81c';
      g.beginPath(); g.moveTo(0, 5); g.lineTo(13, 16); g.lineTo(0, 27); g.closePath(); g.fill();
      g.fillStyle = '#000000';
      g.beginPath(); g.moveTo(0, 8); g.lineTo(10, 16); g.lineTo(0, 24); g.closePath(); g.fill();
    } else if (code === 'AR') {
      g.fillStyle = '#74acdf'; g.fillRect(0, 0, W, 11);
      g.fillStyle = '#ffffff'; g.fillRect(0, 11, W, 10);
      g.fillStyle = '#74acdf'; g.fillRect(0, 21, W, 11);
      g.fillStyle = '#f6b40e'; g.beginPath(); g.arc(24, 16, 3.6, 0, Math.PI * 2); g.fill();
    } else if (code === 'CL') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#d52b1e'; g.fillRect(0, 16, W, 16);
      g.fillStyle = '#0039a6'; g.fillRect(0, 0, 16, 16);
      drawMiniStar(g, 8, 8, 4.2, '#ffffff');
    } else if (code === 'CO') {
      g.fillStyle = '#fcd116'; g.fillRect(0, 0, W, 16);
      g.fillStyle = '#003893'; g.fillRect(0, 16, W, 8);
      g.fillStyle = '#ce1126'; g.fillRect(0, 24, W, 8);
    } else if (code === 'CU') {
      for (i = 0; i < 5; i++) {
        g.fillStyle = (i % 2 === 0) ? '#002a8f' : '#ffffff';
        var cy0 = Math.round(i * H / 5);
        var cy1 = Math.round((i + 1) * H / 5);
        g.fillRect(0, cy0, W, cy1 - cy0);
      }
      g.fillStyle = '#cf142b';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(22, 16); g.lineTo(0, 32); g.closePath(); g.fill();
      drawMiniStar(g, 8, 16, 4.2, '#ffffff');
    } else {
      g.fillStyle = '#56c2ff'; g.fillRect(0, 0, W, H);
    }

    g.strokeStyle = 'rgba(20, 24, 40, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, W - 1, H - 1);

    flagCache[code] = c;
    return c;
  }

  function drawStaticFlag(ctx, x, y, w, h, code) {
    if (!code || code === 'SPACE') return;
    var flagCanvas = buildFlagCanvas(code);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(flagCanvas, Math.floor(x), Math.floor(y), Math.round(w), Math.round(h));
    ctx.restore();
  }

  function drawWavingFlag(ctx, x, y, w, h, code, time, customPoleH) {
    if (!code || code === 'SPACE') return;
    var t = time || 0;
    var flagCanvas = buildFlagCanvas(code);
    var poleX = Math.floor(x);
    var poleTop = Math.floor(y);
    var poleH = customPoleH ? Math.floor(customPoleH) : Math.floor(h * 3.06);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Grounded flagpole with metallic shine, gold finial knob, and solid stone plinth base
    pxRect(ctx, poleX - 2, poleTop, 4, poleH, '#576078');
    pxRect(ctx, poleX - 1, poleTop, 2, poleH, '#cfd8eb');
    pxRect(ctx, poleX - 3, poleTop - 4, 6, 5, '#ffd22b');
    pxRect(ctx, poleX - 7, poleTop + poleH - 8, 14, 8, '#3d465e');
    pxRect(ctx, poleX - 5, poleTop + poleH - 10, 10, 3, '#6b7896');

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

  function drawCountryFlags(ctx, w, groundY, scrollX, code, time) {
    if (!code || code === 'SPACE') return;
    var period = 460;
    var start = Math.floor((scrollX * 0.28) / period) - 1;
    var count = Math.ceil(w / period) + 3;
    var poleH = 98;
    for (var i = start; i < start + count; i++) {
      var fx = Math.floor(i * period - scrollX * 0.28) + 210;
      if (fx < -70 || fx > w + 30) continue;
      // Grounded solidly on groundY (pole runs from groundY - 98 down to groundY!)
      drawWavingFlag(ctx, fx, groundY - poleH, 48, 32, code, time + i * 0.9, poleH);
    }
  }

  // =========================================================================
  // ICONIC PIXEL-ART CULTURAL VIGNETTES (Mid-ground props unique per country!)
  // =========================================================================
  function drawMoose(ctx, x, gy) {
    // Crisp pixel moose with antlers
    pxRect(ctx, x + 6, gy - 16, 4, 16, '#3d2618');
    pxRect(ctx, x + 22, gy - 16, 4, 16, '#3d2618');
    pxRect(ctx, x + 4, gy - 32, 26, 16, '#5c3822');
    pxRect(ctx, x + 26, gy - 38, 12, 12, '#6b4229');
    pxRect(ctx, x + 34, gy - 34, 4, 4, '#24140c'); // snout/eye
    // Big branched antlers
    pxRect(ctx, x + 24, gy - 46, 3, 10, '#d9c2a3');
    pxRect(ctx, x + 20, gy - 48, 12, 3, '#e8d5b8');
    pxRect(ctx, x + 19, gy - 52, 3, 5, '#e8d5b8');
    pxRect(ctx, x + 29, gy - 52, 3, 5, '#e8d5b8');
  }

  function drawBeerOnStump(ctx, x, gy) {
    // Tree stump
    pxRect(ctx, x, gy - 18, 32, 18, '#6e4020');
    pxRect(ctx, x + 4, gy - 18, 6, 18, '#8c552b');
    pxRect(ctx, x - 3, gy - 20, 38, 4, '#d9b07a');
    // Frothy golden Czech beer mug (pivo na pařezu!)
    var bx = x + 8, by = gy - 40;
    pxRect(ctx, bx - 2, by, 18, 20, '#2b1a0c'); // glass outline
    pxRect(ctx, bx, by + 4, 14, 14, '#f5b027'); // golden lager
    pxRect(ctx, bx + 2, by + 6, 4, 10, '#ffe066'); // shine
    // Handle
    pxRect(ctx, bx + 16, by + 4, 6, 3, '#dce8f5');
    pxRect(ctx, bx + 19, by + 4, 3, 12, '#dce8f5');
    pxRect(ctx, bx + 16, by + 13, 6, 3, '#dce8f5');
    // Thick white foam head overflowing slightly
    pxRect(ctx, bx - 2, by - 4, 18, 8, '#ffffff');
    pxRect(ctx, bx + 2, by - 7, 10, 4, '#ffffff');
    pxRect(ctx, bx - 2, by + 4, 4, 5, '#fff7eb'); // foam drip
  }

  function drawCountryVignette(ctx, w, groundY, scrollX, code, time) {
    var period = 440;
    var start = Math.floor((scrollX * 0.34) / period) - 1;
    var count = Math.ceil(w / period) + 3;

    // Special dense full-width ground covers for Netherlands (tulips!) & Ukraine (sunflowers!)
    if (code === 'NL') {
      var tulipCols = ['#ff2e55', '#ffd93d', '#ff66b2', '#ff8524', '#a855f7', '#ff3b30'];
      var tTile = 16;
      var tOff = posMod(scrollX * 0.42, tTile);
      for (var row = 0; row < 2; row++) {
        var ty = groundY - 6 - row * 12;
        for (var tx = -tOff - row * 8; tx < w + tTile; tx += tTile) {
          var worldIdx = Math.floor((tx + scrollX * 0.42) / tTile) + row * 7;
          var col = tulipCols[posMod(worldIdx, tulipCols.length)];
          pxRect(ctx, tx + 3, ty - 6, 2, 10, '#2b8a3e');
          pxRect(ctx, tx, ty - 12, 8, 7, col);
          pxRect(ctx, tx + 2, ty - 14, 4, 3, '#ffffff');
        }
      }
    } else if (code === 'UA') {
      var sfTile = 26;
      var sfOff = posMod(scrollX * 0.40, sfTile);
      for (var sfx = -sfOff; sfx < w + sfTile; sfx += sfTile) {
        pxRect(ctx, sfx + 6, groundY - 18, 3, 18, '#2d8a3e');
        pxRect(ctx, sfx + 1, groundY - 28, 13, 13, '#ffd700');
        pxRect(ctx, sfx + 4, groundY - 25, 7, 7, '#4a2810');
      }
    }

    for (var i = start; i < start + count; i++) {
      var x = Math.floor(i * period - scrollX * 0.34) + 40;
      if (x < -140 || x > w + 60) continue;

      if (code === 'CZ') {
        drawBeerOnStump(ctx, x + 20, groundY);
        // Linden tree
        pxRect(ctx, x + 130, groundY - 22, 8, 22, '#5e3820');
        pxRect(ctx, x + 116, groundY - 48, 36, 28, '#2d943c');
        pxRect(ctx, x + 122, groundY - 54, 24, 10, '#55c95c');
      } else if (code === 'SK') {
        // Wooden koliba hut + white sheep
        pxRect(ctx, x, groundY - 30, 44, 30, '#8c552b');
        pxRect(ctx, x - 6, groundY - 44, 56, 16, '#59331d');
        pxRect(ctx, x + 16, groundY - 18, 10, 18, '#2b1608');
        // Cute pixel sheep
        pxRect(ctx, x + 76, groundY - 14, 18, 10, '#ffffff');
        pxRect(ctx, x + 92, groundY - 16, 6, 6, '#2b2d38');
        pxRect(ctx, x + 78, groundY - 4, 3, 4, '#2b2d38');
        pxRect(ctx, x + 88, groundY - 4, 3, 4, '#2b2d38');
      } else if (code === 'IT') {
        // Leaning Tower of Pisa + trattoria awning
        for (var p = 0; p < 5; p++) {
          pxRect(ctx, x + p * 2, groundY - 14 - p * 14, 24, 12, '#f5ebdc');
          pxRect(ctx, x + p * 2 + 2, groundY - 12 - p * 14, 20, 4, '#c7b8a3');
        }
        // Red & white striped trattoria café awning
        pxRect(ctx, x + 110, groundY - 34, 48, 34, '#f2d9b8');
        for (var aw = 0; aw < 6; aw++) {
          pxRect(ctx, x + 106 + aw * 9, groundY - 40, 9, 8, aw % 2 === 0 ? '#d92b3a' : '#ffffff');
        }
      } else if (code === 'FR') {
        // Arc de Triomphe + Parisian café red awning
        pxRect(ctx, x, groundY - 54, 48, 54, '#e6dac5');
        pxRect(ctx, x + 14, groundY - 32, 20, 32, '#4a3d4d');
        pxRect(ctx, x - 4, groundY - 60, 56, 8, '#d4c3a7');
        pxRect(ctx, x + 120, groundY - 30, 44, 30, '#f5ebd8');
        pxRect(ctx, x + 116, groundY - 38, 52, 8, '#c92a3e');
      } else if (code === 'CH') {
        // Red Swiss mountain train + spotted cow
        pxRect(ctx, x, groundY - 26, 72, 22, '#d92626');
        pxRect(ctx, x + 4, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 24, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 44, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 6, groundY - 4, 8, 4, '#1f2433');
        pxRect(ctx, x + 56, groundY - 4, 8, 4, '#1f2433');
        // Spotted Swiss cow
        pxRect(ctx, x + 116, groundY - 18, 22, 12, '#ffffff');
        pxRect(ctx, x + 122, groundY - 16, 8, 6, '#3b2416');
        pxRect(ctx, x + 136, groundY - 20, 7, 7, '#ffffff');
        pxRect(ctx, x + 118, groundY - 6, 3, 6, '#3b2416');
        pxRect(ctx, x + 132, groundY - 6, 3, 6, '#3b2416');
      } else if (code === 'AT') {
        // Cozy Tyrolean flower-box alpine sign & wooden fence post (cable car is anchored pylon-to-pylon in drawLandmark!)
        pxRect(ctx, x + 20, groundY - 22, 4, 22, '#59331d');
        pxRect(ctx, x + 6, groundY - 28, 32, 10, '#f5ebd8');
        pxRect(ctx, x + 10, groundY - 25, 24, 4, '#d92626');
      } else if (code === 'JP') {
        // Multi-tiered crimson Japanese pagoda + glowing red paper lanterns
        pxRect(ctx, x, groundY - 26, 46, 26, '#fff5eb');
        pxRect(ctx, x - 8, groundY - 32, 62, 8, '#2b2433');
        pxRect(ctx, x + 6, groundY - 52, 34, 20, '#d92626');
        pxRect(ctx, x - 2, groundY - 58, 50, 8, '#2b2433');
        pxRect(ctx, x + 12, groundY - 74, 22, 16, '#fff5eb');
        pxRect(ctx, x + 4, groundY - 80, 38, 8, '#2b2433');
        pxRect(ctx, x + 21, groundY - 94, 4, 16, '#ffd23f');
        // Glowing red lantern on post
        pxRect(ctx, x + 98, groundY - 34, 4, 34, '#3b2416');
        pxRect(ctx, x + 94, groundY - 40, 12, 14, '#ff3b3b');
        pxRect(ctx, x + 97, groundY - 37, 6, 8, '#ffe066');
      } else if (code === 'EG') {
        // Great Sphinx + camel caravan
        pxRect(ctx, x, groundY - 24, 58, 24, '#d9a452');
        pxRect(ctx, x + 40, groundY - 44, 18, 22, '#e6b86a');
        pxRect(ctx, x + 44, groundY - 38, 10, 4, '#2b4a8c');
        // Camel silhouette
        pxRect(ctx, x + 108, groundY - 20, 22, 10, '#8c5524');
        pxRect(ctx, x + 114, groundY - 26, 10, 6, '#8c5524');
        pxRect(ctx, x + 128, groundY - 28, 6, 12, '#8c5524');
        pxRect(ctx, x + 110, groundY - 10, 3, 10, '#6e401a');
        pxRect(ctx, x + 124, groundY - 10, 3, 10, '#6e401a');
      } else if (code === 'GR') {
        // Ancient white marble Parthenon columns + sailboat on Aegean sea
        pxRect(ctx, x, groundY - 10, 74, 10, '#e6e8ed');
        for (var col = 0; col < 5; col++) {
          pxRect(ctx, x + 6 + col * 14, groundY - 52, 8, 42, '#ffffff');
        }
        pxRect(ctx, x - 2, groundY - 60, 78, 8, '#f0f3f8');
        pxRect(ctx, x + 8, groundY - 66, 58, 6, '#ffffff');
        // Sailboat gliding on sea
        var sbx = x + 140 + Math.floor(Math.sin(time * 0.8 + i) * 12);
        pxRect(ctx, sbx, groundY - 50, 22, 6, '#ffffff');
        pxRect(ctx, sbx + 9, groundY - 68, 2, 18, '#59331d');
        pxRect(ctx, sbx + 11, groundY - 66, 10, 14, '#ffffff');
      } else if (code === 'DE') {
        // Half-timbered Bavarian house + golden pretzel sign
        pxRect(ctx, x, groundY - 46, 52, 46, '#f5ebd8');
        pxRect(ctx, x - 4, groundY - 58, 60, 14, '#a83226');
        pxRect(ctx, x + 16, groundY - 46, 4, 46, '#59331d');
        pxRect(ctx, x + 32, groundY - 46, 4, 46, '#59331d');
        pxRect(ctx, x, groundY - 26, 52, 4, '#59331d');
        // Golden pretzel sign
        pxRect(ctx, x + 62, groundY - 38, 16, 12, '#f5a623');
        pxRect(ctx, x + 66, groundY - 35, 3, 4, '#59331d');
        pxRect(ctx, x + 71, groundY - 35, 3, 4, '#59331d');
      } else if (code === 'GB') {
        // Iconic London RED DOUBLE-DECKER BUS + RED PHONE BOOTH!
        pxRect(ctx, x, groundY - 42, 74, 36, '#d91e2a');
        pxRect(ctx, x + 4, groundY - 38, 14, 10, '#c2ecff');
        pxRect(ctx, x + 22, groundY - 38, 14, 10, '#c2ecff');
        pxRect(ctx, x + 40, groundY - 38, 14, 10, '#c2ecff');
        pxRect(ctx, x + 58, groundY - 38, 12, 10, '#ffe885');
        pxRect(ctx, x + 4, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 22, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 40, groundY - 22, 14, 10, '#fff5b8');
        pxRect(ctx, x + 10, groundY - 8, 12, 8, '#1a1d2b');
        pxRect(ctx, x + 52, groundY - 8, 12, 8, '#1a1d2b');
        // Red British Phone Booth
        pxRect(ctx, x + 114, groundY - 36, 18, 36, '#c91826');
        pxRect(ctx, x + 116, groundY - 40, 14, 4, '#a6121e');
        pxRect(ctx, x + 117, groundY - 32, 12, 18, '#e8f4ff');
        pxRect(ctx, x + 122, groundY - 32, 2, 18, '#c91826');
        pxRect(ctx, x + 117, groundY - 24, 12, 2, '#c91826');
      } else if (code === 'NL') {
        // Dutch canal bridge & parked bicycle
        pxRect(ctx, x, groundY - 14, 62, 6, '#8c4a2b');
        pxRect(ctx, x + 8, groundY - 22, 46, 8, '#a85d38');
        // Pixel bicycle
        pxRect(ctx, x + 100, groundY - 10, 10, 10, '#1f2433');
        pxRect(ctx, x + 120, groundY - 10, 10, 10, '#1f2433');
        pxRect(ctx, x + 104, groundY - 16, 20, 3, '#ff4757');
        pxRect(ctx, x + 122, groundY - 22, 4, 12, '#cfd8eb');
      } else if (code === 'ES') {
        // Orange tree with bright oranges
        pxRect(ctx, x + 16, groundY - 22, 8, 22, '#5e3820');
        pxRect(ctx, x, groundY - 52, 40, 32, '#2d8a3e');
        pxRect(ctx, x + 6, groundY - 44, 6, 6, '#ff8c00');
        pxRect(ctx, x + 24, groundY - 46, 6, 6, '#ff8c00');
        pxRect(ctx, x + 16, groundY - 32, 6, 6, '#ff8c00');
      } else if (code === 'NO') {
        // Viking longship with red/white striped sail!
        pxRect(ctx, x, groundY - 14, 56, 12, '#6b3e22');
        pxRect(ctx, x - 6, groundY - 22, 8, 12, '#8c552b');
        pxRect(ctx, x + 54, groundY - 22, 8, 12, '#8c552b');
        pxRect(ctx, x + 26, groundY - 56, 4, 44, '#59331d');
        for (var vs = 0; vs < 5; vs++) {
          pxRect(ctx, x + 10 + vs * 7, groundY - 50, 7, 28, vs % 2 === 0 ? '#d92626' : '#ffffff');
        }
      } else if (code === 'SE') {
        // Iconic red Swedish Dala horse!
        pxRect(ctx, x + 16, groundY - 14, 4, 14, '#c92626');
        pxRect(ctx, x + 32, groundY - 14, 4, 14, '#c92626');
        pxRect(ctx, x + 14, groundY - 28, 24, 14, '#e02828');
        pxRect(ctx, x + 32, groundY - 40, 8, 16, '#e02828');
        pxRect(ctx, x + 36, groundY - 40, 8, 6, '#e02828');
        pxRect(ctx, x + 20, groundY - 24, 10, 6, '#2e86ff'); // floral saddle
        pxRect(ctx, x + 23, groundY - 22, 4, 3, '#ffd93d');
      } else if (code === 'FI') {
        // Colorful Finnish wooden cottages (red, mustard-yellow, sky-blue) + PIXEL MOOSE!
        var fCols = ['#c9382e', '#e8b339', '#4a90d9'];
        var fc = fCols[posMod(i, fCols.length)];
        pxRect(ctx, x, groundY - 38, 52, 38, fc);
        pxRect(ctx, x - 4, groundY - 50, 60, 14, '#2b3247');
        pxRect(ctx, x - 2, groundY - 52, 56, 4, '#ffffff');
        pxRect(ctx, x + 8, groundY - 28, 12, 12, '#ffe478');
        pxRect(ctx, x + 32, groundY - 28, 12, 12, '#ffe478');
        pxRect(ctx, x, groundY - 38, 3, 38, '#ffffff');
        pxRect(ctx, x + 49, groundY - 38, 3, 38, '#ffffff');
        // Rising sauna chimney smoke
        var smY = Math.floor((time * 18 + i * 9) % 24);
        pxRect(ctx, x + 40, groundY - 58, 6, 8, '#59331d');
        pxRect(ctx, x + 41, groundY - 64 - smY, 5, 5, 'rgba(255,255,255,0.6)');
        // Unmistakable pixel moose!
        drawMoose(ctx, x + 94, groundY);
      } else if (code === 'IS') {
        // Steaming blue Icelandic GEYSER shooting water upward!
        var gCycle = (time * 1.4 + i * 0.7) % 2.4;
        var gH = gCycle < 1.3 ? Math.floor(Math.sin((gCycle / 1.3) * Math.PI) * 92) : 12;
        pxRect(ctx, x + 12, groundY - 10, 42, 10, '#364559');
        pxRect(ctx, x + 22, groundY - 10 - gH, 20, gH, '#8ce8ff');
        pxRect(ctx, x + 26, groundY - 10 - gH, 12, gH, '#ffffff');
        pxRect(ctx, x + 16, groundY - 18 - gH, 32, 10, 'rgba(220, 248, 255, 0.75)');
      } else if (code === 'US') {
        // Yellow NYC taxi cab with checkerboard stripe!
        pxRect(ctx, x + 10, groundY - 18, 54, 14, '#ffd21f');
        pxRect(ctx, x + 20, groundY - 28, 30, 12, '#ffd21f');
        pxRect(ctx, x + 23, groundY - 25, 10, 7, '#a8e6ff');
        pxRect(ctx, x + 37, groundY - 25, 10, 7, '#a8e6ff');
        pxRect(ctx, x + 31, groundY - 32, 8, 4, '#ffffff'); // taxi sign
        for (var cb = 0; cb < 6; cb++) {
          pxRect(ctx, x + 14 + cb * 7, groundY - 12, 4, 4, cb % 2 === 0 ? '#111111' : '#ffffff');
        }
        pxRect(ctx, x + 16, groundY - 6, 10, 6, '#1a1d2b');
        pxRect(ctx, x + 48, groundY - 6, 10, 6, '#1a1d2b');
      } else if (code === 'CA') {
        // Cozy log cabin + moose
        pxRect(ctx, x, groundY - 32, 48, 32, '#7a4522');
        pxRect(ctx, x - 6, groundY - 44, 60, 14, '#4a2512');
        pxRect(ctx, x + 18, groundY - 22, 12, 12, '#ffe478');
        drawMoose(ctx, x + 86, groundY);
      } else if (code === 'MX') {
        // Colorful festive papel picado banners!
        var pCols = ['#ff2e63', '#08d9d6', '#ffd93d', '#9b5de5', '#2ec46b'];
        pxRect(ctx, x, groundY - 62, 4, 62, '#59331d');
        pxRect(ctx, x + 124, groundY - 62, 4, 62, '#59331d');
        pxRect(ctx, x, groundY - 58, 128, 2, '#ffffff');
        for (var pp = 0; pp < 7; pp++) {
          pxRect(ctx, x + 10 + pp * 16, groundY - 56, 12, 14, pCols[pp % pCols.length]);
        }
      } else if (code === 'BR') {
        // Colorful tropical toucan perched on a grounded branch (Christ the Redeemer is anchored on Corcovado peak in drawLandmark!)
        pxRect(ctx, x + 46, groundY - 30, 6, 30, '#5c3c24');
        pxRect(ctx, x + 36, groundY - 26, 26, 5, '#6e472b');
        pxRect(ctx, x + 40, groundY - 40, 12, 14, '#1a1d2b');
        pxRect(ctx, x + 50, groundY - 38, 12, 6, '#ff8c24');
        pxRect(ctx, x + 42, groundY - 36, 6, 6, '#ffd93d');
      } else if (code === 'PE') {
        // Cute pixel llama on ridge!
        pxRect(ctx, x + 20, groundY - 12, 4, 12, '#e6d5b8');
        pxRect(ctx, x + 34, groundY - 12, 4, 12, '#e6d5b8');
        pxRect(ctx, x + 18, groundY - 24, 22, 12, '#fff5e6');
        pxRect(ctx, x + 34, groundY - 38, 6, 16, '#fff5e6');
        pxRect(ctx, x + 36, groundY - 40, 8, 6, '#fff5e6');
        pxRect(ctx, x + 24, groundY - 24, 10, 6, '#e63946'); // Andean blanket
      } else if (code === 'CN') {
        // Cute pixel panda with bamboo!
        pxRect(ctx, x + 10, groundY - 48, 6, 48, '#2d943c');
        pxRect(ctx, x + 22, groundY - 42, 6, 42, '#4bc452');
        pxRect(ctx, x + 46, groundY - 20, 22, 20, '#ffffff');
        pxRect(ctx, x + 46, groundY - 10, 8, 10, '#1a1d2b');
        pxRect(ctx, x + 60, groundY - 10, 8, 10, '#1a1d2b');
        pxRect(ctx, x + 50, groundY - 32, 16, 14, '#ffffff');
        pxRect(ctx, x + 48, groundY - 35, 5, 5, '#1a1d2b');
        pxRect(ctx, x + 63, groundY - 35, 5, 5, '#1a1d2b');
        pxRect(ctx, x + 53, groundY - 27, 4, 4, '#1a1d2b');
        pxRect(ctx, x + 60, groundY - 27, 4, 4, '#1a1d2b');
      } else if (code === 'KR') {
        // Traditional curved hanok roof & street lantern
        pxRect(ctx, x, groundY - 34, 58, 34, '#e6d8c3');
        pxRect(ctx, x - 8, groundY - 44, 74, 12, '#2d3748');
        pxRect(ctx, x - 12, groundY - 48, 10, 6, '#2d3748');
        pxRect(ctx, x + 60, groundY - 48, 10, 6, '#2d3748');
        pxRect(ctx, x + 20, groundY - 24, 18, 24, '#8c552b');
      } else if (code === 'IN') {
        // Decorated Indian pixel elephant
        pxRect(ctx, x + 16, groundY - 16, 7, 16, '#7b8499');
        pxRect(ctx, x + 36, groundY - 16, 7, 16, '#7b8499');
        pxRect(ctx, x + 12, groundY - 36, 36, 22, '#9aa4b8');
        pxRect(ctx, x + 44, groundY - 34, 12, 14, '#9aa4b8');
        pxRect(ctx, x + 54, groundY - 26, 5, 16, '#9aa4b8'); // trunk
        pxRect(ctx, x + 20, groundY - 36, 18, 10, '#e63946'); // royal saddle
        pxRect(ctx, x + 24, groundY - 34, 10, 6, '#ffd93d');
      } else if (code === 'MA') {
        // Colorful Moroccan spice market tents
        pxRect(ctx, x, groundY - 32, 46, 32, '#d9534f');
        pxRect(ctx, x + 6, groundY - 40, 34, 10, '#f0ad4e');
        pxRect(ctx, x + 14, groundY - 22, 18, 22, '#4a2016');
      } else if (code === 'AU') {
        // Unmistakable Pixel Kangaroo (pointed ears, small front paws, muscular hind legs, long thick balancing tail!)
        pxRect(ctx, x + 4, groundY - 8, 22, 5, '#b86b35');   // thick balancing tail
        pxRect(ctx, x + 20, groundY - 14, 10, 8, '#c9783c'); // hindquarters
        pxRect(ctx, x + 24, groundY - 30, 14, 18, '#d98443'); // upright torso
        pxRect(ctx, x + 28, groundY - 24, 8, 10, '#f2c89b'); // cream belly pouch
        pxRect(ctx, x + 36, groundY - 26, 6, 4, '#c9783c');  // small tucked front paws
        pxRect(ctx, x + 32, groundY - 40, 10, 12, '#d98443'); // head & snout
        pxRect(ctx, x + 40, groundY - 38, 6, 5, '#c9783c');  // snout
        pxRect(ctx, x + 34, groundY - 48, 3, 8, '#d98443');  // left pointed ear
        pxRect(ctx, x + 38, groundY - 47, 3, 7, '#b86b35');  // right pointed ear
        pxRect(ctx, x + 22, groundY - 6, 16, 6, '#8f4d20');  // big kangaroo hind feet
      } else if (code === 'NZ') {
        // Round green Hobbiton hillside door!
        pxRect(ctx, x, groundY - 36, 62, 36, '#3ca34b');
        pxRect(ctx, x + 8, groundY - 44, 46, 10, '#55c95c');
        pxRect(ctx, x + 20, groundY - 28, 22, 22, '#ffd93d');
        pxRect(ctx, x + 23, groundY - 25, 16, 16, '#e6a825');
        pxRect(ctx, x + 29, groundY - 18, 4, 4, '#59331d');
      } else if (code === 'PL') {
        // Unmistakable Pixel Stork (čáp!) on brown twig nest atop a wooden post!
        pxRect(ctx, x + 22, groundY - 44, 8, 44, '#6e4726');  // wooden post
        pxRect(ctx, x + 10, groundY - 52, 32, 10, '#59331d'); // brown twig nest
        pxRect(ctx, x + 14, groundY - 54, 24, 4, '#8c552b');
        // Long red stork legs
        pxRect(ctx, x + 21, groundY - 66, 2, 14, '#e63946');
        pxRect(ctx, x + 27, groundY - 66, 2, 14, '#e63946');
        // White stork body + black wingtips
        pxRect(ctx, x + 16, groundY - 76, 20, 10, '#ffffff');
        pxRect(ctx, x + 14, groundY - 72, 8, 6, '#1a1d2b');   // black wingtips
        // Slender white neck & head + long red beak
        pxRect(ctx, x + 31, groundY - 86, 5, 12, '#ffffff');
        pxRect(ctx, x + 32, groundY - 88, 6, 5, '#ffffff');
        pxRect(ctx, x + 38, groundY - 86, 10, 3, '#ff3b30');  // long red beak
      } else if (code === 'PT') {
        // Iconic YELLOW LISBON TRAM #28 firmly on land cobblestone street rails!
        pxRect(ctx, x - 6, groundY - 3, 74, 3, '#4f5a70');    // steel tram rails on land
        pxRect(ctx, x, groundY - 34, 62, 28, '#ffd21f');      // yellow tram body
        pxRect(ctx, x + 2, groundY - 30, 58, 12, '#ffffff');  // white upper band
        pxRect(ctx, x + 6, groundY - 28, 12, 9, '#8cd8ff');   // windows
        pxRect(ctx, x + 22, groundY - 28, 14, 9, '#8cd8ff');
        pxRect(ctx, x + 40, groundY - 28, 12, 9, '#8cd8ff');
        pxRect(ctx, x + 56, groundY - 14, 5, 5, '#fff5b8');   // glowing front headlight
        pxRect(ctx, x + 10, groundY - 6, 10, 6, '#1f2433');   // bogie wheels
        pxRect(ctx, x + 42, groundY - 6, 10, 6, '#1f2433');
        pxRect(ctx, x + 22, groundY - 44, 18, 3, '#3b4254');  // overhead pantograph
        pxRect(ctx, x + 29, groundY - 42, 4, 8, '#3b4254');
      } else if (code === 'IE') {
        // Smooth curved Rainbow arching into gleaming Pot of Gold + Pixel Leprechaun (skřítek) + 4-leaf clovers!
        var rCols = ['#ff3b30', '#ff9500', '#ffd93d', '#34c759', '#38b6ff', '#af52de'];
        ctx.save();
        for (var rb = 0; rb < rCols.length; rb++) {
          ctx.strokeStyle = rCols[rb];
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(x + 76, groundY - 6, 62 - rb * 4, Math.PI, 0);
          ctx.stroke();
        }
        ctx.restore();
        // Gleaming Pot of Gold at rainbow's end
        pxRect(ctx, x + 6, groundY - 18, 22, 18, '#1a1d2b');
        pxRect(ctx, x + 4, groundY - 20, 26, 4, '#2b3247');
        pxRect(ctx, x + 8, groundY - 24, 18, 6, '#ffd22b');
        pxRect(ctx, x + 11, groundY - 26, 10, 4, '#fff59d');
        // Cute Pixel Leprechaun (skřítek) standing right beside the pot!
        pxRect(ctx, x + 36, groundY - 18, 12, 12, '#169b62'); // green coat
        pxRect(ctx, x + 38, groundY - 6, 4, 6, '#1a1d2b');    // shoes
        pxRect(ctx, x + 43, groundY - 6, 4, 6, '#1a1d2b');
        pxRect(ctx, x + 37, groundY - 26, 10, 8, '#ffdbac');  // face
        pxRect(ctx, x + 37, groundY - 22, 10, 5, '#ff6b1a');  // bright orange beard
        pxRect(ctx, x + 34, groundY - 29, 16, 3, '#117a4d');  // tall green hat brim
        pxRect(ctx, x + 36, groundY - 38, 12, 9, '#169b62');  // tall green top hat
        pxRect(ctx, x + 36, groundY - 32, 12, 3, '#1a1d2b');  // hat band
        pxRect(ctx, x + 40, groundY - 32, 4, 3, '#ffd22b');   // gold buckle!
        // Four-leaf clovers (čtyřlístky) on emerald hills
        for (var cl = 0; cl < 3; cl++) {
          var clx = x + 70 + cl * 22;
          pxRect(ctx, clx + 2, groundY - 8, 2, 8, '#169b62');
          pxRect(ctx, clx, groundY - 12, 3, 3, '#2ec46b');
          pxRect(ctx, clx + 3, groundY - 12, 3, 3, '#2ec46b');
          pxRect(ctx, clx, groundY - 9, 3, 3, '#34c759');
          pxRect(ctx, clx + 3, groundY - 9, 3, 3, '#34c759');
        }
      } else if (code === 'BE') {
        // Unmistakable Brussels 9-Sphere Metallic ATOMIUM on tilted cube lattice!
        var ax = x + 42, ay = groundY - 56;
        // Central vertical support tower + angled steel legs
        pxRect(ctx, ax - 3, ay - 36, 6, 92, '#7b879e');
        pxRect(ctx, ax - 18, groundY - 26, 4, 26, '#5a667d');
        pxRect(ctx, ax + 14, groundY - 26, 4, 26, '#5a667d');
        // Diagonal & horizontal connecting steel tubes
        ctx.save();
        ctx.strokeStyle = '#9aa8bf';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 36); ctx.lineTo(ax - 28, ay - 12); ctx.lineTo(ax - 28, ay + 16); ctx.lineTo(ax, ay + 34);
        ctx.lineTo(ax + 28, ay + 16); ctx.lineTo(ax + 28, ay - 12); ctx.lineTo(ax, ay - 36);
        ctx.moveTo(ax - 28, ay - 12); ctx.lineTo(ax + 28, ay + 16);
        ctx.moveTo(ax + 28, ay - 12); ctx.lineTo(ax - 28, ay + 16);
        ctx.stroke();
        ctx.restore();
        // 9 shiny silver metallic spheres with bright specular highlights
        var spheres = [
          [ax, ay - 36], [ax, ay], [ax, ay + 34],
          [ax - 28, ay - 12], [ax + 28, ay - 12],
          [ax - 28, ay + 16], [ax + 28, ay + 16],
          [ax - 14, ay - 4], [ax + 14, ay + 6]
        ];
        for (var sp = 0; sp < spheres.length; sp++) {
          var sx4 = spheres[sp][0], sy4 = spheres[sp][1];
          pxRect(ctx, sx4 - 7, sy4 - 7, 14, 14, '#475266');
          pxRect(ctx, sx4 - 6, sy4 - 6, 12, 12, '#cfd8eb');
          pxRect(ctx, sx4 - 4, sy4 - 4, 5, 5, '#ffffff');
        }
      } else if (code === 'KE') {
        // Pixel giraffe & savanna elephant!
        pxRect(ctx, x + 20, groundY - 26, 16, 14, '#f5b027');
        pxRect(ctx, x + 22, groundY - 12, 3, 12, '#d98c1e');
        pxRect(ctx, x + 31, groundY - 12, 3, 12, '#d98c1e');
        pxRect(ctx, x + 32, groundY - 58, 6, 36, '#f5b027'); // tall neck
        pxRect(ctx, x + 32, groundY - 62, 10, 6, '#f5b027');
        pxRect(ctx, x + 34, groundY - 48, 3, 4, '#6e3814'); // spots
        pxRect(ctx, x + 25, groundY - 22, 4, 4, '#6e3814');
      } else if (code === 'ZA') {
        // Colorful Bo-Kaap houses & Cape penguins
        var bkCols = ['#ff4d8d', '#38d9a9', '#ffd43b', '#4dabf7'];
        for (var bk = 0; bk < 3; bk++) {
          pxRect(ctx, x + bk * 26, groundY - 34, 24, 34, bkCols[(posMod(i, 4) + bk) % 4]);
          pxRect(ctx, x + bk * 26 + 8, groundY - 18, 8, 18, '#ffffff');
        }
        // Cape penguin
        pxRect(ctx, x + 104, groundY - 16, 8, 16, '#1a1d2b');
        pxRect(ctx, x + 106, groundY - 12, 4, 10, '#ffffff');
      } else if (code === 'CL') {
        // Easter Island Moai stone statue!
        pxRect(ctx, x + 14, groundY - 58, 26, 58, '#6f7785');
        pxRect(ctx, x + 18, groundY - 48, 18, 6, '#4c525e'); // brow
        pxRect(ctx, x + 24, groundY - 42, 6, 16, '#8c94a3'); // nose
        pxRect(ctx, x + 18, groundY - 20, 18, 4, '#4c525e'); // lips
      } else if (code === 'CU') {
        // Vintage pastel pink/turquoise classic Havana car!
        var carCol = (posMod(i, 2) === 0) ? '#ff77aa' : '#40e0d0';
        pxRect(ctx, x + 6, groundY - 18, 60, 12, carCol);
        pxRect(ctx, x + 18, groundY - 28, 32, 12, '#ffffff');
        pxRect(ctx, x + 22, groundY - 26, 24, 8, '#a8e6ff');
        pxRect(ctx, x + 12, groundY - 8, 10, 8, '#1a1d2b');
        pxRect(ctx, x + 48, groundY - 8, 10, 8, '#1a1d2b');
      } else if (code === 'BG') {
        // Pink Kazanlak rose valley bushes
        for (var rb2 = 0; rb2 < 4; rb2++) {
          pxRect(ctx, x + rb2 * 22, groundY - 14, 16, 14, '#2d8a3e');
          pxRect(ctx, x + rb2 * 22 + 3, groundY - 16, 6, 6, '#ff4d8d');
          pxRect(ctx, x + rb2 * 22 + 10, groundY - 12, 5, 5, '#ff85b3');
        }
      }
    }
  }

  // =========================================================================
  // REUSABLE LANDMARK & SCENERY RENDERERS (ZERO SCREEN-SPACE FLICKER!)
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
    var period, start, i, x;

    if (landmark === 'prague') {
      drawPixelHills(ctx, w, groundY - 46, scrollX, 0.14, 24, 150, 8, '#79c983', '#9be3a0');
      period = 300; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        // Prague Castle spires & red roofs + Charles Bridge stone arches
        pxRect(ctx, x, groundY - 62, 68, 62, '#e6d5b8');
        pxRect(ctx, x - 4, groundY - 74, 76, 14, '#c94c38');
        pxRect(ctx, x + 12, groundY - 122, 12, 60, '#d9c5a3');
        pxRect(ctx, x + 14, groundY - 138, 8, 18, '#2b6b59');
        pxRect(ctx, x + 42, groundY - 110, 12, 48, '#d9c5a3');
        pxRect(ctx, x + 44, groundY - 126, 8, 18, '#2b6b59');
        // Charles Bridge arches
        pxRect(ctx, x + 84, groundY - 34, 110, 34, '#c4b093');
        pxRect(ctx, x + 98, groundY - 22, 24, 22, '#4a8ec2');
        pxRect(ctx, x + 142, groundY - 22, 24, 22, '#4a8ec2');
      }
      drawPixelHills(ctx, w, groundY - 14, scrollX, 0.30, 10, 115, 8, '#55b559', '#77d96c');
    } else if (landmark === 'iceland') {
      // DISTINCT ICELAND: Black basalt cliffs + ACTIVE ERUPTING PIXEL VOLCANO with glowing lava & smoke!
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 190, '#2a303d', '#181c26', false, false);
      period = 380; start = Math.floor((scrollX * 0.16) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.16);
        // Volcanic cone
        for (var vr = 0; vr < 132; vr += 6) {
          var vf = vr / 132;
          var vhw = Math.floor((1 - vf * 0.78) * 110);
          pxRect(ctx, x - vhw, groundY - 10 - vr, vhw * 2, 6, '#232836');
        }
        // Glowing orange-red lava crater & flowing lava streams!
        var glow = 0.75 + 0.25 * Math.sin(time * 4 + i);
        pxRect(ctx, x - 22, groundY - 144, 44, 10, '#ff4500');
        pxRect(ctx, x - 14, groundY - 146, 28, 6, '#ffd23f');
        // Lava flow streaking down slope
        pxRect(ctx, x - 6, groundY - 134, 8, 36, '#ff5c1c');
        pxRect(ctx, x - 12, groundY - 102, 8, 34, '#ff7726');
        pxRect(ctx, x + 8, groundY - 126, 6, 44, '#ff4500');
        // Rising volcanic ash/smoke plume
        for (var sm = 0; sm < 4; sm++) {
          var sp = (time * 0.55 + sm * 0.25 + i * 0.2) % 1;
          var sy = Math.floor(groundY - 150 - sp * 70);
          var sx = Math.floor(x - 10 + Math.sin(sp * 4 + sm) * 16);
          var sAlpha = (1 - sp) * 0.55 * glow;
          pxRect(ctx, sx, sy, 22 + sp * 16, 14, 'rgba(90, 82, 96, ' + sAlpha.toFixed(2) + ')');
          if (sp < 0.3) pxRect(ctx, sx + 4, sy + 4, 8, 6, 'rgba(255, 140, 40, 0.7)');
        }
      }
    } else if (landmark === 'finland') {
      // DISTINCT FINLAND: Serene snowy Lapland pine forest (NO volcano, completely distinct from Iceland!)
      drawPixelHills(ctx, w, groundY - 40, scrollX, 0.14, 24, 160, 8, '#6fa0c7', '#cceeff');
      period = 96; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        var ph = 48 + Math.floor(hash(i * 13 + 7) * 28);
        pxRect(ctx, x + 14, groundY - 14, 6, 14, '#3d281c');
        for (var tier = 0; tier < 3; tier++) {
          var tw = 34 - tier * 8;
          pxRect(ctx, x + Math.floor((34 - tw) / 2), groundY - 24 - tier * Math.floor(ph / 3.2), tw, 12, '#1d5e50');
          pxRect(ctx, x + Math.floor((34 - tw) / 2) + 2, groundY - 24 - tier * Math.floor(ph / 3.2), tw - 4, 4, '#ffffff');
        }
      }
      for (var fs = 0; fs < 10; fs++) {
        var fnx = w - posMod(scrollX * 0.35 + time * 20 + fs * 157, w + 20) + 10;
        var fny = posMod(time * 32 + fs * 71, groundY);
        pxRect(ctx, fnx, fny, 3, 3, '#ffffff');
      }
    } else if (landmark === 'london') {
      // DISTINCT UK LONDON: Big Ben + Richly Textured Tower Bridge + Rotating London Eye!
      period = 440; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        // 1. Big Ben clocktower
        pxRect(ctx, x + 8, groundY - 154, 30, 154, '#c7a46b');
        pxRect(ctx, x + 10, groundY - 154, 4, 154, '#dec087');
        pxRect(ctx, x + 32, groundY - 154, 4, 154, '#9c7c49');
        pxRect(ctx, x + 12, groundY - 180, 22, 26, '#38465e');
        pxRect(ctx, x + 20, groundY - 196, 6, 18, '#ffd93d');
        pxRect(ctx, x + 13, groundY - 140, 20, 20, '#fff7cc');
        pxRect(ctx, x + 22, groundY - 138, 2, 10, '#1a1d2b');
        pxRect(ctx, x + 22, groundY - 130, 8, 2, '#1a1d2b');

        // 2. Richly Textured Tower Bridge (Gothic sandstone towers, lit windows, iconic blue chains & cables!)
        var t1x = x + 98;
        var t2x = x + 196;
        // Stone bridge piers at water/ground base
        pxRect(ctx, t1x - 4, groundY - 36, 36, 36, '#877d72');
        pxRect(ctx, t2x - 4, groundY - 36, 36, 36, '#877d72');
        // Twin Gothic sandstone towers with masonry highlights & shadows
        var towers = [t1x, t2x];
        for (var tw = 0; tw < 2; tw++) {
          var tx = towers[tw];
          pxRect(ctx, tx, groundY - 122, 28, 122, '#bfb19d');
          pxRect(ctx, tx + 2, groundY - 122, 5, 122, '#d9ccb8');
          pxRect(ctx, tx + 22, groundY - 122, 6, 122, '#8f8270');
          // Horizontal stone belt courses
          pxRect(ctx, tx - 2, groundY - 96, 32, 4, '#6e6357');
          pxRect(ctx, tx - 2, groundY - 64, 32, 4, '#6e6357');
          pxRect(ctx, tx - 2, groundY - 40, 32, 4, '#595047');
          // Dark slate pitched Gothic roof + corner turrets
          pxRect(ctx, tx + 2, groundY - 136, 24, 14, '#36455e');
          pxRect(ctx, tx + 6, groundY - 144, 16, 8, '#465878');
          pxRect(ctx, tx + 11, groundY - 150, 6, 6, '#ffd93d');
          pxRect(ctx, tx - 2, groundY - 130, 5, 10, '#2c394f');
          pxRect(ctx, tx + 25, groundY - 130, 5, 10, '#2c394f');
          // Lit Gothic windows on tower
          pxRect(ctx, tx + 10, groundY - 114, 8, 10, '#ffe484');
          pxRect(ctx, tx + 10, groundY - 84, 8, 12, '#ffe484');
          pxRect(ctx, tx + 9, groundY - 56, 10, 14, '#242b3d');
          pxRect(ctx, tx + 11, groundY - 54, 6, 10, '#3888e8');
        }
        // Iconic Tower Bridge BLUE upper walkways (twin steel lattice spans)
        pxRect(ctx, t1x + 26, groundY - 106, 74, 5, '#54a6ff');
        pxRect(ctx, t1x + 26, groundY - 101, 74, 6, '#2770c9');
        for (var wx = t1x + 30; wx < t2x - 4; wx += 8) {
          pxRect(ctx, wx, groundY - 106, 2, 11, '#8cc8ff');
        }
        // Iconic Tower Bridge BLUE roadway deck + bascule center trim
        pxRect(ctx, x + 56, groundY - 38, 212, 5, '#54a6ff');
        pxRect(ctx, x + 56, groundY - 33, 212, 6, '#2262b5');
        pxRect(ctx, x + 56, groundY - 27, 212, 3, '#17427d');
        // Curved BLUE suspension chains & vertical hanger rods on both outer spans
        for (var s = 0; s < 6; s++) {
          var frac = s / 5;
          var dropL = Math.floor(frac * frac * 62);
          var lx = t1x - 40 + s * 8;
          var ly = groundY - 38 - (62 - dropL);
          pxRect(ctx, lx, ly, 8, 4, '#54a6ff');
          pxRect(ctx, lx + 3, ly + 4, 2, (groundY - 38) - (ly + 4), '#8cc8ff');
          var dropR = Math.floor(frac * frac * 62);
          var rx = t2x + 28 + s * 8;
          var ry = groundY - 100 + dropR;
          pxRect(ctx, rx, ry, 8, 4, '#54a6ff');
          pxRect(ctx, rx + 3, ry + 4, 2, (groundY - 38) - (ry + 4), '#8cc8ff');
        }

        // 3. Rotating LONDON EYE Ferris Wheel (grounded A-frame + spokes + 12 glowing glass capsules!)
        var eyeCx = x + 346;
        var eyeCy = groundY - 94;
        var eyeR = 64;
        // Grounded steel A-frame support legs
        for (var leg = 0; leg < 94; leg += 6) {
          var spread = Math.floor((leg / 94) * 32);
          pxRect(ctx, eyeCx - spread - 3, eyeCy + leg, 6, 7, '#647696');
          pxRect(ctx, eyeCx + spread - 3, eyeCy + leg, 6, 7, '#4d5d7a');
        }
        // Wheel outer & inner steel rims + 12 slowly rotating spokes & glowing glass capsules
        var rot = time * 0.22;
        for (var seg = 0; seg < 24; seg++) {
          var a = (seg / 24) * Math.PI * 2 + rot;
          var ox = Math.round(eyeCx + Math.cos(a) * eyeR);
          var oy = Math.round(eyeCy + Math.sin(a) * eyeR);
          var ix = Math.round(eyeCx + Math.cos(a) * (eyeR - 6));
          var iy = Math.round(eyeCy + Math.sin(a) * (eyeR - 6));
          pxRect(ctx, ox - 2, oy - 2, 5, 5, '#d8e4f5');
          pxRect(ctx, ix - 1, iy - 1, 3, 3, '#94a7c4');
          if (seg % 2 === 0) {
            // Radial spoke
            for (var sp = 1; sp <= 4; sp++) {
              var sx = Math.round(eyeCx + Math.cos(a) * (eyeR * sp / 5));
              var sy = Math.round(eyeCy + Math.sin(a) * (eyeR * sp / 5));
              pxRect(ctx, sx, sy, 2, 2, 'rgba(216, 228, 245, 0.55)');
            }
            // Glowing glass passenger capsule on outer rim
            var capX = Math.round(eyeCx + Math.cos(a) * (eyeR + 5));
            var capY = Math.round(eyeCy + Math.sin(a) * (eyeR + 5));
            pxRect(ctx, capX - 4, capY - 3, 8, 6, '#36455e');
            pxRect(ctx, capX - 3, capY - 2, 6, 4, '#8ce8ff');
            pxRect(ctx, capX - 1, capY - 1, 2, 2, '#ffffff');
          }
        }
        // Center hub
        pxRect(ctx, eyeCx - 6, eyeCy - 6, 12, 12, '#36455e');
        pxRect(ctx, eyeCx - 3, eyeCy - 3, 6, 6, '#ffe484');
      }
    } else if (landmark === 'nyc') {
      // DISTINCT USA: Statue of Liberty + Iconic Red Golden Gate Suspension Bridge + NYC Skyline!
      period = 380; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        // Statue of Liberty with glowing flame torch!
        pxRect(ctx, x + 16, groundY - 40, 28, 40, '#8c94a3'); // pedestal
        pxRect(ctx, x + 20, groundY - 112, 20, 72, '#48b59e'); // robe
        pxRect(ctx, x + 22, groundY - 126, 16, 14, '#5cccb3'); // head/crown
        pxRect(ctx, x + 16, groundY - 132, 28, 4, '#5cccb3'); // crown spikes
        pxRect(ctx, x + 36, groundY - 148, 6, 40, '#48b59e'); // raised arm
        pxRect(ctx, x + 35, groundY - 158, 8, 10, '#ffd93d'); // glowing torch!
        pxRect(ctx, x + 37, groundY - 162, 4, 6, '#ffffff');
        // Golden Gate RED Suspension Bridge!
        pxRect(ctx, x + 110, groundY - 130, 14, 130, '#d93829');
        pxRect(ctx, x + 240, groundY - 130, 14, 130, '#d93829');
        pxRect(ctx, x + 80, groundY - 48, 210, 8, '#c92e20');
        // Suspension cables
        for (var c = 0; c < 13; c++) {
          var sag = Math.floor(Math.sin((c / 12) * Math.PI) * 58);
          pxRect(ctx, x + 122 + c * 10, groundY - 124 + sag, 10, 4, '#ff5c47');
          pxRect(ctx, x + 125 + c * 10, groundY - 120 + sag, 2, 72 - sag, 'rgba(255,110,90,0.65)');
        }
      }
    } else if (landmark === 'santorini') {
      // ULTRA-DETAILED GREECE: Sparkling Aegean sea + tiered whitewashed cliff village & cobalt domes!
      pxRect(ctx, 0, groundY - 56, w, 56, '#1477bf');
      pxRect(ctx, 0, groundY - 56, w, 4, '#66d0ff');
      period = 260; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        // Volcanic cliff terrace
        pxRect(ctx, x - 8, groundY - 52, 92, 52, '#7d6c63');
        // Tiered whitewashed Santorini houses
        pxRect(ctx, x, groundY - 82, 42, 42, '#ffffff');
        pxRect(ctx, x + 36, groundY - 68, 42, 34, '#f2f5fa');
        // Iconic cobalt-blue domes!
        pxRect(ctx, x + 6, groundY - 100, 30, 18, '#0d6efd');
        pxRect(ctx, x + 12, groundY - 106, 18, 8, '#3d8bfd');
        pxRect(ctx, x + 44, groundY - 82, 26, 14, '#0d6efd');
        pxRect(ctx, x + 14, groundY - 64, 10, 14, '#0d5eaf');
        pxRect(ctx, x + 52, groundY - 54, 10, 14, '#0d5eaf');
      }
    } else if (landmark === 'holland') {
      drawPixelHills(ctx, w, groundY - 22, scrollX, 0.20, 10, 140, 8, '#4eb849', '#77d96c');
      // Large iconic spinning Dutch windmills!
      period = 260; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        pxRect(ctx, x + 14, groundY - 96, 32, 96, '#8c4a2b');
        pxRect(ctx, x + 10, groundY - 108, 40, 14, '#4a2512');
        pxRect(ctx, x + 22, groundY - 40, 16, 20, '#ffe478');
        var cx = x + 30, cy = groundY - 96;
        var ang = time * 1.4 + i;
        for (var arm = 0; arm < 4; arm++) {
          var a = ang + arm * (Math.PI / 2);
          for (var r = 4; r <= 34; r += 4) {
            pxRect(ctx, cx + Math.cos(a) * r - 2, cy + Math.sin(a) * r - 2, 5, 5, '#f5efe6');
          }
        }
        pxRect(ctx, cx - 3, cy - 3, 7, 7, '#3b2416');
      }
    } else if (landmark === 'tatras' || landmark === 'tyrol' || landmark === 'matterhorn' || landmark === 'nz' || landmark === 'himalaya' || landmark === 'patagonia' || landmark === 'atacama') {
      var mBase = landmark === 'atacama' ? '#9e5c42' : (landmark === 'patagonia' ? '#4a5d75' : '#4a6f94');
      var mShade = landmark === 'atacama' ? '#703d2a' : (landmark === 'patagonia' ? '#2c3a4f' : '#2e4e70');
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, landmark === 'himalaya' ? 160 : 180, mBase, mShade, true, landmark === 'matterhorn' || landmark === 'patagonia');
      if (landmark === 'nz') {
        drawPixelHills(ctx, w, groundY - 22, scrollX, 0.28, 22, 120, 8, '#3ca34b', '#66cc66');
      } else if (landmark === 'himalaya') {
        period = 220; start = Math.floor((scrollX * 0.28) / period) - 1;
        var pCols = ['#2e86ff', '#ffffff', '#ff4757', '#2ec46b', '#ffd93d'];
        for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
          x = Math.floor(i * period - scrollX * 0.28);
          pxRect(ctx, x, groundY - 58, 4, 58, '#59331d');
          for (var pf = 0; pf < 5; pf++) {
            pxRect(ctx, x + 8 + pf * 14, groundY - 52 + Math.abs(pf - 2) * 3, 10, 8, pCols[pf]);
          }
        }
      } else if (landmark === 'atacama') {
        drawPixelHills(ctx, w, groundY - 16, scrollX, 0.26, 14, 130, 8, '#b5633a', '#d98452');
      } else {
        period = 150; start = Math.floor((scrollX * 0.30) / period) - 1;
        for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
          x = Math.floor(i * period - scrollX * 0.30);
          if (Math.abs(i) % 2 === 0) {
            pxRect(ctx, x + 12, groundY - 14, 6, 14, '#472c1d');
            pxRect(ctx, x, groundY - 36, 30, 14, '#1f5e4d');
            pxRect(ctx, x + 4, groundY - 48, 22, 12, '#2a7560');
            pxRect(ctx, x + 6, groundY - 48, 18, 4, '#ffffff');
          } else {
            pxRect(ctx, x, groundY - 34, 44, 34, '#8c552b');
            pxRect(ctx, x - 6, groundY - 46, 56, 14, '#59331d');
            pxRect(ctx, x - 4, groundY - 48, 52, 4, '#ffffff');
            pxRect(ctx, x + 8, groundY - 24, 10, 10, '#ffe478');
            pxRect(ctx, x + 26, groundY - 24, 10, 10, '#ffe478');
          }
        }
        // Anchored pylon-to-pylon Alpine Cable Car (strictly same parallax layer 0.26, high above scenery!)
        if (landmark === 'tyrol') {
          var pyPeriod = 280;
          var pyStart = Math.floor((scrollX * 0.26) / pyPeriod) - 1;
          var cableTopY = groundY - 146;
          for (var py = pyStart; py < pyStart + Math.ceil(w / pyPeriod) + 3; py++) {
            var px1 = Math.floor(py * pyPeriod - scrollX * 0.26);
            var px2 = px1 + pyPeriod;
            // Steel lattice support pylon firmly grounded on groundY
            pxRect(ctx, px1 - 4, cableTopY, 8, groundY - cableTopY, '#49566e');
            pxRect(ctx, px1 - 2, cableTopY, 4, groundY - cableTopY, '#7585a3');
            pxRect(ctx, px1 - 16, cableTopY, 32, 6, '#343f54'); // cross-arm head
            pxRect(ctx, px1 - 10, groundY - 12, 20, 12, '#343f54'); // concrete footing
            // Taut catenary cable anchored strictly from pylon py top to pylon py+1 top
            for (var seg = 0; seg < 20; seg++) {
              var frac = seg / 20;
              var sag = Math.floor(Math.sin(frac * Math.PI) * 8);
              var segX = px1 + Math.floor(frac * pyPeriod);
              pxRect(ctx, segX, cableTopY + 4 + sag, Math.ceil(pyPeriod / 20) + 1, 2, '#1e2536');
            }
            // Gondola cabin gliding smoothly along the exact anchored catenary wire
            var gFrac = posMod(time * 0.14 + py * 0.37, 0.84) + 0.08;
            var gSag = Math.floor(Math.sin(gFrac * Math.PI) * 8);
            var gx = px1 + Math.floor(gFrac * pyPeriod);
            var gy = cableTopY + 6 + gSag;
            pxRect(ctx, gx - 1, gy, 2, 12, '#1e2536'); // hanger arm
            pxRect(ctx, gx - 12, gy + 12, 24, 18, (Math.abs(py) % 2 === 0) ? '#e63946' : '#f5b027');
            pxRect(ctx, gx - 12, gy + 12, 24, 3, '#2b3247');
            pxRect(ctx, gx - 8, gy + 16, 16, 8, '#c2ecff');
          }
        }
      }
    } else if (landmark === 'rome' || landmark === 'budapest') {
      drawPixelHills(ctx, w, groundY - 34, scrollX, 0.14, 20, 150, 8, '#8eb86b', '#b2d687');
      period = 320; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        if (landmark === 'rome') {
          pxRect(ctx, x, groundY - 72, 92, 72, '#e6cfa3');
          pxRect(ctx, x + 56, groundY - 84, 36, 14, '#d9be8c');
          for (var a = 0; a < 4; a++) {
            pxRect(ctx, x + 8 + a * 20, groundY - 58, 10, 16, '#8c6f4a');
            pxRect(ctx, x + 8 + a * 20, groundY - 32, 10, 18, '#755b3b');
          }
          pxRect(ctx, x + 124, groundY - 56, 10, 56, '#2d6336');
        } else {
          pxRect(ctx, x, groundY - 54, 110, 54, '#f0e2c8');
          pxRect(ctx, x + 38, groundY - 96, 34, 42, '#c94c38');
          pxRect(ctx, x + 48, groundY - 114, 14, 20, '#a83628');
          pxRect(ctx, x + 14, groundY - 78, 10, 24, '#d9c5a3');
          pxRect(ctx, x + 86, groundY - 78, 10, 24, '#d9c5a3');
        }
      }
    } else if (landmark === 'paris') {
      // ICONIC UPGRADED EIFFEL TOWER (wide arched 4-leg base, lattice bracing, 2 decks, slender spire, Parisian golden lights!)
      period = 360; start = Math.floor((scrollX * 0.18) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.18);
        var cx = x + 48; // center of Eiffel Tower
        var ironDark = '#3d3138';
        var ironMid = '#5e4c54';
        var ironHi = '#806972';

        // 1. Wide arched base (4 curved pixel legs meeting at 1st deck)
        for (var legRow = 0; legRow < 52; legRow += 4) {
          var lf = legRow / 52;
          var outerSpan = Math.floor(42 - lf * 16);
          var legW = Math.floor(13 - lf * 3);
          var ly = groundY - 4 - legRow;
          pxRect(ctx, cx - outerSpan, ly, legW, 4, ironDark);
          pxRect(ctx, cx - outerSpan + 2, ly, Math.max(3, legW - 4), 4, ironMid);
          pxRect(ctx, cx + outerSpan - legW, ly, legW, 4, ironDark);
          pxRect(ctx, cx + outerSpan - legW + 2, ly, Math.max(3, legW - 4), 4, ironMid);
        }
        // Iconic curved iron arch between legs
        pxRect(ctx, cx - 26, groundY - 48, 52, 6, ironDark);
        pxRect(ctx, cx - 22, groundY - 44, 10, 6, ironMid);
        pxRect(ctx, cx + 12, groundY - 44, 10, 6, ironMid);

        // 2. First Observation Deck
        pxRect(ctx, cx - 32, groundY - 62, 64, 10, ironDark);
        pxRect(ctx, cx - 30, groundY - 60, 60, 6, ironHi);

        // 3. Tapered Lattice Mid-Section (1st deck -> 2nd deck) with cross-bracing
        for (var midRow = 0; midRow < 46; midRow += 4) {
          var mf = midRow / 46;
          var mSpan = Math.floor(24 - mf * 9);
          var my = groundY - 66 - midRow;
          pxRect(ctx, cx - mSpan, my, 7, 4, ironDark);
          pxRect(ctx, cx + mSpan - 7, my, 7, 4, ironDark);
          if ((midRow / 4) % 2 === 0) {
            pxRect(ctx, cx - mSpan + 7, my, (mSpan - 7) * 2, 2, ironMid);
          } else {
            pxRect(ctx, cx - 3, my, 6, 4, ironMid);
          }
        }

        // 4. Second Observation Deck
        pxRect(ctx, cx - 20, groundY - 118, 40, 8, ironDark);
        pxRect(ctx, cx - 18, groundY - 116, 36, 4, ironHi);

        // 5. Slender Tapering Upper Tower (2nd deck -> Top platform)
        for (var upRow = 0; upRow < 76; upRow += 4) {
          var uf = upRow / 76;
          var uHalf = Math.max(4, Math.floor(13 - uf * 9));
          var uy = groundY - 122 - upRow;
          pxRect(ctx, cx - uHalf, uy, uHalf * 2, 4, ironDark);
          pxRect(ctx, cx - uHalf + 2, uy, Math.max(2, uHalf * 2 - 4), 4, ((upRow / 4) % 2 === 0) ? ironMid : ironHi);
        }

        // 6. Top Observation Platform + Antenna Spire
        pxRect(ctx, cx - 8, groundY - 204, 16, 6, ironDark);
        pxRect(ctx, cx - 6, groundY - 202, 12, 3, ironHi);
        pxRect(ctx, cx - 3, groundY - 216, 6, 12, ironMid);
        pxRect(ctx, cx - 1, groundY - 230, 2, 14, '#cfd8eb');

        // 7. Subtle warm Parisian golden lights along decks & tower edges
        var lightPulse = Math.floor(time * 2 + i) % 2;
        pxRect(ctx, cx - 26, groundY - 58, 4, 3, '#ffe066');
        pxRect(ctx, cx - 8, groundY - 58, 4, 3, '#fff5b8');
        pxRect(ctx, cx + 6, groundY - 58, 4, 3, '#ffe066');
        pxRect(ctx, cx + 22, groundY - 58, 4, 3, '#fff5b8');
        pxRect(ctx, cx - 14, groundY - 115, 4, 3, '#ffe066');
        pxRect(ctx, cx - 2, groundY - 115, 4, 3, '#fff5b8');
        pxRect(ctx, cx + 10, groundY - 115, 4, 3, '#ffe066');
        pxRect(ctx, cx - 2, groundY - 156, 4, 4, lightPulse === 0 ? '#ffe066' : '#fff5b8');
        pxRect(ctx, cx - 2, groundY - 202, 4, 3, '#fff7cc');
        pxRect(ctx, cx - 2, groundY - 232, 4, 4, '#ffe066');

        // Parisian mansard rooftops nicely spaced beside the tower
        pxRect(ctx, x + 150, groundY - 56, 68, 56, '#dfd0bc');
        pxRect(ctx, x + 146, groundY - 68, 76, 12, '#4a5770');
        pxRect(ctx, x + 160, groundY - 46, 10, 12, '#ffe89c');
        pxRect(ctx, x + 180, groundY - 46, 10, 12, '#ffe89c');
        pxRect(ctx, x + 200, groundY - 46, 10, 12, '#ffe89c');
      }
    } else if (landmark === 'fuji') {
      var fx = Math.floor(w * 0.62 - posMod(scrollX * 0.05, w + 300) * 0.2);
      for (var fr = 0; fr < 138; fr += 6) {
        var ff = fr / 138;
        var fhw = Math.floor((1 - ff * 0.85) * 145);
        pxRect(ctx, fx - fhw, groundY - 14 - fr, fhw * 2, 6, ff > 0.66 ? '#ffffff' : '#5e6b9c');
      }
      period = 280; start = Math.floor((scrollX * 0.26) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.26);
        pxRect(ctx, x + 8, groundY - 62, 8, 62, '#d92626');
        pxRect(ctx, x + 44, groundY - 62, 8, 62, '#d92626');
        pxRect(ctx, x - 4, groundY - 70, 68, 8, '#e83838');
        pxRect(ctx, x - 6, groundY - 74, 72, 4, '#241818');
        pxRect(ctx, x + 4, groundY - 52, 52, 6, '#c41e1e');
      }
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
          pxRect(ctx, x, groundY - 76, 62, 76, '#d98a4e');
          pxRect(ctx, x + 8, groundY - 96, 20, 22, '#c4743b');
          pxRect(ctx, x + 16, groundY - 46, 28, 46, '#6e3419');
          pxRect(ctx, x + 20, groundY - 52, 20, 8, '#6e3419');
        }
      }
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.28, 16, 130, 8, '#d98829', '#f5b84c');
    } else if (landmark === 'dubrovnik' || landmark === 'lisbon') {
      if (landmark === 'lisbon') {
        // Atlantic ocean in FAR background + solid Lisbon cobblestone hillside terrace ON LAND!
        pxRect(ctx, 0, groundY - 64, w, 30, '#1e78bd');
        pxRect(ctx, 0, groundY - 64, w, 4, '#66c2ff');
        pxRect(ctx, 0, groundY - 34, w, 34, '#c7b8a3'); // solid land terrace
        pxRect(ctx, 0, groundY - 34, w, 4, '#e6dac5');
        period = 260; start = Math.floor((scrollX * 0.24) / period) - 1;
        for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
          x = Math.floor(i * period - scrollX * 0.24);
          pxRect(ctx, x, groundY - 94, 72, 60, '#f5d89a');
          pxRect(ctx, x - 4, groundY - 106, 80, 14, '#c94c30');
          pxRect(ctx, x + 12, groundY - 78, 12, 16, '#2e86de'); // blue azulejo tiles
          pxRect(ctx, x + 44, groundY - 78, 12, 16, '#2e86de');
        }
      } else {
        pxRect(ctx, 0, groundY - 44, w, 44, '#1b6ca8');
        pxRect(ctx, 0, groundY - 44, w, 4, '#56b4e8');
        period = 240; start = Math.floor((scrollX * 0.24) / period) - 1;
        for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
          x = Math.floor(i * period - scrollX * 0.24);
          pxRect(ctx, x, groundY - 66, 78, 66, '#ebe4d8');
          pxRect(ctx, x - 4, groundY - 78, 86, 14, '#c94c30');
          pxRect(ctx, x + 14, groundY - 46, 12, 16, '#59331d');
          pxRect(ctx, x + 48, groundY - 46, 12, 16, '#59331d');
        }
      }
    } else if (landmark === 'bavaria') {
      // TRUE BAVARIAN GERMANY: Lush dark-green pine mountain hills + detailed white Neuschwanstein fairy-tale castle!
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 190, '#2e6b46', '#1c472e', false, false);
      drawPixelHills(ctx, w, groundY - 26, scrollX, 0.20, 22, 150, 8, '#265c3a', '#3d8555');
      period = 340; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        // Rocky Bavarian crag supporting the castle
        pxRect(ctx, x - 8, groundY - 42, 108, 42, '#6f7785');
        pxRect(ctx, x, groundY - 50, 92, 12, '#8c94a3');
        // White Neuschwanstein fairy-tale castle walls & battlements
        pxRect(ctx, x + 8, groundY - 102, 76, 56, '#f7f5f0');
        pxRect(ctx, x + 8, groundY - 106, 76, 4, '#24478f');
        // Tall dark-blue conical spire towers
        pxRect(ctx, x, groundY - 144, 18, 98, '#ffffff');
        pxRect(ctx, x + 2, groundY - 170, 14, 28, '#1d3c7a');
        pxRect(ctx, x + 6, groundY - 184, 6, 16, '#2b55a8');
        pxRect(ctx, x + 70, groundY - 134, 18, 88, '#ffffff');
        pxRect(ctx, x + 72, groundY - 158, 14, 26, '#1d3c7a');
        pxRect(ctx, x + 40, groundY - 126, 14, 26, '#ffffff');
        pxRect(ctx, x + 42, groundY - 146, 10, 22, '#1d3c7a');
        // Arched dark windows
        for (var nw = 0; nw < 4; nw++) {
          pxRect(ctx, x + 18 + nw * 16, groundY - 88, 6, 10, '#2b3247');
        }
      }
    } else if (landmark === 'krakow') {
      // Upgraded Polish Wawel Royal Castle (red-brick walls, green-copper renaissance domes, tall clocktower!)
      drawPixelHills(ctx, w, groundY - 36, scrollX, 0.14, 20, 150, 8, '#55b559', '#7be874');
      period = 320; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        pxRect(ctx, x + 6, groundY - 68, 86, 68, '#b84a39');  // red-brick Wawel walls
        pxRect(ctx, x + 6, groundY - 74, 86, 6, '#d96b4e');
        // Tall Wawel clocktower with green-copper dome
        pxRect(ctx, x, groundY - 122, 22, 122, '#a33c2e');
        pxRect(ctx, x + 3, groundY - 140, 16, 18, '#2d8a68'); // copper dome
        pxRect(ctx, x + 8, groundY - 152, 6, 14, '#ffd23f');  // golden spire
        pxRect(ctx, x + 6, groundY - 108, 10, 10, '#fff5cc'); // clock face
        // Renaissance chapel dome
        pxRect(ctx, x + 64, groundY - 96, 24, 28, '#2d8a68');
        pxRect(ctx, x + 70, groundY - 106, 12, 12, '#3eb588');
        // Battlements & windows
        for (var pw = 0; pw < 4; pw++) {
          pxRect(ctx, x + 28 + pw * 14, groundY - 52, 6, 12, '#2b2420');
        }
      }
    } else if (landmark === 'transylvania' || landmark === 'ireland' || landmark === 'rila') {
      if (landmark === 'transylvania' || landmark === 'rila') {
        drawMountainRange(ctx, w, groundY, scrollX, 0.12, 175, '#3b4a66', '#242e42', true, false);
      } else {
        drawPixelHills(ctx, w, groundY - 40, scrollX, 0.14, 24, 145, 8, '#3ca34b', '#66d474');
      }
      period = 300; start = Math.floor((scrollX * 0.22) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.22);
        var wallCol = landmark === 'transylvania' ? '#c9c2b8' : '#8c949e';
        var roofCol = landmark === 'transylvania' ? '#7a1c28' : '#284b8c';
        pxRect(ctx, x + 10, groundY - 72, 64, 72, wallCol);
        pxRect(ctx, x, groundY - 114, 18, 114, wallCol);
        pxRect(ctx, x + 2, groundY - 134, 14, 22, roofCol);
        pxRect(ctx, x + 64, groundY - 102, 18, 102, wallCol);
        pxRect(ctx, x + 66, groundY - 120, 14, 20, roofCol);
      }
    } else if (landmark === 'seoul') {
      var bw = 68;
      start = Math.floor((scrollX * 0.24) / bw) - 1;
      for (i = start; i < start + Math.ceil(w / bw) + 3; i++) {
        x = Math.floor(i * bw - scrollX * 0.24);
        var bh = 68 + Math.floor(hash(i * 19 + 3) * 95);
        pxRect(ctx, x, groundY - bh, bw - 8, bh, '#1a2347');
        pxRect(ctx, x, groundY - bh, bw - 8, 4, '#364882');
        if (Math.abs(i) % 4 === 0) {
          pxRect(ctx, x + 24, groundY - 148, 8, 148, '#cfd8eb');
          pxRect(ctx, x + 14, groundY - 132, 28, 16, '#ff6b8a');
          pxRect(ctx, x + 26, groundY - 168, 4, 20, '#7af7ff');
        } else {
          var rowIdx = 0;
          for (var wy = groundY - bh + 12; wy < groundY - 14; wy += 16) {
            var colIdx = 0;
            for (var wx = x + 8; wx < x + bw - 16; wx += 14) {
              if (hash(i * 97 + rowIdx * 17 + colIdx * 31) > 0.5) {
                pxRect(ctx, wx, wy, 6, 6, '#e6cf73');
              }
              colIdx++;
            }
            rowIdx++;
          }
        }
      }
    } else if (landmark === 'copenhagen') {
      // DISTINCT DENMARK: Sparkling blue Nyhavn canal + colorful waterfront townhouses + docked sailboat masts + offshore wind turbines!
      // Distant white offshore wind turbines
      period = 280; start = Math.floor((scrollX * 0.10) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.10);
        pxRect(ctx, x + 18, groundY - 118, 4, 80, '#f0f4fa');
        var wa = time * 1.8 + i;
        for (var wb = 0; wb < 3; wb++) {
          var ba = wa + wb * ((Math.PI * 2) / 3);
          for (var wr = 4; wr <= 24; wr += 4) {
            pxRect(ctx, x + 20 + Math.cos(ba) * wr - 1, groundY - 118 + Math.sin(ba) * wr - 1, 3, 3, '#ffffff');
          }
        }
      }
      // Colorful Nyhavn waterfront townhouses
      period = 240; start = Math.floor((scrollX * 0.24) / period) - 1;
      var nyCols = ['#f5b82e', '#e85d56', '#4da6e8', '#4ec992'];
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        for (var nh = 0; nh < 4; nh++) {
          var nhx = x + nh * 34;
          var nc = nyCols[posMod(i + nh, nyCols.length)];
          pxRect(ctx, nhx, groundY - 82, 32, 60, nc);
          pxRect(ctx, nhx + 4, groundY - 94, 24, 14, '#8c3b2b'); // peaked red roof
          pxRect(ctx, nhx + 6, groundY - 72, 7, 10, '#ffffff');
          pxRect(ctx, nhx + 19, groundY - 72, 7, 10, '#ffffff');
          pxRect(ctx, nhx + 6, groundY - 54, 7, 10, '#ffe89c');
          pxRect(ctx, nhx + 19, groundY - 54, 7, 10, '#ffe89c');
        }
        // Docked wooden sailboat masts along Nyhavn canal
        pxRect(ctx, x + 152, groundY - 34, 34, 10, '#6e4020');
        pxRect(ctx, x + 168, groundY - 76, 3, 44, '#8c552b');
        pxRect(ctx, x + 171, groundY - 70, 14, 24, '#f5f7fa');
      }
      // Sparkling blue Nyhavn canal water band
      pxRect(ctx, 0, groundY - 24, w, 24, '#1b7ec2');
      pxRect(ctx, 0, groundY - 24, w, 3, '#7ae0ff');
    } else if (landmark === 'bruges') {
      drawPixelHills(ctx, w, groundY - 20, scrollX, 0.22, 12, 140, 8, '#4eb849', '#77d96c');
      period = 240; start = Math.floor((scrollX * 0.26) / period) - 1;
      var houseCols = ['#c95b48', '#d9a441', '#8c6d53', '#e8d8c0'];
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.26);
        for (var hIdx = 0; hIdx < 3; hIdx++) {
          var hx = x + hIdx * 32;
          var hCol = houseCols[posMod(i + hIdx, houseCols.length)];
          pxRect(ctx, hx, groundY - 64, 30, 64, hCol);
          pxRect(ctx, hx + 4, groundY - 76, 22, 12, hCol);
          pxRect(ctx, hx + 10, groundY - 84, 10, 8, hCol);
          pxRect(ctx, hx + 6, groundY - 52, 6, 10, '#2b3247');
          pxRect(ctx, hx + 18, groundY - 52, 6, 10, '#2b3247');
        }
      }
    } else if (landmark === 'spain' || landmark === 'havana') {
      drawPixelHills(ctx, w, groundY - 30, scrollX, 0.16, 18, 150, 8, landmark === 'havana' ? '#38a86b' : '#d98c4a', landmark === 'havana' ? '#66d692' : '#f2b872');
      period = 280; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        pxRect(ctx, x, groundY - 64, 84, 64, landmark === 'havana' ? '#ffd1dc' : '#f5dfc0');
        pxRect(ctx, x - 4, groundY - 74, 92, 12, landmark === 'havana' ? '#38b6ff' : '#c94c2e');
        for (var spA = 0; spA < 3; spA++) {
          pxRect(ctx, x + 8 + spA * 26, groundY - 40, 14, 40, landmark === 'havana' ? '#4a2e38' : '#8c3b20');
        }
      }
    } else if (landmark === 'norway' || landmark === 'sweden') {
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 175, '#335980', '#1f3b5c', true, false);
      period = 140; start = Math.floor((scrollX * 0.30) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.30);
        if (landmark === 'sweden' && Math.abs(i) % 2 === 0) {
          pxRect(ctx, x, groundY - 36, 46, 36, '#a82323');
          pxRect(ctx, x - 4, groundY - 46, 54, 12, '#2b2d38');
          pxRect(ctx, x - 2, groundY - 48, 50, 4, '#ffffff');
          pxRect(ctx, x + 8, groundY - 26, 10, 10, '#ffe478');
          pxRect(ctx, x + 28, groundY - 26, 10, 10, '#ffe478');
        } else {
          pxRect(ctx, x + 12, groundY - 14, 6, 14, '#362d3d');
          pxRect(ctx, x, groundY - 36, 30, 12, '#1f5463');
          pxRect(ctx, x + 4, groundY - 48, 22, 12, '#1f5463');
          pxRect(ctx, x + 6, groundY - 48, 18, 4, '#e6f7ff');
        }
      }
    } else if (landmark === 'canada') {
      drawMountainRange(ctx, w, groundY, scrollX, 0.12, 180, '#4d6580', '#314459', true, false);
      period = 140; start = Math.floor((scrollX * 0.32) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.32);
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
        for (var st = 0; st < 5; st++) {
          var sw = 96 - st * 16;
          pxRect(ctx, x + st * 8, groundY - 14 - st * 14, sw, 14, st % 2 === 0 ? '#c4b49a' : '#a8967c');
        }
        pxRect(ctx, x + 36, groundY - 94, 24, 14, '#8f7d64');
      }
    } else if (landmark === 'rio') {
      // BRAZIL RIO: Iconic Corcovado green mountain peak with Christ the Redeemer ANCHORED DIRECTLY ON ITS SUMMIT!
      period = 360; start = Math.floor((scrollX * 0.16) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.16);
        // Corcovado steep emerald peak
        for (var cr = 0; cr < 120; cr += 6) {
          var cf = cr / 120;
          var chw = Math.floor((1 - cf * 0.76) * 86);
          pxRect(ctx, x - chw, groundY - 12 - cr, chw * 2, 6, cf > 0.75 ? '#42a86c' : '#247347');
        }
        // Christ the Redeemer seated SOLIDLY on the Corcovado summit (same parallax speed = NEVER floats!)
        if (Math.abs(i) % 2 === 0) {
          var topY = groundY - 132;
          pxRect(ctx, x - 10, topY - 10, 20, 14, '#7d8a99');  // stone pedestal anchored into peak
          pxRect(ctx, x - 6, topY - 46, 12, 36, '#f0f4fa');   // flowing white robe
          pxRect(ctx, x - 4, topY - 54, 8, 8, '#ffffff');     // head
          pxRect(ctx, x - 26, topY - 42, 52, 7, '#ffffff');   // wide outstretched arms!
        }
      }
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.28, 16, 110, 8, '#1e633e', '#34945c');
    } else if (landmark === 'halong') {
      // DISTINCT VIETNAM: Misty emerald Ha Long Bay limestone karsts + brown-sailed wooden junk boat + Hoi An lanterns!
      pxRect(ctx, 0, groundY - 48, w, 48, '#167570');
      pxRect(ctx, 0, groundY - 48, w, 3, '#5ec2b7');
      period = 220; start = Math.floor((scrollX * 0.16) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.16);
        var kh = 92 + Math.floor(hash(i * 17 + 3) * 48);
        // Steep vertical limestone karst island
        pxRect(ctx, x, groundY - 42 - kh, 48, kh, '#3d635c');
        pxRect(ctx, x + 6, groundY - 48 - kh, 36, 12, '#2d7a4f'); // lush karst top
        // Traditional brown-sailed wooden junk boat gliding on bay
        if (Math.abs(i) % 2 === 0) {
          var jx = x + 96;
          pxRect(ctx, jx, groundY - 34, 42, 10, '#59331d');
          pxRect(ctx, jx + 18, groundY - 68, 3, 36, '#3b2010');
          pxRect(ctx, jx + 10, groundY - 64, 24, 24, '#b85c2b');
          pxRect(ctx, jx + 10, groundY - 56, 24, 2, '#59331d'); // ribbed junk sail
          pxRect(ctx, jx + 10, groundY - 48, 24, 2, '#59331d');
        }
      }
      // Glowing warm Hoi An paper lanterns in foreground
      period = 260; start = Math.floor((scrollX * 0.30) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.30);
        pxRect(ctx, x + 20, groundY - 54, 4, 54, '#472818');
        pxRect(ctx, x + 14, groundY - 58, 16, 14, (Math.abs(i) % 2 === 0) ? '#ff4757' : '#ffd23f');
        pxRect(ctx, x + 18, groundY - 55, 8, 8, '#fff5b8');
      }
    } else if (landmark === 'bali') {
      // DISTINCT INDONESIA (BALI): Towering dark Mt. Agung volcano + stepped green rice terraces + Balinese split temple gate (Candi Bentar)!
      var vx = Math.floor(w * 0.68 - posMod(scrollX * 0.04, w + 300) * 0.15);
      for (var br = 0; br < 140; br += 6) {
        var bf = br / 140;
        var bhw = Math.floor((1 - bf * 0.86) * 155);
        pxRect(ctx, vx - bhw, groundY - 26 - br, bhw * 2, 6, '#382a47');
      }
      // Stepped emerald Bali rice terraces climbing the hills
      drawPixelHills(ctx, w, groundY - 56, scrollX, 0.16, 20, 150, 8, '#2d8a3e', '#7be866');
      drawPixelHills(ctx, w, groundY - 38, scrollX, 0.22, 16, 130, 8, '#237332', '#66d959');
      drawPixelHills(ctx, w, groundY - 20, scrollX, 0.28, 12, 110, 8, '#1b5c28', '#52c447');
      // Ornate dark-stone Balinese Split Temple Gate (Candi Bentar)
      period = 320; start = Math.floor((scrollX * 0.26) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.26);
        for (var tier = 0; tier < 5; tier++) {
          var tw = 24 - tier * 4;
          pxRect(ctx, x, groundY - 14 - tier * 14, tw, 12, '#4a4340');
          pxRect(ctx, x + 56 - tw, groundY - 14 - tier * 14, tw, 12, '#4a4340');
        }
      }
    } else if (landmark === 'palawan') {
      // DISTINCT PHILIPPINES (PALAWAN): Crystal-turquoise lagoon + white sandy beach + leaning coconut palms + colorful outrigger bangka boat!
      pxRect(ctx, 0, groundY - 56, w, 36, '#00c4cc'); // crystal turquoise lagoon
      pxRect(ctx, 0, groundY - 56, w, 4, '#8cf7ff');
      pxRect(ctx, 0, groundY - 20, w, 20, '#fff0c4'); // white sandy beach!
      period = 240; start = Math.floor((scrollX * 0.24) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.24);
        // Colorful outrigger bangka boat on turquoise lagoon
        pxRect(ctx, x + 16, groundY - 38, 46, 8, '#ff5c5c');
        pxRect(ctx, x + 22, groundY - 44, 34, 6, '#ffd93d');
        pxRect(ctx, x + 6, groundY - 34, 66, 2, '#d9b07a'); // bamboo outrigger
        // Curving coconut palm leaning over white sandy beach
        pxRect(ctx, x + 132, groundY - 26, 6, 26, '#7d4e2d');
        pxRect(ctx, x + 126, groundY - 50, 6, 26, '#8c5a34');
        pxRect(ctx, x + 120, groundY - 68, 6, 20, '#9e683e');
        pxRect(ctx, x + 100, groundY - 76, 48, 8, '#2ec46b');
        pxRect(ctx, x + 108, groundY - 82, 32, 8, '#4be36d');
      }
    } else if (landmark === 'colombia') {
      drawPixelHills(ctx, w, groundY - 42, scrollX, 0.14, 38, 125, 8, '#287d4f', '#42a86c');
      drawPixelHills(ctx, w, groundY - 18, scrollX, 0.28, 18, 105, 8, '#1e633e', '#34945c');
      period = 180; start = Math.floor((scrollX * 0.32) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.32);
        pxRect(ctx, x + 14, groundY - 66, 6, 66, '#5c3c24');
        pxRect(ctx, x - 4, groundY - 72, 42, 8, '#269447');
        pxRect(ctx, x + 2, groundY - 78, 30, 8, '#42b862');
      }
    } else if (landmark === 'china') {
      drawPixelHills(ctx, w, groundY - 42, scrollX, 0.14, 28, 160, 8, '#5e735c', '#7f997c');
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
    } else if (landmark === 'india' || landmark === 'bangkok') {
      period = 340; start = Math.floor((scrollX * 0.18) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.18);
        if (landmark === 'india') {
          pxRect(ctx, x + 14, groundY - 56, 86, 56, '#fff5e6');
          pxRect(ctx, x + 34, groundY - 84, 46, 30, '#ffffff');
          pxRect(ctx, x + 44, groundY - 96, 26, 14, '#fff5e6');
          pxRect(ctx, x + 54, groundY - 106, 6, 12, '#ffd24d');
          pxRect(ctx, x + 44, groundY - 40, 26, 40, '#8c6e5a');
          pxRect(ctx, x, groundY - 82, 8, 82, '#f2e6d5');
          pxRect(ctx, x + 106, groundY - 82, 8, 82, '#f2e6d5');
        } else {
          pxRect(ctx, x + 16, groundY - 52, 76, 52, '#f0d58c');
          pxRect(ctx, x + 34, groundY - 88, 40, 36, '#ffd23f');
          pxRect(ctx, x + 44, groundY - 116, 20, 28, '#ffe066');
          pxRect(ctx, x + 51, groundY - 138, 6, 22, '#fff5b8');
        }
      }
    } else if (landmark === 'turkey') {
      drawPixelHills(ctx, w, groundY - 26, scrollX, 0.18, 22, 130, 8, '#c98850', '#e6ad75');
      // Row 1: Distant smaller pastel hot air balloons high in the sky
      var pastelCols = ['#ff9ebb', '#8ce0ff', '#ffe885', '#c8a8ff', '#98f5c8'];
      for (var bp = 0; bp < 5; bp++) {
        var bpx = w - posMod(scrollX * 0.06 + time * 5 + bp * 210, w + 100) + 30;
        var bpy = 24 + (bp % 2) * 26 + Math.floor(Math.sin(time * 1.1 + bp) * 4);
        pxRect(ctx, bpx, bpy, 16, 16, pastelCols[bp]);
        pxRect(ctx, bpx + 3, bpy - 3, 10, 3, pastelCols[bp]);
        pxRect(ctx, bpx + 5, bpy + 18, 6, 4, '#8c5a34');
      }
      // Row 2: Closer vibrant large striped hot air balloons drifting over Cappadocia!
      var bCols = ['#ff4d6d', '#38b6ff', '#ffd166', '#9b5de5'];
      for (var b = 0; b < 4; b++) {
        var bx = w - posMod(scrollX * 0.12 + time * 9 + b * 260, w + 120) + 40;
        var by = 82 + (b % 2) * 38 + Math.floor(Math.sin(time * 1.4 + b) * 6);
        pxRect(ctx, bx, by, 28, 28, bCols[b]);
        pxRect(ctx, bx + 4, by - 4, 20, 4, bCols[b]);
        pxRect(ctx, bx + 10, by, 8, 28, '#fff5cc'); // bright vertical stripe
        pxRect(ctx, bx + 7, by + 28, 14, 4, '#fff3d8');
        pxRect(ctx, bx + 10, by + 34, 8, 6, '#7d4e2d');
      }
    } else if (landmark === 'australia') {
      // UNIFIED AUSTRALIA: Continuous warm red Outback hills + sparkling Sydney Harbour + iconic Harbour Bridge + Sydney Opera House!
      drawPixelHills(ctx, w, groundY - 46, scrollX, 0.12, 22, 160, 8, '#c95c38', '#e68455');
      pxRect(ctx, 0, groundY - 34, w, 34, '#1b7ec2'); // continuous Sydney Harbour water!
      pxRect(ctx, 0, groundY - 34, w, 3, '#7ae0ff');
      period = 380; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        // Sydney Harbour Bridge steel arch
        pxRect(ctx, x, groundY - 64, 18, 64, '#8c94a3');
        pxRect(ctx, x + 116, groundY - 64, 18, 64, '#8c94a3');
        pxRect(ctx, x + 14, groundY - 42, 106, 6, '#5a667d');
        for (var hb = 0; hb < 12; hb++) {
          var archH = Math.floor(Math.sin((hb / 11) * Math.PI) * 52);
          pxRect(ctx, x + 18 + hb * 8, groundY - 44 - archH, 8, 4, '#6f7e94');
          pxRect(ctx, x + 20 + hb * 8, groundY - 40 - archH, 2, archH, 'rgba(110,126,148,0.7)');
        }
        // Iconic white Sydney Opera House sails on the harbour
        for (var s = 0; s < 3; s++) {
          var sx3 = x + 188 + s * 32;
          for (var r = 0; r < 46; r += 6) {
            pxRect(ctx, sx3, groundY - 12 - r, Math.max(6, 30 - r * 0.55), 6, '#f7faff');
          }
        }
        pxRect(ctx, x + 180, groundY - 14, 110, 14, '#c7b8a3');
      }
    } else if (landmark === 'capetown') {
      period = 340; start = Math.floor((scrollX * 0.20) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.20);
        pxRect(ctx, x, groundY - 94, 150, 94, '#5a6b82');
        pxRect(ctx, x + 16, groundY - 104, 118, 12, '#7d91ab');
        pxRect(ctx, x + 20, groundY - 108, 110, 6, '#ffffff');
      }
    } else if (landmark === 'savanna') {
      drawPixelHills(ctx, w, groundY - 22, scrollX, 0.16, 18, 160, 8, '#a66224', '#cc8033');
      period = 240; start = Math.floor((scrollX * 0.28) / period) - 1;
      for (i = start; i < start + Math.ceil(w / period) + 3; i++) {
        x = Math.floor(i * period - scrollX * 0.28);
        pxRect(ctx, x + 28, groundY - 56, 8, 56, '#381e12');
        pxRect(ctx, x, groundY - 64, 68, 10, '#2e1a10');
        pxRect(ctx, x + 10, groundY - 72, 48, 8, '#3d2416');
      }
    } else if (landmark === 'ukraine') {
      drawPixelHills(ctx, w, groundY - 28, scrollX, 0.18, 16, 150, 8, '#e8b923', '#ffd94a');
      drawPixelHills(ctx, w, groundY - 12, scrollX, 0.30, 10, 110, 8, '#d4a017', '#f5c736');
    }
  }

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
    drawStars(ctx, w, groundY - 12, time, 44, ['#ffffff', '#ff99ff', '#7af7ff', '#ffe680']);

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
  // 50 UNIQUE WORLD COUNTRIES (Levels 1-50) + Level 51 Cosmic Galaxy Finale
  // =========================================================================
  var COUNTRY_SPECS = [
    { code: 'CZ', name: 'Česko', subtitle: 'Pražské věže a zelené louky', lat: 50.08, lon: 14.44, isMountain: false, style: 'meadow', landmark: 'prague', sky: [[0,'#46b8ff'],[0.6,'#92e2ff'],[1,'#dcf7c8']], sun: 'sun', gObs: ['bush','box','fence'], aObs: [], accent: '#4cc938' },
    { code: 'SK', name: 'Slovensko', subtitle: 'Vysoké Tatry a koliba', lat: 49.16, lon: 20.13, isMountain: true, style: 'snow', landmark: 'tatras', sky: [[0,'#2b7cd3'],[0.6,'#7dc6f5'],[1,'#e0f4ff']], sun: 'sun', gObs: ['snowdrift','rock','stump'], aObs: ['bird'], accent: '#56c2ff' },
    { code: 'IT', name: 'Itálie', subtitle: 'Řím, Pisa a Toskánsko', lat: 41.90, lon: 12.50, isMountain: false, style: 'meadow', landmark: 'rome', sky: [[0,'#47a8ff'],[0.55,'#ffd28c'],[1,'#fff0c4']], sun: 'sun', gObs: ['bush','fence','box'], aObs: ['bird'], accent: '#45b864' },
    { code: 'FR', name: 'Francie', subtitle: 'Paříž a kavárny', lat: 48.86, lon: 2.35, isMountain: false, style: 'city', landmark: 'paris', sky: [[0,'#3b4b8c'],[0.55,'#b86b8a'],[1,'#ffbe8c']], sun: 'sunset', gObs: ['trashcan','hydrant','box'], aObs: ['bird','plane'], accent: '#ff7a99' },
    { code: 'CH', name: 'Švýcarsko', subtitle: 'Matterhorn a horský vlak', lat: 46.55, lon: 7.98, isMountain: true, style: 'snow', landmark: 'matterhorn', sky: [[0,'#2374d1'],[0.6,'#80d0ff'],[1,'#eef9ff']], sun: 'sun', gObs: ['snowdrift','icicle','rock'], aObs: ['bird'], accent: '#ff4d5a' },
    { code: 'AT', name: 'Rakousko', subtitle: 'Tyrolsko a lanovky', lat: 47.27, lon: 11.40, isMountain: true, style: 'snow', landmark: 'tyrol', sky: [[0,'#2f6db8'],[0.6,'#8ecae6'],[1,'#e6f7ff']], sun: 'sun', gObs: ['snowdrift','stump','rock'], aObs: ['bird','plane'], accent: '#ff6b6b' },
    { code: 'JP', name: 'Japonsko', subtitle: 'Kjóto, pagoda a Fudži', lat: 35.68, lon: 139.69, isMountain: true, style: 'autumn', landmark: 'fuji', sky: [[0,'#5d73b8'],[0.55,'#ffb8d0'],[1,'#ffe8f0']], sun: 'sunset', gObs: ['mushroom','fence','rock'], aObs: ['bird'], accent: '#ff77aa' },
    { code: 'EG', name: 'Egypt', subtitle: 'Gíza, Sfinga a velbloudi', lat: 30.04, lon: 31.24, isMountain: false, style: 'desert', landmark: 'pyramids', sky: [[0,'#ff8e3c'],[0.5,'#ffbe55'],[1,'#fff0b8']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#f5b027' },
    { code: 'GR', name: 'Řecko', subtitle: 'Santorini a Parthenon', lat: 36.39, lon: 25.46, isMountain: false, style: 'meadow', landmark: 'santorini', sky: [[0,'#1f85ff'],[0.6,'#7ad4ff'],[1,'#e8f8ff']], sun: 'sun', gObs: ['box','bush','rock'], aObs: ['bird'], accent: '#38b6ff' },
    { code: 'DE', name: 'Německo', subtitle: 'Bavorsko a pohádkový hrad', lat: 48.14, lon: 11.58, isMountain: false, style: 'meadow', landmark: 'bavaria', sky: [[0,'#3b94e8'],[0.6,'#8fd4ff'],[1,'#e6f5d8']], sun: 'sun', gObs: ['mushroom','stump','fence'], aObs: ['bird'], accent: '#38a86b' },
    { code: 'GB', name: 'Velká Británie', subtitle: 'Londýn, Big Ben a bus', lat: 51.51, lon: -0.13, isMountain: false, style: 'city', landmark: 'london', sky: [[0,'#243254'],[0.55,'#4c5e82'],[1,'#96a7c2']], sun: 'night', gObs: ['hydrant','trashcan','box'], aObs: ['bat','plane'], accent: '#ff4757' },
    { code: 'NL', name: 'Nizozemsko', subtitle: 'Tulipánová pole a mlýny', lat: 52.37, lon: 4.90, isMountain: false, style: 'meadow', landmark: 'holland', sky: [[0,'#45b3ff'],[0.6,'#9ee4ff'],[1,'#e2fad2']], sun: 'sun', gObs: ['fence','bush','box'], aObs: ['bird'], accent: '#ff6b35' },
    { code: 'ES', name: 'Španělsko', subtitle: 'Andalusie a pomeranče', lat: 37.39, lon: -5.98, isMountain: false, style: 'desert', landmark: 'spain', sky: [[0,'#e86f38'],[0.55,'#ffba5c'],[1,'#ffe8a3']], sun: 'sunset', gObs: ['box','rock','cactus'], aObs: ['bird'], accent: '#ff9f1c' },
    { code: 'NO', name: 'Norsko', subtitle: 'Fjordy a vikingská loď', lat: 60.47, lon: 8.47, isMountain: true, style: 'snow', landmark: 'norway', sky: [[0,'#0a1633'],[0.5,'#13315c'],[1,'#2b6187']], sun: 'aurora', gObs: ['snowdrift','icicle','rock'], aObs: ['bird','plane'], accent: '#5ce1a6' },
    { code: 'SE', name: 'Švédsko', subtitle: 'Laponsko a kůň Dala', lat: 62.00, lon: 15.00, isMountain: true, style: 'snow', landmark: 'sweden', sky: [[0,'#0d1e42'],[0.5,'#1d4473'],[1,'#4d88b5']], sun: 'aurora', gObs: ['snowdrift','stump','icicle'], aObs: ['bird'], accent: '#ffd93d' },
    { code: 'FI', name: 'Finsko', subtitle: 'Barevné domky a losi', lat: 64.96, lon: 25.75, isMountain: true, style: 'snow', landmark: 'finland', sky: [[0,'#244c8a'],[0.55,'#64a8de'],[1,'#d6f0ff']], sun: 'sun', gObs: ['snowdrift','icicle','stump'], aObs: ['bird','plane'], accent: '#7af7ff' },
    { code: 'IS', name: 'Island', subtitle: 'Sopka, gejzír a polární záře', lat: 64.96, lon: -19.02, isMountain: true, style: 'snow', landmark: 'iceland', sky: [[0,'#080d24'],[0.5,'#18284a'],[1,'#3b2a3d']], sun: 'aurora', gObs: ['icicle','rock','snowdrift'], aObs: ['bird','bat'], accent: '#ff7726' },
    { code: 'US', name: 'USA', subtitle: 'Socha Svobody a Golden Gate', lat: 40.71, lon: -74.01, isMountain: false, style: 'city', landmark: 'nyc', sky: [[0,'#1f3c88'],[0.5,'#c96a5b'],[1,'#ffd285']], sun: 'sunset', gObs: ['trashcan','hydrant','box'], aObs: ['plane','bird'], accent: '#ffd21f' },
    { code: 'CA', name: 'Kanada', subtitle: 'Skalisté hory a javor', lat: 51.18, lon: -115.57, isMountain: true, style: 'autumn', landmark: 'canada', sky: [[0,'#3b5998'],[0.55,'#d97855'],[1,'#ffd285']], sun: 'sunset', gObs: ['stump','rock','mushroom'], aObs: ['bird'], accent: '#ff4d4d' },
    { code: 'MX', name: 'Mexiko', subtitle: 'Yucatán a fiesta', lat: 20.68, lon: -88.57, isMountain: false, style: 'desert', landmark: 'mexico', sky: [[0,'#e87a30'],[0.55,'#ffbf59'],[1,'#fff0b5']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#2ec4b6' },
    { code: 'BR', name: 'Brazílie', subtitle: 'Rio a tukan', lat: -22.91, lon: -43.17, isMountain: false, style: 'meadow', landmark: 'rio', sky: [[0,'#26a6ff'],[0.6,'#80e5ff'],[1,'#d8fcc7']], sun: 'sun', gObs: ['bush','rock','box'], aObs: ['bird'], accent: '#38c958' },
    { code: 'PE', name: 'Peru', subtitle: 'Andy a lamy', lat: -13.16, lon: -72.54, isMountain: true, style: 'desert', landmark: 'peru', sky: [[0,'#3a6ea5'],[0.55,'#8cc0de'],[1,'#f2e2ba']], sun: 'sun', gObs: ['rock','cactus','stump'], aObs: ['bird'], accent: '#f5b027' },
    { code: 'CN', name: 'Čína', subtitle: 'Velká zeď a panda', lat: 40.43, lon: 116.57, isMountain: false, style: 'autumn', landmark: 'china', sky: [[0,'#6e324a'],[0.5,'#c9594b'],[1,'#ffd68a']], sun: 'sunset', gObs: ['box','rock','fence'], aObs: ['bird','plane'], accent: '#ff5252' },
    { code: 'KR', name: 'Jižní Korea', subtitle: 'Soul a hanok', lat: 37.57, lon: 126.98, isMountain: false, style: 'city', landmark: 'seoul', sky: [[0,'#131436'],[0.55,'#3b2b6b'],[1,'#8c4a82']], sun: 'night', gObs: ['hydrant','trashcan','box'], aObs: ['bat','plane'], accent: '#ff77aa' },
    { code: 'IN', name: 'Indie', subtitle: 'Tádž Mahal a slon', lat: 27.17, lon: 78.04, isMountain: false, style: 'desert', landmark: 'india', sky: [[0,'#6b2c5c'],[0.5,'#e06e43'],[1,'#ffd980']], sun: 'sunset', gObs: ['box','rock','bush'], aObs: ['bird'], accent: '#ff9933' },
    { code: 'TR', name: 'Turecko', subtitle: 'Kappadokie a balóny', lat: 38.64, lon: 34.83, isMountain: false, style: 'desert', landmark: 'turkey', sky: [[0,'#4688d9'],[0.55,'#ffb870'],[1,'#ffe8b0']], sun: 'sunset', gObs: ['rock','cactus','box'], aObs: ['bird'], accent: '#ff5c5c' },
    { code: 'MA', name: 'Maroko', subtitle: 'Sahara a tržiště', lat: 31.63, lon: -7.98, isMountain: false, style: 'desert', landmark: 'morocco', sky: [[0,'#e0632b'],[0.55,'#ffad4d'],[1,'#ffe49e']], sun: 'sun', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#f59e2d' },
    { code: 'AU', name: 'Austrálie', subtitle: 'Opera, Uluru a klokan', lat: -33.87, lon: 151.21, isMountain: false, style: 'desert', landmark: 'australia', sky: [[0,'#2b92ff'],[0.6,'#8cd8ff'],[1,'#ffe4b5']], sun: 'sun', gObs: ['rock','cactus','bush'], aObs: ['bird','plane'], accent: '#ff7b3b' },
    { code: 'NZ', name: 'Nový Zéland', subtitle: 'Jižní Alpy a Hobitín', lat: -43.53, lon: 170.50, isMountain: true, style: 'meadow', landmark: 'nz', sky: [[0,'#2e8cff'],[0.6,'#8de0ff'],[1,'#dcfae0']], sun: 'sun', gObs: ['rock','bush','fence'], aObs: ['bird'], accent: '#4be36d' },
    { code: 'PL', name: 'Polsko', subtitle: 'Krakov a čápi', lat: 50.06, lon: 19.94, isMountain: false, style: 'meadow', landmark: 'krakow', sky: [[0,'#47b2ff'],[0.6,'#9ee0ff'],[1,'#e8f7cc']], sun: 'sun', gObs: ['fence','box','bush'], aObs: ['bird'], accent: '#ff4d6d' },

    // 20 MORE UNIQUE WORLD COUNTRIES (Levels 31-50)
    { code: 'PT', name: 'Portugalsko', subtitle: 'Žlutá tramvaj v Lisabonu', lat: 38.72, lon: -9.14, isMountain: false, style: 'desert', landmark: 'lisbon', sky: [[0,'#2b9cff'],[0.58,'#9ce0ff'],[1,'#ffe8b8']], sun: 'sun', gObs: ['box','fence','rock'], aObs: ['bird'], accent: '#2ec46b' },
    { code: 'IE', name: 'Irsko', subtitle: 'Smaragdové útesy a duha', lat: 53.35, lon: -6.26, isMountain: false, style: 'meadow', landmark: 'ireland', sky: [[0,'#3f8ce0'],[0.6,'#9ad6f5'],[1,'#d4f7d0']], sun: 'sun', gObs: ['bush','rock','fence'], aObs: ['bird'], accent: '#169b62' },
    { code: 'BE', name: 'Belgie', subtitle: 'Bruggy a Atomium', lat: 51.21, lon: 3.22, isMountain: false, style: 'city', landmark: 'bruges', sky: [[0,'#4d78b8'],[0.55,'#b8c7e0'],[1,'#ffe5bd']], sun: 'sunset', gObs: ['box','hydrant','fence'], aObs: ['bird'], accent: '#f5b027' },
    { code: 'DK', name: 'Dánsko', subtitle: 'Barevný přístav Nyhavn', lat: 55.68, lon: 12.57, isMountain: false, style: 'meadow', landmark: 'copenhagen', sky: [[0,'#3b9eff'],[0.6,'#9ee2ff'],[1,'#e3f7e8']], sun: 'sun', gObs: ['fence','box','bush'], aObs: ['bird'], accent: '#e63946' },
    { code: 'HR', name: 'Chorvatsko', subtitle: 'Dubrovník a Jadran', lat: 42.65, lon: 18.09, isMountain: false, style: 'meadow', landmark: 'dubrovnik', sky: [[0,'#1c82ff'],[0.6,'#7ad4ff'],[1,'#e8f8ff']], sun: 'sun', gObs: ['rock','box','bush'], aObs: ['bird'], accent: '#38b6ff' },
    { code: 'HU', name: 'Maďarsko', subtitle: 'Budapešť při západu', lat: 47.50, lon: 19.04, isMountain: false, style: 'autumn', landmark: 'budapest', sky: [[0,'#4a2c6b'],[0.52,'#cf5c4c'],[1,'#ffd27a']], sun: 'sunset', gObs: ['fence','box','stump'], aObs: ['bird'], accent: '#ff7b54' },
    { code: 'RO', name: 'Rumunsko', subtitle: 'Transylvánie a hrad Bran', lat: 45.65, lon: 25.60, isMountain: true, style: 'autumn', landmark: 'transylvania', sky: [[0,'#1d1b47'],[0.55,'#4a3b7a'],[1,'#966b8c']], sun: 'night', gObs: ['stump','rock','mushroom'], aObs: ['bat','bird'], accent: '#b366ff' },
    { code: 'UA', name: 'Ukrajina', subtitle: 'Slunečnicové pláně', lat: 49.00, lon: 31.17, isMountain: false, style: 'meadow', landmark: 'ukraine', sky: [[0,'#1e78d9'],[0.6,'#66b8ff'],[1,'#d4f0ff']], sun: 'sun', gObs: ['bush','fence','box'], aObs: ['bird'], accent: '#ffd700' },
    { code: 'BG', name: 'Bulharsko', subtitle: 'Rila a údolí růží', lat: 42.13, lon: 23.34, isMountain: true, style: 'snow', landmark: 'rila', sky: [[0,'#2c64b0'],[0.6,'#80c0eb'],[1,'#e0f4ff']], sun: 'sun', gObs: ['rock','stump','snowdrift'], aObs: ['bird'], accent: '#45b864' },
    { code: 'TH', name: 'Thajsko', subtitle: 'Zlaté chrámy v Bangkoku', lat: 13.76, lon: 100.50, isMountain: false, style: 'desert', landmark: 'bangkok', sky: [[0,'#4a235a'],[0.5,'#d95b43'],[1,'#ffd470']], sun: 'sunset', gObs: ['box','bush','rock'], aObs: ['bird','bat'], accent: '#ffd23f' },
    { code: 'VN', name: 'Vietnam', subtitle: 'Zátoka Ha Long', lat: 20.91, lon: 107.18, isMountain: false, style: 'meadow', landmark: 'halong', sky: [[0,'#287d8c'],[0.6,'#79d1c3'],[1,'#d8f7e6']], sun: 'sun', gObs: ['rock','bush','box'], aObs: ['bird'], accent: '#2ec4b6' },
    { code: 'ID', name: 'Indonésie', subtitle: 'Bali a rýžové terasy', lat: -8.41, lon: 115.19, isMountain: false, style: 'meadow', landmark: 'bali', sky: [[0,'#4f357a'],[0.45,'#e07b53'],[1,'#ffd985']], sun: 'sunset', gObs: ['bush','stump','rock'], aObs: ['bird'], accent: '#f59e2d' },
    { code: 'PH', name: 'Filipíny', subtitle: 'Laguna Palawan', lat: 9.83, lon: 118.74, isMountain: false, style: 'meadow', landmark: 'palawan', sky: [[0,'#178cff'],[0.6,'#73e2ff'],[1,'#e0fff8']], sun: 'sun', gObs: ['rock','bush','box'], aObs: ['bird'], accent: '#48d1ff' },
    { code: 'NP', name: 'Nepál', subtitle: 'Himálaj a praporky', lat: 27.99, lon: 86.93, isMountain: true, style: 'snow', landmark: 'himalaya', sky: [[0,'#163878'],[0.55,'#5e9ce0'],[1,'#e6f5ff']], sun: 'sun', gObs: ['snowdrift','icicle','rock'], aObs: ['bird'], accent: '#ff4d6d' },
    { code: 'KE', name: 'Keňa', subtitle: 'Savana a žirafy', lat: -1.29, lon: 36.82, isMountain: false, style: 'desert', landmark: 'savanna', sky: [[0,'#5e1f3a'],[0.5,'#e0632b'],[1,'#ffd269']], sun: 'sunset', gObs: ['rock','bush','stump'], aObs: ['bird'], accent: '#ff8c2b' },
    { code: 'ZA', name: 'Jižní Afrika', subtitle: 'Stolová hora a tučňáci', lat: -33.92, lon: 18.42, isMountain: false, style: 'meadow', landmark: 'capetown', sky: [[0,'#2b8cff'],[0.6,'#8cd8ff'],[1,'#e6f5d8']], sun: 'sun', gObs: ['rock','bush','box'], aObs: ['bird','plane'], accent: '#38c958' },
    { code: 'AR', name: 'Argentina', subtitle: 'Patagonie a ledovce', lat: -49.33, lon: -72.89, isMountain: true, style: 'snow', landmark: 'patagonia', sky: [[0,'#1e56a0'],[0.58,'#74acdf'],[1,'#e6f4ff']], sun: 'sun', gObs: ['snowdrift','rock','icicle'], aObs: ['bird'], accent: '#74acdf' },
    { code: 'CL', name: 'Chile', subtitle: 'Andy a sochy Moai', lat: -23.86, lon: -69.13, isMountain: true, style: 'desert', landmark: 'atacama', sky: [[0,'#2b225c'],[0.52,'#a84b5c'],[1,'#ffba75']], sun: 'sunset', gObs: ['cactus','rock','box'], aObs: ['bird'], accent: '#ff7b54' },
    { code: 'CO', name: 'Kolumbie', subtitle: 'Andská káva a palmy', lat: 4.71, lon: -74.07, isMountain: false, style: 'meadow', landmark: 'colombia', sky: [[0,'#2e96ff'],[0.6,'#8ee0ff'],[1,'#dcf7c8']], sun: 'sun', gObs: ['bush','box','stump'], aObs: ['bird'], accent: '#fcd116' },
    { code: 'CU', name: 'Kuba', subtitle: 'Havana a veterány', lat: 23.11, lon: -82.37, isMountain: false, style: 'desert', landmark: 'havana', sky: [[0,'#2699ff'],[0.55,'#9ee6ff'],[1,'#ffe8c4']], sun: 'sun', gObs: ['box','bush','fence'], aObs: ['bird','plane'], accent: '#ff5c8a' },

    // LEVEL 51 BONUS FINALE
    { code: 'SPACE', name: 'Kouzelná galaxie', subtitle: 'Vesmírná tečka', lat: null, lon: null, isMountain: false, style: 'galaxy', landmark: 'galaxy', sky: [], sun: 'night', gObs: ['crystal','rock','icicle'], aObs: ['ufo','bat'], accent: '#d96bff' }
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
        drawCountryVignette(ctx, w, groundY, scrollX, spec.code, time);
        // Always draw waving national flag LAST so nothing ever overlaps it!
        drawCountryFlags(ctx, w, groundY, scrollX, spec.code, time);
      },
      drawGround: function (ctx, w, h, scrollX) {
        drawThemedGround(ctx, w, h, scrollX, spec.style);
      }
    };
  }

  var WINE_COUNTRIES = {
    CZ: true, SK: true, IT: true, FR: true, ES: true, PT: true,
    AT: true, DE: true, HU: true, HR: true, GR: true, RO: true,
    BG: true, AR: true, CL: true, ZA: true, AU: true, NZ: true, US: true
  };

  // Classic warm/beach SURF countries ONLY (excluded GB, northern/cold seas, and landlocked nations!)
  var SURF_COUNTRIES = {
    IT: true, ES: true, PT: true, GR: true, HR: true, FR: true,
    US: true, MX: true, BR: true, PE: true, CL: true, CO: true, CU: true,
    AU: true, NZ: true, ID: true, PH: true, TH: true, VN: true,
    ZA: true, MA: true, TR: true, JP: true
  };

  var LEVELS = COUNTRY_SPECS.map(function (spec, idx) {
    var lvl = idx + 1;
    var renderers = createCountryRenderer(spec);
    var t50 = Math.min(1, (lvl - 1) / 49);
    // Harder challenge kicking in noticeably from Level 10+!
    var hardFactor = lvl >= 10 ? Math.min(1, (lvl - 9) / 41) : 0;
    var speed = lvl < 10
      ? Math.round(240 + ((lvl - 1) / 8) * 65)
      : Math.min(540, Math.round(325 + hardFactor * 215));
    var spawnMin = lvl < 10
      ? Number((1.65 - ((lvl - 1) / 8) * 0.40).toFixed(2))
      : Math.max(0.62, Number((1.06 - hardFactor * 0.44).toFixed(2)));
    var spawnMax = lvl < 10
      ? Number((2.45 - ((lvl - 1) / 8) * 0.55).toFixed(2))
      : Math.max(1.05, Number((1.65 - hardFactor * 0.60).toFixed(2)));
    var aerialChance = (lvl === 1 || spec.aObs.length === 0)
      ? 0
      : (lvl < 10
        ? Number((0.05 + ((lvl - 2) / 7) * 0.11).toFixed(3))
        : Math.min(0.34, Number((0.20 + hardFactor * 0.14).toFixed(3))));
    var doubleChance = 0;
    // Longer scenic travel per country: L1=36, L2=40, L3=44, L4=48, L5=52, smoothly up to 85
    var miceGoal = (lvl <= 5) ? (36 + (lvl - 1) * 4) : Math.min(85, 52 + (lvl - 5) * 3);

    return {
      level: lvl,
      countryCode: spec.code,
      name: spec.name,
      subtitle: spec.subtitle,
      lat: spec.lat,
      lon: spec.lon,
      isMountain: !!spec.isMountain,
      isWineRegion: !!WINE_COUNTRIES[spec.code],
      isCoastal: !!SURF_COUNTRIES[spec.code],
      miceGoal: miceGoal,
      speed: speed,
      spawnIntervalMin: spawnMin,
      spawnIntervalMax: spawnMax,
      mouseIntervalMin: Math.max(0.82, Number((1.15 - t50 * 0.33).toFixed(2))),
      mouseIntervalMax: Math.max(1.38, Number((1.85 - t50 * 0.47).toFixed(2))),
      groundObstacles: spec.gObs.slice(),
      aerialObstacles: spec.aObs.slice(),
      aerialChance: aerialChance,
      doubleObstacleChance: doubleChance,
      goldenMouseChance: Math.min(0.26, Number((0.14 + t50 * 0.12).toFixed(3))),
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
        lat: base.lat,
        lon: base.lon,
        isMountain: base.isMountain,
        isWineRegion: !!base.isWineRegion,
        isCoastal: !!base.isCoastal,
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
      lat: tmpl.lat,
      lon: tmpl.lon,
      isMountain: tmpl.isMountain,
      isWineRegion: !!tmpl.isWineRegion,
      isCoastal: !!tmpl.isCoastal,
      miceGoal: 85,
      speed: Math.min(485, 465 + extra * 4),
      spawnIntervalMin: 0.88,
      spawnIntervalMax: 1.42,
      mouseIntervalMin: 0.82,
      mouseIntervalMax: 1.38,
      groundObstacles: tmpl.groundObstacles.slice(),
      aerialObstacles: aerialObs,
      aerialChance: 0.24,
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
    drawWavingFlag: drawWavingFlag,
    drawStaticFlag: drawStaticFlag
  };
})();
