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

  function hasId(arr, id) {
    if (!arr) return false;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] === id) return true;
    }
    return false;
  }

  function init() {
    var canvas = document.getElementById('gameCanvas');
    if (!canvas || !window.Catto.GameEngine) return;

    // HUD elements
    var hudLevel = document.getElementById('hudLevel');
    var hudMice = document.getElementById('hudMice');
    var hudMiceBar = document.getElementById('hudMiceBar');
    var hudFeverPill = document.getElementById('hudFeverPill');
    var hudFeverLabel = document.getElementById('hudFeverLabel');
    var hudFeverBar = document.getElementById('hudFeverBar');
    var hudLives = document.getElementById('hudLives');
    var hudStatus = document.getElementById('hudStatus');
    var hudCoins = document.getElementById('hudCoins');
    var hudScore = document.getElementById('hudScore');
    var hudBest = document.getElementById('hudBest');
    var btnPause = document.getElementById('btnPause');
    var pauseIcon = document.getElementById('pauseIcon');
    var btnMute = document.getElementById('btnMute');
    var muteIcon = document.getElementById('muteIcon');

    // Toast
    var toastBanner = document.getElementById('toastBanner');
    var toastIcon = document.getElementById('toastIcon');
    var toastText = document.getElementById('toastText');
    var toastReward = document.getElementById('toastReward');

    // Overlays
    var overlayStart = document.getElementById('overlayStart');
    var overlayPause = document.getElementById('overlayPause');
    var overlayGameOver = document.getElementById('overlayGameOver');
    var overlayShop = document.getElementById('overlayShop');
    var overlayMap = document.getElementById('overlayMap');
    var worldMapContainer = document.getElementById('worldMapContainer');
    var btnOpenMapStart = document.getElementById('btnOpenMapStart');
    var btnOpenMapOver = document.getElementById('btnOpenMapOver');
    var btnCloseMap = document.getElementById('btnCloseMap');

    var overlayTomcatChoice = document.getElementById('overlayTomcatChoice');
    var btnTomcatYes = document.getElementById('btnTomcatYes');
    var btnTomcatNo = document.getElementById('btnTomcatNo');
    var chkTomcatRemember = document.getElementById('chkTomcatRemember');

    var overlaySettings = document.getElementById('overlaySettings');
    var btnOpenSettings = document.getElementById('btnOpenSettings');
    var btnCloseSettings = document.getElementById('btnCloseSettings');
    var btnSettingsAudio = document.getElementById('btnSettingsAudio');
    var tomcatPrefBtns = overlaySettings ? overlaySettings.querySelectorAll('.seg-btn') : [];
    var setBestScore = document.getElementById('setBestScore');
    var setPawCoins = document.getElementById('setPawCoins');
    var setCountries = document.getElementById('setCountries');

    var overlayControls = document.getElementById('overlayControls');
    var btnOpenControls = document.getElementById('btnOpenControls');
    var btnCloseControls = document.getElementById('btnCloseControls');

    var btnStartDevTour = document.getElementById('btnStartDevTour');
    var devTourBar = document.getElementById('devTourBar');
    var devTourLabel = document.getElementById('devTourLabel');
    var btnDevPrev = document.getElementById('btnDevPrev');
    var btnDevPause = document.getElementById('btnDevPause');
    var btnDevNext = document.getElementById('btnDevNext');
    var btnDevExit = document.getElementById('btnDevExit');

    var startCoins = document.getElementById('startCoins');
    var startNudge = document.getElementById('startNudge');
    var startBestWrap = document.getElementById('startBestWrap');
    var startBest = document.getElementById('startBest');

    var goEarnedCoins = document.getElementById('goEarnedCoins');
    var goTotalCoins = document.getElementById('goTotalCoins');
    var goCompletedList = document.getElementById('goCompletedList');
    var goNudge = document.getElementById('goNudge');
    var goWorldMapWrap = document.getElementById('goWorldMapWrap');
    var goLevel = document.getElementById('goLevel');
    var goMice = document.getElementById('goMice');
    var goScore = document.getElementById('goScore');
    var goBest = document.getElementById('goBest');
    var goNewRecord = document.getElementById('goNewRecord');

    var shopCoins = document.getElementById('shopCoins');
    var shopContent = document.getElementById('shopContent');
    var btnCloseShop = document.getElementById('btnCloseShop');
    var btnOpenShopStart = document.getElementById('btnOpenShopStart');
    var btnOpenShopOver = document.getElementById('btnOpenShopOver');
    var shopTabs = overlayShop ? overlayShop.querySelectorAll('.shop-tab') : [];

    var btnStart = document.getElementById('btnStart');
    var btnResume = document.getElementById('btnResume');
    var btnPauseRestart = document.getElementById('btnPauseRestart');
    var btnRestart = document.getElementById('btnRestart');
    var btnJump = document.getElementById('btnJump');
    var btnDrop = document.getElementById('btnDrop');

    var lastRenderedLives = -1;
    var lastRenderedScore = -1;
    var lastRenderedBest = -1;
    var lastRenderedCoins = -1;
    var lastRenderedMiceKey = '';
    var lastRenderedLevelKey = '';
    var lastRenderedStatusKey = '';
    var lastRenderedFeverKey = '';

    var shopOpen = false;
    var mapOpen = false;
    var settingsOpen = false;
    var controlsOpen = false;
    var activeShopTab = 'skins';

    // Toast Queue
    var toastQueue = [];
    var toastActive = false;
    var toastTimerId = null;

    function showNextToast() {
      if (!toastBanner || toastQueue.length === 0) {
        toastActive = false;
        if (toastBanner) toastBanner.classList.add('hidden');
        return;
      }
      toastActive = true;
      var item = toastQueue.shift();
      if (toastIcon) {
        toastIcon.textContent = item.kind === 'achievement' ? '🏆' : '★';
      }
      if (toastText) {
        var prefix = item.kind === 'achievement' ? 'Odznak: ' : 'Mise: ';
        toastText.textContent = prefix + item.title;
      }
      if (toastReward) {
        toastReward.textContent = '+' + item.reward + ' 🐾';
      }
      toastBanner.classList.remove('hidden');
      toastBanner.classList.remove('toast-pop');
      // Force reflow so animation restarts cleanly
      void toastBanner.offsetWidth;
      toastBanner.classList.add('toast-pop');

      if (toastTimerId) clearTimeout(toastTimerId);
      toastTimerId = setTimeout(function () {
        toastBanner.classList.add('hidden');
        setTimeout(showNextToast, 180);
      }, 2700);
    }

    function enqueueToast(item) {
      if (!item || !item.title) return;
      toastQueue.push(item);
      if (!toastActive) {
        showNextToast();
      }
    }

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
      if (btnSettingsAudio) {
        btnSettingsAudio.textContent = muted ? '✕ Vypnuto' : '♪ Zapnuto';
        btnSettingsAudio.classList.toggle('muted', muted);
      }
    }

    function refreshCoinBadges() {
      var meta = window.Catto.Meta;
      if (!meta || typeof meta.getState !== 'function') return;
      var ms = meta.getState();
      if (hudCoins) hudCoins.textContent = String(ms.pawCoins);
      if (startCoins) startCoins.textContent = String(ms.pawCoins);
      if (shopCoins) shopCoins.textContent = String(ms.pawCoins);
      if (goTotalCoins) goTotalCoins.textContent = String(ms.pawCoins);
      if (startNudge) {
        if (ms.nextGoalNudge) {
          startNudge.textContent = ms.nextGoalNudge;
          startNudge.classList.remove('hidden');
        } else {
          startNudge.classList.add('hidden');
        }
      }
      if (goNudge && ms.nextGoalNudge) {
        goNudge.textContent = ms.nextGoalNudge;
        goNudge.classList.remove('hidden');
      }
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

      if (hudFeverPill && hudFeverBar) {
        var fPct = Math.max(0, Math.min(100, Math.round(st.feverCharge || 0)));
        var fKey = fPct + '|' + (st.feverActive ? '1' : '0');
        if (fKey !== lastRenderedFeverKey) {
          lastRenderedFeverKey = fKey;
          hudFeverBar.style.width = fPct + '%';
          hudFeverPill.classList.toggle('active', !!st.feverActive);
          if (hudFeverLabel) {
            hudFeverLabel.textContent = st.feverActive ? 'RUSH ×2!' : 'RUSH';
          }
        }
      }

      if (hudCoins && st.pawCoins !== lastRenderedCoins) {
        lastRenderedCoins = st.pawCoins;
        hudCoins.textContent = String(st.pawCoins);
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

      if (devTourBar) {
        devTourBar.classList.toggle('hidden', !st.devTourActive);
        if (st.devTourActive && devTourLabel) {
          var totalLvls = (window.Catto.Biomes && Array.isArray(window.Catto.Biomes.LEVELS)) ? window.Catto.Biomes.LEVELS.length : 51;
          devTourLabel.textContent = 'Země ' + st.level + ' / ' + totalLvls + ' • ' + st.biomeName;
        }
        if (btnDevPause) {
          btnDevPause.textContent = st.devTourPaused ? '▶' : '⏸';
        }
      }

      if (hudStatus) {
        var badges = [];
        if (st.surfActive) badges.push('🏄 Surf ' + Math.ceil(st.surfTimer) + 's');
        if (st.balloonActive) badges.push('🎈 Balón ' + Math.ceil(st.balloonTimer) + 's');
        if (st.skiActive) badges.push('🎿 Lyže ' + Math.ceil(st.skiTimer) + 's');
        if (st.feverActive) badges.push('MŇAU RUSH!');
        if (st.comboMult > 1) badges.push('×' + st.comboMult);
        if (st.magnetTimer > 0) badges.push('Magnet ' + Math.ceil(st.magnetTimer) + 's');
        if (st.tomcatActive) badges.push('S kocourem');
        var statusText = badges.join(' • ');
        if (statusText !== lastRenderedStatusKey) {
          lastRenderedStatusKey = statusText;
          hudStatus.textContent = statusText;
          hudStatus.classList.toggle('hidden', !statusText);
          hudStatus.classList.toggle('partner', !!st.tomcatActive && st.magnetTimer <= 0 && !st.feverActive);
        }
      }
    }

    function onStateChange(st) {
      if (st.state === 'playing' && shopOpen) {
        closeShop();
      }
      if (st.state === 'playing' && mapOpen) {
        closeMap();
      }
      if (st.state === 'playing' && settingsOpen) {
        closeSettings();
      }
      if (st.state === 'playing' && controlsOpen) {
        closeControls();
      }

      var anyModalOpen = shopOpen || mapOpen || settingsOpen || controlsOpen;
      overlayStart.classList.toggle('hidden', st.state !== 'start' || anyModalOpen);
      overlayPause.classList.toggle('hidden', st.state !== 'paused');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover' || anyModalOpen);
      if (overlayTomcatChoice && st.state !== 'playing') {
        overlayTomcatChoice.classList.add('hidden');
      }

      pauseIcon.textContent = st.state === 'paused' ? '▶' : '❚❚';
      btnPause.disabled = (st.state === 'start' || st.state === 'gameover');

      if (st.state === 'start') {
        refreshCoinBadges();
        if (startBest && startBestWrap) {
          if (st.bestScore > 0) {
            startBest.textContent = String(st.bestScore);
            startBestWrap.classList.remove('hidden');
          } else {
            startBestWrap.classList.add('hidden');
          }
        }
      }

      if (st.state === 'gameover') {
        goLevel.textContent = st.level + ' • ' + st.biomeName;
        goMice.textContent = String(st.totalMiceCollected);
        goScore.textContent = String(st.score);
        goBest.textContent = String(st.bestScore);
        goNewRecord.classList.toggle('hidden', !st.isNewRecord);

        var reward = st.lastRunReward;
        if (reward) {
          if (goEarnedCoins) {
            goEarnedCoins.textContent = '+' + reward.earnedCoins + ' 🐾 Tlapky získány';
          }
          if (goTotalCoins) {
            goTotalCoins.textContent = String(reward.totalCoins);
          }
          if (goNudge) {
            if (reward.nextGoalNudge) {
              goNudge.textContent = reward.nextGoalNudge;
              goNudge.classList.remove('hidden');
            } else {
              goNudge.classList.add('hidden');
            }
          }
          if (goCompletedList) {
            var items = reward.completedItems || [];
            if (items.length > 0) {
              var html = '<div class="go-completed-title">Splněno v tomto běhu:</div>';
              for (var i = 0; i < items.length; i++) {
                var icon = items[i].kind === 'achievement' ? '🏆' : '★';
                html += '<div class="go-completed-item">' + icon + ' ' + items[i].title + ' <strong>+' + items[i].reward + ' 🐾</strong></div>';
              }
              goCompletedList.innerHTML = html;
              goCompletedList.classList.remove('hidden');
            } else {
              goCompletedList.classList.add('hidden');
            }
          }
        }
        refreshCoinBadges();

        if (goWorldMapWrap && window.Catto.WorldMap && typeof window.Catto.WorldMap.renderMini === 'function') {
          var metaSnap = (window.Catto.Meta && typeof window.Catto.Meta.getState === 'function')
            ? window.Catto.Meta.getState()
            : null;
          var reachedLvl = metaSnap && metaSnap.stats ? Math.max(st.level, metaSnap.stats.bestLevel || 0) : st.level;
          window.Catto.WorldMap.renderMini(goWorldMapWrap, reachedLvl);
        }
      }
    }

    // --- Shop & Missions Modal ---

    function renderShop() {
      var meta = window.Catto.Meta;
      if (!meta || !shopContent) return;
      var ms = meta.getState();

      if (shopCoins) shopCoins.textContent = String(ms.pawCoins);
      refreshCoinBadges();

      for (var t = 0; t < shopTabs.length; t++) {
        var isAct = shopTabs[t].getAttribute('data-tab') === activeShopTab;
        shopTabs[t].classList.toggle('active', isAct);
        shopTabs[t].setAttribute('aria-selected', isAct ? 'true' : 'false');
      }

      shopContent.innerHTML = '';

      if (activeShopTab === 'skins') {
        var grid = document.createElement('div');
        grid.className = 'shop-grid';
        for (var i = 0; i < ms.SKINS.length; i++) {
          (function (skin) {
            var owned = hasId(ms.ownedSkins, skin.id);
            var equipped = ms.skin === skin.id;
            var canAfford = ms.pawCoins >= skin.cost;

            var card = document.createElement('div');
            card.className = 'shop-item' + (equipped ? ' equipped' : '');

            var top = document.createElement('div');
            top.className = 'shop-item-top';
            if (window.Catto.Sprites && typeof window.Catto.Sprites.renderPreviewDataUrl === 'function') {
              var previewUrl = window.Catto.Sprites.renderPreviewDataUrl('skin', skin.id);
              if (previewUrl) {
                var img = document.createElement('img');
                img.className = 'shop-preview-img';
                img.src = previewUrl;
                img.alt = skin.label;
                top.appendChild(img);
              }
            }
            var info = document.createElement('div');
            info.className = 'shop-item-info';
            info.innerHTML = '<div class="shop-item-name">' + skin.label + '</div><div class="shop-item-desc">' + skin.desc + '</div>';
            top.appendChild(info);
            card.appendChild(top);

            var btn = document.createElement('button');
            btn.type = 'button';
            if (equipped) {
              btn.className = 'shop-action-btn is-active';
              btn.textContent = '✓ Aktivní';
              btn.disabled = true;
            } else if (owned) {
              btn.className = 'shop-action-btn is-equip';
              btn.textContent = 'Použít';
            } else {
              btn.className = 'shop-action-btn is-buy';
              btn.textContent = 'Odemknout (' + skin.cost + ' 🐾)';
              btn.disabled = !canAfford;
            }

            btn.addEventListener('click', function () {
              var audio = window.Catto.Audio;
              if (audio) audio.unlock();
              var res = meta.buyOrEquipSkin(skin.id);
              if (res && res.ok) {
                if (audio) {
                  if (res.action === 'bought' && typeof audio.playPurchase === 'function') {
                    audio.playPurchase();
                  } else {
                    audio.playClick();
                  }
                }
                if (res.newlyCompleted && res.newlyCompleted.length > 0) {
                  for (var k = 0; k < res.newlyCompleted.length; k++) {
                    enqueueToast(res.newlyCompleted[k]);
                  }
                  if (audio && typeof audio.playMissionComplete === 'function') {
                    audio.playMissionComplete();
                  }
                }
                if (typeof game.syncFromMeta === 'function') game.syncFromMeta();
                renderShop();
              }
            });

            card.appendChild(btn);
            grid.appendChild(card);
          })(ms.SKINS[i]);
        }
        shopContent.appendChild(grid);
        return;
      }

      if (activeShopTab === 'accessories') {
        var accGrid = document.createElement('div');
        accGrid.className = 'shop-grid';
        for (var j = 0; j < ms.ACCESSORIES.length; j++) {
          (function (acc) {
            var owned = hasId(ms.ownedAccessories, acc.id);
            var equipped = ms.accessory === acc.id;
            var canAfford = ms.pawCoins >= acc.cost;

            var card = document.createElement('div');
            card.className = 'shop-item' + (equipped ? ' equipped' : '');

            var top = document.createElement('div');
            top.className = 'shop-item-top';
            if (window.Catto.Sprites && typeof window.Catto.Sprites.renderPreviewDataUrl === 'function') {
              var previewUrl = window.Catto.Sprites.renderPreviewDataUrl('accessory', acc.id);
              if (previewUrl) {
                var img = document.createElement('img');
                img.className = 'shop-preview-img';
                img.src = previewUrl;
                img.alt = acc.label;
                top.appendChild(img);
              }
            }
            var info = document.createElement('div');
            info.className = 'shop-item-info';
            info.innerHTML = '<div class="shop-item-name">' + acc.label + '</div><div class="shop-item-desc">' + acc.desc + '</div>';
            top.appendChild(info);
            card.appendChild(top);

            var btn = document.createElement('button');
            btn.type = 'button';
            if (equipped) {
              btn.className = 'shop-action-btn is-active';
              btn.textContent = '✓ Aktivní';
              btn.disabled = true;
            } else if (owned) {
              btn.className = 'shop-action-btn is-equip';
              btn.textContent = 'Použít';
            } else {
              btn.className = 'shop-action-btn is-buy';
              btn.textContent = 'Odemknout (' + acc.cost + ' 🐾)';
              btn.disabled = !canAfford;
            }

            btn.addEventListener('click', function () {
              var audio = window.Catto.Audio;
              if (audio) audio.unlock();
              var res = meta.buyOrEquipAccessory(acc.id);
              if (res && res.ok) {
                if (audio) {
                  if (res.action === 'bought' && typeof audio.playPurchase === 'function') {
                    audio.playPurchase();
                  } else {
                    audio.playClick();
                  }
                }
                if (res.newlyCompleted && res.newlyCompleted.length > 0) {
                  for (var k = 0; k < res.newlyCompleted.length; k++) {
                    enqueueToast(res.newlyCompleted[k]);
                  }
                  if (audio && typeof audio.playMissionComplete === 'function') {
                    audio.playMissionComplete();
                  }
                }
                if (typeof game.syncFromMeta === 'function') game.syncFromMeta();
                renderShop();
              }
            });

            card.appendChild(btn);
            accGrid.appendChild(card);
          })(ms.ACCESSORIES[j]);
        }
        shopContent.appendChild(accGrid);
        return;
      }

      if (activeShopTab === 'upgrades') {
        var upgList = document.createElement('div');
        upgList.className = 'shop-list';
        for (var u = 0; u < ms.UPGRADES.length; u++) {
          (function (upg) {
            var lvl = ms.upgrades[upg.id] || 0;
            var isMax = lvl >= upg.maxLevel;
            var nextCost = isMax ? 0 : upg.costs[lvl];
            var canAfford = !isMax && ms.pawCoins >= nextCost;
            var pct = Math.round((lvl / upg.maxLevel) * 100);

            var card = document.createElement('div');
            card.className = 'shop-row-card';

            if (window.Catto.Sprites && typeof window.Catto.Sprites.renderPreviewDataUrl === 'function') {
              var previewUrl = window.Catto.Sprites.renderPreviewDataUrl('upgrade', upg.id);
              if (previewUrl) {
                var img = document.createElement('img');
                img.className = 'shop-preview-img';
                img.src = previewUrl;
                img.alt = upg.label;
                card.appendChild(img);
              }
            }

            var left = document.createElement('div');
            left.className = 'shop-row-main';
            left.innerHTML =
              '<div class="shop-item-name">' + upg.label + ' <span class="shop-lvl-tag">Úr. ' + lvl + '/' + upg.maxLevel + '</span></div>' +
              '<div class="shop-item-desc">' + upg.desc + '</div>' +
              '<div class="shop-progress-track"><div class="shop-progress-fill" style="width:' + pct + '%"></div></div>';
            card.appendChild(left);

            var btn = document.createElement('button');
            btn.type = 'button';
            if (isMax) {
              btn.className = 'shop-action-btn is-active';
              btn.textContent = '★ MAX';
              btn.disabled = true;
            } else {
              btn.className = 'shop-action-btn is-buy';
              btn.textContent = 'Vylepšit (' + nextCost + ' 🐾)';
              btn.disabled = !canAfford;
            }

            btn.addEventListener('click', function () {
              var audio = window.Catto.Audio;
              if (audio) audio.unlock();
              var res = meta.buyUpgrade(upg.id);
              if (res && res.ok) {
                if (audio && typeof audio.playPurchase === 'function') {
                  audio.playPurchase();
                }
                if (typeof game.syncFromMeta === 'function') game.syncFromMeta();
                renderShop();
              }
            });

            card.appendChild(btn);
            upgList.appendChild(card);
          })(ms.UPGRADES[u]);
        }
        shopContent.appendChild(upgList);
        return;
      }

      // Tab 4: Mise & Odznaky
      var mSection = document.createElement('div');
      mSection.className = 'shop-list';

      var mHeader = document.createElement('div');
      mHeader.className = 'shop-section-heading';
      mHeader.textContent = 'Aktivní mise (splň pro okamžitou odměnu!)';
      mSection.appendChild(mHeader);

      for (var m = 0; m < ms.activeMissions.length; m++) {
        var mis = ms.activeMissions[m];
        var mPct = mis.target > 0 ? Math.min(100, Math.round((mis.progress / mis.target) * 100)) : 0;
        var mCard = document.createElement('div');
        mCard.className = 'shop-row-card mission-card';
        mCard.innerHTML =
          '<div class="shop-row-main">' +
            '<div class="shop-item-name">★ ' + mis.title + '</div>' +
            '<div class="shop-progress-track"><div class="shop-progress-fill" style="width:' + mPct + '%"></div></div>' +
            '<div class="shop-item-desc">' + mis.progress + ' / ' + mis.target + '</div>' +
          '</div>' +
          '<div class="mission-reward-pill">+' + mis.reward + ' 🐾</div>';
        mSection.appendChild(mCard);
      }

      var aHeader = document.createElement('div');
      aHeader.className = 'shop-section-heading';
      aHeader.textContent = 'Odznaky';
      mSection.appendChild(aHeader);

      for (var a = 0; a < ms.achievements.length; a++) {
        var ach = ms.achievements[a];
        var aPct = ach.target > 0 ? Math.min(100, Math.round((ach.progress / ach.target) * 100)) : 0;
        var aCard = document.createElement('div');
        aCard.className = 'shop-row-card achievement-card' + (ach.unlocked ? ' unlocked' : '');
        aCard.innerHTML =
          '<div class="shop-row-main">' +
            '<div class="shop-item-name">' + (ach.unlocked ? '🏆 ' : '🔒 ') + ach.title + '</div>' +
            '<div class="shop-item-desc">' + ach.desc + ' (' + ach.progress + '/' + ach.target + ')</div>' +
            '<div class="shop-progress-track"><div class="shop-progress-fill' + (ach.unlocked ? ' done' : '') + '" style="width:' + aPct + '%"></div></div>' +
          '</div>' +
          '<div class="mission-reward-pill' + (ach.unlocked ? ' done' : '') + '">' + (ach.unlocked ? '✓' : ('+' + ach.reward + ' 🐾')) + '</div>';
        mSection.appendChild(aCard);
      }

      shopContent.appendChild(mSection);
    }

    function openShop(tab) {
      if (tab) activeShopTab = tab;
      shopOpen = true;
      if (window.Catto.Audio) {
        window.Catto.Audio.unlock();
        window.Catto.Audio.playClick();
      }
      if (overlayShop) overlayShop.classList.remove('hidden');
      overlayStart.classList.add('hidden');
      overlayGameOver.classList.add('hidden');
      renderShop();
    }

    function closeShop() {
      shopOpen = false;
      if (window.Catto.Audio) {
        window.Catto.Audio.playClick();
      }
      if (overlayShop) overlayShop.classList.add('hidden');
      var st = game.getState();
      overlayStart.classList.toggle('hidden', st.state !== 'start');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover');
      refreshCoinBadges();
    }

    for (var ti = 0; ti < shopTabs.length; ti++) {
      (function (tabBtn) {
        tabBtn.addEventListener('click', function () {
          if (window.Catto.Audio) {
            window.Catto.Audio.unlock();
            window.Catto.Audio.playClick();
          }
          activeShopTab = tabBtn.getAttribute('data-tab') || 'skins';
          renderShop();
        });
      })(shopTabs[ti]);
    }

    function openMap() {
      mapOpen = true;
      shopOpen = false;
      if (window.Catto.Audio) {
        window.Catto.Audio.unlock();
        window.Catto.Audio.playClick();
      }
      if (overlayShop) overlayShop.classList.add('hidden');
      if (overlayMap) overlayMap.classList.remove('hidden');
      overlayStart.classList.add('hidden');
      overlayGameOver.classList.add('hidden');

      var bestLevel = 1;
      if (window.Catto.Meta && typeof window.Catto.Meta.getState === 'function') {
        var ms = window.Catto.Meta.getState();
        bestLevel = (ms && ms.stats && typeof ms.stats.bestLevel === 'number') ? ms.stats.bestLevel : 1;
      }
      if (window.Catto.WorldMap && typeof window.Catto.WorldMap.render === 'function' && worldMapContainer) {
        window.Catto.WorldMap.render(worldMapContainer, bestLevel);
      }
    }

    function closeMap() {
      mapOpen = false;
      if (window.Catto.Audio) {
        window.Catto.Audio.playClick();
      }
      if (overlayMap) overlayMap.classList.add('hidden');
      var st = game.getState();
      overlayStart.classList.toggle('hidden', st.state !== 'start');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover');
    }

    function refreshSettingsModal() {
      updateMuteButton();
      var meta = window.Catto.Meta;
      var pref = (meta && typeof meta.getTomcatPreference === 'function') ? meta.getTomcatPreference() : 'ask';
      for (var i = 0; i < tomcatPrefBtns.length; i++) {
        var isAct = tomcatPrefBtns[i].getAttribute('data-pref') === pref;
        tomcatPrefBtns[i].classList.toggle('active', isAct);
        tomcatPrefBtns[i].setAttribute('aria-pressed', isAct ? 'true' : 'false');
      }
      var gst = game ? game.getState() : { bestScore: 0, pawCoins: 0 };
      var ms = (meta && typeof meta.getState === 'function') ? meta.getState() : null;
      var bestLvl = (ms && ms.stats && typeof ms.stats.bestLevel === 'number') ? Math.min(50, ms.stats.bestLevel) : 0;
      if (setBestScore) setBestScore.textContent = String(gst.bestScore || 0);
      if (setPawCoins) setPawCoins.textContent = String((ms ? ms.pawCoins : gst.pawCoins) || 0) + ' 🐾';
      if (setCountries) setCountries.textContent = bestLvl + ' / 50';
    }

    function openSettings() {
      settingsOpen = true;
      shopOpen = false;
      mapOpen = false;
      controlsOpen = false;
      if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
      if (overlayShop) overlayShop.classList.add('hidden');
      if (overlayMap) overlayMap.classList.add('hidden');
      if (overlayControls) overlayControls.classList.add('hidden');
      if (overlaySettings) overlaySettings.classList.remove('hidden');
      overlayStart.classList.add('hidden');
      overlayGameOver.classList.add('hidden');
      refreshSettingsModal();
    }

    function closeSettings() {
      settingsOpen = false;
      if (window.Catto.Audio) window.Catto.Audio.playClick();
      if (overlaySettings) overlaySettings.classList.add('hidden');
      var st = game.getState();
      overlayStart.classList.toggle('hidden', st.state !== 'start');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover');
    }

    function openControls() {
      controlsOpen = true;
      shopOpen = false;
      mapOpen = false;
      settingsOpen = false;
      if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
      if (overlayShop) overlayShop.classList.add('hidden');
      if (overlayMap) overlayMap.classList.add('hidden');
      if (overlaySettings) overlaySettings.classList.add('hidden');
      if (overlayControls) overlayControls.classList.remove('hidden');
      overlayStart.classList.add('hidden');
      overlayGameOver.classList.add('hidden');
    }

    function closeControls() {
      controlsOpen = false;
      if (window.Catto.Audio) window.Catto.Audio.playClick();
      if (overlayControls) overlayControls.classList.add('hidden');
      var st = game.getState();
      overlayStart.classList.toggle('hidden', st.state !== 'start');
      overlayGameOver.classList.toggle('hidden', st.state !== 'gameover');
    }

    if (btnOpenSettings) btnOpenSettings.addEventListener('click', openSettings);
    if (btnCloseSettings) btnCloseSettings.addEventListener('click', closeSettings);
    if (btnOpenControls) btnOpenControls.addEventListener('click', openControls);
    if (btnCloseControls) btnCloseControls.addEventListener('click', closeControls);

    if (btnSettingsAudio) {
      btnSettingsAudio.addEventListener('click', function () {
        var audio = window.Catto.Audio;
        if (audio && typeof audio.toggleMute === 'function') {
          audio.unlock();
          audio.toggleMute();
          audio.playClick();
          updateMuteButton();
        }
      });
    }

    for (var tpIdx = 0; tpIdx < tomcatPrefBtns.length; tpIdx++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var pref = btn.getAttribute('data-pref') || 'ask';
          if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
          if (window.Catto.Meta && typeof window.Catto.Meta.setTomcatPreference === 'function') {
            window.Catto.Meta.setTomcatPreference(pref);
          }
          refreshSettingsModal();
        });
      })(tomcatPrefBtns[tpIdx]);
    }

    if (btnStartDevTour) {
      btnStartDevTour.addEventListener('click', function () {
        settingsOpen = false;
        if (overlaySettings) overlaySettings.classList.add('hidden');
        if (typeof game.startDevTour === 'function') {
          game.startDevTour();
        }
      });
    }
    if (btnDevPrev) {
      btnDevPrev.addEventListener('click', function () {
        if (window.Catto.Audio) window.Catto.Audio.playClick();
        if (typeof game.devTourStep === 'function') game.devTourStep(-1);
      });
    }
    if (btnDevNext) {
      btnDevNext.addEventListener('click', function () {
        if (window.Catto.Audio) window.Catto.Audio.playClick();
        if (typeof game.devTourStep === 'function') game.devTourStep(1);
      });
    }
    if (btnDevPause) {
      btnDevPause.addEventListener('click', function () {
        if (window.Catto.Audio) window.Catto.Audio.playClick();
        if (typeof game.toggleDevTourPause === 'function') game.toggleDevTourPause();
      });
    }
    if (btnDevExit) {
      btnDevExit.addEventListener('click', function () {
        if (window.Catto.Audio) window.Catto.Audio.playClick();
        if (typeof game.stopDevTour === 'function') game.stopDevTour();
      });
    }

    if (btnOpenMapStart) {
      btnOpenMapStart.addEventListener('click', openMap);
    }
    if (btnOpenMapOver) {
      btnOpenMapOver.addEventListener('click', openMap);
    }
    if (goWorldMapWrap) {
      goWorldMapWrap.addEventListener('click', openMap);
      goWorldMapWrap.addEventListener('keydown', function (e) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          openMap();
        }
      });
    }
    if (btnCloseMap) {
      btnCloseMap.addEventListener('click', closeMap);
    }

    if (btnOpenShopStart) {
      btnOpenShopStart.addEventListener('click', function () { openShop('skins'); });
    }
    if (btnOpenShopOver) {
      btnOpenShopOver.addEventListener('click', function () { openShop('skins'); });
    }
    if (btnCloseShop) {
      btnCloseShop.addEventListener('click', closeShop);
    }

    function showTomcatChoiceModal() {
      if (!overlayTomcatChoice) return;
      if (chkTomcatRemember) chkTomcatRemember.checked = false;
      overlayTomcatChoice.classList.remove('hidden');
    }

    if (btnTomcatYes) {
      btnTomcatYes.addEventListener('click', function () {
        if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
        if (overlayTomcatChoice) overlayTomcatChoice.classList.add('hidden');
        var remember = chkTomcatRemember ? !!chkTomcatRemember.checked : false;
        if (typeof game.resolveTomcatChoice === 'function') {
          game.resolveTomcatChoice(true, remember);
        }
      });
    }

    if (btnTomcatNo) {
      btnTomcatNo.addEventListener('click', function () {
        if (window.Catto.Audio) { window.Catto.Audio.unlock(); window.Catto.Audio.playClick(); }
        if (overlayTomcatChoice) overlayTomcatChoice.classList.add('hidden');
        var remember = chkTomcatRemember ? !!chkTomcatRemember.checked : false;
        if (typeof game.resolveTomcatChoice === 'function') {
          game.resolveTomcatChoice(false, remember);
        }
      });
    }

    var game = new window.Catto.GameEngine(canvas, {
      onHUDUpdate: onHUDUpdate,
      onStateChange: onStateChange,
      onToast: enqueueToast,
      onTomcatChoice: showTomcatChoiceModal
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

      if (settingsOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          closeSettings();
        }
        return;
      }

      if (controlsOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          closeControls();
        }
        return;
      }

      if (mapOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          closeMap();
        }
        return;
      }

      if (shopOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          closeShop();
        }
        return;
      }

      if (game.devTourActive) {
        if (code === 'ArrowRight') {
          e.preventDefault();
          game.devTourStep(1);
          return;
        }
        if (code === 'ArrowLeft') {
          e.preventDefault();
          game.devTourStep(-1);
          return;
        }
        if (code === 'Escape') {
          e.preventDefault();
          game.stopDevTour();
          return;
        }
      }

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
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        if (typeof game.setSkiSteer === 'function') {
          game.setSkiSteer('down', false);
        }
      }
    });

    // Pointer / Touch controls on canvas (Flappy-Bird full-screen tap + swipe-down + mini-mode upper/lower steer!)
    var activeJumpPointerId = null;
    var touchStartY = 0;
    var touchSwipedDown = false;
    var touchMiniSteerDir = null;

    function isMiniModeActive() {
      var st = game.getState();
      return !!(st.skiActive || st.surfActive || st.balloonActive);
    }

    function applyTouchMiniSteer(clientY) {
      var rect = canvas.getBoundingClientRect();
      var relY = (clientY - rect.top) / Math.max(1, rect.height);
      var dir = relY < 0.5 ? 'up' : 'down';
      if (dir !== touchMiniSteerDir) {
        if (touchMiniSteerDir && typeof game.setSkiSteer === 'function') {
          game.setSkiSteer(touchMiniSteerDir, false);
        }
        touchMiniSteerDir = dir;
        if (typeof game.setSkiSteer === 'function') {
          game.setSkiSteer(dir, true);
        }
      }
    }

    function handleJumpPress(e) {
      e.preventDefault();
      if (window.Catto.Audio && typeof window.Catto.Audio.unlock === 'function') {
        window.Catto.Audio.unlock();
      }
      if (game.state !== 'playing') return;
      activeJumpPointerId = e.pointerId;
      touchStartY = e.clientY;
      touchSwipedDown = false;

      if (isMiniModeActive()) {
        applyTouchMiniSteer(e.clientY);
        return;
      }
      game.jump();
    }

    function handleCanvasPointerMove(e) {
      if (activeJumpPointerId === null || e.pointerId !== activeJumpPointerId) return;
      if (game.state !== 'playing') return;
      if (isMiniModeActive()) {
        applyTouchMiniSteer(e.clientY);
        return;
      }
      // Quick swipe down (>34px) drops cat off a platform cleanly without any button!
      if (!touchSwipedDown && (e.clientY - touchStartY) > 34) {
        touchSwipedDown = true;
        game.dropDown();
      }
    }

    function handleJumpRelease(e) {
      if (activeJumpPointerId !== null && e.pointerId !== undefined && e.pointerId !== activeJumpPointerId) {
        return;
      }
      activeJumpPointerId = null;
      touchSwipedDown = false;
      if (touchMiniSteerDir && typeof game.setSkiSteer === 'function') {
        game.setSkiSteer(touchMiniSteerDir, false);
        touchMiniSteerDir = null;
      }
      if (game.state === 'playing') {
        game.releaseJump();
      }
    }

    canvas.addEventListener('pointerdown', handleJumpPress);
    canvas.addEventListener('pointermove', handleCanvasPointerMove);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('pointerup', handleJumpRelease);
    window.addEventListener('pointercancel', handleJumpRelease);

    // Dynamic Flappy-Bird full-screen viewport sizing on mobile (Desktop 960x540 untouched!)
    function syncResponsiveCanvas() {
      if (typeof game.resizeViewport !== 'function') return;
      var vw = window.innerWidth || 960;
      var vh = window.innerHeight || 540;
      if (vw <= 780 && vh > vw) {
        // Portrait phone: narrower logical width (380) so cat is BIG & fills full height edge-to-edge!
        var pW = 380;
        var pH = Math.max(540, Math.min(840, Math.round(pW * (vh / vw))));
        game.resizeViewport(pW, pH);
      } else if (vh <= 520) {
        // Landscape phone: full-bleed edge-to-edge with crisp large cat
        var lH = 420;
        var lW = Math.max(640, Math.min(960, Math.round(lH * (vw / vh))));
        game.resizeViewport(lW, lH);
      } else {
        // Desktop PC: exact original 960x540 unchanged!
        game.resizeViewport(960, 540);
      }
    }

    syncResponsiveCanvas();
    window.addEventListener('resize', syncResponsiveCanvas);
    window.addEventListener('orientationchange', function () {
      setTimeout(syncResponsiveCanvas, 120);
    });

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
