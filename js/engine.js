(function () {
  'use strict';

  window.Catto = window.Catto || {};

  var BEST_SCORE_KEY = 'catto_best_score_v1';
  var LIFETIME_MICE_KEY = 'catto_lifetime_mice_v1';
  var SKIN_KEY = 'catto_skin_v1';
  var ACC_KEY = 'catto_acc_v1';

  var WARDROBE_SKINS = [
    { id: 'ginger', label: 'Zrzka', cost: 0 },
    { id: 'black', label: 'Černá', cost: 0 },
    { id: 'white', label: 'Bílá', cost: 15 },
    { id: 'calico', label: 'Tříbarevná', cost: 30 }
  ];

  var WARDROBE_ACCESSORIES = [
    { id: 'none', label: 'Bez', cost: 0 },
    { id: 'bow', label: 'Mašlička', cost: 0 },
    { id: 'crown', label: 'Korunka', cost: 20 },
    { id: 'hat', label: 'Klobouček', cost: 40 }
  ];

  // Dimensions for each obstacle type (tuned for fair, crisp readability on 960x540)
  var OBSTACLE_DIMS = {
    // Ground obstacles
    box: { w: 46, h: 46, aerial: false },
    bush: { w: 54, h: 40, aerial: false },
    fence: { w: 58, h: 48, aerial: false },
    mushroom: { w: 44, h: 44, aerial: false },
    stump: { w: 52, h: 40, aerial: false },
    trashcan: { w: 44, h: 52, aerial: false },
    hydrant: { w: 38, h: 48, aerial: false },
    cactus: { w: 44, h: 56, aerial: false },
    rock: { w: 52, h: 40, aerial: false },
    snowdrift: { w: 60, h: 36, aerial: false },
    icicle: { w: 40, h: 52, aerial: false },
    crystal: { w: 46, h: 54, aerial: false },
    // Aerial obstacles
    bird: { w: 48, h: 34, aerial: true },
    bat: { w: 48, h: 34, aerial: true },
    plane: { w: 58, h: 34, aerial: true },
    ufo: { w: 60, h: 36, aerial: true }
  };

  var CONFETTI_COLORS = [
    '#ff9f43', '#ffd95a', '#ff6b7a', '#5ce1a6', '#70a1ff', '#d980fa', '#ffffff'
  ];

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickRandom(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function loadBestScore() {
    try {
      var val = parseInt(window.localStorage.getItem(BEST_SCORE_KEY), 10);
      return isNaN(val) || val < 0 ? 0 : val;
    } catch (e) {
      return 0;
    }
  }

  function saveBestScore(score) {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(score)));
    } catch (e) {
      // Ignore storage errors in restricted environments
    }
  }

  function loadStorageInt(key, fallback) {
    try {
      var val = parseInt(window.localStorage.getItem(key), 10);
      return isNaN(val) || val < 0 ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function loadStorageStr(key, fallback) {
    try {
      return window.localStorage.getItem(key) || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveStorage(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (e) {
      // Ignore
    }
  }

  function GameEngine(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.callbacks = callbacks || {};

    this.sprites = window.Catto.Sprites;
    this.biomes = window.Catto.Biomes;
    this.audio = window.Catto.Audio;
    this.meta = window.Catto.Meta || null;

    // Physics tuning
    this.GRAVITY = 2180;
    this.FALL_GRAVITY_MULT = 1.15;
    this.SHORT_HOP_CUT = 0.56;
    this.JUMP_VEL = -745;
    this.DOUBLE_JUMP_VEL = -675;
    this.COYOTE_TIME = 0.09; // 90ms
    this.JUMP_BUFFER_TIME = 0.10; // 100ms
    this.MAX_JUMPS = 2;
    this.HITBOX_INSET = 0.18;

    // State
    this.state = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'
    this.level = 1;
    this.config = this.getSafeConfig(1);
    this.score = 0;
    this.bestScore = loadBestScore();
    this.isNewRecord = false;
    this.maxLives = 3;
    this.lives = this.maxLives;
    this.miceCollected = 0;
    this.totalMiceCollected = 0;
    this.lifetimeMice = loadStorageInt(LIFETIME_MICE_KEY, 0);
    this.catSkin = loadStorageStr(SKIN_KEY, 'ginger');
    this.catAccessory = loadStorageStr(ACC_KEY, 'none');

    // Combo, power-ups, Fever (Mňau Rush) & Tomcat partner (joins after completing Level 5!)
    this.combo = 0;
    this.maxComboThisRun = 0;
    this.comboTimer = 0;
    this.magnetTimer = 0;
    this.hasShield = false;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.FEVER_DURATION = 4.2;
    this.prevConfig = null;
    this.biomeSplitX = 0;
    this.runCompletedItems = [];
    this.lastRunReward = null;
    this.speechBubble = { text: '', timer: 0 };
    this.tomcat = { active: false, x: 92, y: 0, vy: 0, onGround: true };
    this.catTrail = [];
    this.butterflyCarryTimer = 0;
    this.butterflyCarryStartY = 0;
    this.butterflyCarryTargetY = 0;
    this.undergroundTimer = 0;
    this.undergroundStyle = 'tunnel';
    this.pendingLevelUp = false;
    this.skiTimer = 0;
    this.skiSpawnTimer = randRange(14.0, 22.0);
    this.skiObstacleTimer = 0.8;
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.skiTargetY = 240;
    this.balloonTimer = 0;
    this.balloonSpawnTimer = randRange(14.0, 22.0);
    this.balloonObstacleTimer = 0.9;
    this.balloonTargetY = 220;
    this.surfTimer = 0;
    this.surfSpawnTimer = randRange(14.0, 22.0);
    this.surfObstacleTimer = 0.9;
    this.surfTargetY = 240;
    this.easterEggCooldown = 0;
    this.nextEasterEggHigh = true;
    this.devTourActive = false;
    this.devTourPaused = false;
    this.devTourTimer = 0;
    this.DEV_TOUR_STEP_SEC = 4.5;
    this.reunion = { active: false, timer: 0, duration: 4.2, approachDuration: 2.35, startHouseX: 0, houseX: 0, tomcatX: 0, bonusAwarded: false, choiceHandled: false, awaitingChoice: false, chosenWithTomcat: true };
    this.lastObstacleWasAerial = false;

    this.syncAppearanceFromMeta();

    // World & timing
    this.scrollX = 0;
    this.time = 0;
    this.currentSpeed = this.config.speed || 235;
    this.lastFrameTime = 0;
    this.rafId = null;

    // Cat entity
    this.cat = {
      x: 158,
      y: 0,
      w: 56,
      h: 48,
      vy: 0,
      onGround: true,
      onPlatform: null,
      dropThroughTimer: 0,
      jumpsUsed: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      invulnTimer: 0,
      hurtAnimTimer: 0,
      jumpHeld: false
    };
    this.cat.y = this.getGroundY() - this.cat.h;
    this.tomcat.y = this.cat.y;

    // Dynamic entities
    this.obstacles = [];
    this.mice = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.skiItems = [];
    this.skiObstacles = [];
    this.balloonItems = [];
    this.balloonObstacles = [];
    this.surfItems = [];
    this.surfObstacles = [];
    this.powerups = [];
    this.butterflies = [];
    this.particles = [];
    this.floatingTexts = [];

    // Spawners
    this.obstacleTimer = 1.6;
    this.mouseTimer = 0.85;
    this.routeTimer = 3.2;
    this.burrowTimer = 15.0;
    this.powerupTimer = 11.5;
    this.butterflyTimer = 13.0;
    this.lastRouteType = -1;

    // Visual effects
    this.shakeTimer = 0;
    this.shakeMagnitude = 0;
    this.levelBannerTimer = 0;
    this.levelBannerDuration = 1.8;
    this.levelBannerTitle = '';
    this.levelBannerSubtitle = '';

    this.notifyHUD();
  }

  GameEngine.prototype.getSafeConfig = function (levelNumber) {
    if (this.biomes && typeof this.biomes.getLevelConfig === 'function') {
      return this.biomes.getLevelConfig(levelNumber);
    }
    return {
      level: levelNumber,
      name: 'Slunečná louka',
      subtitle: 'Krásný den na skákání',
      miceGoal: 5,
      speed: 270,
      spawnIntervalMin: 1.3,
      spawnIntervalMax: 2.1,
      mouseIntervalMin: 1.1,
      mouseIntervalMax: 1.9,
      groundObstacles: ['bush', 'box', 'fence'],
      aerialObstacles: [],
      aerialChance: 0,
      doubleObstacleChance: 0,
      goldenMouseChance: 0.12,
      groundHeight: 76,
      accentColor: '#ff9f43',
      drawBackground: function (ctx, w, h) {
        ctx.fillStyle = '#7ec8f2';
        ctx.fillRect(0, 0, w, h);
      },
      drawGround: function (ctx, w, h) {
        ctx.fillStyle = '#4e9a45';
        ctx.fillRect(0, h - 76, w, 76);
      }
    };
  };

  GameEngine.prototype.getGroundY = function () {
    var gh = (this.config && this.config.groundHeight) ? this.config.groundHeight : 76;
    return this.height - gh;
  };

  GameEngine.prototype.resizeViewport = function (newW, newH) {
    var w = Math.max(320, Math.round(newW || 960));
    var h = Math.max(380, Math.round(newH || 540));
    if (this.width === w && this.height === h) return;

    var oldGroundY = this.getGroundY();
    var distAboveGround = Math.max(0, oldGroundY - (this.cat.y + this.cat.h));

    this.canvas.width = w;
    this.canvas.height = h;
    this.width = w;
    this.height = h;

    // Bigger, closer Flappy-Bird framing on narrow mobile screens (Desktop 960 stays 158!)
    this.cat.x = w < 560 ? 64 : 158;
    var newGroundY = this.getGroundY();
    if (this.cat.onGround || this.state === 'start') {
      this.cat.y = newGroundY - this.cat.h;
    } else {
      this.cat.y = Math.max(12, Math.min(newGroundY - this.cat.h, newGroundY - this.cat.h - distAboveGround));
    }
    this.tomcat.x = this.cat.x - (w < 560 ? 44 : 62);
    this.tomcat.y = this.cat.y;
  };

  GameEngine.prototype.startLoop = function () {
    if (this.rafId !== null) return;
    var self = this;
    this.lastFrameTime = performance.now();

    function frame(now) {
      var dt = (now - self.lastFrameTime) / 1000;
      self.lastFrameTime = now;
      if (dt > 0.05) dt = 0.05;
      if (dt < 0) dt = 0;

      self.update(dt);
      self.render();
      self.rafId = window.requestAnimationFrame(frame);
    }

    this.rafId = window.requestAnimationFrame(frame);
  };

  GameEngine.prototype.resetGame = function () {
    this.level = 1;
    this.config = this.getSafeConfig(1);
    this.score = 0;
    this.isNewRecord = false;
    this.lives = this.maxLives;
    this.miceCollected = 0;
    this.totalMiceCollected = 0;
    this.scrollX = 0;
    this.currentSpeed = this.config.speed || 235;

    var groundY = this.getGroundY();
    this.cat.y = groundY - this.cat.h;
    this.cat.vy = 0;
    this.cat.onGround = true;
    this.cat.onPlatform = null;
    this.cat.dropThroughTimer = 0;
    this.cat.jumpsUsed = 0;
    this.cat.coyoteTimer = 0;
    this.cat.jumpBufferTimer = 0;
    this.cat.invulnTimer = 0;
    this.cat.hurtAnimTimer = 0;
    this.cat.jumpHeld = false;

    this.obstacles = [];
    this.mice = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.skiItems = [];
    this.skiObstacles = [];
    this.balloonItems = [];
    this.balloonObstacles = [];
    this.surfItems = [];
    this.surfObstacles = [];
    this.powerups = [];
    this.butterflies = [];
    this.particles = [];
    this.floatingTexts = [];

    this.combo = 0;
    this.maxComboThisRun = 0;
    this.comboTimer = 0;
    this.magnetTimer = 0;
    this.hasShield = false;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.prevConfig = null;
    this.biomeSplitX = 0;
    this.runCompletedItems = [];
    this.lastRunReward = null;
    this.butterflyCarryTimer = 0;
    this.undergroundTimer = 0;
    this.undergroundStyle = 'tunnel';
    this.pendingLevelUp = false;
    this.skiTimer = 0;
    this.skiSpawnTimer = randRange(14.0, 22.0);
    this.skiObstacleTimer = 0.8;
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.skiTargetY = 240;
    this.balloonTimer = 0;
    this.balloonSpawnTimer = randRange(14.0, 22.0);
    this.balloonObstacleTimer = 0.9;
    this.balloonTargetY = 220;
    this.surfTimer = 0;
    this.surfSpawnTimer = randRange(14.0, 22.0);
    this.surfObstacleTimer = 0.9;
    this.surfTargetY = 240;
    this.easterEggCooldown = 0;
    this.nextEasterEggHigh = true;
    this.devTourActive = false;
    this.devTourPaused = false;
    this.devTourTimer = 0;
    this.DEV_TOUR_STEP_SEC = 4.5;
    this.reunion = { active: false, timer: 0, duration: 4.2, approachDuration: 2.35, startHouseX: 0, houseX: 0, tomcatX: 0, bonusAwarded: false, choiceHandled: false, awaitingChoice: false, chosenWithTomcat: true };
    this.lastObstacleWasAerial = false;
    this.syncAppearanceFromMeta();
    this.speechBubble = { text: '', timer: 0 };
    this.tomcat.active = false;
    this.tomcat.x = this.cat.x - 58;
    this.tomcat.y = this.cat.y;
    this.tomcat.vy = 0;
    this.tomcat.onGround = true;
    this.catTrail = [];

    this.obstacleTimer = 1.55;
    this.mouseTimer = 0.8;
    this.routeTimer = 3.0;
    this.burrowTimer = randRange(14.0, 18.0);
    this.powerupTimer = 11.0;
    this.butterflyTimer = 12.5;
    this.lastRouteType = -1;
    this.shakeTimer = 0;
    this.shakeMagnitude = 0;
    this.levelBannerTimer = 0;
  };

  GameEngine.prototype.start = function () {
    if (this.audio) {
      this.audio.unlock();
      this.audio.playClick();
    }
    this.resetGame();
    this.state = 'playing';
    this.recordMetaEvent('level', 1);
    this.showLevelBanner(this.config.level, this.config.name, this.config.subtitle, 1.4);
    if (this.audio && typeof this.audio.startMusic === 'function') {
      this.audio.startMusic(this.level);
    }
    this.notifyStateChange();
    this.notifyHUD();
  };

  GameEngine.prototype.restart = function () {
    this.start();
  };

  GameEngine.prototype.pause = function () {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    if (this.audio) {
      this.audio.playClick();
      if (typeof this.audio.stopMusic === 'function') {
        this.audio.stopMusic();
      }
    }
    this.notifyStateChange();
  };

  GameEngine.prototype.resume = function () {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastFrameTime = performance.now();
    if (this.audio) {
      this.audio.unlock();
      this.audio.playClick();
      if (typeof this.audio.startMusic === 'function') {
        this.audio.startMusic(this.level);
      }
    }
    this.notifyStateChange();
  };

  GameEngine.prototype.togglePause = function () {
    if (this.state === 'playing') {
      this.pause();
    } else if (this.state === 'paused') {
      this.resume();
    }
  };

  GameEngine.prototype.jump = function () {
    if (this.audio) this.audio.unlock();
    if (this.state !== 'playing') return;

    if (this.skiTimer > 0) {
      this.skiSteerUp = true;
      this.skiTargetY = Math.max(90, this.cat.y - 54);
      return;
    }

    if (this.balloonTimer > 0) {
      this.skiSteerUp = true;
      this.balloonTargetY = Math.max(75, this.cat.y - 52);
      return;
    }

    if (this.surfTimer > 0) {
      this.skiSteerUp = true;
      this.surfTargetY = Math.max(85, this.cat.y - 52);
      return;
    }

    this.cat.jumpHeld = true;
    this.cat.jumpBufferTimer = this.JUMP_BUFFER_TIME;
    this.tryExecuteJump();
  };

  GameEngine.prototype.releaseJump = function () {
    this.skiSteerUp = false;
    this.cat.jumpHeld = false;
    if (this.state === 'playing' && this.skiTimer <= 0 && this.balloonTimer <= 0 && this.surfTimer <= 0 && this.cat.vy < -280) {
      this.cat.vy *= this.SHORT_HOP_CUT;
    }
  };

  GameEngine.prototype.dropDown = function () {
    if (this.audio) this.audio.unlock();
    if (this.state !== 'playing' || this.reunion.active || this.butterflyCarryTimer > 0) return;

    if (this.skiTimer > 0) {
      this.skiSteerDown = true;
      this.skiTargetY = Math.min(this.height - 90 - this.cat.h, this.cat.y + 54);
      return;
    }

    if (this.balloonTimer > 0) {
      this.skiSteerDown = true;
      this.balloonTargetY = Math.min(this.height - 105 - this.cat.h, this.cat.y + 52);
      return;
    }

    if (this.surfTimer > 0) {
      this.skiSteerDown = true;
      this.surfTargetY = Math.min(this.height - 95 - this.cat.h, this.cat.y + 52);
      return;
    }

    if (this.cat.onPlatform) {
      this.cat.dropThroughTimer = 0.28;
      this.cat.onPlatform = null;
      this.cat.onGround = false;
      this.cat.y += 6;
      this.cat.vy = 210;
      this.cat.jumpsUsed = 1; // Still allow 1 mid-air recovery jump if desired!
      this.spawnDust(this.cat.x + this.cat.w * 0.5, this.cat.y + this.cat.h, 5, '#d8f0ff');
    } else if (this.cat.onGround) {
      // Allow dropping into a burrow hatch on the ground!
      this.cat.dropThroughTimer = 0.28;
    } else if (!this.cat.onGround && this.cat.vy < 480) {
      // Fast-fall when already in mid-air so player can drop quickly onto lower mice or burrow hatch
      this.cat.dropThroughTimer = 0.28;
      this.cat.vy = 520;
    }
  };

  GameEngine.prototype.tryExecuteJump = function () {
    var cat = this.cat;
    var canGroundJump = cat.onGround || cat.coyoteTimer > 0;

    if (canGroundJump && cat.jumpsUsed === 0) {
      cat.vy = this.JUMP_VEL;
      cat.onGround = false;
      cat.onPlatform = null;
      cat.coyoteTimer = 0;
      cat.jumpBufferTimer = 0;
      cat.jumpsUsed = 1;
      this.spawnDust(cat.x + cat.w * 0.45, cat.y + cat.h, 7, '#f5e9d3');
      if (this.audio) this.audio.playJump();
      return true;
    }

    if (!cat.onGround && cat.jumpsUsed < this.MAX_JUMPS) {
      // If cat walked off edge without jumping, count first mid-air jump properly
      cat.vy = this.DOUBLE_JUMP_VEL;
      cat.coyoteTimer = 0;
      cat.jumpBufferTimer = 0;
      cat.jumpsUsed = this.MAX_JUMPS;
      this.spawnDoubleJumpBurst(cat.x + cat.w * 0.5, cat.y + cat.h * 0.85);
      if (this.audio) this.audio.playDoubleJump();
      return true;
    }

    return false;
  };

  GameEngine.prototype.triggerNextLevel = function () {
    if (this.state !== 'playing') return;
    if (this.devTourActive) {
      this.devTourStep(1);
      return;
    }
    this.advanceLevel();
  };

  GameEngine.prototype.startDevTour = function () {
    if (this.audio) {
      this.audio.unlock();
      this.audio.playClick();
      if (typeof this.audio.stopMusic === 'function') this.audio.stopMusic();
    }
    this.resetGame();
    this.devTourActive = true;
    this.devTourPaused = false;
    this.devTourTimer = 0;
    this.state = 'playing';
    this.cat.invulnTimer = 0;
    this.showLevelBanner(this.config.level, this.config.name, this.config.subtitle, 1.8);
    this.notifyStateChange();
    this.notifyHUD();
  };

  GameEngine.prototype.devTourStep = function (delta) {
    if (!this.devTourActive) return;
    var maxLvl = (this.biomes && Array.isArray(this.biomes.LEVELS)) ? this.biomes.LEVELS.length : 51;
    var nextLvl = Math.max(1, Math.min(maxLvl, this.level + (delta || 0)));
    if (nextLvl === this.level) return;

    this.prevConfig = this.config;
    this.biomeSplitX = this.width;
    this.level = nextLvl;
    this.config = this.getSafeConfig(this.level);
    this.devTourTimer = 0;
    this.cat.y = this.getGroundY() - this.cat.h;
    this.cat.vy = 0;
    this.cat.onGround = true;
    this.cat.invulnTimer = 0;

    this.showLevelBanner(this.level, this.config.name, this.config.subtitle, 1.8);
    this.notifyHUD();
  };

  GameEngine.prototype.toggleDevTourPause = function () {
    if (!this.devTourActive) return;
    this.devTourPaused = !this.devTourPaused;
    this.notifyHUD();
  };

  GameEngine.prototype.stopDevTour = function () {
    if (!this.devTourActive) return;
    this.devTourActive = false;
    this.devTourPaused = false;
    this.devTourTimer = 0;
    this.prevConfig = null;
    this.biomeSplitX = 0;
    this.level = 1;
    this.config = this.getSafeConfig(1);
    this.state = 'start';
    this.cat.y = this.getGroundY() - this.cat.h;
    this.cat.vy = 0;
    this.cat.onGround = true;
    this.cat.invulnTimer = 0;
    this.levelBannerTimer = 0;
    if (this.audio && typeof this.audio.stopMusic === 'function') {
      this.audio.stopMusic();
    }
    this.notifyStateChange();
    this.notifyHUD();
  };

  GameEngine.prototype.advanceLevel = function () {
    var prevLevel = this.level;

    // Special Cozy Cat House Reunion Cutscene at the end of Level 5!
    if (prevLevel === 5 && !this.tomcat.active && !this.reunion.active) {
      this.startTomcatReunion();
      return;
    }

    this.prevConfig = this.config;
    this.biomeSplitX = this.width;
    this.level += 1;
    this.miceCollected = 0;
    this.config = this.getSafeConfig(this.level);

    // Bonus score for completing level (+100)
    this.score += 100;
    this.checkBestScore();

    // Clear hazards and grant brief invulnerability for smooth transition
    this.obstacles = [];
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 2.0);

    // Snap cat safely if groundHeight changed
    var groundY = this.getGroundY();
    if (this.cat.y + this.cat.h > groundY) {
      this.cat.y = groundY - this.cat.h;
      this.cat.vy = 0;
      this.cat.onGround = true;
      this.cat.onPlatform = null;
      this.cat.jumpsUsed = 0;
    }

    this.obstacleTimer = 1.9;
    this.mouseTimer = 1.1;
    this.routeTimer = Math.max(this.routeTimer, 2.2);

    this.showLevelBanner(this.config.level, this.config.name, this.config.subtitle, 1.8);
    this.spawnConfetti(32);
    this.showSpeech('Mňau!', 1.1);
    this.addFloatingText(this.cat.x + 20, this.cat.y - 16, 'LEVEL UP! +100', '#ffd95a', 1.35);
    this.recordMetaEvent('level', this.level);
    if (this.audio) {
      this.audio.playLevelUp();
      if (typeof this.audio.setMusicLevel === 'function') {
        this.audio.setMusicLevel(this.level);
      }
    }

    this.notifyHUD();
  };

  GameEngine.prototype.startTomcatReunion = function () {
    // Clear EVERYTHING including ALL mini-modes so the Cat House Reunion is ALWAYS 100% visible!
    this.obstacles = [];
    this.mice = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.powerups = [];
    this.butterflies = [];
    this.skiItems = [];
    this.skiObstacles = [];
    this.balloonItems = [];
    this.balloonObstacles = [];
    this.surfItems = [];
    this.surfObstacles = [];
    this.skiTimer = 0;
    this.surfTimer = 0;
    this.balloonTimer = 0;
    this.undergroundTimer = 0;
    this.butterflyCarryTimer = 0;
    this.feverTimer = 0;
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.cat.invulnTimer = 4.6;

    var groundY = this.getGroundY();
    this.cat.y = groundY - this.cat.h;
    this.cat.vy = 0;
    this.cat.onGround = true;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;

    this.reunion.active = true;
    this.reunion.timer = 0;
    this.reunion.approachDuration = 2.35;
    this.reunion.duration = 4.2;
    this.reunion.startHouseX = this.width + 20;
    this.reunion.houseX = this.reunion.startHouseX;
    this.reunion.tomcatX = this.reunion.houseX + 26;
    this.reunion.bonusAwarded = false;
    this.reunion.choiceHandled = false;
    this.reunion.awaitingChoice = false;
    this.reunion.chosenWithTomcat = true;
    this.notifyHUD();
  };

  GameEngine.prototype.resolveTomcatChoice = function (withTomcat, rememberChoice) {
    if (!this.reunion.active) return;
    if (rememberChoice && this.meta && typeof this.meta.setTomcatPreference === 'function') {
      this.meta.setTomcatPreference(withTomcat ? 'always_yes' : 'always_no');
    }
    this.reunion.awaitingChoice = false;
    this.reunion.choiceHandled = true;
    this.reunion.chosenWithTomcat = !!withTomcat;
    this.completeTomcatReunion(!!withTomcat);
  };

  GameEngine.prototype.completeTomcatReunion = function (withTomcat) {
    var join = (withTomcat === undefined) ? true : !!withTomcat;
    this.reunion.active = false;
    this.reunion.awaitingChoice = false;
    this.prevConfig = this.config;
    this.biomeSplitX = this.width;
    this.level = 6;
    this.miceCollected = 0;
    this.config = this.getSafeConfig(this.level);

    this.tomcat.active = join;
    this.tomcat.x = this.cat.x - 62;
    this.tomcat.y = this.cat.y;
    this.tomcat.vy = 0;
    this.tomcat.onGround = true;
    this.catTrail = [];

    this.obstacles = [];
    this.cat.invulnTimer = 2.0;
    this.obstacleTimer = 2.0;
    this.mouseTimer = 1.0;
    this.routeTimer = 3.4;

    this.showLevelBanner(
      this.config.level,
      this.config.name,
      join ? 'Od teď běžíte společnou trasu!' : 'Kočička pokračuje sama za dobrodružstvím!',
      1.8
    );
    this.recordMetaEvent('level', this.level);
    if (this.audio && typeof this.audio.setMusicLevel === 'function') {
      this.audio.setMusicLevel(this.level);
    }
    this.notifyHUD();
  };

  GameEngine.prototype.triggerButterflyFlight = function () {
    if (this.state !== 'playing' || this.reunion.active) return;
    var groundY = this.getGroundY();
    var speed = this.currentSpeed || (this.config && this.config.speed) || 235;
    var style = (this.config && this.config.platformStyle) ? this.config.platformStyle : 'meadow';

    this.undergroundTimer = 0;
    this.butterflyCarryTimer = 1.0;
    this.butterflyCarryStartY = this.cat.y;
    this.butterflyCarryTargetY = groundY - 248 - this.cat.h;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.6);
    this.cat.vy = 0;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;

    // Clear overlapping aerial obstacles so the sky reward feels calm & magical
    var kept = [];
    for (var i = 0; i < this.obstacles.length; i++) {
      if (!this.obstacles[i].aerial) kept.push(this.obstacles[i]);
    }
    this.obstacles = kept;

    // Spawn a long, safe Sky Cloud Runway right under where the 1.0s flight lands!
    var runwayX = this.cat.x + Math.round(speed * 0.95) - 35;
    var runwayY = groundY - 245;
    this.platforms.push({ x: runwayX, y: runwayY, w: 580, h: 22, tier: 'sky', style: style });

    // Line the sky cloud runway with 6 sparkling mini mice + 2 golden mice!
    for (var m = 0; m < 8; m++) {
      var isGold = (m === 3 || m === 7);
      this.spawnSingleMouse(runwayX + 46 + m * 64, runwayY - 38, isGold);
    }
  };

  GameEngine.prototype.enterUnderground = function () {
    if (this.state !== 'playing' || this.reunion.active || this.undergroundTimer > 0) return;
    var groundY = this.getGroundY();

    this.undergroundTimer = 16.0;
    this.undergroundStyle = (this.config && this.config.isWineRegion) ? 'wine' : 'tunnel';
    this.butterflyCarryTimer = 0;
    this.burrows = [];
    this.obstacles = [];
    this.platforms = [];
    this.bouncePads = [];
    this.butterflies = [];

    this.cat.y = groundY - this.cat.h;
    this.cat.vy = 0;
    this.cat.onGround = true;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;
    this.cat.dropThroughTimer = 0;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 0.9);

    this.obstacleTimer = 1.8;
    this.mouseTimer = 0.55;

    // Immediate cozy row of tunnel mice ahead!
    for (var i = 0; i < 5; i++) {
      this.spawnSingleMouse(this.cat.x + 220 + i * 56, groundY - 28, i === 4);
    }

    if (this.undergroundStyle === 'wine') {
      this.showLevelBanner(this.level, 'VINNÝ SKLÍPEK! 🍇', 'Útulný vinný sklípek plný myšek!', 1.6);
      this.showSpeech('Vinný sklípek!', 1.2);
    } else {
      this.showLevelBanner(this.level, 'DOLNÍ CHODBA! 🐾', 'Klidná podzemní zkratka plná myšek!', 1.5);
      this.showSpeech('Podzemí! 🐾', 1.2);
    }
    this.spawnSparkles(this.cat.x + 28, this.cat.y + 24, 14, '#ffd95a');
    if (this.audio && typeof this.audio.playBounce === 'function') {
      this.audio.playBounce();
    }
    this.notifyHUD();
  };

  GameEngine.prototype.exitUnderground = function () {
    this.undergroundTimer = 0;
    this.obstacles = [];
    this.cat.vy = -680;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 1;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.4);
    this.obstacleTimer = 1.8;
    this.burrowTimer = randRange(14.0, 18.0);
    this.spawnSparkles(this.cat.x + 28, this.cat.y + 24, 16, '#7af7ff');
    this.addFloatingText(this.cat.x + 24, this.cat.y - 16, 'ZPĚT NA POVRCH! ☀', '#7af7ff', 1.2);
    if (this.audio && typeof this.audio.playBounce === 'function') {
      this.audio.playBounce();
    }
    var goal = (this.config && this.config.miceGoal) ? this.config.miceGoal : 36;
    if (this.pendingLevelUp || this.miceCollected >= goal) {
      this.pendingLevelUp = false;
      this.advanceLevel();
    } else {
      this.notifyHUD();
    }
  };

  GameEngine.prototype.pickEasterEggY = function (groundY) {
    var y = this.nextEasterEggHigh
      ? (groundY - randRange(165, 205))
      : (groundY - randRange(38, 58));
    this.nextEasterEggHigh = !this.nextEasterEggHigh;
    return y;
  };

  GameEngine.prototype.setSkiSteer = function (dir, pressed) {
    if (dir === 'up') {
      this.skiSteerUp = !!pressed;
      if (pressed && this.skiTimer > 0) {
        this.skiTargetY = Math.max(90, this.cat.y - 48);
      } else if (pressed && this.balloonTimer > 0) {
        this.balloonTargetY = Math.max(75, this.cat.y - 48);
      } else if (pressed && this.surfTimer > 0) {
        this.surfTargetY = Math.max(85, this.cat.y - 48);
      }
    } else if (dir === 'down') {
      this.skiSteerDown = !!pressed;
      if (pressed && this.skiTimer > 0) {
        this.skiTargetY = Math.min(this.height - 90 - this.cat.h, this.cat.y + 48);
      } else if (pressed && this.balloonTimer > 0) {
        this.balloonTargetY = Math.min(this.height - 105 - this.cat.h, this.cat.y + 48);
      } else if (pressed && this.surfTimer > 0) {
        this.surfTargetY = Math.min(this.height - 95 - this.cat.h, this.cat.y + 48);
      }
    }
  };

  GameEngine.prototype.triggerSkiMode = function () {
    if (this.state !== 'playing' || this.reunion.active) return;
    this.enterSkiMode();
  };

  GameEngine.prototype.enterSkiMode = function () {
    if (this.state !== 'playing' || this.reunion.active || this.skiTimer > 0) return;

    this.skiTimer = 12.0;
    this.undergroundTimer = 0;
    this.butterflyCarryTimer = 0;
    this.obstacles = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.butterflies = [];
    this.skiItems = [];
    this.skiObstacles = [];

    this.cat.y = Math.round(this.height * 0.5 - this.cat.h * 0.5);
    this.skiTargetY = this.cat.y;
    this.cat.vy = 0;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.1);
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.skiObstacleTimer = 0.9;
    this.mouseTimer = 0.7;

    if (this.tomcat.active) {
      this.tomcat.y = this.cat.y;
      this.catTrail = [];
    }

    this.showLevelBanner(this.level, 'TAJNÉ LYŽOVÁNÍ! 🎿', 'Vyhýbej se překážkám šipkami ↑ / ↓!', 2.0);
    this.showSpeech('Lyžujeme! 🎿', 1.3);
    this.spawnSparkles(this.cat.x + 28, this.cat.y + 24, 18, '#7af7ff');
    this.recordMetaEvent('ski', 1);
    if (this.audio) {
      if (typeof this.audio.playBounce === 'function') {
        this.audio.playBounce();
      } else {
        this.audio.playLevelUp();
      }
    }
    this.notifyHUD();
  };

  GameEngine.prototype.exitSkiMode = function () {
    this.skiTimer = 0;
    this.skiObstacles = [];
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.skiSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;

    var groundY = this.getGroundY();
    this.cat.y = groundY - this.cat.h;
    this.cat.vy = -340;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 1;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.6);
    this.obstacles = [];
    this.obstacleTimer = 1.8;

    this.score += 150;
    this.checkBestScore();
    this.spawnConfetti(22);
    this.addFloatingText(this.cat.x + 30, this.cat.y - 18, '+150 ★ SKVĚLÁ JÍZDA!', '#ffd95a', 1.45);
    if (this.audio) {
      this.audio.playLevelUp();
    }
    this.notifyHUD();
  };

  GameEngine.prototype.spawnSkiItem = function () {
    // STRICT: Ski collectible ONLY spawns in mountain countries!
    if (!this.config || this.config.isMountain !== true) return;
    var groundY = this.getGroundY();
    var y = this.pickEasterEggY(groundY);
    this.skiItems.push({
      x: this.width + 65,
      y: y,
      baseY: y,
      w: 40,
      h: 34,
      phase: Math.random() * Math.PI * 2
    });
    this.skiSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;
  };

  GameEngine.prototype.updateSkiItems = function (dt, speed) {
    var catBox = { x: this.cat.x - 4, y: this.cat.y - 4, w: this.cat.w + 8, h: this.cat.h + 8 };
    for (var i = this.skiItems.length - 1; i >= 0; i--) {
      var sk = this.skiItems[i];
      sk.x -= speed * dt;
      sk.y = sk.baseY + Math.sin(this.time * 4.5 + sk.phase) * 6;
      if (sk.x + sk.w < -60) {
        this.skiItems.splice(i, 1);
        continue;
      }
      if (this.rectsOverlap(catBox, sk)) {
        this.skiItems.splice(i, 1);
        this.enterSkiMode();
        return;
      }
    }
  };

  GameEngine.prototype.spawnSkiObstacle = function () {
    var types = ['pine', 'slalom_red', 'slalom_blue', 'snow_rock'];
    var type = pickRandom(types) || 'pine';
    var w = type === 'pine' ? 46 : (type === 'snow_rock' ? 48 : 34);
    var h = type === 'pine' ? 54 : (type === 'snow_rock' ? 36 : 48);
    var minY = 96;
    var maxY = this.height - 96 - h;
    var laneY = randRange(minY, maxY);

    this.skiObstacles.push({
      type: type,
      x: this.width + 48,
      y: laneY,
      w: w,
      h: h
    });

    // Spawn a safe bonus mouse in a different vertical lane!
    if (Math.random() < 0.72) {
      var safeY = laneY > this.height * 0.5 ? randRange(108, laneY - 68) : randRange(laneY + h + 32, this.height - 118);
      if (safeY >= 96 && safeY <= this.height - 115) {
        this.spawnSingleMouse(this.width + 92, safeY, Math.random() < 0.25);
      }
    }

    this.skiObstacleTimer = randRange(0.75, 1.25);
  };

  GameEngine.prototype.updateSkiMode = function (dt) {
    var skiSpeed = Math.max(320, (this.config && this.config.speed ? this.config.speed : 280) * 1.15);
    this.scrollX += skiSpeed * dt;
    var feverMult = this.feverTimer > 0 ? 2 : 1;
    this.score += ((skiSpeed * dt) / 30) * feverMult;
    this.checkBestScore();

    // Timers
    if (this.cat.invulnTimer > 0) this.cat.invulnTimer = Math.max(0, this.cat.invulnTimer - dt);
    if (this.cat.hurtAnimTimer > 0) this.cat.hurtAnimTimer = Math.max(0, this.cat.hurtAnimTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.levelBannerTimer > 0) this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
    if (this.speechBubble.timer > 0) this.speechBubble.timer = Math.max(0, this.speechBubble.timer - dt);
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.feverCharge = (this.feverTimer / this.FEVER_DURATION) * 100;
    }

    // Smooth Up / Down steering (supports both holding keys/pads AND tap nudges)
    var minY = 90;
    var maxY = this.height - 90 - this.cat.h;
    var steerSpeed = 350;
    if (this.skiSteerUp && !this.skiSteerDown) {
      this.cat.y -= steerSpeed * dt;
      this.skiTargetY = this.cat.y;
    } else if (this.skiSteerDown && !this.skiSteerUp) {
      this.cat.y += steerSpeed * dt;
      this.skiTargetY = this.cat.y;
    } else {
      this.cat.y += (this.skiTargetY - this.cat.y) * Math.min(1, dt * 10);
    }
    if (this.cat.y < minY) { this.cat.y = minY; this.skiTargetY = minY; }
    if (this.cat.y > maxY) { this.cat.y = maxY; this.skiTargetY = maxY; }
    this.cat.vy = 0;

    // Snow spray particles behind skis
    if (Math.random() < 0.65) {
      this.particles.push({
        x: this.cat.x + 6,
        y: this.cat.y + this.cat.h - 4,
        vx: -skiSpeed * 0.45 + randRange(-25, 10),
        vy: randRange(-30, 15),
        size: Math.floor(randRange(3, 6)),
        color: '#ffffff',
        life: 0.28,
        maxLife: 0.28,
        gravity: 40
      });
    }

    // Tomcat partner mirrors cat Y smoothly behind her (100% invincible!)
    if (this.tomcat.active) {
      this.catTrail.push({ y: this.cat.y, vy: 0, onGround: true });
      if (this.catTrail.length > 10) {
        var s = this.catTrail.shift();
        this.tomcat.y = s.y;
      }
      this.tomcat.x = this.cat.x - 62;
    }

    // Spawn & update ski obstacles
    this.skiObstacleTimer -= dt;
    if (this.skiObstacleTimer <= 0) {
      this.spawnSkiObstacle();
    }

    var catBox = this.getCatHitbox();
    for (var i = this.skiObstacles.length - 1; i >= 0; i--) {
      var o = this.skiObstacles[i];
      o.x -= skiSpeed * dt;
      if (o.x + o.w < -70) {
        this.skiObstacles.splice(i, 1);
        continue;
      }
      var ox = o.w * 0.2;
      var oy = o.h * 0.2;
      var oBox = { x: o.x + ox, y: o.y + oy, w: o.w - ox * 2, h: o.h - oy * 2 };
      if (this.rectsOverlap(catBox, oBox)) {
        if (this.feverTimer > 0) {
          this.score += 25;
          this.checkBestScore();
          this.spawnSparkles(o.x + o.w * 0.5, o.y + o.h * 0.5, 14, '#ffd95a');
          this.addFloatingText(o.x + o.w * 0.5, o.y - 8, '+25 RUSH!', '#ffd95a', 0.9);
          this.skiObstacles.splice(i, 1);
          continue;
        }
        if (this.cat.invulnTimer <= 0) {
          this.handlePlayerHit();
          if (this.state === 'gameover') return;
        }
      }
    }

    // Update bonus alpine mice
    this.updateMice(dt, skiSpeed);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Countdown ski mode
    this.skiTimer = Math.max(0, this.skiTimer - dt);
    if (this.skiTimer === 0) {
      this.exitSkiMode();
      return;
    }

    this.notifyHUD();
  };

  // --- Turkey Cappadocia Hot Air Balloon Easter Egg (STRICT: TR ONLY) ---

  GameEngine.prototype.triggerBalloonMode = function () {
    if (this.state !== 'playing' || this.reunion.active) return;
    this.enterBalloonMode();
  };

  GameEngine.prototype.enterBalloonMode = function () {
    if (this.state !== 'playing' || this.reunion.active || this.balloonTimer > 0) return;

    this.balloonTimer = 12.0;
    this.skiTimer = 0;
    this.undergroundTimer = 0;
    this.butterflyCarryTimer = 0;
    this.obstacles = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.butterflies = [];
    this.skiItems = [];
    this.skiObstacles = [];
    this.balloonItems = [];
    this.balloonObstacles = [];

    this.cat.y = Math.round(this.height * 0.44);
    this.balloonTargetY = this.cat.y;
    this.cat.vy = 0;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.1);
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.balloonObstacleTimer = 0.95;
    this.mouseTimer = 0.65;

    this.showLevelBanner(this.level, 'LET BALÓNEM! 🎈', 'Prolétej mezi překážkami šipkami ↑ / ↓!', 2.0);
    this.showSpeech('Letíme! 🎈', 1.3);
    this.spawnSparkles(this.cat.x + 28, this.cat.y + 18, 18, '#ffd95a');
    if (this.audio) {
      if (typeof this.audio.playBounce === 'function') {
        this.audio.playBounce();
      } else {
        this.audio.playLevelUp();
      }
    }
    this.notifyHUD();
  };

  GameEngine.prototype.exitBalloonMode = function () {
    this.balloonTimer = 0;
    this.balloonObstacles = [];
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.balloonSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;

    var groundY = this.getGroundY();
    this.cat.y = groundY - this.cat.h;
    this.cat.vy = -300;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 1;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.6);
    this.obstacles = [];
    this.obstacleTimer = 1.8;

    this.score += 150;
    this.checkBestScore();
    this.spawnConfetti(24);
    this.addFloatingText(this.cat.x + 30, this.cat.y - 18, '+150 ★ SKVĚLÝ LET!', '#ffd95a', 1.45);
    if (this.audio) {
      this.audio.playLevelUp();
    }
    this.notifyHUD();
  };

  GameEngine.prototype.spawnBalloonItem = function () {
    // STRICT: Hot Air Balloon collectible ONLY spawns in Turkey ('TR')!
    if (!this.config || this.config.countryCode !== 'TR') return;
    var groundY = this.getGroundY();
    var y = this.pickEasterEggY(groundY);
    this.balloonItems.push({
      x: this.width + 65,
      y: y,
      baseY: y,
      w: 38,
      h: 48,
      phase: Math.random() * Math.PI * 2
    });
    this.balloonSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;
  };

  GameEngine.prototype.updateBalloonItems = function (dt, speed) {
    var catBox = { x: this.cat.x - 4, y: this.cat.y - 4, w: this.cat.w + 8, h: this.cat.h + 8 };
    for (var i = this.balloonItems.length - 1; i >= 0; i--) {
      var bl = this.balloonItems[i];
      bl.x -= speed * dt;
      bl.y = bl.baseY + Math.sin(this.time * 3.8 + bl.phase) * 7;
      if (bl.x + bl.w < -60) {
        this.balloonItems.splice(i, 1);
        continue;
      }
      if (this.rectsOverlap(catBox, bl)) {
        this.balloonItems.splice(i, 1);
        this.enterBalloonMode();
        return;
      }
    }
  };

  GameEngine.prototype.spawnBalloonObstacle = function () {
    var type = Math.random() < 0.55 ? 'storm_cloud' : 'sky_bird';
    var w = type === 'storm_cloud' ? 66 : 50;
    var h = type === 'storm_cloud' ? 42 : 34;
    var minY = 78;
    var maxY = this.height - 110 - h;
    var laneY = randRange(minY, maxY);

    this.balloonObstacles.push({
      type: type,
      x: this.width + 52,
      y: laneY,
      w: w,
      h: h
    });

    // Spawn floating bonus mouse in a safe flight lane!
    if (Math.random() < 0.78) {
      var safeY = laneY > this.height * 0.48 ? randRange(88, laneY - 62) : randRange(laneY + h + 30, this.height - 125);
      if (safeY >= 82 && safeY <= this.height - 120) {
        this.spawnSingleMouse(this.width + 95, safeY, Math.random() < 0.28);
      }
    }

    this.balloonObstacleTimer = randRange(0.85, 1.35);
  };

  GameEngine.prototype.updateBalloonMode = function (dt) {
    var flySpeed = Math.max(290, (this.config && this.config.speed ? this.config.speed : 280) * 1.05);
    this.scrollX += flySpeed * dt;
    var feverMult = this.feverTimer > 0 ? 2 : 1;
    this.score += ((flySpeed * dt) / 30) * feverMult;
    this.checkBestScore();

    if (this.cat.invulnTimer > 0) this.cat.invulnTimer = Math.max(0, this.cat.invulnTimer - dt);
    if (this.cat.hurtAnimTimer > 0) this.cat.hurtAnimTimer = Math.max(0, this.cat.hurtAnimTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.levelBannerTimer > 0) this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
    if (this.speechBubble.timer > 0) this.speechBubble.timer = Math.max(0, this.speechBubble.timer - dt);
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.feverCharge = (this.feverTimer / this.FEVER_DURATION) * 100;
    }

    // Smooth Up / Down balloon steering
    var minY = 75;
    var maxY = this.height - 105 - this.cat.h;
    var steerSpeed = 320;
    if (this.skiSteerUp && !this.skiSteerDown) {
      this.cat.y -= steerSpeed * dt;
      this.balloonTargetY = this.cat.y;
    } else if (this.skiSteerDown && !this.skiSteerUp) {
      this.cat.y += steerSpeed * dt;
      this.balloonTargetY = this.cat.y;
    } else {
      this.cat.y += (this.balloonTargetY - this.cat.y) * Math.min(1, dt * 9);
    }
    if (this.cat.y < minY) { this.cat.y = minY; this.balloonTargetY = minY; }
    if (this.cat.y > maxY) { this.cat.y = maxY; this.balloonTargetY = maxY; }
    this.cat.vy = 0;

    // Warm burner sparkle puffs
    if (Math.random() < 0.35) {
      this.particles.push({
        x: this.cat.x + 22,
        y: this.cat.y - 6,
        vx: -flySpeed * 0.25 + randRange(-15, 10),
        vy: randRange(-35, -10),
        size: 4,
        color: '#ffd95a',
        life: 0.32,
        maxLife: 0.32,
        gravity: -20
      });
    }

    // Spawn & update red-outlined balloon sky obstacles
    this.balloonObstacleTimer -= dt;
    if (this.balloonObstacleTimer <= 0) {
      this.spawnBalloonObstacle();
    }

    var catBox = {
      x: this.cat.x + 4,
      y: this.cat.y - 10,
      w: this.cat.w - 8,
      h: this.cat.h + 10
    };
    for (var i = this.balloonObstacles.length - 1; i >= 0; i--) {
      var o = this.balloonObstacles[i];
      o.x -= flySpeed * dt;
      if (o.x + o.w < -80) {
        this.balloonObstacles.splice(i, 1);
        continue;
      }
      var ox = o.w * 0.18;
      var oy = o.h * 0.18;
      var oBox = { x: o.x + ox, y: o.y + oy, w: o.w - ox * 2, h: o.h - oy * 2 };
      if (this.rectsOverlap(catBox, oBox)) {
        if (this.feverTimer > 0) {
          this.score += 25;
          this.checkBestScore();
          this.spawnSparkles(o.x + o.w * 0.5, o.y + o.h * 0.5, 14, '#ffd95a');
          this.addFloatingText(o.x + o.w * 0.5, o.y - 8, '+25 RUSH!', '#ffd95a', 0.9);
          this.balloonObstacles.splice(i, 1);
          continue;
        }
        if (this.cat.invulnTimer <= 0) {
          this.handlePlayerHit();
          if (this.state === 'gameover') return;
        }
      }
    }

    // Update floating bonus mice
    this.updateMice(dt, flySpeed);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Countdown balloon mode
    this.balloonTimer = Math.max(0, this.balloonTimer - dt);
    if (this.balloonTimer === 0) {
      this.exitBalloonMode();
      return;
    }

    this.notifyHUD();
  };

  // --- Coastal Ocean Surfing Easter Egg (STRICT: isCoastal === true ONLY) ---

  GameEngine.prototype.triggerSurfMode = function () {
    if (this.state !== 'playing' || this.reunion.active) return;
    this.enterSurfMode();
  };

  GameEngine.prototype.enterSurfMode = function () {
    if (this.state !== 'playing' || this.reunion.active || this.surfTimer > 0) return;

    this.surfTimer = 12.0;
    this.skiTimer = 0;
    this.balloonTimer = 0;
    this.undergroundTimer = 0;
    this.butterflyCarryTimer = 0;
    this.obstacles = [];
    this.platforms = [];
    this.bouncePads = [];
    this.burrows = [];
    this.butterflies = [];
    this.skiItems = [];
    this.skiObstacles = [];
    this.balloonItems = [];
    this.balloonObstacles = [];
    this.surfItems = [];
    this.surfObstacles = [];

    this.cat.y = Math.round(this.height * 0.48);
    this.surfTargetY = this.cat.y;
    this.cat.vy = 0;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 0;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.1);
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.surfObstacleTimer = 0.9;
    this.mouseTimer = 0.65;

    if (this.tomcat.active) {
      this.tomcat.y = this.cat.y;
      this.catTrail = [];
    }

    this.showLevelBanner(this.level, 'TAJNÉ SURFOVÁNÍ! 🏄', 'Kličkuj mezi vlnami šipkami ↑ / ↓!', 2.0);
    this.showSpeech('Surfuji! 🏄', 1.3);
    this.spawnSparkles(this.cat.x + 28, this.cat.y + 24, 18, '#66f7ff');
    if (this.audio) {
      if (typeof this.audio.playBounce === 'function') {
        this.audio.playBounce();
      } else {
        this.audio.playLevelUp();
      }
    }
    this.notifyHUD();
  };

  GameEngine.prototype.exitSurfMode = function () {
    this.surfTimer = 0;
    this.surfObstacles = [];
    this.skiSteerUp = false;
    this.skiSteerDown = false;
    this.surfSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;

    var groundY = this.getGroundY();
    this.cat.y = groundY - this.cat.h;
    this.cat.vy = -320;
    this.cat.onGround = false;
    this.cat.onPlatform = null;
    this.cat.jumpsUsed = 1;
    this.cat.invulnTimer = Math.max(this.cat.invulnTimer, 1.6);
    this.obstacles = [];
    this.obstacleTimer = 1.8;

    this.score += 150;
    this.checkBestScore();
    this.spawnConfetti(24);
    this.addFloatingText(this.cat.x + 30, this.cat.y - 18, '+150 ★ SKVĚLÁ VLNA!', '#66f7ff', 1.45);
    if (this.audio) {
      this.audio.playLevelUp();
    }
    this.notifyHUD();
  };

  GameEngine.prototype.spawnSurfItem = function () {
    // STRICT: Surfboard collectible ONLY spawns in coastal countries!
    if (!this.config || this.config.isCoastal !== true) return;
    var groundY = this.getGroundY();
    var y = this.pickEasterEggY(groundY);
    this.surfItems.push({
      x: this.width + 65,
      y: y,
      baseY: y,
      w: 44,
      h: 28,
      phase: Math.random() * Math.PI * 2
    });
    this.surfSpawnTimer = randRange(23.0, 33.0);
    this.easterEggCooldown = 16.0;
  };

  GameEngine.prototype.updateSurfItems = function (dt, speed) {
    var catBox = { x: this.cat.x - 4, y: this.cat.y - 4, w: this.cat.w + 8, h: this.cat.h + 8 };
    for (var i = this.surfItems.length - 1; i >= 0; i--) {
      var sf = this.surfItems[i];
      sf.x -= speed * dt;
      sf.y = sf.baseY + Math.sin(this.time * 4.2 + sf.phase) * 6;
      if (sf.x + sf.w < -60) {
        this.surfItems.splice(i, 1);
        continue;
      }
      if (this.rectsOverlap(catBox, sf)) {
        this.surfItems.splice(i, 1);
        this.enterSurfMode();
        return;
      }
    }
  };

  GameEngine.prototype.spawnSurfObstacle = function () {
    var types = ['shark_fin', 'reef_rock', 'jellyfish'];
    var type = pickRandom(types) || 'shark_fin';
    var w = type === 'reef_rock' ? 50 : (type === 'shark_fin' ? 46 : 38);
    var h = type === 'jellyfish' ? 44 : 38;
    var minY = 92;
    var maxY = this.height - 96 - h;
    var laneY = randRange(minY, maxY);

    this.surfObstacles.push({
      type: type,
      x: this.width + 50,
      y: laneY,
      w: w,
      h: h
    });

    // Safe-lane bonus mouse!
    if (Math.random() < 0.75) {
      var safeY = laneY > this.height * 0.5 ? randRange(96, laneY - 64) : randRange(laneY + h + 30, this.height - 115);
      if (safeY >= 90 && safeY <= this.height - 112) {
        this.spawnSingleMouse(this.width + 92, safeY, Math.random() < 0.25);
      }
    }

    this.surfObstacleTimer = randRange(0.8, 1.3);
  };

  GameEngine.prototype.updateSurfMode = function (dt) {
    var surfSpeed = Math.max(310, (this.config && this.config.speed ? this.config.speed : 280) * 1.12);
    this.scrollX += surfSpeed * dt;
    var feverMult = this.feverTimer > 0 ? 2 : 1;
    this.score += ((surfSpeed * dt) / 30) * feverMult;
    this.checkBestScore();

    if (this.cat.invulnTimer > 0) this.cat.invulnTimer = Math.max(0, this.cat.invulnTimer - dt);
    if (this.cat.hurtAnimTimer > 0) this.cat.hurtAnimTimer = Math.max(0, this.cat.hurtAnimTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.levelBannerTimer > 0) this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
    if (this.speechBubble.timer > 0) this.speechBubble.timer = Math.max(0, this.speechBubble.timer - dt);
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.feverCharge = (this.feverTimer / this.FEVER_DURATION) * 100;
    }

    // Smooth Up / Down surfing steering
    var minY = 85;
    var maxY = this.height - 95 - this.cat.h;
    var steerSpeed = 340;
    if (this.skiSteerUp && !this.skiSteerDown) {
      this.cat.y -= steerSpeed * dt;
      this.surfTargetY = this.cat.y;
    } else if (this.skiSteerDown && !this.skiSteerUp) {
      this.cat.y += steerSpeed * dt;
      this.surfTargetY = this.cat.y;
    } else {
      this.cat.y += (this.surfTargetY - this.cat.y) * Math.min(1, dt * 10);
    }
    if (this.cat.y < minY) { this.cat.y = minY; this.surfTargetY = minY; }
    if (this.cat.y > maxY) { this.cat.y = maxY; this.surfTargetY = maxY; }
    this.cat.vy = 0;

    // White sea spray behind surfboard
    if (Math.random() < 0.7) {
      this.particles.push({
        x: this.cat.x + 4,
        y: this.cat.y + this.cat.h - 2,
        vx: -surfSpeed * 0.45 + randRange(-25, 10),
        vy: randRange(-25, 18),
        size: Math.floor(randRange(3, 6)),
        color: Math.random() < 0.6 ? '#ffffff' : '#bdf6ff',
        life: 0.28,
        maxLife: 0.28,
        gravity: 35
      });
    }

    // Invincible surfing Tomcat mirrors cat Y smoothly
    if (this.tomcat.active) {
      this.catTrail.push({ y: this.cat.y, vy: 0, onGround: true });
      if (this.catTrail.length > 10) {
        var s = this.catTrail.shift();
        this.tomcat.y = s.y;
      }
      this.tomcat.x = this.cat.x - 62;
    }

    // Spawn & update red-outlined ocean obstacles
    this.surfObstacleTimer -= dt;
    if (this.surfObstacleTimer <= 0) {
      this.spawnSurfObstacle();
    }

    var catBox = this.getCatHitbox();
    for (var i = this.surfObstacles.length - 1; i >= 0; i--) {
      var o = this.surfObstacles[i];
      o.x -= surfSpeed * dt;
      if (o.x + o.w < -70) {
        this.surfObstacles.splice(i, 1);
        continue;
      }
      var ox = o.w * 0.2;
      var oy = o.h * 0.2;
      var oBox = { x: o.x + ox, y: o.y + oy, w: o.w - ox * 2, h: o.h - oy * 2 };
      if (this.rectsOverlap(catBox, oBox)) {
        if (this.feverTimer > 0) {
          this.score += 25;
          this.checkBestScore();
          this.spawnSparkles(o.x + o.w * 0.5, o.y + o.h * 0.5, 14, '#ffd95a');
          this.addFloatingText(o.x + o.w * 0.5, o.y - 8, '+25 RUSH!', '#ffd95a', 0.9);
          this.surfObstacles.splice(i, 1);
          continue;
        }
        if (this.cat.invulnTimer <= 0) {
          this.handlePlayerHit();
          if (this.state === 'gameover') return;
        }
      }
    }

    this.updateMice(dt, surfSpeed);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    this.surfTimer = Math.max(0, this.surfTimer - dt);
    if (this.surfTimer === 0) {
      this.exitSurfMode();
      return;
    }

    this.notifyHUD();
  };

  GameEngine.prototype.getMetaBonuses = function () {
    if (this.meta && typeof this.meta.getUpgradeBonuses === 'function') {
      return this.meta.getUpgradeBonuses();
    }
    return {
      magnetDuration: 6.5,
      magnetRadius: 220,
      goldenChanceBonus: 0,
      powerupFreqMult: 1,
      comboWindow: 2.8,
      feverChargeMult: 1,
      startWithShield: false,
      coinMult: 1
    };
  };

  GameEngine.prototype.syncAppearanceFromMeta = function () {
    if (this.meta && typeof this.meta.getState === 'function') {
      var ms = this.meta.getState();
      if (ms.skin) this.catSkin = ms.skin;
      if (ms.accessory) this.catAccessory = ms.accessory;
    }
  };

  GameEngine.prototype.syncFromMeta = function () {
    this.syncAppearanceFromMeta();
    this.notifyHUD();
  };

  GameEngine.prototype.recordMetaEvent = function (type, value) {
    if (!this.meta || typeof this.meta.recordEvent !== 'function') return [];
    var completed = this.meta.recordEvent(type, value) || [];
    if (completed.length > 0) {
      for (var i = 0; i < completed.length; i++) {
        this.runCompletedItems.push(completed[i]);
        if (this.callbacks && typeof this.callbacks.onToast === 'function') {
          this.callbacks.onToast(completed[i]);
        }
      }
      if (this.audio && typeof this.audio.playMissionComplete === 'function') {
        this.audio.playMissionComplete();
      }
    }
    return completed;
  };

  GameEngine.prototype.addFeverCharge = function (baseAmount) {
    if (this.feverTimer > 0) return;
    var bonuses = this.getMetaBonuses();
    this.feverCharge = Math.min(100, this.feverCharge + baseAmount * (bonuses.feverChargeMult || 1));
    if (this.feverCharge >= 100) {
      this.activateFever();
    }
  };

  GameEngine.prototype.activateFever = function () {
    this.feverCharge = 100;
    this.feverTimer = this.FEVER_DURATION;
    this.showSpeech('MŇAU RUSH! ★', 1.35);
    this.addFloatingText(this.cat.x + 24, this.cat.y - 24, 'MŇAU RUSH! ×2', '#ffd95a', 1.5);
    this.spawnConfetti(26);
    if (this.audio) {
      if (typeof this.audio.playFeverStart === 'function') {
        this.audio.playFeverStart();
      } else {
        this.audio.playLevelUp();
      }
    }
    this.recordMetaEvent('fever', 1);
    this.notifyHUD();
  };

  GameEngine.prototype.triggerFever = function () {
    if (this.state !== 'playing') return;
    this.activateFever();
  };

  GameEngine.prototype.showSpeech = function (text, duration) {
    this.speechBubble.text = text;
    this.speechBubble.timer = duration || 1.1;
  };

  GameEngine.prototype.getComboMultiplier = function () {
    if (this.combo >= 10) return 4;
    if (this.combo >= 6) return 3;
    if (this.combo >= 3) return 2;
    return 1;
  };

  GameEngine.prototype.setSkin = function (skinId) {
    for (var i = 0; i < WARDROBE_SKINS.length; i++) {
      if (WARDROBE_SKINS[i].id === skinId && this.lifetimeMice >= WARDROBE_SKINS[i].cost) {
        this.catSkin = skinId;
        saveStorage(SKIN_KEY, skinId);
        this.notifyHUD();
        return true;
      }
    }
    return false;
  };

  GameEngine.prototype.setAccessory = function (accId) {
    for (var i = 0; i < WARDROBE_ACCESSORIES.length; i++) {
      if (WARDROBE_ACCESSORIES[i].id === accId && this.lifetimeMice >= WARDROBE_ACCESSORIES[i].cost) {
        this.catAccessory = accId;
        saveStorage(ACC_KEY, accId);
        this.notifyHUD();
        return true;
      }
    }
    return false;
  };

  GameEngine.prototype.getWardrobeState = function () {
    return {
      lifetimeMice: this.lifetimeMice,
      skin: this.catSkin,
      accessory: this.catAccessory,
      skins: WARDROBE_SKINS,
      accessories: WARDROBE_ACCESSORIES
    };
  };

  GameEngine.prototype.showLevelBanner = function (levelNum, name, subtitle, duration) {
    this.levelBannerTitle = 'LEVEL ' + levelNum + ' • ' + (name || '');
    this.levelBannerSubtitle = subtitle || '';
    this.levelBannerDuration = duration || 1.8;
    this.levelBannerTimer = this.levelBannerDuration;
  };

  GameEngine.prototype.checkBestScore = function () {
    var current = Math.floor(this.score);
    if (current > this.bestScore) {
      this.bestScore = current;
      this.isNewRecord = true;
      saveBestScore(this.bestScore);
    }
  };

  GameEngine.prototype.update = function (dt) {
    this.time += dt;

    if (this.state === 'start') {
      // Gentle living background on start screen
      this.scrollX += 48 * dt;
      this.cat.y = this.getGroundY() - this.cat.h;
      return;
    }

    if (this.state !== 'playing') {
      // Still animate particles gently on gameover
      if (this.state === 'gameover') {
        this.updateParticles(dt);
        this.updateFloatingTexts(dt);
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      return;
    }

    // Peaceful Developer 50-Country Tour Showcase Mode (no obstacles, no saving/unlocking)
    if (this.devTourActive) {
      var devSpeed = 240;
      this.currentSpeed = devSpeed;
      this.scrollX += devSpeed * dt;
      this.cat.y = this.getGroundY() - this.cat.h;
      this.cat.vy = 0;
      this.cat.onGround = true;
      this.cat.invulnTimer = 0;

      if (this.biomeSplitX > 0) {
        this.biomeSplitX = Math.max(0, this.biomeSplitX - 285 * dt);
        if (this.biomeSplitX <= 0) {
          this.prevConfig = null;
        }
      }
      if (this.levelBannerTimer > 0) {
        this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
      }

      if (!this.devTourPaused) {
        this.devTourTimer += dt;
        if (this.devTourTimer >= this.DEV_TOUR_STEP_SEC) {
          var maxL = (this.biomes && Array.isArray(this.biomes.LEVELS)) ? this.biomes.LEVELS.length : 51;
          if (this.level >= maxL) {
            this.devTourStep(-(maxL - 1));
          } else {
            this.devTourStep(1);
          }
        }
      }

      this.notifyHUD();
      return;
    }

    // Special Cozy Cat House Reunion Cutscene update (Level 5 -> Level 6)
    if (this.reunion.active) {
      if (this.reunion.awaitingChoice) {
        this.currentSpeed = 0;
        this.updateParticles(dt);
        this.updateFloatingTexts(dt);
        return;
      }

      this.reunion.timer += dt;
      var rGroundY = this.getGroundY();
      this.cat.y = rGroundY - this.cat.h;
      this.cat.vy = 0;
      this.cat.onGround = true;

      var appDur = this.reunion.approachDuration || 2.35;
      var targetHouseX = this.cat.x + 42;

      if (this.reunion.timer < appDur) {
        // Phase 1: Cat House glides smoothly across calm empty landscape as cat slows down!
        var p = Math.min(1, this.reunion.timer / appDur);
        var easeOut = 1 - (1 - p) * (1 - p);
        var prevHouseX = this.reunion.houseX;
        this.reunion.houseX = this.reunion.startHouseX + (targetHouseX - this.reunion.startHouseX) * easeOut;
        this.reunion.tomcatX = this.reunion.houseX + 26;
        var moved = Math.max(0, prevHouseX - this.reunion.houseX);
        this.scrollX += moved;
        this.currentSpeed = dt > 0 ? moved / dt : 0;
      } else {
        // Phase 2: Calm pause right in front of the Cat House with 1 tiny floating heart!
        this.reunion.houseX = targetHouseX;
        this.reunion.tomcatX = targetHouseX + 26;
        this.currentSpeed = 0;
        if (!this.reunion.bonusAwarded) {
          this.reunion.bonusAwarded = true;
          this.score += 500;
          this.checkBestScore();
          this.showLevelBanner(
            5,
            'Setkání v domečku!',
            'Potkali jste se u domečku! (+500 bodů)',
            1.8
          );
          this.addFloatingText(this.cat.x + 42, this.cat.y - 24, '+500 ★', '#ffd95a', 1.5);
          this.recordMetaEvent('reunion', 1);
          if (this.audio) {
            if (typeof this.audio.playReunion === 'function') {
              this.audio.playReunion();
            } else {
              this.audio.playLevelUp();
            }
          }
        }

        // Interactive Tomcat Choice at the heart moment (appDur + 1.0s)
        if (this.reunion.timer >= appDur + 1.0 && !this.reunion.choiceHandled) {
          var pref = (this.meta && typeof this.meta.getTomcatPreference === 'function')
            ? this.meta.getTomcatPreference()
            : 'ask';
          if (pref === 'always_yes') {
            this.reunion.choiceHandled = true;
            this.reunion.chosenWithTomcat = true;
          } else if (pref === 'always_no') {
            this.reunion.choiceHandled = true;
            this.reunion.chosenWithTomcat = false;
          } else {
            this.reunion.awaitingChoice = true;
            if (this.callbacks && typeof this.callbacks.onTomcatChoice === 'function') {
              this.callbacks.onTomcatChoice();
            }
            this.notifyHUD();
            return;
          }
        }
      }

      if (this.levelBannerTimer > 0) this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.notifyHUD();

      if (this.reunion.timer >= this.reunion.duration) {
        this.completeTomcatReunion(this.reunion.chosenWithTomcat);
      }
      return;
    }

    // Secret Alpine Skiing Easter Egg update
    if (this.skiTimer > 0) {
      this.updateSkiMode(dt);
      return;
    }

    // Secret Turkey Hot Air Balloon Easter Egg update
    if (this.balloonTimer > 0) {
      this.updateBalloonMode(dt);
      return;
    }

    // Secret Coastal Ocean Surfing Easter Egg update
    if (this.surfTimer > 0) {
      this.updateSurfMode(dt);
      return;
    }

    if (this.easterEggCooldown > 0) {
      this.easterEggCooldown = Math.max(0, this.easterEggCooldown - dt);
    }

    var targetSpeed = this.config.speed || 235;
    this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(1, dt * 3.5);
    var speed = this.currentSpeed;
    var groundY = this.getGroundY();

    // Underground Corridor countdown
    if (this.undergroundTimer > 0) {
      this.undergroundTimer = Math.max(0, this.undergroundTimer - dt);
      if (this.undergroundTimer === 0) {
        this.exitUnderground();
      }
    }

    // Scroll & distance score (×2 during Mňau Rush!)
    this.scrollX += speed * dt;
    var feverMult = this.feverTimer > 0 ? 2 : 1;
    this.score += ((speed * dt) / 36) * feverMult;
    this.checkBestScore();

    // Natural horizontal world-seam wipe at a CONSTANT pleasant speed across all levels!
    if (this.biomeSplitX > 0) {
      this.biomeSplitX = Math.max(0, this.biomeSplitX - 285 * dt);
      if (this.biomeSplitX <= 0) {
        this.prevConfig = null;
      }
    }

    // Mňau Rush (Fever Mode) countdown & rainbow-gold trail (and slow decay when not active)
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.feverCharge = (this.feverTimer / this.FEVER_DURATION) * 100;
      if (Math.random() < 0.75) {
        this.particles.push({
          x: this.cat.x + 6 + randRange(-4, 6),
          y: this.cat.y + randRange(8, this.cat.h - 8),
          vx: -speed * 0.45 + randRange(-30, 10),
          vy: randRange(-25, 25),
          size: Math.floor(randRange(4, 8)),
          color: pickRandom(CONFETTI_COLORS),
          life: randRange(0.24, 0.42),
          maxLife: 0.42,
          gravity: 10
        });
      }
    } else if (this.feverCharge > 0) {
      this.feverCharge = Math.max(0, this.feverCharge - 1.1 * dt);
    }

    // Timers
    if (this.cat.invulnTimer > 0) {
      this.cat.invulnTimer = Math.max(0, this.cat.invulnTimer - dt);
    }
    if (this.cat.hurtAnimTimer > 0) {
      this.cat.hurtAnimTimer = Math.max(0, this.cat.hurtAnimTimer - dt);
    }
    if (this.cat.dropThroughTimer > 0) {
      this.cat.dropThroughTimer = Math.max(0, this.cat.dropThroughTimer - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.levelBannerTimer > 0) {
      this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 0;
      }
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    }
    if (this.speechBubble.timer > 0) {
      this.speechBubble.timer = Math.max(0, this.speechBubble.timer - dt);
    }

    // Move platforms, bounce pads & underground burrows first so landing checks use up-to-date X
    this.updatePlatforms(dt, speed);
    this.updateBouncePads(dt, speed);
    this.updateBurrows(dt, speed);

    // Cat physics (or smooth Golden Butterfly Flight up to the Sky Cloud Runway!)
    var wasOnGround = this.cat.onGround;
    var prevBottom = this.cat.y + this.cat.h;

    if (this.butterflyCarryTimer > 0) {
      this.butterflyCarryTimer = Math.max(0, this.butterflyCarryTimer - dt);
      var flyProg = 1 - (this.butterflyCarryTimer / 1.0);
      var easeOut = 1 - (1 - flyProg) * (1 - flyProg);
      this.cat.y = this.butterflyCarryStartY + (this.butterflyCarryTargetY - this.butterflyCarryStartY) * easeOut;
      this.cat.vy = 0;
      this.cat.onGround = false;
      this.cat.onPlatform = null;
      this.cat.jumpsUsed = 0;
      if (Math.random() < 0.75) {
        this.particles.push({
          x: this.cat.x + randRange(6, this.cat.w - 6),
          y: this.cat.y + this.cat.h - 4,
          vx: -speed * 0.35 + randRange(-20, 10),
          vy: randRange(15, 55),
          size: Math.floor(randRange(4, 7)),
          color: Math.random() < 0.5 ? '#ffd95a' : '#fff7c2',
          life: 0.38,
          maxLife: 0.38,
          gravity: 30
        });
      }
    } else {
      if (this.cat.onGround) {
        this.cat.coyoteTimer = this.COYOTE_TIME;
      } else if (this.cat.coyoteTimer > 0) {
        this.cat.coyoteTimer = Math.max(0, this.cat.coyoteTimer - dt);
      }

      if (this.cat.jumpBufferTimer > 0) {
        this.cat.jumpBufferTimer = Math.max(0, this.cat.jumpBufferTimer - dt);
      }

      var grav = this.cat.vy > 0 ? this.GRAVITY * this.FALL_GRAVITY_MULT : this.GRAVITY;
      this.cat.vy += grav * dt;
      this.cat.y += this.cat.vy * dt;

      var newBottom = this.cat.y + this.cat.h;
      var landedPlatform = null;

      // One-way platform landing check (only while falling and not dropping through)
      if (this.cat.vy >= 0 && this.cat.dropThroughTimer <= 0) {
        var catLeft = this.cat.x + 12;
        var catRight = this.cat.x + this.cat.w - 12;
        for (var pIdx = 0; pIdx < this.platforms.length; pIdx++) {
          var plat = this.platforms[pIdx];
          if (catRight > plat.x + 4 && catLeft < plat.x + plat.w - 4) {
            if (prevBottom <= plat.y + 12 && newBottom >= plat.y) {
              landedPlatform = plat;
              break;
            }
          }
        }
      }

      // Check if cat is directly over an open ground hole (if so, she falls right into it!)
      var overOpenHole = false;
      if (this.undergroundTimer <= 0 && this.burrows.length > 0) {
        var catCenterX = this.cat.x + this.cat.w * 0.5;
        for (var bh = 0; bh < this.burrows.length; bh++) {
          var hole = this.burrows[bh];
          if (catCenterX >= hole.x + 12 && catCenterX <= hole.x + hole.w - 12) {
            overOpenHole = true;
            break;
          }
        }
      }

      if (landedPlatform) {
        this.cat.y = landedPlatform.y - this.cat.h;
        this.cat.vy = 0;
        if (!wasOnGround) {
          this.spawnDust(this.cat.x + this.cat.w * 0.5, landedPlatform.y, 5, landedPlatform.tier === 'sky' ? '#ffffff' : '#e8dcc5');
        }
        this.cat.onGround = true;
        this.cat.onPlatform = landedPlatform;
        this.cat.jumpsUsed = 0;
        this.cat.coyoteTimer = this.COYOTE_TIME;

        if (this.cat.jumpBufferTimer > 0) {
          this.tryExecuteJump();
        }
      } else if (!overOpenHole && this.cat.y + this.cat.h >= groundY) {
        this.cat.y = groundY - this.cat.h;
        this.cat.vy = 0;
        if (!wasOnGround) {
          this.spawnDust(this.cat.x + this.cat.w * 0.5, groundY, 5, '#e8dcc5');
        }
        this.cat.onGround = true;
        this.cat.onPlatform = null;
        this.cat.jumpsUsed = 0;
        this.cat.coyoteTimer = this.COYOTE_TIME;

        // Consume buffered jump immediately on landing
        if (this.cat.jumpBufferTimer > 0) {
          this.tryExecuteJump();
        }
      } else {
        this.cat.onGround = false;
        this.cat.onPlatform = null;
        // Cat actually fell down into the open ground hole -> enter Underground Tunnel!
        if (overOpenHole && this.cat.y + this.cat.h >= groundY + 34) {
          this.enterUnderground();
        }
      }

      // Check bounce pads
      this.checkBouncePadCollisions();
    }

    // Prevent flying above canvas top
    if (this.cat.y < 10) {
      this.cat.y = 10;
      if (this.cat.vy < 0) this.cat.vy = 0;
    }

    // Spawn multi-path routes, burrows & butterflies only on the surface
    if (this.undergroundTimer <= 0) {
      this.routeTimer -= dt;
      if (this.routeTimer <= 0) {
        this.spawnRouteSet();
      }

      this.burrowTimer -= dt;
      if (this.burrowTimer <= 0) {
        this.spawnBurrow();
      }

      this.butterflyTimer -= dt;
      if (this.butterflyTimer <= 0) {
        this.spawnButterfly();
      }

      // Shared cooldown ensures Easter eggs stay rare and never crowd each other
      if (this.easterEggCooldown <= 0) {
        // STRICT: Secret Ski collectible ONLY spawns in mountain countries!
        if (this.config && this.config.isMountain === true) {
          this.skiSpawnTimer -= dt;
          if (this.skiSpawnTimer <= 0) {
            this.spawnSkiItem();
          }
        }

        // STRICT: Secret Hot Air Balloon collectible ONLY spawns in Turkey ('TR')!
        if (this.easterEggCooldown <= 0 && this.config && this.config.countryCode === 'TR') {
          this.balloonSpawnTimer -= dt;
          if (this.balloonSpawnTimer <= 0) {
            this.spawnBalloonItem();
          }
        }

        // STRICT: Secret Surfboard collectible ONLY spawns in coastal countries!
        if (this.easterEggCooldown <= 0 && this.config && this.config.isCoastal === true) {
          this.surfSpawnTimer -= dt;
          if (this.surfSpawnTimer <= 0) {
            this.spawnSurfItem();
          }
        }
      }
    }

    // Spawn obstacles
    this.obstacleTimer -= dt;
    if (this.obstacleTimer <= 0) {
      this.spawnObstacle();
    }

    // Spawn mini mice
    this.mouseTimer -= dt;
    if (this.mouseTimer <= 0) {
      this.spawnMouseGroup();
    }

    // Spawn power-ups (milk bowl / yarn ball)
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this.spawnPowerup();
    }

    // Update Tomcat partner trail (smoothly mirrors cat jumps & landings!)
    if (this.tomcat.active) {
      this.catTrail.push({ y: this.cat.y, vy: this.cat.vy, onGround: this.cat.onGround });
      if (this.catTrail.length > 13) {
        var sample = this.catTrail.shift();
        this.tomcat.y = sample.y;
        this.tomcat.vy = sample.vy;
        this.tomcat.onGround = sample.onGround;
      }
      this.tomcat.x = this.cat.x - 62;
    }

    // Update obstacles & check collisions
    this.updateObstacles(dt, speed);

    // Update mini mice, power-ups, butterflies & ski items (guard in case Level 5 reunion starts mid-loop!)
    this.updateMice(dt, speed);
    if (this.reunion.active) {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.notifyHUD();
      return;
    }
    this.updatePowerups(dt, speed);
    this.updateButterflies(dt, speed);
    this.updateSkiItems(dt, speed);
    this.updateBalloonItems(dt, speed);
    this.updateSurfItems(dt, speed);

    // Update particles & floating texts
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Notify HUD (score ticks smoothly)
    this.notifyHUD();
  };

  GameEngine.prototype.spawnObstacle = function () {
    var cfg = this.config;
    var speed = cfg.speed || 270;
    var groundY = this.getGroundY();

    // Ensure guaranteed jumpable horizontal spacing (tighter & more exciting from Level 10+!)
    var minGapPx = this.level >= 10
      ? Math.max(285, speed * 0.82)
      : Math.max(340, speed * 1.02);
    var rightmostX = -9999;
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (o.x + o.w > rightmostX) rightmostX = o.x + o.w;
    }
    var spawnX = Math.max(this.width + 32, rightmostX + minGapPx);
    var maxObsW = 62;

    // Strict ±150px safe exclusion zone around EVERY bounce pad
    for (var bp = 0; bp < this.bouncePads.length; bp++) {
      var pad = this.bouncePads[bp];
      if (spawnX + maxObsW > pad.x - 150 && spawnX < pad.x + pad.w + 150) {
        this.obstacleTimer = 0.55;
        return;
      }
    }
    // Strict ±175px safe exclusion zone around EVERY burrow / cellar hole
    for (var br = 0; br < this.burrows.length; br++) {
      var hole = this.burrows[br];
      if (spawnX + maxObsW > hole.x - 175 && spawnX < hole.x + hole.w + 175) {
        this.obstacleTimer = 0.55;
        return;
      }
    }

    // Calm underground tunnel obstacles (sparse low box/mushroom only, zero aerial)
    if (this.undergroundTimer > 0) {
      var uType = Math.random() < 0.5 ? 'mushroom' : 'box';
      var uDims = OBSTACLE_DIMS[uType];
      this.obstacles.push({
        type: uType,
        x: spawnX,
        y: groundY - uDims.h,
        w: uDims.w,
        h: uDims.h,
        aerial: false,
        speedMult: 1,
        nearMissed: false
      });
      this.lastObstacleWasAerial = false;
      this.obstacleTimer = randRange(2.2, 3.0);
      return;
    }

    var useAerial = (
      !this.lastObstacleWasAerial &&
      cfg.aerialObstacles &&
      cfg.aerialObstacles.length > 0 &&
      Math.random() < (cfg.aerialChance || 0)
    );
    this.lastObstacleWasAerial = !!useAerial;

    if (useAerial) {
      var aType = pickRandom(cfg.aerialObstacles);
      var aDims = OBSTACLE_DIMS[aType] || { w: 48, h: 34, aerial: true };
      // Two fair aerial altitudes: low-jumpable or runnable-underneath
      var highFlight = Math.random() < 0.55;
      var baseY = highFlight
        ? groundY - aDims.h - randRange(74, 108)
        : groundY - aDims.h - randRange(34, 52);

      this.obstacles.push({
        type: aType,
        x: spawnX,
        y: baseY,
        baseY: baseY,
        w: aDims.w,
        h: aDims.h,
        aerial: true,
        speedMult: 1.08,
        bobPhase: Math.random() * Math.PI * 2,
        bobAmp: 7,
        nearMissed: false
      });

      // Optionally place a mouse underneath a high-flying aerial obstacle
      if (highFlight && Math.random() < 0.45) {
        this.spawnSingleMouse(spawnX + aDims.w * 0.25, groundY - 26);
      }
    } else {
      var gType = pickRandom(cfg.groundObstacles) || 'box';
      var gDims = OBSTACLE_DIMS[gType] || { w: 46, h: 46, aerial: false };
      var firstObs = {
        type: gType,
        x: spawnX,
        y: groundY - gDims.h,
        w: gDims.w,
        h: gDims.h,
        aerial: false,
        speedMult: 1,
        nearMissed: false
      };
      this.obstacles.push(firstObs);

      var totalWidth = gDims.w;

      // Cute arc of 2-3 mice over a ground obstacle!
      if (Math.random() < 0.34) {
        var centerX = spawnX + totalWidth * 0.5;
        var peakY = groundY - Math.max(gDims.h + 62, 112);
        this.spawnSingleMouse(centerX - 42, peakY + 22);
        this.spawnSingleMouse(centerX - 14, peakY);
        if (Math.random() < 0.6) {
          this.spawnSingleMouse(centerX + 16, peakY + 22);
        }
      }
    }

    var minI = cfg.spawnIntervalMin || 1.25;
    var maxI = cfg.spawnIntervalMax || 2.1;
    this.obstacleTimer = randRange(minI, maxI);
  };

  GameEngine.prototype.spawnSingleMouse = function (x, y, forceGolden) {
    var bonuses = this.getMetaBonuses();
    var goldenChance = ((this.config && this.config.goldenMouseChance) || 0.14) + (bonuses.goldenChanceBonus || 0);
    var isGolden = forceGolden === true ? true : (Math.random() < goldenChance);
    this.mice.push({
      x: x,
      y: y,
      baseY: y,
      w: 38,
      h: 26,
      isGolden: isGolden,
      phase: Math.random() * Math.PI * 2,
      collected: false
    });
  };

  // --- Multi-Path Routes (Sky Clouds, Mid Bridges, Bounce Pads) ---

  GameEngine.prototype.updatePlatforms = function (dt, speed) {
    for (var i = this.platforms.length - 1; i >= 0; i--) {
      var p = this.platforms[i];
      p.x -= speed * dt;
      if (p.x + p.w < -80) {
        if (this.cat.onPlatform === p) {
          this.cat.onPlatform = null;
        }
        this.platforms.splice(i, 1);
      }
    }
  };

  GameEngine.prototype.updateBouncePads = function (dt, speed) {
    for (var i = this.bouncePads.length - 1; i >= 0; i--) {
      var b = this.bouncePads[i];
      b.x -= speed * dt;
      if (b.bounceAnim > 0) {
        b.bounceAnim = Math.max(0, b.bounceAnim - dt * 3.5);
      }
      if (b.x + b.w < -60) {
        this.bouncePads.splice(i, 1);
      }
    }
  };

  GameEngine.prototype.checkBouncePadCollisions = function () {
    if (this.cat.vy < -150) return;
    var catFeetBox = {
      x: this.cat.x + 8,
      y: this.cat.y + this.cat.h - 14,
      w: this.cat.w - 16,
      h: 16
    };
    for (var i = 0; i < this.bouncePads.length; i++) {
      var b = this.bouncePads[i];
      var padBox = { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 6 };
      if (this.rectsOverlap(catFeetBox, padBox)) {
        this.cat.vy = -960;
        this.cat.onGround = false;
        this.cat.onPlatform = null;
        this.cat.jumpsUsed = 1; // Still allows 1 mid-air double jump to steer onto high clouds!
        this.cat.dropThroughTimer = 0;
        b.bounceAnim = 1;
        this.spawnSparkles(b.x + b.w * 0.5, b.y, 14, '#66f7ff');
        this.addFloatingText(b.x + b.w * 0.5, b.y - 16, 'VZHŮRU! ☁', '#66f7ff', 0.95);
        this.recordMetaEvent('bounce', 1);
        if (this.audio && typeof this.audio.playBounce === 'function') {
          this.audio.playBounce();
        } else if (this.audio) {
          this.audio.playDoubleJump();
        }
        break;
      }
    }
  };

  GameEngine.prototype.spawnBurrow = function () {
    var groundY = this.getGroundY();
    var spawnX = this.width + 90;
    var holeW = 72;
    var safe = false;
    var guard = 0;
    while (!safe && guard < 12) {
      safe = true;
      guard++;
      for (var i = 0; i < this.obstacles.length; i++) {
        var o = this.obstacles[i];
        if (spawnX + holeW > o.x - 190 && spawnX < o.x + o.w + 190) {
          spawnX = o.x + o.w + 195;
          safe = false;
        }
      }
      for (var j = 0; j < this.bouncePads.length; j++) {
        var bp = this.bouncePads[j];
        if (spawnX + holeW > bp.x - 160 && spawnX < bp.x + bp.w + 160) {
          spawnX = bp.x + bp.w + 165;
          safe = false;
        }
      }
    }
    this.burrows.push({
      x: spawnX,
      y: groundY,
      w: 84,
      h: this.height - groundY
    });
    this.burrowTimer = randRange(14.5, 18.5);
  };

  GameEngine.prototype.updateBurrows = function (dt, speed) {
    for (var i = this.burrows.length - 1; i >= 0; i--) {
      this.burrows[i].x -= speed * dt;
      if (this.burrows[i].x + this.burrows[i].w < -80) {
        this.burrows.splice(i, 1);
      }
    }
  };

  GameEngine.prototype.checkBurrowCollisions = function (wasOnGround) {
    if (this.undergroundTimer > 0 || this.burrows.length === 0) return;
    var catCx = this.cat.x + this.cat.w * 0.5;
    var catBottom = this.cat.y + this.cat.h;
    var groundY = this.getGroundY();

    for (var i = 0; i < this.burrows.length; i++) {
      var b = this.burrows[i];
      if (catCx >= b.x + 4 && catCx <= b.x + b.w - 4 && catBottom >= groundY - 12) {
        var pressedDrop = this.cat.dropThroughTimer > 0;
        var landedOnHatch = !wasOnGround && this.cat.onGround;
        if (pressedDrop || landedOnHatch) {
          this.enterUnderground();
          return;
        }
      }
    }
  };

  GameEngine.prototype.spawnRouteSet = function () {
    var groundY = this.getGroundY();
    var style = (this.config && this.config.platformStyle) ? this.config.platformStyle : 'meadow';
    var startX = this.width + 70;

    // Avoid overlapping existing platforms
    for (var i = 0; i < this.platforms.length; i++) {
      var ex = this.platforms[i];
      if (ex.x + ex.w + 90 > startX) {
        startX = ex.x + ex.w + 90;
      }
    }

    // Pick a route type different from the last one for fun variety
    var pattern = Math.floor(Math.random() * 3);
    if (pattern === this.lastRouteType) {
      pattern = (pattern + 1) % 3;
    }
    this.lastRouteType = pattern;

    if (pattern === 0) {
      // Pattern 0: Bridge Split (choose Mid Bridge OR Ground Path below)
      var midY = groundY - 122;
      var bridgeW = 260;
      this.platforms.push({ x: startX, y: midY, w: bridgeW, h: 20, tier: 'mid', style: style });
      // Mice along upper bridge
      this.spawnSingleMouse(startX + 44, midY - 36);
      this.spawnSingleMouse(startX + 112, midY - 36);
      this.spawnSingleMouse(startX + 180, midY - 36);
      // Tempting mice on lower ground path (can drop down to grab!)
      this.spawnSingleMouse(startX + 82, groundY - 30);
      this.spawnSingleMouse(startX + 150, groundY - 30, true);
    } else if (pattern === 1) {
      // Pattern 1: Sky Cloud Route ("Cesta do nebes!") with Bounce Pad
      var skyY1 = groundY - 228;
      var skyY2 = groundY - 252;
      this.bouncePads.push({ x: startX, y: groundY - 20, w: 46, h: 20, bounceAnim: 0 });
      this.platforms.push({ x: startX + 110, y: skyY1, w: 190, h: 20, tier: 'sky', style: style });
      this.platforms.push({ x: startX + 350, y: skyY2, w: 200, h: 20, tier: 'sky', style: style });
      // Rewarding mice trail in the clouds + golden mouse at the peak!
      this.spawnSingleMouse(startX + 145, skyY1 - 38);
      this.spawnSingleMouse(startX + 215, skyY1 - 38);
      this.spawnSingleMouse(startX + 395, skyY2 - 38);
      this.spawnSingleMouse(startX + 468, skyY2 - 42, true);
    } else {
      // Pattern 2: Stepping Stairs up to the Sky (Ground -> Mid Bridge -> Sky Cloud)
      var stepMidY = groundY - 112;
      var stepSkyY = groundY - 216;
      this.platforms.push({ x: startX, y: stepMidY, w: 175, h: 20, tier: 'mid', style: style });
      this.platforms.push({ x: startX + 225, y: stepSkyY, w: 220, h: 20, tier: 'sky', style: style });
      this.spawnSingleMouse(startX + 64, stepMidY - 36);
      this.spawnSingleMouse(startX + 265, stepSkyY - 38);
      this.spawnSingleMouse(startX + 335, stepSkyY - 40, true);
      // Optional lower ground mouse if player drops down
      this.spawnSingleMouse(startX + 290, groundY - 30);
    }

    this.routeTimer = randRange(5.0, 7.0);
  };

  // --- Power-Ups & Secret Golden Butterfly ---

  GameEngine.prototype.spawnPowerup = function () {
    var groundY = this.getGroundY();
    var kind = (this.lives < this.maxLives && Math.random() < 0.65) ? 'milk' : 'yarn';
    var y = groundY - randRange(54, 128);
    this.powerups.push({
      kind: kind,
      x: this.width + 60,
      y: y,
      baseY: y,
      w: 36,
      h: 30,
      phase: Math.random() * Math.PI * 2
    });
    var bonuses = this.getMetaBonuses();
    this.powerupTimer = randRange(12.5, 17.5) * (bonuses.powerupFreqMult || 1);
  };

  GameEngine.prototype.updatePowerups = function (dt, speed) {
    var catBox = { x: this.cat.x, y: this.cat.y, w: this.cat.w, h: this.cat.h };
    for (var i = this.powerups.length - 1; i >= 0; i--) {
      var pw = this.powerups[i];
      pw.x -= speed * dt;
      pw.y = pw.baseY + Math.sin(this.time * 4 + pw.phase) * 6;
      if (pw.x + pw.w < -50) {
        this.powerups.splice(i, 1);
        continue;
      }
      if (this.rectsOverlap(catBox, pw)) {
        if (pw.kind === 'milk') {
          if (this.lives < this.maxLives) {
            this.lives += 1;
            this.addFloatingText(pw.x, pw.y - 10, '+1 ♥ MLÍČKO!', '#7af7ff', 1.2);
          } else {
            this.score += 75;
            this.checkBestScore();
            this.addFloatingText(pw.x, pw.y - 10, '+75 MLÍČKO!', '#7af7ff', 1.2);
          }
          this.showSpeech('Mňam!', 1.0);
          this.spawnSparkles(pw.x + 18, pw.y + 15, 12, '#7af7ff');
        } else {
          var bonuses = this.getMetaBonuses();
          this.magnetTimer = bonuses.magnetDuration || 6.5;
          this.hasShield = false;
          this.addFloatingText(pw.x, pw.y - 10, 'MAGNET! 🧶', '#66f7ff', 1.25);
          this.showSpeech('Klubíčko!', 1.0);
          this.spawnSparkles(pw.x + 18, pw.y + 15, 14, '#66f7ff');
        }
        if (this.audio && typeof this.audio.playPowerup === 'function') {
          this.audio.playPowerup();
        }
        this.powerups.splice(i, 1);
        this.notifyHUD();
      }
    }
  };

  GameEngine.prototype.spawnButterfly = function () {
    var groundY = this.getGroundY();
    var style = (this.config && this.config.platformStyle) ? this.config.platformStyle : 'meadow';
    var startX = this.width + 60;
    var skyY = groundY - 228;

    // Butterfly gently flutters ahead and leads to a secret golden sky cloud!
    this.butterflies.push({
      x: startX,
      y: groundY - 135,
      baseY: groundY - 165,
      w: 34,
      h: 24,
      phase: Math.random() * Math.PI * 2
    });

    // Place a secret sky treasure cloud right behind the butterfly
    this.platforms.push({ x: startX + 165, y: skyY, w: 205, h: 20, tier: 'sky', style: style });
    this.spawnSingleMouse(startX + 205, skyY - 40, true);
    this.spawnSingleMouse(startX + 265, skyY - 40, true);
    this.spawnSingleMouse(startX + 320, skyY - 40);

    this.butterflyTimer = randRange(15.5, 22.0);
  };

  GameEngine.prototype.updateButterflies = function (dt, speed) {
    var catBox = { x: this.cat.x - 4, y: this.cat.y - 4, w: this.cat.w + 8, h: this.cat.h + 8 };
    for (var i = this.butterflies.length - 1; i >= 0; i--) {
      var bf = this.butterflies[i];
      bf.x -= speed * 0.88 * dt;
      bf.y = bf.baseY + Math.sin(this.time * 5.2 + bf.phase) * 26;
      if (Math.random() < 0.25) {
        this.particles.push({
          x: bf.x + bf.w * 0.5,
          y: bf.y + bf.h * 0.5,
          vx: randRange(-30, 10),
          vy: randRange(-15, 15),
          size: 4,
          color: '#ffe45c',
          life: 0.35,
          maxLife: 0.35,
          gravity: 20
        });
      }
      if (bf.x + bf.w < -60) {
        this.butterflies.splice(i, 1);
        continue;
      }
      if (this.rectsOverlap(catBox, bf)) {
        var bfPoints = this.feverTimer > 0 ? 200 : 100;
        this.score += bfPoints;
        this.checkBestScore();
        this.addFeverCharge(10);
        this.recordMetaEvent('butterfly', 1);
        this.spawnSparkles(bf.x + 17, bf.y + 12, 16, '#ffd95a');
        this.addFloatingText(bf.x, bf.y - 10, '+' + bfPoints + ' DO NEBES!', '#ffd95a', 1.3);
        this.showSpeech('Do nebes! 🦋', 1.2);
        if (this.audio && typeof this.audio.playButterfly === 'function') {
          this.audio.playButterfly();
        }
        this.butterflies.splice(i, 1);
        this.triggerButterflyFlight();
        this.notifyHUD();
      }
    }
  };

  GameEngine.prototype.spawnMouseGroup = function () {
    var cfg = this.config;
    var groundY = this.getGroundY();
    var spawnX = this.width + 40;

    // Avoid spawning right inside an obstacle
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (Math.abs((o.x + o.w * 0.5) - spawnX) < 70) {
        spawnX += 85;
      }
    }

    // Cozy underground rows of mice when inside the underground corridor
    if (this.undergroundTimer > 0) {
      for (var u = 0; u < 3; u++) {
        this.spawnSingleMouse(spawnX + u * 48, groundY - 28, u === 2 && Math.random() < 0.45);
      }
      this.mouseTimer = randRange(0.9, 1.35);
      return;
    }

    // Choose height tier: ground, low jump arc, or high double-jump arc
    var roll = Math.random();
    if (roll < 0.38) {
      // Ground mouse (or pair)
      this.spawnSingleMouse(spawnX, groundY - 26);
      if (Math.random() < 0.3) {
        this.spawnSingleMouse(spawnX + 46, groundY - 26);
      }
    } else if (roll < 0.76) {
      // Low jump arc (2 or 3 mice)
      var midY = groundY - randRange(88, 112);
      this.spawnSingleMouse(spawnX, midY + 18);
      this.spawnSingleMouse(spawnX + 42, midY);
      if (Math.random() < 0.55) {
        this.spawnSingleMouse(spawnX + 84, midY + 18);
      }
    } else {
      // High double-jump arc (higher chance of golden mouse!)
      var highY = groundY - randRange(158, 184);
      var golden = Math.random() < ((cfg.goldenMouseChance || 0.12) * 1.8);
      this.spawnSingleMouse(spawnX, highY, golden);
      if (Math.random() < 0.45) {
        this.spawnSingleMouse(spawnX + 44, highY + 12);
      }
    }

    var minI = cfg.mouseIntervalMin || 1.15;
    var maxI = cfg.mouseIntervalMax || 1.95;
    this.mouseTimer = randRange(minI, maxI);
  };

  GameEngine.prototype.getCatHitbox = function () {
    var c = this.cat;
    var ix = c.w * this.HITBOX_INSET;
    var iy = c.h * this.HITBOX_INSET;
    return {
      x: c.x + ix,
      y: c.y + iy,
      w: c.w - ix * 2,
      h: c.h - iy * 2
    };
  };

  GameEngine.prototype.rectsOverlap = function (a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  };

  GameEngine.prototype.updateObstacles = function (dt, speed) {
    var catBox = this.getCatHitbox();

    for (var i = this.obstacles.length - 1; i >= 0; i--) {
      var o = this.obstacles[i];
      o.x -= speed * (o.speedMult || 1) * dt;
      if (o.aerial) {
        o.y = o.baseY + Math.sin(this.time * 4.5 + o.bobPhase) * o.bobAmp;
      }

      if (o.x + o.w < -80) {
        this.obstacles.splice(i, 1);
        continue;
      }

      var ox = o.w * this.HITBOX_INSET;
      var oy = o.h * this.HITBOX_INSET;
      var obsBox = {
        x: o.x + ox,
        y: o.y + oy,
        w: o.w - ox * 2,
        h: o.h - oy * 2
      };

      if (this.rectsOverlap(catBox, obsBox)) {
        if (this.feverTimer > 0) {
          // Mňau Rush smashes obstacles away for bonus points!
          this.score += 25;
          this.checkBestScore();
          this.shakeTimer = 0.10;
          this.shakeMagnitude = 3;
          this.spawnSparkles(o.x + o.w * 0.5, o.y + o.h * 0.5, 16, '#ffd95a');
          this.addFloatingText(o.x + o.w * 0.5, o.y - 8, '+25 RUSH!', '#ffd95a', 0.95);
          if (this.audio) {
            if (typeof this.audio.playNearMiss === 'function') {
              this.audio.playNearMiss();
            } else {
              this.audio.playMouse();
            }
          }
          this.obstacles.splice(i, 1);
          continue;
        }
        if (this.cat.invulnTimer <= 0) {
          this.handlePlayerHit();
          if (this.state === 'gameover') return;
        }
      } else if (!o.nearMissed && !this.cat.onGround && this.feverTimer <= 0 && this.cat.invulnTimer <= 0) {
        // Těsný skok! (Near-Miss Bonus when airborne cat skims within ~55px above obstacle)
        var catCx = this.cat.x + this.cat.w * 0.5;
        var catBottom = this.cat.y + this.cat.h;
        if (catCx >= o.x - 4 && catCx <= o.x + o.w + 8 && catBottom <= o.y + 8 && catBottom >= o.y - 55) {
          o.nearMissed = true;
          this.score += 15;
          this.checkBestScore();
          this.addFeverCharge(4);
          this.spawnSparkles(this.cat.x + this.cat.w * 0.5, catBottom, 9, '#7af7ff');
          this.addFloatingText(this.cat.x + this.cat.w * 0.5, this.cat.y - 10, '+15 TĚSNĚ!', '#7af7ff', 0.95);
          if (this.audio && typeof this.audio.playNearMiss === 'function') {
            this.audio.playNearMiss();
          }
          this.recordMetaEvent('nearmiss', 1);
        }
      }
    }
  };

  GameEngine.prototype.handlePlayerHit = function () {
    this.combo = 0;
    this.comboTimer = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.shakeTimer = 0.28;
    this.shakeMagnitude = 8;
    this.spawnHitParticles(this.cat.x + this.cat.w * 0.5, this.cat.y + this.cat.h * 0.5);

    if (this.lives <= 0) {
      this.state = 'gameover';
      this.checkBestScore();
      if (this.meta && typeof this.meta.finishRun === 'function') {
        var finishRes = this.meta.finishRun({
          score: Math.floor(this.score),
          totalMice: this.totalMiceCollected,
          level: this.level,
          maxCombo: this.maxComboThisRun
        });
        var extra = (finishRes && finishRes.newlyCompleted) ? finishRes.newlyCompleted : [];
        if (extra.length > 0) {
          for (var eIdx = 0; eIdx < extra.length; eIdx++) {
            this.runCompletedItems.push(extra[eIdx]);
          }
        }
        this.lastRunReward = {
          earnedCoins: finishRes ? finishRes.earnedCoins : 5,
          totalCoins: finishRes ? finishRes.totalCoins : 0,
          completedItems: this.runCompletedItems.slice(),
          nextGoalNudge: finishRes ? finishRes.nextGoalNudge : ''
        };
      }
      if (this.audio) {
        if (typeof this.audio.stopMusic === 'function') {
          this.audio.stopMusic();
        }
        this.audio.playGameOver();
      }
      this.notifyHUD();
      this.notifyStateChange();
      return;
    }

    this.cat.invulnTimer = 1.4;
    this.cat.hurtAnimTimer = 0.35;
    if (this.cat.onGround) {
      this.cat.vy = -270;
      this.cat.onGround = false;
    }
    this.addFloatingText(this.cat.x + 12, this.cat.y - 10, '-1 ♥', '#ff6b7a', 0.9);
    if (this.audio) this.audio.playHit();
    this.notifyHUD();
  };

  GameEngine.prototype.updateMice = function (dt, speed) {
    // Generous pickup hitbox for mini mice (plus Tomcat partner catches missed mice too!)
    var catPickupBox = {
      x: this.cat.x + 4,
      y: this.cat.y + 4,
      w: this.cat.w - 8,
      h: this.cat.h - 6
    };
    var tomcatBox = this.tomcat.active ? {
      x: this.tomcat.x + 4,
      y: this.tomcat.y + 4,
      w: this.cat.w - 8,
      h: this.cat.h - 6
    } : null;

    var catCx = this.cat.x + this.cat.w * 0.5;
    var catCy = this.cat.y + this.cat.h * 0.5;

    for (var i = this.mice.length - 1; i >= 0; i--) {
      var m = this.mice[i];
      if (!m) continue;
      m.x -= speed * dt;

      // Mouse Magnet pull when Yarn Ball is active!
      if (this.magnetTimer > 0) {
        var mBonuses = this.getMetaBonuses();
        var magRadius = mBonuses.magnetRadius || 220;
        var dx = catCx - (m.x + m.w * 0.5);
        var dy = catCy - (m.y + m.h * 0.5);
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < magRadius && dist > 1) {
          var pull = 440 * dt;
          m.x += (dx / dist) * pull;
          m.y += (dy / dist) * pull;
          m.baseY = m.y;
        }
      }

      // Gentle bobbing for airborne mice
      var groundY = this.getGroundY();
      if (m.baseY < groundY - 36) {
        m.y = m.baseY + Math.sin(this.time * 5 + m.phase) * 4;
      }

      if (m.x + m.w < -60) {
        this.mice.splice(i, 1);
        continue;
      }

      var mBox = { x: m.x - 4, y: m.y - 4, w: m.w + 8, h: m.h + 8 };
      if (this.rectsOverlap(catPickupBox, mBox) || (tomcatBox && this.rectsOverlap(tomcatBox, mBox))) {
        this.mice.splice(i, 1);
        this.collectMouse(m);
        if (this.reunion.active) return;
      }
    }
  };

  GameEngine.prototype.collectMouse = function (mouse) {
    var bonuses = this.getMetaBonuses();
    this.combo += 1;
    if (this.combo > this.maxComboThisRun) {
      this.maxComboThisRun = this.combo;
    }
    this.comboTimer = bonuses.comboWindow || 2.8;
    var mult = this.getComboMultiplier();
    var feverMult = this.feverTimer > 0 ? 2 : 1;

    var basePoints = mouse.isGolden ? 50 : 10;
    var points = basePoints * mult * feverMult;
    var miceValue = mouse.isGolden ? 2 : 1;

    this.score += points;
    this.miceCollected += miceValue;
    this.totalMiceCollected += miceValue;
    this.lifetimeMice += miceValue;
    saveStorage(LIFETIME_MICE_KEY, this.lifetimeMice);
    this.checkBestScore();

    // Charge Mňau Rush (slower, earned!) & record Meta events
    this.addFeverCharge(mouse.isGolden ? 7 : 3);
    this.recordMetaEvent('mice', miceValue);
    if (mouse.isGolden) {
      this.recordMetaEvent('golden', 1);
    }
    if (this.combo >= 3) {
      this.recordMetaEvent('combo', this.combo);
    }

    var totalMult = mult * feverMult;
    var multTag = totalMult > 1 ? (' ×' + totalMult) : '';
    if (this.combo === 3 || this.combo === 6 || this.combo === 10) {
      this.showSpeech('Mňau ×' + mult + '!', 0.95);
    }

    if (mouse.isGolden) {
      this.spawnSparkles(mouse.x + mouse.w * 0.5, mouse.y + mouse.h * 0.5, 16, '#ffd95a');
      this.addFloatingText(mouse.x, mouse.y - 8, '+' + points + ' ★' + multTag, '#ffd95a', 1.15);
      if (this.audio) this.audio.playGoldenMouse();
    } else {
      this.spawnSparkles(mouse.x + mouse.w * 0.5, mouse.y + mouse.h * 0.5, 9, '#ffffff');
      this.addFloatingText(mouse.x, mouse.y - 6, '+' + points + multTag, mult > 1 ? '#7af7ff' : '#ffffff', 0.85);
      if (this.audio) this.audio.playMouse();
    }

    var goal = (this.config && this.config.miceGoal) ? this.config.miceGoal : 36;
    if (this.miceCollected >= goal) {
      if (this.undergroundTimer > 0) {
        this.pendingLevelUp = true;
        this.notifyHUD();
      } else {
        this.pendingLevelUp = false;
        this.advanceLevel();
      }
    } else {
      this.notifyHUD();
    }
  };

  // --- Particles & Floating Text ---

  GameEngine.prototype.spawnDust = function (x, y, count, color) {
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: x + randRange(-12, 12),
        y: y - randRange(2, 6),
        vx: randRange(-75, -15),
        vy: randRange(-65, -15),
        size: Math.floor(randRange(4, 7)),
        color: color || '#eee2c8',
        life: randRange(0.24, 0.42),
        maxLife: 0.42,
        gravity: 220
      });
    }
  };

  GameEngine.prototype.spawnDoubleJumpBurst = function (x, y) {
    for (var i = 0; i < 12; i++) {
      var angle = (Math.PI * 2 * i) / 12;
      var spd = randRange(55, 115);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.65,
        size: Math.floor(randRange(4, 7)),
        color: i % 2 === 0 ? '#ffd95a' : '#ffffff',
        life: randRange(0.26, 0.44),
        maxLife: 0.44,
        gravity: 120
      });
    }
  };

  GameEngine.prototype.spawnSparkles = function (x, y, count, color) {
    for (var i = 0; i < count; i++) {
      var angle = randRange(0, Math.PI * 2);
      var spd = randRange(45, 150);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: Math.floor(randRange(4, 7)),
        color: i % 3 === 0 ? '#ffbe76' : color,
        life: randRange(0.32, 0.58),
        maxLife: 0.58,
        gravity: 260
      });
    }
  };

  GameEngine.prototype.spawnHitParticles = function (x, y) {
    for (var i = 0; i < 16; i++) {
      var angle = randRange(0, Math.PI * 2);
      var spd = randRange(70, 210);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 50,
        size: Math.floor(randRange(4, 8)),
        color: i % 2 === 0 ? '#ff6b7a' : '#ffd95a',
        life: randRange(0.3, 0.55),
        maxLife: 0.55,
        gravity: 420
      });
    }
  };

  GameEngine.prototype.spawnConfetti = function (count) {
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: randRange(40, this.width - 40),
        y: randRange(-40, 120),
        vx: randRange(-95, 95),
        vy: randRange(40, 170),
        size: Math.floor(randRange(5, 9)),
        color: pickRandom(CONFETTI_COLORS),
        life: randRange(1.1, 1.85),
        maxLife: 1.85,
        gravity: 140
      });
    }
  };

  GameEngine.prototype.addFloatingText = function (x, y, text, color, duration) {
    this.floatingTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || '#ffffff',
      life: duration || 0.9,
      maxLife: duration || 0.9
    });
  };

  GameEngine.prototype.updateParticles = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  };

  GameEngine.prototype.updateFloatingTexts = function (dt) {
    for (var i = this.floatingTexts.length - 1; i >= 0; i--) {
      var ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 42 * dt;
    }
  };

  // --- Rendering ---

  GameEngine.prototype.render = function () {
    var ctx = this.ctx;
    var w = this.width;
    var h = this.height;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Screen shake offset on hit
    if (this.shakeTimer > 0) {
      var ratio = this.shakeTimer / 0.28;
      var mag = this.shakeMagnitude * ratio;
      ctx.translate(
        Math.round((Math.random() * 2 - 1) * mag),
        Math.round((Math.random() * 2 - 1) * mag)
      );
    }

    // 0. Special Secret Alpine Skiing Easter Egg Scene!
    if (!this.reunion.active && this.skiTimer > 0) {
      if (this.sprites && typeof this.sprites.drawSkiSlopeScene === 'function') {
        this.sprites.drawSkiSlopeScene(ctx, w, h, this.scrollX, this.time);
      } else {
        ctx.fillStyle = '#e8f5ff';
        ctx.fillRect(0, 0, w, h);
      }

      for (var smIdx = 0; smIdx < this.mice.length; smIdx++) {
        var sm = this.mice[smIdx];
        if (this.sprites && typeof this.sprites.drawMouse === 'function') {
          this.sprites.drawMouse(ctx, Math.round(sm.x), Math.round(sm.y), sm.w, sm.h, sm.isGolden, this.time);
        }
      }

      for (var soIdx = 0; soIdx < this.skiObstacles.length; soIdx++) {
        var so = this.skiObstacles[soIdx];
        if (this.sprites && typeof this.sprites.drawSkiObstacle === 'function') {
          this.sprites.drawSkiObstacle(ctx, Math.round(so.x), Math.round(so.y), so.w, so.h, so.type, this.time);
        }
      }

      var showSkiCat = !(this.cat.invulnTimer > 0 && Math.floor(this.cat.invulnTimer * 14) % 2 !== 0);
      if (this.tomcat.active && this.sprites && typeof this.sprites.drawSkiingCat === 'function') {
        this.sprites.drawSkiingCat(ctx, Math.round(this.tomcat.x), Math.round(this.tomcat.y), this.cat.w, this.cat.h, 'tomcat', 'none', this.time + 0.12);
      }
      if (showSkiCat && this.sprites && typeof this.sprites.drawSkiingCat === 'function') {
        this.sprites.drawSkiingCat(ctx, Math.round(this.cat.x), Math.round(this.cat.y), this.cat.w, this.cat.h, this.catSkin, this.catAccessory, this.time);
      }

      // Particles, floating texts & banner on top of ski slope
      for (var spIdx = 0; spIdx < this.particles.length; spIdx++) {
        var sp = this.particles[spIdx];
        ctx.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 18px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      for (var sfIdx = 0; sfIdx < this.floatingTexts.length; sfIdx++) {
        var sft = this.floatingTexts[sfIdx];
        ctx.globalAlpha = Math.max(0, Math.min(1, sft.life / sft.maxLife));
        ctx.fillStyle = '#090b1a';
        ctx.fillText(sft.text, Math.round(sft.x) + 2, Math.round(sft.y) + 2);
        ctx.fillStyle = sft.color;
        ctx.fillText(sft.text, Math.round(sft.x), Math.round(sft.y));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
      if (this.levelBannerTimer > 0 && this.state === 'playing') {
        this.renderLevelBanner(ctx);
      }
      ctx.restore();
      return;
    }

    // 0b. Special Secret Turkey Hot Air Balloon Easter Egg Scene!
    if (!this.reunion.active && this.balloonTimer > 0) {
      if (this.sprites && typeof this.sprites.drawBalloonSkyScene === 'function') {
        this.sprites.drawBalloonSkyScene(ctx, w, h, this.scrollX, this.time);
      } else {
        ctx.fillStyle = '#ffbe76';
        ctx.fillRect(0, 0, w, h);
      }

      for (var bmIdx = 0; bmIdx < this.mice.length; bmIdx++) {
        var bm = this.mice[bmIdx];
        if (this.sprites && typeof this.sprites.drawMouse === 'function') {
          this.sprites.drawMouse(ctx, Math.round(bm.x), Math.round(bm.y), bm.w, bm.h, bm.isGolden, this.time);
        }
      }

      for (var boIdx = 0; boIdx < this.balloonObstacles.length; boIdx++) {
        var bo = this.balloonObstacles[boIdx];
        if (this.sprites && typeof this.sprites.drawBalloonObstacle === 'function') {
          this.sprites.drawBalloonObstacle(ctx, Math.round(bo.x), Math.round(bo.y), bo.w, bo.h, bo.type, this.time);
        }
      }

      var showBalCat = !(this.cat.invulnTimer > 0 && Math.floor(this.cat.invulnTimer * 14) % 2 !== 0);
      if (showBalCat && this.sprites && typeof this.sprites.drawBalloonCat === 'function') {
        this.sprites.drawBalloonCat(
          ctx,
          Math.round(this.cat.x - 10),
          Math.round(this.cat.y - 26),
          76,
          86,
          this.catSkin,
          this.catAccessory,
          this.time,
          this.tomcat.active
        );
      }

      for (var bp2 = 0; bp2 < this.particles.length; bp2++) {
        var p2 = this.particles[bp2];
        ctx.globalAlpha = Math.max(0, Math.min(1, p2.life / p2.maxLife));
        ctx.fillStyle = p2.color;
        ctx.fillRect(Math.round(p2.x), Math.round(p2.y), p2.size, p2.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 18px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      for (var bf2 = 0; bf2 < this.floatingTexts.length; bf2++) {
        var ft2 = this.floatingTexts[bf2];
        ctx.globalAlpha = Math.max(0, Math.min(1, ft2.life / ft2.maxLife));
        ctx.fillStyle = '#090b1a';
        ctx.fillText(ft2.text, Math.round(ft2.x) + 2, Math.round(ft2.y) + 2);
        ctx.fillStyle = ft2.color;
        ctx.fillText(ft2.text, Math.round(ft2.x), Math.round(ft2.y));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
      if (this.levelBannerTimer > 0 && this.state === 'playing') {
        this.renderLevelBanner(ctx);
      }
      ctx.restore();
      return;
    }

    // 0c. Special Secret Coastal Ocean Surfing Easter Egg Scene!
    if (!this.reunion.active && this.surfTimer > 0) {
      if (this.sprites && typeof this.sprites.drawSurfOceanScene === 'function') {
        this.sprites.drawSurfOceanScene(ctx, w, h, this.scrollX, this.time);
      } else {
        ctx.fillStyle = '#3dc2ec';
        ctx.fillRect(0, 0, w, h);
      }

      for (var sfmIdx = 0; sfmIdx < this.mice.length; sfmIdx++) {
        var sfm = this.mice[sfmIdx];
        if (this.sprites && typeof this.sprites.drawMouse === 'function') {
          this.sprites.drawMouse(ctx, Math.round(sfm.x), Math.round(sfm.y), sfm.w, sfm.h, sfm.isGolden, this.time);
        }
      }

      for (var sfoIdx = 0; sfoIdx < this.surfObstacles.length; sfoIdx++) {
        var sfo = this.surfObstacles[sfoIdx];
        if (this.sprites && typeof this.sprites.drawSurfObstacle === 'function') {
          this.sprites.drawSurfObstacle(ctx, Math.round(sfo.x), Math.round(sfo.y), sfo.w, sfo.h, sfo.type, this.time);
        }
      }

      var showSurfCat = !(this.cat.invulnTimer > 0 && Math.floor(this.cat.invulnTimer * 14) % 2 !== 0);
      if (this.tomcat.active && this.sprites && typeof this.sprites.drawSurfingCat === 'function') {
        this.sprites.drawSurfingCat(ctx, Math.round(this.tomcat.x), Math.round(this.tomcat.y), this.cat.w, this.cat.h, 'tomcat', 'none', this.time + 0.12);
      }
      if (showSurfCat && this.sprites && typeof this.sprites.drawSurfingCat === 'function') {
        this.sprites.drawSurfingCat(ctx, Math.round(this.cat.x), Math.round(this.cat.y), this.cat.w, this.cat.h, this.catSkin, this.catAccessory, this.time);
      }

      for (var sp3 = 0; sp3 < this.particles.length; sp3++) {
        var p3 = this.particles[sp3];
        ctx.globalAlpha = Math.max(0, Math.min(1, p3.life / p3.maxLife));
        ctx.fillStyle = p3.color;
        ctx.fillRect(Math.round(p3.x), Math.round(p3.y), p3.size, p3.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 18px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      for (var sf3 = 0; sf3 < this.floatingTexts.length; sf3++) {
        var ft3 = this.floatingTexts[sf3];
        ctx.globalAlpha = Math.max(0, Math.min(1, ft3.life / ft3.maxLife));
        ctx.fillStyle = '#090b1a';
        ctx.fillText(ft3.text, Math.round(ft3.x) + 2, Math.round(ft3.y) + 2);
        ctx.fillStyle = ft3.color;
        ctx.fillText(ft3.text, Math.round(ft3.x), Math.round(ft3.y));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
      if (this.levelBannerTimer > 0 && this.state === 'playing') {
        this.renderLevelBanner(ctx);
      }
      ctx.restore();
      return;
    }

    // 1 & 2. Biome background + ground with natural horizontal world-seam wipe (OR cozy Underground Tunnel / Wine Cellar!)
    if (this.undergroundTimer > 0 && this.sprites && typeof this.sprites.drawUndergroundScene === 'function') {
      if (this.undergroundStyle === 'wine' && typeof this.sprites.drawWineCellarScene === 'function') {
        this.sprites.drawWineCellarScene(ctx, w, h, this.scrollX, this.time);
      } else {
        this.sprites.drawUndergroundScene(ctx, w, h, this.scrollX, this.time);
      }
      // Draw approaching bright sunlit exit shaft during the last 2.2 seconds underground!
      if (this.undergroundTimer <= 2.2) {
        var exitProg = 1 - (this.undergroundTimer / 2.2);
        var exitX = Math.round(w - exitProg * (w - this.cat.x - 10));
        var uGroundY = this.getGroundY();
        ctx.save();
        var beamGrad = ctx.createLinearGradient(0, 0, 0, uGroundY);
        beamGrad.addColorStop(0, 'rgba(255, 245, 190, 0.72)');
        beamGrad.addColorStop(1, 'rgba(255, 235, 150, 0.12)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(exitX, 0, 88, uGroundY);
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(exitX + 6, 0, 76, 10);
        ctx.restore();
      }
    } else {
      if (this.prevConfig && this.biomeSplitX > 0) {
        var sx = Math.round(this.biomeSplitX);
        // Old landscape on the left of the seam
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, sx, h);
        ctx.clip();
        if (typeof this.prevConfig.drawBackground === 'function') {
          this.prevConfig.drawBackground(ctx, w, h, this.scrollX, this.time);
        }
        if (typeof this.prevConfig.drawGround === 'function') {
          this.prevConfig.drawGround(ctx, w, h, this.scrollX, this.time);
        }
        ctx.restore();

        // New landscape scrolling in naturally from the right of the seam
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, 0, w - sx, h);
        ctx.clip();
        if (this.config && typeof this.config.drawBackground === 'function') {
          this.config.drawBackground(ctx, w, h, this.scrollX, this.time);
        }
        if (this.config && typeof this.config.drawGround === 'function') {
          this.config.drawGround(ctx, w, h, this.scrollX, this.time);
        }
        ctx.restore();

        // Soft vertical atmospheric mist feather along the border seam
        var featherW = 54;
        var mistGrad = ctx.createLinearGradient(sx - featherW, 0, sx + featherW, 0);
        mistGrad.addColorStop(0, 'rgba(255, 250, 235, 0)');
        mistGrad.addColorStop(0.5, 'rgba(255, 250, 235, 0.34)');
        mistGrad.addColorStop(1, 'rgba(255, 250, 235, 0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(sx - featherW, 0, featherW * 2, h - 76);
      } else {
        if (this.config && typeof this.config.drawBackground === 'function') {
          this.config.drawBackground(ctx, w, h, this.scrollX, this.time);
        } else {
          ctx.fillStyle = '#1d2654';
          ctx.fillRect(0, 0, w, h);
        }

        if (this.config && typeof this.config.drawGround === 'function') {
          this.config.drawGround(ctx, w, h, this.scrollX, this.time);
        }
      }
    }

    // 2a. Underground Burrow Entrances (on surface ground)
    for (var brIdx = 0; brIdx < this.burrows.length; brIdx++) {
      var br = this.burrows[brIdx];
      if (this.sprites && typeof this.sprites.drawBurrowEntrance === 'function') {
        this.sprites.drawBurrowEntrance(ctx, Math.round(br.x), Math.round(br.y), br.w, br.h, this.time);
      }
    }

    // 2a-bis. Cozy Cat House + Tomcat during Level 5 Reunion Cutscene
    if (this.reunion.active) {
      var rGroundY = this.getGroundY();
      var houseW = 148;
      var houseH = 128;
      if (this.sprites && typeof this.sprites.drawCatHouse === 'function') {
        this.sprites.drawCatHouse(ctx, Math.round(this.reunion.houseX), Math.round(rGroundY - houseH), houseW, houseH, this.time);
      }
      if (this.sprites && typeof this.sprites.drawCat === 'function') {
        this.sprites.drawCat(
          ctx,
          Math.round(this.reunion.tomcatX),
          Math.round(rGroundY - this.cat.h),
          this.cat.w,
          this.cat.h,
          'idle',
          this.time,
          'tomcat',
          'none'
        );
      }
      // ONE single tiny pixel heart gently floating up between the two cats during the calm pause!
      var appDurR = this.reunion.approachDuration || 2.35;
      if (this.reunion.timer >= appDurR && this.sprites && typeof this.sprites.drawHeart === 'function') {
        var heartElapsed = this.reunion.timer - appDurR;
        var hx = Math.round((this.cat.x + this.cat.w + this.reunion.tomcatX) * 0.5) - 8;
        var hy = Math.round(this.cat.y - 10 - heartElapsed * 18);
        this.sprites.drawHeart(ctx, hx, hy, 16, true);
      }
    }

    // 2b. Multi-path Platforms (Mid bridges & Sky cloud paths)
    for (var plIdx = 0; plIdx < this.platforms.length; plIdx++) {
      var pl = this.platforms[plIdx];
      if (this.sprites && typeof this.sprites.drawPlatform === 'function') {
        this.sprites.drawPlatform(ctx, pl.x, pl.y, pl.w, pl.h, pl.tier, pl.style, this.time);
      } else {
        ctx.fillStyle = pl.tier === 'sky' ? '#ffffff' : '#8f5932';
        ctx.fillRect(Math.round(pl.x), Math.round(pl.y), pl.w, pl.h);
      }
    }

    // 2c. Bounce Pads (Spring launch pads to the sky)
    for (var bpIdx = 0; bpIdx < this.bouncePads.length; bpIdx++) {
      var bp = this.bouncePads[bpIdx];
      if (this.sprites && typeof this.sprites.drawBouncePad === 'function') {
        this.sprites.drawBouncePad(ctx, bp.x, bp.y, bp.w, bp.h, this.time, bp.bounceAnim);
      } else {
        ctx.fillStyle = '#ff5ca8';
        ctx.fillRect(Math.round(bp.x), Math.round(bp.y), bp.w, bp.h);
      }
    }

    // 3. Mini mice (drawn with friendly glow)
    for (var i = 0; i < this.mice.length; i++) {
      var m = this.mice[i];
      if (this.sprites && typeof this.sprites.drawMouse === 'function') {
        this.sprites.drawMouse(ctx, Math.round(m.x), Math.round(m.y), m.w, m.h, m.isGolden, this.time);
      } else {
        ctx.fillStyle = m.isGolden ? '#ffd95a' : '#cccccc';
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.w, m.h);
      }
    }

    // 3b. Power-ups (Milk Bowl / Yarn Ball) & Secret Golden Butterfly
    for (var pwIdx = 0; pwIdx < this.powerups.length; pwIdx++) {
      var pw = this.powerups[pwIdx];
      if (this.sprites && typeof this.sprites.drawPowerup === 'function') {
        this.sprites.drawPowerup(ctx, Math.round(pw.x), Math.round(pw.y), pw.w, pw.h, pw.kind, this.time);
      }
    }
    for (var bfIdx = 0; bfIdx < this.butterflies.length; bfIdx++) {
      var bf = this.butterflies[bfIdx];
      if (this.sprites && typeof this.sprites.drawButterfly === 'function') {
        this.sprites.drawButterfly(ctx, Math.round(bf.x), Math.round(bf.y), bf.w, bf.h, this.time);
      }
    }
    for (var skIdx = 0; skIdx < this.skiItems.length; skIdx++) {
      var sk = this.skiItems[skIdx];
      if (this.sprites && typeof this.sprites.drawSkiItem === 'function') {
        this.sprites.drawSkiItem(ctx, Math.round(sk.x), Math.round(sk.y), sk.w, sk.h, this.time);
      }
    }
    for (var blIdx = 0; blIdx < this.balloonItems.length; blIdx++) {
      var bl = this.balloonItems[blIdx];
      if (this.sprites && typeof this.sprites.drawBalloonItem === 'function') {
        this.sprites.drawBalloonItem(ctx, Math.round(bl.x), Math.round(bl.y), bl.w, bl.h, this.time);
      }
    }
    for (var sfIdx = 0; sfIdx < this.surfItems.length; sfIdx++) {
      var sfi = this.surfItems[sfIdx];
      if (this.sprites && typeof this.sprites.drawSurfItem === 'function') {
        this.sprites.drawSurfItem(ctx, Math.round(sfi.x), Math.round(sfi.y), sfi.w, sfi.h, this.time);
      }
    }

    // 4. Obstacles (plus subtle right-edge warning for incoming aerial hazards)
    for (var j = 0; j < this.obstacles.length; j++) {
      var o = this.obstacles[j];
      if (o.aerial && o.x > w - 8 && o.x < w + 240) {
        var warnY = Math.max(24, Math.min(h - 96, Math.round(o.y + o.h * 0.5)));
        ctx.save();
        ctx.fillStyle = 'rgba(255, 65, 90, 0.88)';
        ctx.fillRect(w - 28, warnY - 12, 22, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', w - 17, warnY + 6);
        ctx.restore();
      }
      if (this.sprites && typeof this.sprites.drawObstacle === 'function') {
        this.sprites.drawObstacle(ctx, Math.round(o.x), Math.round(o.y), o.w, o.h, o.type, this.time);
      } else {
        ctx.fillStyle = '#d94c4c';
        ctx.fillRect(Math.round(o.x), Math.round(o.y), o.w, o.h);
      }
    }

    // 5. Cat (with invulnerability blink)
    var showCat = true;
    if (this.cat.invulnTimer > 0 && this.state === 'playing') {
      showCat = Math.floor(this.cat.invulnTimer * 14) % 2 === 0;
    }

    if (showCat) {
      var catState = 'run';
      if (this.state === 'start' || (this.reunion.active && this.reunion.timer >= (this.reunion.approachDuration || 2.35))) {
        catState = 'idle';
      } else if (this.cat.hurtAnimTimer > 0 || this.state === 'gameover') {
        catState = 'hurt';
      } else if (this.butterflyCarryTimer > 0) {
        catState = 'jump';
      } else if (!this.cat.onGround) {
        catState = this.cat.vy < 0 ? 'jump' : 'fall';
      }

      // Ground shadow under cat
      var groundY = this.getGroundY();
      var heightAboveGround = Math.max(0, groundY - (this.cat.y + this.cat.h));
      var shadowScale = Math.max(0.35, 1 - heightAboveGround / 260);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(
        Math.round(this.cat.x + this.cat.w * (1 - shadowScale) * 0.5 + 6),
        Math.round(groundY - 3),
        Math.round((this.cat.w - 12) * shadowScale),
        5
      );

      // 5a. Tomcat Partner running alongside (from Level 6 onwards!)
      if (this.tomcat.active && this.sprites && typeof this.sprites.drawCat === 'function') {
        var tomState = this.tomcat.onGround ? 'run' : (this.tomcat.vy < 0 ? 'jump' : 'fall');
        if (this.state === 'start') tomState = 'idle';
        this.sprites.drawCat(
          ctx,
          Math.round(this.tomcat.x),
          Math.round(this.tomcat.y),
          this.cat.w,
          this.cat.h,
          tomState,
          this.time + 0.14,
          'tomcat',
          'none'
        );
      }

      // 5b. Colorful Rainbow Glow directly on Cat during Mňau Rush (ZERO bubble circles!)
      if (this.sprites && typeof this.sprites.drawCat === 'function') {
        if (this.feverTimer > 0 && this.state === 'playing') {
          var rushHue = Math.floor((this.time * 320) % 360);
          // Colorful prismatic ghost trail behind cat
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.shadowColor = 'hsl(' + ((rushHue + 120) % 360) + ', 100%, 62%)';
          ctx.shadowBlur = 12;
          this.sprites.drawCat(ctx, Math.round(this.cat.x - 14), Math.round(this.cat.y), this.cat.w, this.cat.h, catState, this.time, this.catSkin, this.catAccessory);
          ctx.globalAlpha = 0.45;
          ctx.shadowColor = 'hsl(' + ((rushHue + 60) % 360) + ', 100%, 62%)';
          this.sprites.drawCat(ctx, Math.round(this.cat.x - 7), Math.round(this.cat.y), this.cat.w, this.cat.h, catState, this.time, this.catSkin, this.catAccessory);
          ctx.restore();

          // Glowing rainbow silhouette directly on the cat!
          ctx.save();
          ctx.shadowColor = 'hsl(' + rushHue + ', 100%, 62%)';
          ctx.shadowBlur = 18;
          this.sprites.drawCat(
            ctx,
            Math.round(this.cat.x),
            Math.round(this.cat.y),
            this.cat.w,
            this.cat.h,
            catState,
            this.time,
            this.catSkin,
            this.catAccessory
          );
          ctx.restore();
        } else {
          // Subtle non-circle glint for Magnet (no shield or bubble circle!)
          if (this.magnetTimer > 0 && this.state === 'playing') {
            ctx.save();
            ctx.shadowColor = '#66f7ff';
            ctx.shadowBlur = 8;
            this.sprites.drawCat(
              ctx,
              Math.round(this.cat.x),
              Math.round(this.cat.y),
              this.cat.w,
              this.cat.h,
              catState,
              this.time,
              this.catSkin,
              this.catAccessory
            );
            ctx.restore();
          } else {
            this.sprites.drawCat(
              ctx,
              Math.round(this.cat.x),
              Math.round(this.cat.y),
              this.cat.w,
              this.cat.h,
              catState,
              this.time,
              this.catSkin,
              this.catAccessory
            );
          }
        }
      } else {
        ctx.fillStyle = '#ff9f43';
        ctx.fillRect(Math.round(this.cat.x), Math.round(this.cat.y), this.cat.w, this.cat.h);
      }

      // Draw fluttering Golden Butterfly carrying the cat during Butterfly Flight!
      if (this.butterflyCarryTimer > 0 && this.sprites && typeof this.sprites.drawButterfly === 'function') {
        this.sprites.drawButterfly(
          ctx,
          Math.round(this.cat.x + 14),
          Math.round(this.cat.y - 22 + Math.sin(this.time * 16) * 3),
          34,
          24,
          this.time * 1.6
        );
      }

      // 5c. Cute subtle pixel speech bubble above cat
      if (this.speechBubble.timer > 0 && this.speechBubble.text && this.state === 'playing') {
        ctx.save();
        var bx = Math.round(this.cat.x + this.cat.w * 0.5);
        var by = Math.round(this.cat.y - 24);
        ctx.font = 'bold 13px Consolas, "Courier New", monospace';
        var tw = Math.max(44, Math.round(ctx.measureText(this.speechBubble.text).width) + 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fillRect(bx - Math.round(tw / 2), by - 14, tw, 20);
        ctx.strokeStyle = '#1c2345';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - Math.round(tw / 2), by - 14, tw, 20);
        ctx.fillStyle = '#181c3a';
        ctx.textAlign = 'center';
        ctx.fillText(this.speechBubble.text, bx, by);
        ctx.restore();
      }
    }

    // 6. Particles
    for (var pIdx = 0; pIdx < this.particles.length; pIdx++) {
      var p = this.particles[pIdx];
      var alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 7. Floating score texts
    ctx.font = 'bold 18px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    for (var fIdx = 0; fIdx < this.floatingTexts.length; fIdx++) {
      var ft = this.floatingTexts[fIdx];
      var ftAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.globalAlpha = ftAlpha;
      ctx.fillStyle = '#090b1a';
      ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    // 8. Non-blocking Level Up banner
    if (this.levelBannerTimer > 0 && this.state === 'playing') {
      this.renderLevelBanner(ctx);
    }

    ctx.restore();
  };

  GameEngine.prototype.renderLevelBanner = function (ctx) {
    var t = this.levelBannerTimer;
    var dur = this.levelBannerDuration;
    var fadeIn = Math.min(1, (dur - t) / 0.2);
    var fadeOut = Math.min(1, t / 0.35);
    var alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

    var bannerW = Math.min(460, this.width - 24);
    var bannerH = this.width < 520 ? 64 : 74;
    var bx = Math.round((this.width - bannerW) * 0.5);
    var by = this.width < 520 ? 142 : 52;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Retro banner box
    ctx.fillStyle = 'rgba(15, 19, 46, 0.88)';
    ctx.fillRect(bx, by, bannerW, bannerH);

    ctx.strokeStyle = (this.config && this.config.accentColor) ? this.config.accentColor : '#ffd95a';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, bannerW - 3, bannerH - 3);

    ctx.textAlign = 'center';
    ctx.font = this.width < 520 ? 'bold 16px Consolas, "Courier New", monospace' : 'bold 22px Consolas, "Courier New", monospace';
    ctx.fillStyle = '#ffd95a';
    ctx.fillText(this.levelBannerTitle, this.width * 0.5, by + (this.width < 520 ? 27 : 32));

    if (this.levelBannerSubtitle) {
      ctx.font = this.width < 520 ? '12px Consolas, "Courier New", monospace' : '14px Consolas, "Courier New", monospace';
      ctx.fillStyle = '#e5ebff';
      ctx.fillText(this.levelBannerSubtitle, this.width * 0.5, by + (this.width < 520 ? 48 : 55));
    }

    ctx.restore();
  };

  // --- Notifications & State Inspection ---

  GameEngine.prototype.getState = function () {
    return {
      state: this.state,
      level: this.level,
      countryCode: this.config ? (this.config.countryCode || '') : '',
      isMountain: !!(this.config && this.config.isMountain),
      biomeName: this.config ? this.config.name : '',
      biomeSubtitle: this.config ? this.config.subtitle : '',
      score: Math.floor(this.score),
      bestScore: this.bestScore,
      isNewRecord: this.isNewRecord,
      lives: this.lives,
      maxLives: this.maxLives,
      miceCollected: this.miceCollected,
      miceGoal: this.config ? this.config.miceGoal : 5,
      totalMiceCollected: this.totalMiceCollected,
      lifetimeMice: this.lifetimeMice,
      combo: this.combo,
      comboMult: this.getComboMultiplier(),
      magnetTimer: this.magnetTimer,
      hasShield: this.hasShield,
      feverCharge: Math.round(this.feverCharge),
      feverActive: this.feverTimer > 0,
      feverTimer: this.feverTimer,
      pawCoins: (this.meta && typeof this.meta.getState === 'function') ? this.meta.getState().pawCoins : 0,
      lastRunReward: this.lastRunReward,
      tomcatActive: this.tomcat.active,
      reunionActive: this.reunion.active,
      awaitingTomcatChoice: !!this.reunion.awaitingChoice,
      devTourActive: !!this.devTourActive,
      devTourPaused: !!this.devTourPaused,
      undergroundActive: this.undergroundTimer > 0,
      undergroundStyle: this.undergroundStyle,
      undergroundTimer: this.undergroundTimer,
      pendingLevelUp: !!this.pendingLevelUp,
      isWineRegion: !!(this.config && this.config.isWineRegion),
      isCoastal: !!(this.config && this.config.isCoastal),
      skiActive: this.skiTimer > 0,
      skiTimer: this.skiTimer,
      balloonActive: this.balloonTimer > 0,
      balloonTimer: this.balloonTimer,
      surfActive: this.surfTimer > 0,
      surfTimer: this.surfTimer,
      butterflyCarryActive: this.butterflyCarryTimer > 0,
      catSkin: this.catSkin,
      catAccessory: this.catAccessory,
      cat: {
        x: Math.round(this.cat.x),
        y: Math.round(this.cat.y),
        vy: Math.round(this.cat.vy),
        onGround: this.cat.onGround,
        onPlatform: !!this.cat.onPlatform,
        jumpsUsed: this.cat.jumpsUsed
      },
      obstaclesCount: this.obstacles.length,
      miceCount: this.mice.length,
      platformsCount: this.platforms.length,
      bouncePadsCount: this.bouncePads.length,
      muted: this.audio && typeof this.audio.isMuted === 'function' ? this.audio.isMuted() : false
    };
  };

  GameEngine.prototype.notifyHUD = function () {
    if (this.callbacks && typeof this.callbacks.onHUDUpdate === 'function') {
      this.callbacks.onHUDUpdate(this.getState());
    }
  };

  GameEngine.prototype.notifyStateChange = function () {
    if (this.callbacks && typeof this.callbacks.onStateChange === 'function') {
      this.callbacks.onStateChange(this.getState());
    }
  };

  window.Catto.GameEngine = GameEngine;
})();
