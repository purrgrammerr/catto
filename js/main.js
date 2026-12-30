(function () {
  'use strict';

  window.Catto = window.Catto || {};

  function createPixelHeartSvg(full) {
    var fill = full ? '#ff5c77' : '#3a4270';
    var shine = full ? '#ffb3c1' : '#4d578c';
    var outline = '#120f24';
    return (
      '<svg class="pixel-heart ' + (full ? 'full' : 'empty') + '" viewBox="0 0 11 10" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path fill="' + outline + '" d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0z"/>' +
        '<path fill="' + fill + '" d="M2 1h2v1h1v1h1V2h1V1h2v1h1v3H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V2h1V1z"/>' +
        '<rect x="2" y="2" width="1" height="1" fill="' + shine + '"/>' +
        '<rect x="3" y="2" width="1" height="1" fill="' + shine + '"/>' +
      '</svg>'
    );
  }

  function init() {
    var canvas = document.getElementById('gameCanvas');
    if (!canvas || !window.Catto.GameEngine) return;

    // HUD elements
    var hudLevel = document.getElementById('hudLevel');
    var hudMice = document.getElementById('hudMice');
    var hudMiceBar = document.getElementById('hudMiceBar');
    var hudLives = document.getElementById('hudLives');
    var hudStatus = document.getElementById('hudStatus');
    var hudScore = document.getElementById('hudScore');
    var hudBest = document.getElementById('hudBest');
    var btnPause = document.getElementById('btnPause');
    var pauseIcon = document.getElementById('pauseIcon');
    var btnMute = document.getElementById('btnMute');
    var muteIcon = document.getElementById('muteIcon');

    // Overlays
    var overlayStart = document.getElementById('overlayStart');
    var overlayPause = document.getElementById('overlayPause');
    var overlayGameOver = document.getElementById('overlayGameOver');

    var startBestWrap = document.getElementById('startBestWrap');
    var startBest = document.getElementById('startBest');
    var goLevel = document.getElementById('goLevel');
    var goMice = document.getElementById('goMice');
    var goScore = document.getElementById('goScore');
    var goBest = document.getElementById('goBest');
    var goNewRecord = document.getElementById('goNewRecord');

    var btnStart = document.getElementById('btnStart');
    var btnResume = document.getElementById('btnResume');
    var btnPauseRestart = document.getElementById('btnPauseRestart');
    var btnRestart = document.getElementById('btnRestart');
    var btnJump = document.getElementById('btnJump');
    var btnDrop = document.getElementById('btnDrop');
    var skinButtons = document.getElementById('skinButtons');
    var accButtons = document.getElementById('accButtons');
    var wardrobeHint = document.getElementById('wardrobeHint');

    var lastRenderedLives = -1;
    var lastRenderedScore = -1;
    var lastRenderedBest = -1;
    var lastRenderedMiceKey = '';
    var lastRenderedLevelKey = '';
    var lastRenderedStatusKey = '';

    function renderLives(lives, maxLives) {
      if (lives === lastRenderedLives) return;
      lastRenderedLives = lives;
      var html = '';
      for (var i = 0; i < maxLives; i++) {
        html += createPixelHeartSvg(i < lives);
      }
      hudLives.innerHTML = html;
      hudLives.setAttribute('aria-label', 'Životy: ' + lives + ' z ' + maxLives);
    }

    function updateMuteButton() {
      var audio = window.Catto.Audio;
      var muted = audio && typeof audio.isMuted === 'function' ? audio.isMuted() : false;
      btnMute.classList.toggle('muted', muted);
      muteIcon.textContent = muted ? '✕' : '♪';
      btnMute.setAttribute('aria-label', muted ? 'Zapnout zvuk' : 'Vypnout zvuk');
      btnMute.title = muted ? 'Zapnout zvuk (M)' : 'Vypnout zvuk (M)';
    }

    function onHUDUpdate(st) {
      var levelKey = st.level + '|' + st.biomeName;
      if (levelKey !== lastRenderedLevelKey) {
        lastRenderedLevelKey = levelKey;
        hudLevel.textContent = 'Level ' + st.level + ' • ' + st.biomeName;
      }

      var miceKey = st.miceCollected + '/' + st.miceGoal;
      if (miceKey !== lastRenderedMiceKey) {
        lastRenderedMiceKey = miceKey;
        hudMice.textContent = 'Myšky: ' + st.miceCollected + ' / ' + st.miceGoal;
        var pct = st.miceGoal > 0 ? Math.min(100, (st.miceCollected / st.miceGoal) * 100) : 0;
        hudMiceBar.style.width = pct + '%';
      }

      if (st.score !== lastRenderedScore) {
        lastRenderedScore = st.score;
        hudScore.textContent = String(st.score);
      }

      if (st.bestScore !== lastRenderedBest) {
        lastRenderedBest = st.bestScore;
        hudBest.textContent = String(st.bestScore);
      }

      renderLives(st.lives, st.maxLives);

      if (hudStatus) {
        var badges = [];
        if (st.comboMult > 1) badges.push('×' + st.comboMult);
        if (st.hasShield) badges.push('Štít');
        if (st.magnetTimer > 0) badges.push('Magnet ' + Math.ceil(st.magnetTimer) + 's');
        if (st.tomcatActive) badges.push('S kocourem');
        var statusText = badges.join(' • ');
        if (statusText !== lastRenderedStatusKey) {
          lastRenderedStatusKey = statusText;
          hudStatus.textContent = statusText;
          hudStatus.classList.toggle('hidden', !statusText);
          hudStatus.classList.toggle('partner', !!st.tomcatActive && !st.hasShield && st.magnetTimer <= 0);
        }
      }
    }

    function renderWardrobe() {
      if (!skinButtons || !accButtons || typeof game.getWardrobeState !== 'function') return;
      var w = game.getWardrobeState();
      if (wardrobeHint) {
        wardrobeHint.textContent = 'Nasbírané myšky celkem: ' + w.lifetimeMice;
      }

      skinButtons.innerHTML = '';
      for (var i = 0; i < w.skins.length; i++) {
        (function (item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          var unlocked = w.lifetimeMice >= item.cost;
          btn.className = 'wardrobe-btn' + (w.skin === item.id ? ' active' : '');
          btn.disabled = !unlocked;
          btn.textContent = unlocked ? item.label : (item.label + ' (' + item.cost + ')');
          btn.addEventListener('click', function () {
            if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
            if (game.setSkin(item.id)) renderWardrobe();
          });
          skinButtons.appendChild(btn);
        })(w.skins[i]);
      }

      accButtons.innerHTML = '';
      for (var j = 0; j < w.accessories.length; j++) {
        (function (item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          var unlocked = w.lifetimeMice >= item.cost;
          btn.className = 'wardrobe-btn' + (w.accessory === item.id ? ' active' : '');
          btn.disabled = !unlocked;
          btn.textContent = unlocked ? item.label : (item.label + ' (' + item.cost + ')');
          btn.addEventListener('click', function () {
            if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
            if (game.setAccessory(item.id)) renderWardrobe();
          });
          accButtons.appendChild(btn);
        })(w.accessories[j]);
      }
    }

    function onStateChange(st) {
      overlayStart.classList.toggle('hidden', st.state !== 'start');
      overlayPause.classList.toggle('hidden', st.state !== 'paused');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover');

      pauseIcon.textContent = st.state === 'paused' ? '▶' : '❚❚';
      btnPause.disabled = (st.state === 'start' || st.state === 'gameover');

      if (st.state === 'start') {
        renderWardrobe();
        if (st.bestScore > 0) {
          startBest.textContent = String(st.bestScore);
          startBestWrap.classList.remove('hidden');
        } else {
          startBestWrap.classList.add('hidden');
        }
      }

      if (st.state === 'gameover') {
        goLevel.textContent = st.level + ' • ' + st.biomeName;
        goMice.textContent = String(st.totalMiceCollected);
        goScore.textContent = String(st.score);
        goBest.textContent = String(st.bestScore);
        goNewRecord.classList.toggle('hidden', !st.isNewRecord);
      }
    }

    var game = new window.Catto.GameEngine(canvas, {
      onHUDUpdate: onHUDUpdate,
      onStateChange: onStateChange
    });

    // Expose instance for debugging and verification
    window.Catto.game = game;

    // Initial UI sync
    var initialState = game.getState();
    onHUDUpdate(initialState);
    onStateChange(initialState);
    updateMuteButton();

    // Button listeners
    btnStart.addEventListener('click', function () {
      game.start();
    });

    btnResume.addEventListener('click', function () {
      game.resume();
    });

    btnPauseRestart.addEventListener('click', function () {
      game.restart();
    });

    btnRestart.addEventListener('click', function () {
      game.restart();
    });

    btnPause.addEventListener('click', function () {
      game.togglePause();
    });

    btnMute.addEventListener('click', function () {
      var audio = window.Catto.Audio;
      if (audio && typeof audio.toggleMute === 'function') {
        audio.unlock();
        audio.toggleMute();
        if (!audio.isMuted() && game.state === 'playing' && typeof audio.startMusic === 'function') {
          audio.startMusic(game.level);
        }
        updateMuteButton();
      }
    });

    // Keyboard controls
    var jumpKeyDown = false;

    window.addEventListener('keydown', function (e) {
      var code = e.code;

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        if (game.state === 'start') {
          game.start();
          return;
        }
        if (game.state === 'playing' && !jumpKeyDown && !e.repeat) {
          jumpKeyDown = true;
          game.jump();
        }
        return;
      }

      if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        if (game.state === 'playing') {
          game.dropDown();
        }
        return;
      }

      if (code === 'Enter') {
        if (game.state === 'start' || game.state === 'gameover') {
          e.preventDefault();
          game.start();
        } else if (game.state === 'paused') {
          e.preventDefault();
          game.resume();
        }
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (game.state === 'playing' || game.state === 'paused') {
          e.preventDefault();
          game.togglePause();
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        var audio = window.Catto.Audio;
        if (audio && typeof audio.toggleMute === 'function') {
          audio.unlock();
          audio.toggleMute();
          if (!audio.isMuted() && game.state === 'playing' && typeof audio.startMusic === 'function') {
            audio.startMusic(game.level);
          }
          updateMuteButton();
        }
      }
    });

    window.addEventListener('keyup', function (e) {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        jumpKeyDown = false;
        game.releaseJump();
      }
    });

    // Pointer / Touch controls on canvas & dedicated mobile Jump Pad
    var activeJumpPointerId = null;

    function handleJumpPress(e) {
      e.preventDefault();
      if (window.Catto.Audio && typeof window.Catto.Audio.unlock === 'function') {
        window.Catto.Audio.unlock();
      }
      if (game.state !== 'playing') return;
      activeJumpPointerId = e.pointerId;
      if (btnJump && e.currentTarget === btnJump) {
        btnJump.classList.add('pressed');
      }
      game.jump();
    }

    function handleJumpRelease(e) {
      if (activeJumpPointerId !== null && e.pointerId !== undefined && e.pointerId !== activeJumpPointerId) {
        return;
      }
      activeJumpPointerId = null;
      if (btnJump) {
        btnJump.classList.remove('pressed');
      }
      if (game.state === 'playing') {
        game.releaseJump();
      }
    }

    canvas.addEventListener('pointerdown', handleJumpPress);
    if (btnJump) {
      btnJump.addEventListener('pointerdown', handleJumpPress);
      btnJump.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    if (btnDrop) {
      btnDrop.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (window.Catto.Audio && typeof window.Catto.Audio.unlock === 'function') {
          window.Catto.Audio.unlock();
        }
        btnDrop.classList.add('pressed');
        if (game.state === 'playing') {
          game.dropDown();
        }
      });
      btnDrop.addEventListener('pointerup', function () { btnDrop.classList.remove('pressed'); });
      btnDrop.addEventListener('pointercancel', function () { btnDrop.classList.remove('pressed'); });
      btnDrop.addEventListener('pointerleave', function () { btnDrop.classList.remove('pressed'); });
      btnDrop.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('pointerup', handleJumpRelease);
    window.addEventListener('pointercancel', handleJumpRelease);

    // Auto-pause if browser tab loses visibility while playing
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && game.state === 'playing') {
        game.pause();
      }
    });

    // Start render loop
    game.startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
