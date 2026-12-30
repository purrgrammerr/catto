(function (global) {
  'use strict';

  global.Catto = global.Catto || {};

  var STORAGE_KEY = 'catto_meta_v2';
  var LEGACY_MICE_KEY = 'catto_lifetime_mice_v1';
  var LEGACY_SKIN_KEY = 'catto_skin_v1';
  var LEGACY_ACC_KEY = 'catto_acc_v1';

  var SKINS = [
    { id: 'ginger', label: 'Zrzka', cost: 0, desc: 'Klasická zrzavá šampionka' },
    { id: 'black', label: 'Černá', cost: 0, desc: 'Tajemná noční kočička' },
    { id: 'white', label: 'Bílá', cost: 140, desc: 'Sněhová princezna' },
    { id: 'calico', label: 'Tříbarevná', cost: 260, desc: 'Kočička pro štěstí' },
    { id: 'siamese', label: 'Siamská', cost: 420, desc: 'Elegantní rychlonožka' },
    { id: 'sakura', label: 'Růžová', cost: 620, desc: 'Kouzelná sakura kočička' },
    { id: 'cosmic', label: 'Vesmírná', cost: 880, desc: 'Hvězdná tulácká srst' },
    { id: 'golden', label: 'Zlatá legenda', cost: 1250, desc: 'Vzácný zlatý kožíšek' }
  ];

  var ACCESSORIES = [
    { id: 'none', label: 'Bez', cost: 0, desc: 'Čistý přírodní styl' },
    { id: 'bow', label: 'Mašlička', cost: 0, desc: 'Roztomilá mašlička' },
    { id: 'crown', label: 'Korunka', cost: 160, desc: 'Královská korunka' },
    { id: 'hat', label: 'Klobouček', cost: 300, desc: 'Stylový klobouček' },
    { id: 'glasses', label: 'Brýle', cost: 460, desc: 'Cool sluneční brýle' },
    { id: 'scarf', label: 'Šála', cost: 650, desc: 'Hřejivá šála do větru' },
    { id: 'star', label: 'Hvězdička', cost: 900, desc: 'Zářící hvězdička štěstí' }
  ];

  var UPGRADES = [
    {
      id: 'magnet',
      label: 'Magnet na myšky',
      desc: 'Prodlužuje trvání a zvětšuje dosah magnetu',
      maxLevel: 5,
      costs: [140, 260, 420, 650, 950]
    },
    {
      id: 'luck',
      label: 'Kočičí štěstí',
      desc: 'Více zlatých myšek a častější bonusy',
      maxLevel: 5,
      costs: [150, 280, 450, 700, 1000]
    },
    {
      id: 'combo',
      label: 'Mňau kombo',
      desc: 'Delší čas na kombo a rychlejší Mňau Rush',
      maxLevel: 5,
      costs: [140, 260, 430, 660, 960]
    },
    {
      id: 'starter',
      label: 'Zlaté tlapky',
      desc: 'Více Tlapek z každého běhu (+20 % / +40 % / +65 %)',
      maxLevel: 3,
      costs: [280, 560, 950]
    }
  ];

  // Czech plural helper: one (1), few (2-4), many (0, 5+)
  function czPlural(n, one, few, many) {
    var abs = Math.abs(Math.floor(n));
    if (abs === 1) return one;
    if (abs >= 2 && abs <= 4) return few;
    return many;
  }

  // Pool of 12 varied Czech missions (hard-earned Tlapky!)
  var MISSION_POOL = [
    {
      templateId: 'mice_small',
      type: 'mice',
      mode: 'add',
      baseTarget: 20,
      step: 8,
      maxTarget: 60,
      baseReward: 12,
      rewardStep: 3,
      makeTitle: function (t) {
        return 'Sesbírej ' + t + ' ' + czPlural(t, 'myšku', 'myšky', 'myšek');
      }
    },
    {
      templateId: 'mice_big',
      type: 'mice',
      mode: 'add',
      baseTarget: 45,
      step: 12,
      maxTarget: 105,
      baseReward: 20,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Uloveno celkem ' + t + ' ' + czPlural(t, 'myška', 'myšky', 'myšek');
      }
    },
    {
      templateId: 'golden_hunt',
      type: 'golden',
      mode: 'add',
      baseTarget: 4,
      step: 2,
      maxTarget: 12,
      baseReward: 18,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Chyť ' + t + ' ' + czPlural(t, 'zlatou myšku', 'zlaté myšky', 'zlatých myšek');
      }
    },
    {
      templateId: 'bounce_sky',
      type: 'bounce',
      mode: 'add',
      baseTarget: 5,
      step: 2,
      maxTarget: 15,
      baseReward: 14,
      rewardStep: 3,
      makeTitle: function (t) {
        return 'Použij ' + t + ' ' + czPlural(t, 'pružinu', 'pružiny', 'pružin') + ' do nebes';
      }
    },
    {
      templateId: 'butterfly_catch',
      type: 'butterfly',
      mode: 'add',
      baseTarget: 4,
      step: 2,
      maxTarget: 12,
      baseReward: 16,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Chyť ' + t + ' ' + czPlural(t, 'motýlka', 'motýlky', 'motýlků');
      }
    },
    {
      templateId: 'nearmiss_dash',
      type: 'nearmiss',
      mode: 'add',
      baseTarget: 6,
      step: 3,
      maxTarget: 18,
      baseReward: 16,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Udělej ' + t + ' ' + czPlural(t, 'těsný skok', 'těsné skoky', 'těsných skoků');
      }
    },
    {
      templateId: 'combo_streak',
      type: 'combo',
      mode: 'max',
      baseTarget: 5,
      step: 2,
      maxTarget: 12,
      baseReward: 18,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Dosáhni komba ×' + t;
      }
    },
    {
      templateId: 'level_reach',
      type: 'level',
      mode: 'max',
      baseTarget: 3,
      step: 1,
      maxTarget: 6,
      baseReward: 22,
      rewardStep: 5,
      makeTitle: function (t) {
        return 'Doběhni do Levelu ' + t;
      }
    },
    {
      templateId: 'fever_trigger',
      type: 'fever',
      mode: 'add',
      baseTarget: 2,
      step: 1,
      maxTarget: 5,
      baseReward: 18,
      rewardStep: 5,
      makeTitle: function (t) {
        return t === 1 ? 'Spusť Mňau Rush' : 'Spusť Mňau Rush ' + t + '×';
      }
    },
    {
      templateId: 'score_run',
      type: 'score',
      mode: 'max',
      baseTarget: 900,
      step: 400,
      maxTarget: 3000,
      baseReward: 20,
      rewardStep: 5,
      makeTitle: function (t) {
        return 'Nahraj ' + t + ' bodů v jednom běhu';
      }
    },
    {
      templateId: 'reunion_love',
      type: 'reunion',
      mode: 'add',
      baseTarget: 1,
      step: 1,
      maxTarget: 3,
      baseReward: 30,
      rewardStep: 8,
      makeTitle: function (t) {
        return t === 1 ? 'Setkej se s kocourem' : 'Setkej se s kocourem ' + t + '×';
      }
    },
    {
      templateId: 'nearmiss_pro',
      type: 'nearmiss',
      mode: 'add',
      baseTarget: 10,
      step: 3,
      maxTarget: 22,
      baseReward: 22,
      rewardStep: 4,
      makeTitle: function (t) {
        return 'Proskoč ' + t + '× těsně kolem překážky';
      }
    }
  ];

  // 12 Czech achievements (one-time rewards)
  var ACHIEVEMENT_DEFS = [
    {
      id: 'first_steps',
      title: 'První krůčky',
      desc: 'Sesbírej celkem 30 myšek',
      reward: 15,
      target: 30,
      getProgress: function (st) { return st.stats.totalMice; }
    },
    {
      id: 'sky_flyer',
      title: 'Nebeský letec',
      desc: 'Použij celkem 10 pružin do nebes',
      reward: 20,
      target: 10,
      getProgress: function (st) { return st.stats.totalBounces; }
    },
    {
      id: 'combo_master',
      title: 'Mistr komba',
      desc: 'Dosáhni komba ×6',
      reward: 25,
      target: 6,
      getProgress: function (st) { return st.stats.bestCombo; }
    },
    {
      id: 'close_call',
      title: 'Těsně vedle!',
      desc: 'Udělej celkem 20 těsných skoků',
      reward: 25,
      target: 20,
      getProgress: function (st) { return st.stats.totalNearMisses; }
    },
    {
      id: 'meow_rush',
      title: 'Mňau Rush!',
      desc: 'Spusť Mňau Rush celkem 5×',
      reward: 30,
      target: 5,
      getProgress: function (st) { return st.stats.totalFevers; }
    },
    {
      id: 'tomcat_reunion',
      title: 'Setkání s kocourem',
      desc: 'Potkej v domečku svého kocoura',
      reward: 45,
      target: 1,
      getProgress: function (st) { return st.stats.totalReunions; }
    },
    {
      id: 'fashion_icon',
      title: 'Módní ikona',
      desc: 'Vlastni 5 a více kožíšků či doplňků',
      reward: 40,
      target: 5,
      getProgress: function (st) { return countOwnedCosmetics(st); }
    },
    {
      id: 'legend',
      title: 'Legenda',
      desc: 'Dosáhni skóre 3000 v jednom běhu',
      reward: 60,
      target: 3000,
      getProgress: function (st) { return st.stats.bestScore; }
    },
    {
      id: 'alpine_skier',
      title: 'Alpský lyžař',
      desc: 'Vyzkoušej tajné lyžování v horách',
      reward: 35,
      target: 1,
      getProgress: function (st) { return st.stats.totalSkiRuns; }
    },
    {
      id: 'world_traveler',
      title: 'Cestovatel kolem světa',
      desc: 'Doběhni alespoň do 10. země',
      reward: 65,
      target: 10,
      getProgress: function (st) { return st.stats.bestLevel; }
    },
    {
      id: 'continent_hopper',
      title: 'Průzkumník světa',
      desc: 'Procestuj 25 různých zemí',
      reward: 90,
      target: 25,
      getProgress: function (st) { return st.stats.bestLevel; }
    },
    {
      id: 'world_master',
      title: 'Kolem světa!',
      desc: 'Doraž až do 50. země!',
      reward: 180,
      target: 50,
      getProgress: function (st) { return st.stats.bestLevel; }
    }
  ];

  // --- Helpers ---

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function hasItem(arr, val) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] === val) return true;
    }
    return false;
  }

  function addUnique(arr, val) {
    if (!hasItem(arr, val)) {
      arr.push(val);
    }
  }

  function clampInt(n, min, max) {
    var v = Math.floor(Number(n) || 0);
    if (v < min) return min;
    if (typeof max === 'number' && v > max) return max;
    return v;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function countOwnedCosmetics(st) {
    var count = 0;
    for (var i = 0; i < st.ownedSkins.length; i++) {
      if (findById(SKINS, st.ownedSkins[i])) count++;
    }
    for (var j = 0; j < st.ownedAccessories.length; j++) {
      if (st.ownedAccessories[j] !== 'none' && findById(ACCESSORIES, st.ownedAccessories[j])) {
        count++;
      }
    }
    return count;
  }

  function safeStorageGet(key) {
    try {
      if (global.localStorage) {
        return global.localStorage.getItem(key);
      }
    } catch (e) {
      // Ignore storage errors (private mode, restricted iframe, etc.)
    }
    return null;
  }

  function safeStorageSet(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, value);
        return true;
      }
    } catch (e) {
      // Ignore storage errors
    }
    return false;
  }

  // --- Mission generation ---

  var missionUidCounter = 1;

  function buildMissionFromTemplate(tpl, missionsCompleted) {
    var tier = Math.floor((missionsCompleted || 0) / 3);
    var target = tpl.baseTarget + tier * tpl.step;
    if (target > tpl.maxTarget) target = tpl.maxTarget;
    var reward = tpl.baseReward + tier * tpl.rewardStep;
    if (reward < 10) reward = 10;
    if (reward > 35) reward = 35;

    return {
      id: tpl.templateId + '_' + (missionUidCounter++),
      templateId: tpl.templateId,
      type: tpl.type,
      mode: tpl.mode,
      title: tpl.makeTitle(target),
      target: target,
      progress: 0,
      reward: reward
    };
  }

  function pickFreshMission(existingMissions, excludeTemplateId, missionsCompleted) {
    var usedTypes = {};
    var usedTemplates = {};
    for (var i = 0; i < existingMissions.length; i++) {
      if (existingMissions[i]) {
        usedTypes[existingMissions[i].type] = true;
        usedTemplates[existingMissions[i].templateId] = true;
      }
    }
    if (excludeTemplateId) {
      usedTemplates[excludeTemplateId] = true;
    }

    var candidates = [];
    for (var j = 0; j < MISSION_POOL.length; j++) {
      var tpl = MISSION_POOL[j];
      if (!usedTypes[tpl.type] && !usedTemplates[tpl.templateId]) {
        candidates.push(tpl);
      }
    }

    // Fallback if all types are somehow covered
    if (candidates.length === 0) {
      for (var k = 0; k < MISSION_POOL.length; k++) {
        if (!usedTemplates[MISSION_POOL[k].templateId]) {
          candidates.push(MISSION_POOL[k]);
        }
      }
    }
    if (candidates.length === 0) {
      candidates = MISSION_POOL;
    }

    var chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return buildMissionFromTemplate(chosen, missionsCompleted);
  }

  function createStarterMissions(missionsCompleted) {
    // Pick 3 accessible starter missions on first launch
    var list = [];
    list.push(buildMissionFromTemplate(MISSION_POOL[0], missionsCompleted)); // mice_small
    list.push(buildMissionFromTemplate(MISSION_POOL[3], missionsCompleted)); // bounce_sky
    list.push(buildMissionFromTemplate(MISSION_POOL[5], missionsCompleted)); // nearmiss_dash
    return list;
  }

  // --- Default state & migration ---

  function createDefaultState() {
    return {
      version: 2,
      pawCoins: 0,
      skin: 'ginger',
      accessory: 'none',
      tomcatPreference: 'ask',
      ownedSkins: ['ginger', 'black'],
      ownedAccessories: ['none', 'bow'],
      upgrades: {
        magnet: 0,
        luck: 0,
        combo: 0,
        starter: 0
      },
      activeMissions: createStarterMissions(0),
      unlockedAchievements: {},
      stats: {
        runsPlayed: 0,
        totalMice: 0,
        totalGoldenMice: 0,
        totalBounces: 0,
        totalButterflies: 0,
        totalNearMisses: 0,
        totalFevers: 0,
        totalReunions: 0,
        totalSkiRuns: 0,
        bestCombo: 0,
        bestLevel: 1,
        bestScore: 0,
        missionsCompleted: 0,
        totalCoinsEarned: 0
      }
    };
  }

  function migrateLegacyV1(st) {
    var legacyMiceRaw = safeStorageGet(LEGACY_MICE_KEY);
    var legacySkin = safeStorageGet(LEGACY_SKIN_KEY);
    var legacyAcc = safeStorageGet(LEGACY_ACC_KEY);
    var migrated = false;

    if (legacyMiceRaw !== null) {
      var legacyMice = parseInt(legacyMiceRaw, 10);
      if (!isNaN(legacyMice) && legacyMice > 0) {
        st.stats.totalMice = Math.max(st.stats.totalMice, legacyMice);
        // Convert existing v1 mice progress into starter Tlapky so players keep momentum
        var bonusCoins = legacyMice * 3;
        st.pawCoins += bonusCoins;
        st.stats.totalCoinsEarned += bonusCoins;
        // Preserve skins/accessories that were already unlocked under v1 thresholds
        if (legacyMice >= 15) addUnique(st.ownedSkins, 'white');
        if (legacyMice >= 30) addUnique(st.ownedSkins, 'calico');
        if (legacyMice >= 20) addUnique(st.ownedAccessories, 'crown');
        if (legacyMice >= 40) addUnique(st.ownedAccessories, 'hat');
        migrated = true;
      }
    }

    if (legacySkin && findById(SKINS, legacySkin)) {
      addUnique(st.ownedSkins, legacySkin);
      st.skin = legacySkin;
      migrated = true;
    }

    if (legacyAcc && findById(ACCESSORIES, legacyAcc)) {
      addUnique(st.ownedAccessories, legacyAcc);
      st.accessory = legacyAcc;
      migrated = true;
    }

    return migrated;
  }

  function sanitizeState(raw) {
    var def = createDefaultState();
    if (!raw || typeof raw !== 'object') return def;

    var st = createDefaultState();
    st.pawCoins = clampInt(raw.pawCoins, 0);

    // Owned skins (always include free defaults)
    st.ownedSkins = ['ginger', 'black'];
    if (Array.isArray(raw.ownedSkins)) {
      for (var i = 0; i < raw.ownedSkins.length; i++) {
        if (findById(SKINS, raw.ownedSkins[i])) {
          addUnique(st.ownedSkins, raw.ownedSkins[i]);
        }
      }
    }
    st.skin = (typeof raw.skin === 'string' && hasItem(st.ownedSkins, raw.skin)) ? raw.skin : 'ginger';

    // Owned accessories (always include free defaults)
    st.ownedAccessories = ['none', 'bow'];
    if (Array.isArray(raw.ownedAccessories)) {
      for (var j = 0; j < raw.ownedAccessories.length; j++) {
        if (findById(ACCESSORIES, raw.ownedAccessories[j])) {
          addUnique(st.ownedAccessories, raw.ownedAccessories[j]);
        }
      }
    }
    st.accessory = (typeof raw.accessory === 'string' && hasItem(st.ownedAccessories, raw.accessory)) ? raw.accessory : 'none';

    // Tomcat companion preference ('ask' | 'always_yes' | 'always_no')
    st.tomcatPreference = (
      raw.tomcatPreference === 'always_yes' ||
      raw.tomcatPreference === 'always_no' ||
      raw.tomcatPreference === 'ask'
    ) ? raw.tomcatPreference : 'ask';

    // Upgrades
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      for (var u = 0; u < UPGRADES.length; u++) {
        var upg = UPGRADES[u];
        st.upgrades[upg.id] = clampInt(raw.upgrades[upg.id], 0, upg.maxLevel);
      }
    }

    // Stats
    if (raw.stats && typeof raw.stats === 'object') {
      var statKeys = Object.keys(st.stats);
      for (var s = 0; s < statKeys.length; s++) {
        var k = statKeys[s];
        var minVal = k === 'bestLevel' ? 1 : 0;
        st.stats[k] = clampInt(raw.stats[k], minVal);
      }
    }

    // Achievements
    st.unlockedAchievements = {};
    if (raw.unlockedAchievements && typeof raw.unlockedAchievements === 'object') {
      for (var a = 0; a < ACHIEVEMENT_DEFS.length; a++) {
        var aid = ACHIEVEMENT_DEFS[a].id;
        if (raw.unlockedAchievements[aid]) {
          st.unlockedAchievements[aid] = true;
        }
      }
    }

    // Active missions (always keep exactly 3 valid missions)
    st.activeMissions = [];
    if (Array.isArray(raw.activeMissions)) {
      for (var m = 0; m < raw.activeMissions.length && st.activeMissions.length < 3; m++) {
        var item = raw.activeMissions[m];
        if (
          item &&
          typeof item === 'object' &&
          typeof item.type === 'string' &&
          typeof item.title === 'string' &&
          typeof item.target === 'number' &&
          item.target > 0
        ) {
          st.activeMissions.push({
            id: typeof item.id === 'string' ? item.id : ('m_' + (missionUidCounter++)),
            templateId: typeof item.templateId === 'string' ? item.templateId : item.type,
            type: item.type,
            mode: item.mode === 'max' ? 'max' : 'add',
            title: item.title,
            target: clampInt(item.target, 1),
            progress: clampInt(item.progress, 0, clampInt(item.target, 1)),
            reward: clampInt(item.reward, 10, 35)
          });
        }
      }
    }
    while (st.activeMissions.length < 3) {
      st.activeMissions.push(pickFreshMission(st.activeMissions, null, st.stats.missionsCompleted));
    }

    return st;
  }

  function loadState() {
    var rawStr = safeStorageGet(STORAGE_KEY);
    if (rawStr) {
      try {
        var parsed = JSON.parse(rawStr);
        return sanitizeState(parsed);
      } catch (e) {
        // Corrupted JSON — fall through to fresh state
      }
    }
    var fresh = createDefaultState();
    if (migrateLegacyV1(fresh)) {
      // Silently mark any achievements already satisfied by migrated v1 progress without spamming toasts
      for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
        var ach = ACHIEVEMENT_DEFS[i];
        if (ach.getProgress(fresh) >= ach.target) {
          fresh.unlockedAchievements[ach.id] = true;
        }
      }
    }
    saveState(fresh);
    return fresh;
  }

  function saveState(st) {
    try {
      safeStorageSet(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      // Ignore serialization/storage errors
    }
  }

  var state = loadState();

  // --- Core Calculations ---

  function getUpgradeBonuses() {
    var mLvl = state.upgrades.magnet || 0;
    var lLvl = state.upgrades.luck || 0;
    var cLvl = state.upgrades.combo || 0;
    var sLvl = state.upgrades.starter || 0;

    return {
      magnetDuration: round2(6.5 + mLvl * 1.3),
      magnetRadius: 220 + mLvl * 35,
      goldenChanceBonus: round2(lLvl * 0.03),
      powerupFreqMult: Math.max(0.65, round2(1 - lLvl * 0.06)),
      comboWindow: round2(2.8 + cLvl * 0.45),
      feverChargeMult: round2(1 + cLvl * 0.12),
      startWithShield: false,
      coinMult: sLvl === 0 ? 1 : (sLvl === 1 ? 1.2 : (sLvl === 2 ? 1.4 : 1.65))
    };
  }

  function computeNextGoalNudge() {
    var candidates = [];
    var i;

    for (i = 0; i < SKINS.length; i++) {
      if (!hasItem(state.ownedSkins, SKINS[i].id) && SKINS[i].cost > 0) {
        candidates.push({ label: 'kožíšek ' + SKINS[i].label, cost: SKINS[i].cost });
      }
    }
    for (i = 0; i < ACCESSORIES.length; i++) {
      if (!hasItem(state.ownedAccessories, ACCESSORIES[i].id) && ACCESSORIES[i].cost > 0) {
        candidates.push({ label: 'doplněk ' + ACCESSORIES[i].label, cost: ACCESSORIES[i].cost });
      }
    }
    for (i = 0; i < UPGRADES.length; i++) {
      var upg = UPGRADES[i];
      var lvl = state.upgrades[upg.id] || 0;
      if (lvl < upg.maxLevel) {
        candidates.push({
          label: upg.label + ' (úroveň ' + (lvl + 1) + ')',
          cost: upg.costs[lvl]
        });
      }
    }

    if (candidates.length > 0) {
      // Find the cheapest affordable or closest-to-afford goal
      var cheapest = candidates[0];
      for (i = 1; i < candidates.length; i++) {
        if (candidates[i].cost < cheapest.cost) {
          cheapest = candidates[i];
        }
      }
      var diff = cheapest.cost - state.pawCoins;
      if (diff <= 0) {
        return 'Máš dost Tlapek na: ' + cheapest.label + ' (' + cheapest.cost + ' 🐾)!';
      }
      return 'Ještě ' + diff + ' 🐾 do: ' + cheapest.label + '!';
    }

    // Everything owned & maxed — nudge toward closest active mission
    if (state.activeMissions.length > 0) {
      var bestMission = state.activeMissions[0];
      var bestRatio = bestMission.progress / bestMission.target;
      for (i = 1; i < state.activeMissions.length; i++) {
        var r = state.activeMissions[i].progress / state.activeMissions[i].target;
        if (r > bestRatio) {
          bestRatio = r;
          bestMission = state.activeMissions[i];
        }
      }
      return 'Mise: ' + bestMission.title + ' (' + bestMission.progress + '/' + bestMission.target + ')';
    }

    return 'Vše odemčeno! Jsi opravdová kočičí legenda 🐾';
  }

  function checkAchievements(newlyCompleted) {
    var changed = false;
    for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      var ach = ACHIEVEMENT_DEFS[i];
      if (state.unlockedAchievements[ach.id]) continue;
      if (ach.getProgress(state) >= ach.target) {
        state.unlockedAchievements[ach.id] = true;
        state.pawCoins += ach.reward;
        state.stats.totalCoinsEarned += ach.reward;
        newlyCompleted.push({
          kind: 'achievement',
          id: ach.id,
          title: ach.title,
          reward: ach.reward
        });
        changed = true;
      }
    }
    return changed;
  }

  function updateMissionsForEvent(type, value, newlyCompleted) {
    var changed = false;
    for (var i = 0; i < state.activeMissions.length; i++) {
      var m = state.activeMissions[i];
      if (!m || m.type !== type) continue;

      var prev = m.progress;
      if (m.mode === 'max') {
        if (value > m.progress) {
          m.progress = Math.min(m.target, Math.floor(value));
        }
      } else {
        m.progress = Math.min(m.target, m.progress + Math.floor(value));
      }

      if (m.progress !== prev) {
        changed = true;
      }

      if (m.progress >= m.target) {
        state.pawCoins += m.reward;
        state.stats.totalCoinsEarned += m.reward;
        state.stats.missionsCompleted += 1;
        newlyCompleted.push({
          kind: 'mission',
          id: m.id,
          title: m.title,
          reward: m.reward
        });
        // Replace with a fresh rotating mission from the pool
        var others = [];
        for (var j = 0; j < state.activeMissions.length; j++) {
          if (j !== i) others.push(state.activeMissions[j]);
        }
        state.activeMissions[i] = pickFreshMission(others, m.templateId, state.stats.missionsCompleted);
        changed = true;
      }
    }
    return changed;
  }

  // --- Public API ---

  function recordEvent(type, value) {
    var newlyCompleted = [];
    if (typeof type !== 'string' || !type) return newlyCompleted;

    var amount = (value === undefined || value === null) ? 1 : Number(value);
    if (isNaN(amount) || amount <= 0) return newlyCompleted;
    amount = Math.floor(amount);
    if (amount <= 0) return newlyCompleted;

    var changed = false;

    switch (type) {
      case 'mice':
        state.stats.totalMice += amount;
        changed = true;
        break;
      case 'golden':
        state.stats.totalGoldenMice += amount;
        changed = true;
        break;
      case 'bounce':
        state.stats.totalBounces += amount;
        changed = true;
        break;
      case 'butterfly':
        state.stats.totalButterflies += amount;
        changed = true;
        break;
      case 'nearmiss':
        state.stats.totalNearMisses += amount;
        changed = true;
        break;
      case 'fever':
        state.stats.totalFevers += amount;
        changed = true;
        break;
      case 'reunion':
        state.stats.totalReunions += amount;
        changed = true;
        break;
      case 'ski':
        state.stats.totalSkiRuns += amount;
        changed = true;
        break;
      case 'combo':
        if (amount > state.stats.bestCombo) {
          state.stats.bestCombo = amount;
          changed = true;
        }
        break;
      case 'level':
        if (amount > state.stats.bestLevel) {
          state.stats.bestLevel = amount;
          changed = true;
        }
        break;
      case 'score':
        if (amount > state.stats.bestScore) {
          state.stats.bestScore = amount;
          changed = true;
        }
        break;
      default:
        break;
    }

    if (updateMissionsForEvent(type, amount, newlyCompleted)) {
      changed = true;
    }
    if (checkAchievements(newlyCompleted)) {
      changed = true;
    }

    if (changed) {
      saveState(state);
    }

    return newlyCompleted;
  }

  function finishRun(runSummary) {
    var summary = runSummary && typeof runSummary === 'object' ? runSummary : {};
    var score = clampInt(summary.score, 0);
    var totalMice = clampInt(
      summary.totalMice !== undefined ? summary.totalMice : summary.mice,
      0
    );
    var level = clampInt(summary.level, 1);
    var maxCombo = clampInt(summary.maxCombo, 0);

    var bonuses = getUpgradeBonuses();
    var baseCoins = Math.max(1, Math.floor(score / 160) + Math.floor(totalMice / 5));
    var earnedCoins = Math.max(1, Math.round(baseCoins * bonuses.coinMult));

    state.pawCoins += earnedCoins;
    state.stats.totalCoinsEarned += earnedCoins;
    state.stats.runsPlayed += 1;

    if (score > state.stats.bestScore) state.stats.bestScore = score;
    if (level > state.stats.bestLevel) state.stats.bestLevel = level;
    if (maxCombo > state.stats.bestCombo) state.stats.bestCombo = maxCombo;

    var newlyCompleted = [];
    if (score > 0) updateMissionsForEvent('score', score, newlyCompleted);
    if (level > 0) updateMissionsForEvent('level', level, newlyCompleted);
    if (maxCombo > 0) updateMissionsForEvent('combo', maxCombo, newlyCompleted);
    checkAchievements(newlyCompleted);

    saveState(state);

    return {
      earnedCoins: earnedCoins,
      totalCoins: state.pawCoins,
      newlyCompleted: newlyCompleted,
      nextGoalNudge: computeNextGoalNudge()
    };
  }

  function buyOrEquipSkin(id) {
    var item = findById(SKINS, id);
    if (!item) {
      return { ok: false, reason: 'Neznámý kožíšek' };
    }
    if (hasItem(state.ownedSkins, id)) {
      state.skin = id;
      saveState(state);
      return { ok: true, action: 'equipped', skin: id, pawCoins: state.pawCoins, newlyCompleted: [] };
    }
    if (state.pawCoins < item.cost) {
      return { ok: false, reason: 'Nedostatek Tlapek' };
    }
    state.pawCoins -= item.cost;
    state.ownedSkins.push(id);
    state.skin = id;
    var newlyCompleted = [];
    checkAchievements(newlyCompleted);
    saveState(state);
    return {
      ok: true,
      action: 'bought',
      skin: id,
      pawCoins: state.pawCoins,
      newlyCompleted: newlyCompleted
    };
  }

  function buyOrEquipAccessory(id) {
    var item = findById(ACCESSORIES, id);
    if (!item) {
      return { ok: false, reason: 'Neznámý doplněk' };
    }
    if (hasItem(state.ownedAccessories, id)) {
      state.accessory = id;
      saveState(state);
      return { ok: true, action: 'equipped', accessory: id, pawCoins: state.pawCoins, newlyCompleted: [] };
    }
    if (state.pawCoins < item.cost) {
      return { ok: false, reason: 'Nedostatek Tlapek' };
    }
    state.pawCoins -= item.cost;
    state.ownedAccessories.push(id);
    state.accessory = id;
    var newlyCompleted = [];
    checkAchievements(newlyCompleted);
    saveState(state);
    return {
      ok: true,
      action: 'bought',
      accessory: id,
      pawCoins: state.pawCoins,
      newlyCompleted: newlyCompleted
    };
  }

  function buyUpgrade(id) {
    var upg = findById(UPGRADES, id);
    if (!upg) {
      return { ok: false, reason: 'Neznámé vylepšení' };
    }
    var currentLevel = state.upgrades[id] || 0;
    if (currentLevel >= upg.maxLevel) {
      return { ok: false, reason: 'Maximální úroveň' };
    }
    var cost = upg.costs[currentLevel];
    if (state.pawCoins < cost) {
      return { ok: false, reason: 'Nedostatek Tlapek' };
    }
    state.pawCoins -= cost;
    state.upgrades[id] = currentLevel + 1;
    saveState(state);
    return {
      ok: true,
      id: id,
      level: state.upgrades[id],
      pawCoins: state.pawCoins
    };
  }

  function getTomcatPreference() {
    return state.tomcatPreference || 'ask';
  }

  function setTomcatPreference(pref) {
    if (pref !== 'ask' && pref !== 'always_yes' && pref !== 'always_no') {
      return { ok: false, reason: 'Neplatná volba' };
    }
    state.tomcatPreference = pref;
    saveState(state);
    return { ok: true, tomcatPreference: state.tomcatPreference };
  }

  function getState() {
    var achievements = [];
    for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      var def = ACHIEVEMENT_DEFS[i];
      var prog = Math.min(def.target, def.getProgress(state));
      achievements.push({
        id: def.id,
        title: def.title,
        desc: def.desc,
        reward: def.reward,
        unlocked: !!state.unlockedAchievements[def.id],
        progress: prog,
        target: def.target
      });
    }

    var missionsCopy = [];
    for (var j = 0; j < state.activeMissions.length; j++) {
      var m = state.activeMissions[j];
      missionsCopy.push({
        id: m.id,
        templateId: m.templateId,
        type: m.type,
        mode: m.mode,
        title: m.title,
        target: m.target,
        progress: m.progress,
        reward: m.reward
      });
    }

    var skinsCopy = SKINS.map(function (s) {
      return { id: s.id, label: s.label, cost: s.cost, desc: s.desc };
    });
    var accCopy = ACCESSORIES.map(function (a) {
      return { id: a.id, label: a.label, cost: a.cost, desc: a.desc };
    });
    var upgCopy = UPGRADES.map(function (u) {
      return {
        id: u.id,
        label: u.label,
        desc: u.desc,
        maxLevel: u.maxLevel,
        costs: u.costs.slice()
      };
    });

    return {
      pawCoins: state.pawCoins,
      skin: state.skin,
      accessory: state.accessory,
      tomcatPreference: state.tomcatPreference || 'ask',
      ownedSkins: state.ownedSkins.slice(),
      ownedAccessories: state.ownedAccessories.slice(),
      upgrades: {
        magnet: state.upgrades.magnet,
        luck: state.upgrades.luck,
        combo: state.upgrades.combo,
        starter: state.upgrades.starter
      },
      activeMissions: missionsCopy,
      achievements: achievements,
      stats: {
        runsPlayed: state.stats.runsPlayed,
        totalMice: state.stats.totalMice,
        totalGoldenMice: state.stats.totalGoldenMice,
        totalBounces: state.stats.totalBounces,
        totalButterflies: state.stats.totalButterflies,
        totalNearMisses: state.stats.totalNearMisses,
        totalFevers: state.stats.totalFevers,
        totalReunions: state.stats.totalReunions,
        totalSkiRuns: state.stats.totalSkiRuns,
        bestCombo: state.stats.bestCombo,
        bestLevel: state.stats.bestLevel,
        bestScore: state.stats.bestScore,
        missionsCompleted: state.stats.missionsCompleted,
        totalCoinsEarned: state.stats.totalCoinsEarned
      },
      nextGoalNudge: computeNextGoalNudge(),
      SKINS: skinsCopy,
      ACCESSORIES: accCopy,
      UPGRADES: upgCopy
    };
  }

  global.Catto.Meta = {
    STORAGE_KEY: STORAGE_KEY,
    getState: getState,
    getUpgradeBonuses: getUpgradeBonuses,
    buyOrEquipSkin: buyOrEquipSkin,
    buyOrEquipAccessory: buyOrEquipAccessory,
    buyUpgrade: buyUpgrade,
    recordEvent: recordEvent,
    finishRun: finishRun,
    getTomcatPreference: getTomcatPreference,
    setTomcatPreference: setTomcatPreference
  };
})(typeof window !== 'undefined' ? window : globalThis);
