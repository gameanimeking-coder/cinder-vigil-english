;(() => { try {
  // Crafting guide: three quests from Brei and Isam that teach the game's crafting, with a picture guide for each step, plus "What can I make?".
  // The quest givers hand over a starter item and materials, so it adds those (and the quest itself) to OFFLINE characters. Nothing else in the save is touched.
  // F7 opens and closes it. Delete this file from the mod folder to turn it off for good.
  if (typeof document === 'undefined' || !document.documentElement || document.getElementById('en-guide')) return;
  const KEY = 'english-fix.guide', $ = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text != null ? { textContent: text } : {});
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  if (store.v !== 2) { for (const k of Object.keys(store)) if (k !== 'x' && k !== 'y') delete store[k]; store.v = 2; store.closed = true; } // stays closed until a quest is taken
  store.done ??= {}; // character id -> { step id: 1 }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

  // ---------------------------------------------------------------- what things are
  const GEMS = ['ruby', 'sapphire', 'topaz', 'emerald', 'diamond', 'skull', 'siltglass'];
  const GEM_NAMES = ['Flame Garnet', 'Frostblue Stone', 'Thunder Amber', 'Jade Fluorite', 'White Obsidian', 'Soulbone', 'Whorlstone'];
  const GRADES = ['Chipped', 'Flawed', 'Pure', 'Gleaming', 'Dazzling'];
  const CRAFTS = { craft_rouse: 'Enchanting Ash', craft_ascend: 'Exalting Ash', craft_add: 'Inscribing Sand', craft_strip: 'Stripping Salt', craft_wash: 'Rerolling Dew', craft_pin: 'Pinning Nail', craft_brand: 'Cinder Brand' };
  const BASES = { weapon: 15, helm: 57, body: 71, offhand: 36, belt: 99 }; // pictures of plain gear: pixel-d2/pack-native/<n>.webp
  const SLOTS = { weapon: 'weapon', helm: 'helm', body: 'body armor', offhand: 'off-hand' };
  const SMITHS = ['Smith · Brei', 'Coppersmith · Umai', 'Shipwright · Du', 'Armorer · He', 'Stonemason · Libo']; // one per chapter, as written over their heads
  // A copy of the game's lists (1.0.8), used only if the running game's own list cannot be found.
  const RUNES = ["Dust", "Moss", "Lamp", "Bone", "Salt", "Tide", "Thorn", "Iron", "Mist", "Bell", "Oath", "Ember", "Frost", "Thunder", "Abyss", "Crown", "Star", "Eclipse", "Life", "Origin", "Rivet", "Reed", "Glyph", "Anvil", "Tunnel", "Ebb", "Wick", "Pivot", "Urn", "Sundial", "Gate", "Omen", "Firmament"];
  const WORDS = [
    ["Vigil Flame",[1,3],["weapon"],{"weaponPct":40,"fireMin":3,"fireMax":10,"magicFind":15}],
    ["Rootbind",[2,4],["body","helm"],{"armorPct":45,"life":40,"lifeRegen":2,"resPoison":20}],
    ["Salt Oath",[5,11],["offhand"],{"block":6,"life":35,"resFire":10,"resCold":10,"resLightning":10,"resPoison":10,"resShadow":10}],
    ["Tidecall",[6,9],["weapon"],{"spellPct":45,"castSpeed":20,"coldPct":15,"mana":50}],
    ["Iron Bell",[8,10,7],["weapon"],{"weaponPct":70,"attackSpeed":20,"crit":6,"lifeSteal":3}],
    ["Emberheart",[12,11,2],["body"],{"armorPct":55,"lifePct":8,"resFire":30,"lifeRegen":3,"thorns":15}],
    ["Thunder Crown",[14,16],["helm"],{"allSkills":1,"lightningPct":25,"castSpeed":15,"resLightning":35,"mana":60}],
    ["Abyssal Sight",[15,30,16],["weapon"],{"allSkills":2,"spellPct":840,"shadowPct":300,"castSpeed":20,"manaPct":10}],
    ["Falling Star",[17,8,12],["weapon"],{"weaponPct":180,"crit":12,"critDamage":40,"firePct":20,"attackSpeed":15}],
    ["Eclipse",[18,29,19],["body"],{"armorPct":275,"takenPct":-10,"lifePct":15,"resCold":40,"resShadow":30,"life":820,"armor":1640}],
    ["Fang",[4,7],["weapon"],{"weaponPct":30,"crit":4,"openWounds":15}],
    ["Lantern Bearer",[3,2],["helm","body"],{"life":25,"magicFind":20,"lifeRegen":1.5}],
    ["Green Moss",[2,1],["offhand","body"],{"armor":30,"life":30,"reduceFlat":3}],
    ["Bitter Salt",[5,6],["weapon"],{"coldMin":4,"coldMax":12,"lifeSteal":3,"slowOnHit":15}],
    ["Thornwall",[7,8],["offhand","body"],{"thorns":20,"armorPct":40,"block":5}],
    ["Dustwind",[1,10],["weapon"],{"attackSpeed":20,"weaponPct":25,"moveSpeed":5}],
    ["Oathblade",[11,8],["weapon"],{"weaponPct":70,"might":10,"crushBlow":10}],
    ["Furnace Heart",[12,2,4],["body"],{"armorPct":60,"resFire":35,"life":60,"reduceFlat":6}],
    ["Chilblain",[13,7],["weapon"],{"coldMin":10,"coldMax":28,"slowOnHit":25,"crit":4}],
    ["Thunderclap",[14,10],["weapon"],{"lightningMin":1,"lightningMax":70,"attackSpeed":15,"lightningPct":12}],
    ["Mist Gauze",[9,2],["helm","body"],{"mana":50,"manaRegen":1,"castSpeed":15,"resCold":15}],
    ["Pilgrimage",[10,3],["helm","body"],{"moveSpeed":12,"magicFind":25,"goldFind":50}],
    ["War Horn",[11,10,8],["weapon"],{"weaponPct":75,"attackSpeed":15,"life":40,"deadlyStrike":10}],
    ["Kindling",[12,9],["weapon"],{"spellPct":50,"firePct":20,"castSpeed":15}],
    ["Frostguard",[13,8],["offhand"],{"block":10,"armorPct":50,"resCold":35,"reduceFlat":5}],
    ["Lightning Ward",[14,2],["body","helm"],{"resLightning":40,"life":50,"lifeRegen":2}],
    ["Hollow Abyss",[15,7],["weapon"],{"shadowPct":25,"spellPct":50,"pierceRes":10}],
    ["Royal Oath",[16,11],["helm"],{"allSkills":1,"life":60,"might":8,"vigor":8}],
    ["Starshield",[17,8],["offhand"],{"block":10,"resFire":25,"resCold":25,"resLightning":25,"magicFind":15}],
    ["Eclipse Blade",[18,4,7],["weapon"],{"weaponPct":160,"deadlyStrike":20,"openWounds":30,"dealtPct":6}],
    ["Life Pact",[19,2],["body"],{"lifePct":18,"lifeRegen":5,"reduceFlat":8}],
    ["Funeral Crown",[15,16],["helm"],{"allSkills":1,"shadowPct":20,"castSpeed":15,"pierceRes":8}],
    ["Thunder King",[14,16,17],["weapon"],{"allSkills":1,"lightningPct":30,"pierceRes":15,"castSpeed":25}],
    ["Cremation",[12,16,17],["weapon"],{"allSkills":1,"firePct":30,"pierceRes":15,"spellPct":60}],
    ["Deep Winter",[13,16,17],["weapon"],{"allSkills":1,"coldPct":30,"pierceRes":15,"spellPct":60}],
    ["Unfallen",[8,11,19],["body"],{"armorPct":120,"lifePct":15,"resMax":5,"reduceFlat":10,"takenPct":-6}],
    ["Reaping",[19,18,25],["weapon"],{"weaponPct":630,"crushBlow":20,"lifeSteal":6,"attackSpeed":20}],
    ["Far Traveler",[10,17],["helm","body"],{"moveSpeed":15,"resFire":20,"resCold":20,"resLightning":20,"magicFind":20}],
    ["Oathkeeper",[11,20],["offhand"],{"allSkills":1,"block":12,"lifePct":10,"resMax":3}],
    ["Nightfall",[18,28,19],["body"],{"takenPct":-12,"shadowPct":38,"lifePct":12,"resShadow":40,"reduceFlat":8,"life":640,"armor":1280}],
    ["Ashen Crown",[20,31],["helm"],{"allSkills":1,"dealtPct":5,"lifePct":10,"resMax":4,"life":400,"armor":600}],
    ["Daybreak",[20,17,31,33],["weapon"],{"allSkills":2,"weaponPct":610,"deadlyStrike":25,"crushBlow":15,"lightningMin":3,"lightningMax":330}],
    ["Firstfire",[20,27,32,33],["weapon","body"],{"allSkills":1,"lifePct":15,"manaPct":15,"crit":4,"resFire":30,"resCold":30,"resLightning":30,"life":500}],
    ["Sudden Shower",[6,14,6,13,17],["weapon"],{"weaponPct":95,"attackSpeed":35,"lightningMin":4,"lightningMax":90,"pierceRes":12}],
    ["Last Rites",[4,11,7,25,19,20],["weapon"],{"weaponPct":705,"crushBlow":24,"openWounds":35,"attackRatingPct":35}],
    ["Canal Water Mark",[3,6],["weapon"],{"attackRating":46,"coldMax":10,"manaOnKill":2}],
    ["Tinsmith's Palm",[8,1],["offhand"],{"block":5,"reduceFlat":4,"resFire":12}],
    ["Seventh Roof Step",[7,2],["helm"],{"life":21,"thorns":9,"reduceFlat":3}],
    ["Measure the Ash",[3,12],["body"],{"resFire":18,"debuffPct":-15,"armor":22}],
    ["Lamp in the Lane",[3,9,7],["body"],{"resShadow":24,"reduceFlat":6,"manaRegenPct":10.5}],
    ["Eel Through the Stones",[5,14],["weapon"],{"attackSpeed":13,"weaponPct":47,"attackRatingPct":16}],
    ["Inkwright's Night Ledger",[9,4,3],["body"],{"castSpeed":14,"manaOnKill":4,"resCold":16}],
    ["Tide Sewn into the Sleeve",[6,17,13],["body"],{"coldPct":17,"manaPct":8,"physicalTakenPct":-5}],
    ["Oars Sealed into a Wall",[21,8],["offhand"],{"armorPct":47,"block":6,"attackRatingPct":13}],
    ["Reverse-Wheel Teeth",[22,7,21],["weapon"],{"weaponPct":84,"critDamage":24,"lifeOnKill":7}],
    ["Sound Under the Ridge",[23,10],["helm"],{"allSkills":1,"manaPct":8,"castSpeed":12}],
    ["Warmth of a Dead Furnace",[27,2,12,23],["body"],{"lifePct":9,"lifeOnKill":12,"firePct":63,"takenPct":-6,"life":660,"armor":1320}],
    ["White Anvil Shavings",[24,11,25,21],["weapon"],{"weaponPct":755,"deadlyStrike":13,"attackRatingPct":22}],
    ["Debts on the Cave Wall",[25,3,30],["body"],{"resShadow":24,"magicFind":17,"armorPct":155,"life":930,"armor":1860}],
    ["Thunder Nursed in Glass",[28,9,14],["offhand"],{"lightningPct":48,"spellPct":85,"mana":105,"life":230,"armor":460}],
    ["Bronze Serpent's Borrowed Den",[29,25,22,21],["weapon"],{"poisonPct":320,"weaponPct":980,"slowOnHit":18}],
    ["Frost on the North Window",[26,23,13],["helm"],{"coldPct":63,"debuffPct":-20,"manaOnKill":6,"life":400,"armor":600}],
    ["Shadowless Noon",[30,17,23,16],["weapon"],{"shadowPct":320,"spellPct":990,"manaPct":12}],
    ["Steps Sealed Against the Snow",[31,26,8],["offhand"],{"block":8,"resCold":24,"resShadow":21,"lifePct":9,"life":430,"armor":860}],
    ["Vow of Molded Clay",[29,2,24,30],["body"],{"armorPct":185,"reduceFlat":11,"resPoison":23,"lifeRegen":4,"life":860,"armor":1720}],
    ["Read Etchings Blind",[32,23],["offhand"],{"allSkills":1,"shadowPct":45,"manaPct":10,"resShadow":19,"life":410,"armor":820}],
    ["Inverted Fire Lock",[27,28,32,20],["weapon"],{"spellPct":905,"firePct":290,"castSpeed":18,"manaOnKill":9}],
    ["Swinging Crossbeam",[28,22,21,32,14,33],["weapon"],{"allSkills":2,"spellPct":1115,"lightningPct":320,"attackSpeed":12,"manaPct":13,"attackRatingPct":20}],
    ["Voice Beyond the Dyke",[26,23,28,13,32],["weapon"],{"allSkills":1,"spellPct":840,"coldPct":340,"lightningPct":195,"manaOnKill":9}],
    ["Egret on a Bronze Fan",[22,31,17,33],["weapon"],{"weaponPct":740,"attackRatingPct":26,"manaOnKill":10,"crit":8}],
    ["Mountain Sealed with Slabs",[33,24,31],["offhand"],{"block":9,"armorPct":210,"reduceFlat":13,"resMax":2,"life":520,"armor":1040}],
    ["Sunken Grain in the Vault",[33,19,29,2],["body"],{"lifePct":15,"lifeRegen":6,"resPoison":28,"physicalTakenPct":-6,"life":1080,"armor":2160}],
    ["A Borrowed Watch",[31,30,32],["helm"],{"shadowPct":78,"manaPct":11,"castSpeed":16,"resShadow":26,"life":430,"armor":645}],
    ["Red Ebb through the Gate",[25,26,27,31,24],["weapon"],{"allSkills":1,"weaponPct":1030,"firePct":190,"lifeSteal":5,"openWounds":19}],
    ["Empty Coaching Inn",[22,32,33],["body"],{"moveSpeed":14,"debuffPct":-25,"armorPct":150,"manaOnKill":5,"life":1110,"armor":2220}],
    ["Twin Hammers Fall as One",[24,24,31,22,33,21],["weapon"],{"allSkills":2,"weaponPct":890,"crushBlow":11,"critDamage":34,"lifeOnKill":14}],
    ["Silent Eaves",[13,26,32],["helm"],{"coldPct":68,"manaRegenPct":19.5,"resMax":2,"life":450,"armor":675}],
    ["Firmament from the Well",[33,30,23,29,32],["weapon"],{"allSkills":1,"spellPct":1025,"poisonPct":270,"shadowPct":240,"manaPct":13}],
    ["Ash Path",[1,3,4],["weapon"],{"weaponPct":55,"attackRating":60,"lifeOnKill":3,"resFire":10}],
    ["Moss Veil",[2,9],["helm","body"],{"armorPct":40,"resPoison":30,"lifeRegen":3}],
    ["Bellwatch",[10,8,5],["offhand"],{"block":10,"armorPct":60,"resLightning":25,"reduceFlat":5}],
    ["Thornseal",[7,11,12],["weapon"],{"weaponPct":80,"openWounds":15,"firePct":12,"attackSpeed":10}],
    ["Frostsong",[13,6,10],["weapon"],{"spellPct":70,"coldPct":22,"castSpeed":20,"manaOnKill":4}],
    ["Starlamp",[17,3,16],["helm"],{"allSkills":1,"manaPct":10,"resShadow":25,"magicFind":20}],
    ["Eclipse Guard",[18,15,11],["body"],{"armorPct":90,"shadowPct":18,"resShadow":30,"physicalTakenPct":-6}],
    ["Life Knot",[19,2,20],["body","helm"],{"lifePct":12,"lifeRegen":5,"resPoison":25,"vigor":10}],
    ["Anvil Ring",[24,21,8,22],["weapon"],{"weaponPct":140,"crushBlow":14,"attackRatingPct":20,"might":12}],
    ["Ebbgate",[26,25,6],["offhand"],{"block":12,"armorPct":225,"resCold":30,"resLightning":30,"manaRegenPct":10,"life":300,"armor":600}],
    ["Wickflame",[27,12,3,28],["weapon"],{"spellPct":790,"firePct":235,"castSpeed":20,"lifeOnKill":8}],
    ["Sundial Shadow",[30,31,17],["helm","body"],{"allSkills":1,"castSpeed":15,"attackSpeed":10,"resMax":2,"life":490,"armor":735}],
    ["Foretelling",[32,23,29,19],["weapon"],{"allSkills":2,"spellPct":860,"shadowPct":195,"poisonPct":195,"manaPct":12}],
    ["Vault of Heaven",[33,31,24,19],["body"],{"allSkills":1,"armorPct":375,"lifePct":15,"resMax":4,"takenPct":-8,"life":1010,"armor":2020}],
    ["Gate Watch",[8,2,5,11],["offhand"],{"block":6,"reduceFlat":6,"resFire":20,"life":90,"armor":180}],
    ["Shield Drum",[10,7,19,8],["offhand"],{"attackSpeed":18,"attackRatingPct":30,"crit":7,"lifeSteal":4,"deadlyStrike":10,"crushBlow":8,"life":150,"armor":300}],
    ["Mist Script",[9,3,17,23],["offhand"],{"allSkills":1,"spellPct":100,"manaOnKill":5,"manaPct":12,"life":210,"armor":420}],
    ["Bone Host",[4,10,11,30],["offhand"],{"allSkills":2,"minionPct":60,"minionLife":28,"minionSpeed":12,"life":360,"armor":720}],
    ["All Vows as One",[11,22,23,32],["offhand"],{"allSkills":2,"resFire":20,"resCold":20,"resLightning":20,"resPoison":20,"resShadow":20,"life":360,"armor":800}],
    ["Skywall",[21,24,31,33],["offhand"],{"block":8,"armorPct":220,"lifePct":12,"resFire":25,"resCold":25,"resLightning":25,"resPoison":25,"resShadow":25,"resMax":2,"takenPct":-6,"life":560,"armor":1120}],
    ["Bone Rush",[4,10,11,30,19,33],["weapon"],{"allSkills":2,"minionPct":120,"minionSpeed":25,"minionMoveSpeed":30}],
    ["Graveguard Bastion",[4,8,31,11],["body"],{"minionLife":45,"minionRes":30,"lifePct":12,"life":640,"armor":1280}],
    ["Twinstring",[13,12,22,23,33],["weapon"],{"allSkills":1,"spellPct":820,"coldPct":200,"firePct":200,"pierceRes":8,"manaOnKill":3},"bow"]];
  const gem = id => { const m = /^g_([a-z]+)([1-5])$/.exec(id); return m && GEMS.includes(m[1]) ? { type: GEMS.indexOf(m[1]), grade: +m[2] } : null; };
  const rune = id => { const m = /^r(\d\d)$/.exec(id); return m ? +m[1] : 0; };
  const runeId = n => 'r' + String(n).padStart(2, '0');
  const nameOf = id => { const g = gem(id), r = rune(id); return g ? GRADES[g.grade - 1] + ' ' + GEM_NAMES[g.type] : r ? (RUNES[r - 1] ?? '?') + ' Rune' : CRAFTS[id] ?? id; };
  const picture = id => { const g = gem(id), r = rune(id); return g ? 200 + g.type * 5 + g.grade - 1 : r ? 240 + r - 1 : id in CRAFTS ? 280 + Object.keys(CRAFTS).indexOf(id) : -1; };
  const nextOf = id => { const g = gem(id), r = rune(id); return g ? (g.grade < 5 ? id.slice(0, -1) + (g.grade + 1) : '') : r && r < 10 ? runeId(r + 1) : ''; };
  const STATS = { weaponPct: ['% Weapon Damage', 1], spellPct: ['% Spell Damage', 1], castSpeed: ['% Cast Speed', 1], attackSpeed: ['% Attack Speed', 1], allSkills: [' All Skills', 1], firePct: ['% Fire Damage', 1], coldPct: ['% Frost Damage', 1],
    lightningPct: ['% Lightning Damage', 1], poisonPct: ['% Poison Damage', 1], shadowPct: ['% Shadow Damage', 1], minionPct: ['% Minion Damage', 1], minionLife: ['% Minion Life', 1], crit: ['% Crit Chance', 1], critDamage: ['% Crit Damage', 1],
    life: [' Life', 1], lifePct: ['% Max Life', 1], mana: [' Mana', 1], manaPct: ['% Max Mana', 1], armor: [' Armor', 1], armorPct: ['% Armor', 1], block: ['% Block', 1], lifeSteal: ['% Life Steal', 1], lifeRegen: [' Life/sec', 1], manaRegen: [' Mana/sec', 1],
    resFire: ['% Fire Resist', 1], resCold: ['% Frost Resist', 1], resLightning: ['% Lightning Resist', 1], resPoison: ['% Poison Resist', 1], resShadow: ['% Shadow Resist', 1], moveSpeed: ['% Move Speed', 1], magicFind: ['% Magic Find', 1], goldFind: ['% Gold', 1] };
  const RES = ['resFire', 'resCold', 'resLightning', 'resPoison', 'resShadow'];
  const effects = (mods, most = 4) => {
    const m = { ...mods }, out = [];
    if (RES.every(k => m[k] && m[k] === m.resFire)) { out.push('+' + m.resFire + '% All Resistances'); for (const k of RES) delete m[k]; }
    for (const k of Object.keys(STATS)) if (m[k] > 0) out.push('+' + Math.round(m[k] * 10) / 10 + STATS[k][0]);
    return out.slice(0, most).join(' · ');
  };
  // What a class wants most, so the best idea comes first.
  const CASTER = { spellPct: 1.4, castSpeed: 1.2, allSkills: 30, firePct: 1, coldPct: .8, lightningPct: .8, poisonPct: .6, shadowPct: .6, mana: .2, manaPct: 1, life: .35, lifePct: 3, armorPct: .3 };
  const FIGHTER = { weaponPct: 1.2, attackSpeed: 1.2, allSkills: 20, crit: 2, critDamage: .5, lifeSteal: 4, life: .35, lifePct: 3, armorPct: .4, block: 1 };
  const MINIONS = { ...CASTER, minionPct: 1.4, minionLife: .6 };
  const worth = (w, cls) => {
    const like = { mage: CASTER, necro: MINIONS, druid: MINIONS }[cls] ?? FIGHTER;
    const base = Object.entries(w[3]).reduce((n, [k, v]) => n + (like[k] ?? (RES.includes(k) ? .25 : .05)) * v, 0);
    return w[2].includes('weapon') && like !== FIGHTER && !['spellPct', 'castSpeed', 'allSkills'].some(k => w[3][k]) ? base * .1 : base; // a sword word does nothing for a mage
  };

  // ---------------------------------------------------------------- reading the save
  let latest = 0, raw = null, sheet = null, who = '', stamp = 0;
  const things = s => [...s.bag ?? [], ...Object.values(s.gear ?? {}), ...Object.values(s.swap ?? {}), ...s.stash ?? [], ...(s.extraVaults ?? []).flat(), ...(s.cube?.in ?? []).map(x => x.k === 'item' && x.item)].filter(x => x && x.base);
  const onBench = s => [...s?.cube?.in ?? [], ...[s?.cube?.out ?? []].flat()].filter(x => x?.k === 'mat').map(x => x.id);
  const count = (s, id) => (s?.mats?.[id] ?? 0) + (s?.vaultMats?.[id] ?? 0) + onBench(s).filter(x => x === id).length;
  const filled = s => things(s).reduce((n, x) => n + (x.socketed?.length ?? 0), 0);
  const free = x => (x.sockets ?? 0) - (x.socketed?.length ?? 0);
  const done = id => !!store.done[who]?.[id];
  const finish = id => { if (who && !done(id)) { (store.done[who] ??= {})[id] = 1; keep(); return true; } return false; };
  const read = () => {
    let text = null;
    try { text = globalThis.ashenDesktop?.saves?.read?.() ?? localStorage.getItem('ashen.v2.characters'); } catch {}
    if (text === raw) return false;
    raw = text;
    try {
      const d = JSON.parse(text), one = d.slots.find(x => x.id === d.selected) ?? d.slots[0], before = sheet, same = who === one.id;
      sheet = one.sheet; who = one.id; stamp = Date.now();
      if (same && before) learn(before, sheet);
      return true;
    } catch { sheet = null; return true; }
  };
  // Compare two saves: did the player really do the step?
  const learn = (a, b) => {
    const old = new Map(things(a).map(x => [x.uid, x]));
    for (const x of things(b)) {
      const was = old.get(x.uid);
      if (!was) continue;
      if (was.rarity !== x.rarity) latest = x.uid;
    }
    for (const id of new Set([...Object.keys(a.mats ?? {}), ...Object.keys(a.vaultMats ?? {}), ...onBench(a)])) {
      const n = nextOf(id);
      if (n && count(a, id) - count(b, id) >= 3 && count(b, n) > count(a, n)) finish('merge');
    }
  };

  // ---------------------------------------------------------------- the runeword list: from the running game if possible, else the copy above
  let words = WORDS;
  // The game's rules file. It is still loading when this file starts, so wait for it.
  const rules = async () => {
    for (let i = 0; i < 240; i++) {
      const urls = [...new Set([...[...document.querySelectorAll('link[rel=modulepreload],script[type=module]')].map(e => e.href || e.src), ...performance.getEntriesByType('resource').map(e => e.name)])].filter(u => /\/realm-[^/]*\.js$/.test(u));
      if (urls.length && document.getElementById('title-start')) return urls;
      await new Promise(r => setTimeout(r, 250));
    }
    return [];
  };
  const fetchWords = async () => {
    const urls = await rules();
    for (const u of urls) {
      const all = Object.values(await import(u)), list = all.find(v => Array.isArray(v) && v.length > 20 && v[0]?.runes?.length && v[0].slots?.length && v[0].mods && v[0].name);
      if (list) { words = list.map(w => [String(w.name), w.runes.map(rune), w.slots, w.mods, w.base]).filter(w => w[1].every(Boolean)); return; }
    }
  };

  // An item the player has already started on: its first runes match the word.
  const begun = w => things(sheet).find(x => x.rarity === 0 && !x.runeword && x.sockets === w[1].length && w[2].includes(x.slot) && (!w[4] || w[4] === x.base) && x.socketed?.length && x.socketed.length < w[1].length && x.socketed.every((id, i) => id === runeId(w[1][i])));
  const needs = w => { const n = {}; for (const r of w[1].slice(begun(w)?.socketed.length ?? 0)) n[r] = (n[r] ?? 0) + 1; return Object.entries(n).filter(([r, k]) => count(sheet, runeId(+r)) < k).map(([r]) => +r); };
  const level = w => Math.max(...w[1]) * 2 - 1;
  const fits = (w, x) => x.rarity === 0 && x.sockets === w[1].length && !x.socketed?.length && !x.runeword && !(x.ethereal && x.dur === 0) && w[2].includes(x.slot) && (!w[4] || w[4] === x.base);
  const ideas = () => !sheet ? [] : words.map(w => ({ w, lack: needs(w), item: begun(w) ?? things(sheet).find(x => fits(w, x)), on: !!begun(w), v: worth(w, sheet.cls) }))
    .sort((a, b) => (b.on && !b.lack.length) - (a.on && !a.lack.length) || (b.lack.length === 0) - (a.lack.length === 0) || !!b.item - !!a.item || a.lack.length - b.lack.length || b.v - a.v);
  let cached = null, cachedFor = null;
  const best = () => { if (cachedFor !== sheet) { const all = ideas(), f = focus(2); cached = f ? all.find(x => x.item?.uid === f && String(x.w[1]) === '2,4') ?? all[0] : all[0]; cachedFor = sheet; } return cached; };
  const mergeable = () => { // gems first; keep the runes a good runeword needs
    if (!sheet) return null;
    const b = best(), kept = id => b && !b.lack.length ? b.w[1].filter(r => runeId(r) === id).length : 0;
    const ids = [...new Set([...Object.keys(sheet.mats ?? {}), ...Object.keys(sheet.vaultMats ?? {})])].filter(id => nextOf(id) && count(sheet, id) - kept(id) >= 3);
    return ids.sort((a, b) => (focus(1) ? (b === 'g_ruby1') - (a === 'g_ruby1') : 0) || !!gem(b) - !!gem(a) || count(sheet, b) - count(sheet, a))[0] ?? null;
  };

  // ---------------------------------------------------------------- pictures
  const atlas = new Image(); let cols = 25, rows = 12;
  atlas.onload = () => { cols = atlas.naturalWidth / 32; rows = atlas.naturalHeight / 32; draw(true); };
  atlas.src = 'pixel-d2/item-icons-b.webp';
  const icon = id => {
    const i = $('i', 'eg-i'), n = picture(id);
    if (n < 0) { i.textContent = '?'; return i; }
    i.style.backgroundImage = `url("${atlas.src}")`; i.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    i.style.backgroundPosition = `${n % 25 * 100 / (cols - 1)}% ${Math.floor(n / 25) * 100 / (rows - 1)}%`;
    return i;
  };
  const tile = (id, o = {}) => {
    const t = $('span', 'eg-t'), have = count(sheet, id), box = $('span', 'eg-b');
    box.append(icon(id));
    if (o.order) box.append($('b', 'eg-n', o.order));
    if (o.need) box.append($('b', 'eg-c' + (have >= o.need ? ' ok' : ' no'), have + '/' + o.need));
    t.append(box, $('small', '', o.name ?? nameOf(id)));
    return t;
  };
  const gear = (slot, rarity, o = {}) => { // rarity: 0 white, 1 blue, 2 yellow
    const t = $('span', 'eg-t'), box = $('span', 'eg-b eg-r' + rarity), img = $('img');
    img.src = `pixel-d2/pack-native/${BASES[slot] ?? 57}.webp`; img.alt = ''; img.onerror = () => img.remove();
    box.append(img);
    if (o.sockets) {
      const s = $('span', 'eg-s');
      for (let i = 0; i < o.sockets; i++) { const h = $('i', 'eg-h'); if (o.put?.[i]) h.append(icon(o.put[i])); s.append(h); }
      box.append(s);
    }
    t.append(box, $('small', '', o.name ?? ''));
    return t;
  };
  const sign = s => $('span', 'eg-o', s);
  const strip = (...parts) => { const s = $('div', 'eg-p'); s.append(...parts.flat()); return s; };
  const face = (n, text) => { // a portrait from the game's own sheet (4 x 4)
    const t = $('span', 'eg-t'), b = $('span', 'eg-b eg-face'), here = scope() === (n === SMITH ? 'smith' : 'alchemist') ? document.querySelector('#camp .camp-ask .camp-face') : null;
    b.style.backgroundImage = `url("${new URL('pixel-d2/camp-portraits.webp', document.baseURI).href}")`; b.style.backgroundPosition = here?.style.backgroundPosition || `${n % 4 * 100 / 3}% ${Math.floor(n / 4) * 100 / 3}%`;
    t.append(b, $('small', '', text)); return t;
  };
  const press = text => { const t = $('span', 'eg-t eg-wide'), b = $('span', 'eg-btn', text); t.append(b, $('small', '', 'click this')); return t; };
  const SMITH = 2, ALCHEMIST = 15;

  // ---------------------------------------------------------------- where the player is
  const scope = () => { const c = document.getElementById('camp'); return c && !c.hidden && c.getBoundingClientRect().width ? c.querySelector('.d-page')?.dataset.scope ?? '' : ''; };
  const button = (text, root = document) => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === text && !(b.closest('.d-tabs') && scope() === 'alchemist') && b.getBoundingClientRect().width);
  const top = () => [...document.querySelectorAll('dialog[open]')].at(-1);

  // ---------------------------------------------------------------- the four quests
  // A white or blue item the player owns, by name: it may be hidden in one of the pouches.
  const own = rarity => sheet && [...sheet.bag ?? [], ...Object.values(sheet.gear ?? {})].sort((a, b) => (b?.uid === focus(0)) - (a?.uid === focus(0)) || (b?.uid === latest) - (a?.uid === latest)).find(x => x?.base && (!focus(0) || x.uid === focus(0)) && x.rarity === rarity && !x.runeword && !x.socketed?.length && !/^(talisman|idol|charm|potion)$/.test(x.slot ?? ''));
  const yours = rarity => { const x = own(rarity); return x && `You have one: ${x.name}. Can't see it? Click the small bags under your inventory.`; };
  // Which thing to click next at the smith: the bag that holds the item, Craft, the item, then the button in the window.
  const atSmith = (rarity, action) => {
    if (scope() !== 'smith') return null;
    const d = top(); if (d) { const b = action && d.classList.contains('d-craft') ? button(action, d) : null; return b && !b.disabled ? b : null; }
    const x = own(rarity), cell = x && document.querySelector(`#camp [data-uid="${x.uid}"]`), craft = button('Craft');
    return x && !cell ? document.querySelector('#camp .d-satchel-slots') : craft?.getAttribute('aria-pressed') !== 'true' ? craft : cell;
  };
  const cellOf = x => x && document.querySelector(`#camp [data-uid="${x.uid}"]`);
  const stone = id => document.querySelector(`#camp [data-material-control="mat:${id}"], #camp [data-material-control="board:${id}"]`);
  // Gear with a hole that is safe to fill: never the white item a runeword is waiting for.
  const hole = () => { const f = focus(1) && givenItem(sheet, NPCQ[1]); if (f) return (f.sockets ?? 0) > holesFull(f) ? f : undefined; const b = sheet && best(), keepFor = b && !b.lack.length ? b.item?.uid : 0; return sheet && things(sheet).filter(x => (x.sockets ?? 0) > holesFull(x) && x.uid !== keepFor && !begunAny(x)).sort((a, c) => (c.rarity > 0) - (a.rarity > 0))[0]; };
  const begunAny = x => words.some(w => begun(w)?.uid === x.uid);
  const benchGem = () => onBench(sheet).find(id => gem(id)?.grade > 1);
  // In Isam's quest: the merged gem, never the player's own one. A gem the player picks themself is fine.
  const aGem = () => { if (!sheet) return; const have = Object.keys(sheet.mats ?? {}).filter(id => gem(id) && sheet.mats[id] > 0); if (have.includes(picked())) return picked(); return focus(1) ? ['g_ruby2', 'g_ruby1'].find(id => have.includes(id)) : have[0]; };
  // Click the stone, then the gear. Stones and gear can sit in different bags.
  const putIn = (id, item) => {
    if (top()) return button('Socket', top()) ?? button('Confirm', top()) ?? null;
    if (!/^(self|smith|trader|stash|alchemist)$/.test(scope())) return null;
    const bags = document.querySelector('#camp .d-satchel-slots');
    return picked() === id ? cellOf(item) ?? bags : stone(id) ?? bags;
  };
  // The save is written a second or two late. The item on screen shows its filled holes at once, so trust what is newer.
  const holesFull = x => Math.max(x?.socketed?.length ?? 0, cellOf(x)?.querySelectorAll('.gear-sockets b.filled').length ?? 0);
  // The stone the player picked. It stays picked when they open another bag, where the game no longer shows it, so remember it.
  let chosen = '';
  const picked = () => { const on = document.querySelector('#camp .d-cell.mat.on')?.dataset.materialControl; if (on) return chosen = on.split(':')[1]; if (chosen && stone(chosen)) chosen = ''; return chosen; };
  const nextRune = () => { const b = sheet && best(); const n = b?.item ? holesFull(b.item) : 0; return b?.item && !b.lack.length && n < b.w[1].length ? runeId(b.w[1][n]) : ''; };
  const smith = { id: 'smith', do: 'Talk to the smith in your camp.', pics: () => { const s = strip(SMITHS.map((n, i) => face(i * 3 + 2, n))); s.classList.add('eg-many'); return [s, $('div', 'eg-w', 'Each chapter has its own. Look for this name over their head.')]; }, seen: () => scope() === 'smith' };
  const bench = { id: 'bench', do: 'Go to Isam or his Alchemy Bench in your camp.', pics: () => [strip(face(ALCHEMIST, 'Isam')), $('div', 'eg-w', 'Early in chapter 1 Isam is not there yet. His bench is: use that.')], seen: () => scope() === 'alchemist' };
  const QUESTS = [
    { name: 'Turn white gear blue, then yellow', why: 'White gear is plain. Ash from monsters gives it bonuses.', steps: [
      smith,
      { id: 'craft', do: 'Click Craft, then click a white item.', pics: () => strip(face(SMITH, 'the smith'), sign('→'), press('Craft'), sign('→'), gear('helm', 0, { name: 'white item' })), seen: () => scope() === 'smith' && !!document.querySelector('dialog.d-craft[open]'), tip: () => yours(0), lack: () => !own(0) && 'You have no white item now. They drop everywhere: pick one up.', glow: () => atSmith(0) },
      { id: 'blue', do: 'Pick Enchant. It uses 1 Enchanting Ash.', pics: () => strip(gear('helm', 0, { name: 'white' }), sign('+'), tile('craft_rouse', { need: 1 }), sign('→'), gear('helm', 1, { name: 'blue: 1–2 bonuses' })), tip: () => yours(0), glow: () => atSmith(0, 'Enchant'), lack: () => !count(sheet, 'craft_rouse') && 'You have no Enchanting Ash yet. Any monster can drop it.' },
      { id: 'yellow', do: 'Pick Exalt on that blue item. It uses 1 Exalting Ash.', pics: () => strip(gear('helm', 1, { name: 'blue' }), sign('+'), tile('craft_ascend', { need: 1 }), sign('→'), gear('helm', 2, { name: 'yellow: 3–4 bonuses' })), tip: () => yours(1), glow: () => atSmith(1, 'Exalt'), lack: () => !count(sheet, 'craft_ascend') && 'You have no Exalting Ash yet. Elites and bosses drop it most.' },
    ] },
    { name: 'Three small ones make a better one', why: 'Never sell spare gems and low runes. Merge them.', steps: [
      bench,
      { id: 'recipes', do: 'Click Recipes. Every mix is listed there.', pics: () => strip(face(ALCHEMIST, 'Isam'), sign('→'), press('Recipes')), seen: () => !!document.querySelector('dialog.d-table-recipes[open]'), glow: () => scope() === 'alchemist' && !top() && button('Recipes') },
      { id: 'merge', do: 'Click the recipe, then Refinement.', pics: () => { const id = mergeable() ?? 'g_ruby1'; return strip(tile(id, { need: 3 }), sign('×3'), sign('→'), tile(nextOf(id))); },
        lack: () => !mergeable() && 'You need 3 of the same gem or rune. Pick up every one you see.', glow: () => {
        if (scope() !== 'alchemist') return null;
        const d = top(); if (d) return [...d.querySelectorAll('dt button')].find(b => b.textContent.includes(gem(mergeable() ?? '') ? 'Next-Grade Gem' : 'Next-Tier Rune')) ?? null;
        const go = button('Refinement'); return go && !go.disabled ? go : button('Recipes');
      } },
      { id: 'take', do: 'Your new gem is on the bench. Click it to take it.', pics: () => strip(tile('g_ruby2')), seen: () => !!sheet && !benchGem() && Object.keys(sheet.mats ?? {}).some(id => gem(id)?.grade > 1 && sheet.mats[id] > 0),
        glow: () => scope() === 'alchemist' && !top() && benchGem() ? document.querySelector(`#camp [data-cube-index="${(sheet.cube?.in ?? []).findIndex(x => x?.id === benchGem())}"]`) : null },
      { id: 'fill', do: 'Open your inventory. Click a gem, then click the gear.', pics: () => { const id = aGem() || 'g_ruby1'; return [strip(tile(id, { order: 1 }), sign('→'), gear(hole()?.slot in BASES ? hole().slot : 'helm', hole()?.rarity ?? 0, { sockets: 1, name: 'empty' }), sign('→'), gear('helm', hole()?.rarity ?? 0, { sockets: 1, put: [id], name: 'filled' })), $('div', 'eg-w', 'It stays in. The bonus depends on the gem and on the gear.')]; },
        tip: () => hole() && 'Your gear with a hole: ' + hole().name + (scope() && !cellOf(hole()) ? '. Click the small bags until you see it.' : ''), lack: () => !hole() && things(sheet).some(x => free(x) > 0 && holesFull(x) > (x.socketed?.length ?? 0)) ? '' : !hole() ? 'Your only gear with holes is perfect for a runeword. Do quest 4 first.' : !aGem() ? 'You have no gem now. Monsters drop them.' : '', glow: () => hole() && aGem() ? putIn(aGem(), hole()) : null },
    ] },
    { name: 'Make a runeword', why: 'The right runes in the right order in a white item give a huge bonus.', steps: [
      { id: 'runes', do: 'Get these runes. The numbers are the order.', pics: () => { const b = best(); return b ? [strip(...b.w[1].flatMap((r, i) => [i ? sign('+') : '', tile(runeId(r), { order: i + 1, need: 1 })])), wordLine(b)] : strip(); }, seen: () => !!best() && !best().lack.length },
      { id: 'base', do: () => { const b = best(); return b ? `Find a WHITE ${b.w[2].map(s => SLOTS[s] ?? s).join(' or ')} with exactly ${b.w[1].length} empty sockets.` : 'Find a white item.'; }, pics: () => { const b = best(); return b ? [strip(gear(b.w[2][0], 0, { sockets: b.w[1].length, name: 'white, ' + b.w[1].length + ' sockets' })), bad('Blue and yellow gear never works.')] : strip(); },
        seen: () => { const b = best(); return !!b && !b.lack.length && !!b.item; } },
      { id: 'word', do: 'Open your inventory. Click rune 1, then your item. Then the next rune.', pics: () => { const b = best(); if (!b) return strip(); const ids = b.w[1].map(runeId), s = b.item?.slot ?? b.w[2][0]; return [strip(...ids.map((id, i) => tile(id, { order: i + 1 })), sign('→'), gear(s, 0, { sockets: ids.length, put: ids, name: b.w[0] })), bad('Wrong order = no runeword, and the runes stay in.')]; }, tip: () => { const b = best(); return b?.item && (nextRune() ? `Your item: ${b.item.name}. Next: ${nameOf(nextRune())}` : 'All runes are in. One moment…'); },
        lack: () => { const b = best(); return !b ? '' : b.lack.length ? 'You still need: ' + b.lack.map(r => nameOf(runeId(r))).join(', ') : !b.item ? `You need a white ${b.w[2].map(x => SLOTS[x] ?? x).join(' or ')} with exactly ${b.w[1].length} empty sockets.` : ''; },
        stop: () => { const p = picked(), n = nextRune(); return p && n && p !== n ? `STOP! You picked ${nameOf(p)}. The next one is ${nameOf(n)}.` : ''; },
        glow: () => nextRune() ? putIn(nextRune(), best().item) : null },
    ] },
  ];
  const STEPS = QUESTS.flatMap((q, i) => q.steps.map((s, k) => ({ ...s, q: i, k })));
  const wordLine = b => { const d = $('div', 'eg-w'); d.append($('b', '', b.w[0]), ' ' + effects(b.w[3]), $('small', '', ' Level ' + level(b.w) + ' · ' + b.w[2].map(s => SLOTS[s] ?? s).join(' or '))); return d; };
  const bad = t => $('div', 'eg-x', '✖ ' + t);
  // ---------------------------------------------------------------- the three real quests: given by Brei and Isam in the chapter 1 camp
  // They are added to the game's own quest list, so the "!", the talk and the quest log are the game's own.
  // When the player has talked to the giver, the starter item and materials go to the character once, and the game saves.
  const gemsOf = s => Object.keys(s.mats ?? {}).filter(id => gem(id)).reduce((n, id) => n + s.mats[id], 0);
  const NPCQ = [
    { id: 'eg-smith', who: 'smith', face: SMITH, giver: 'Brei', name: 'From White to Gold', find: [['craft_rouse', 1], ['craft_ascend', 1]], findText: 'Find 1 Enchanting Ash and 1 Exalting Ash.',
      ready: s => s.mats?.craft_rouse >= 1 && s.mats?.craft_ascend >= 1, gives: { craft_rouse: 1, craft_ascend: 1 }, item: ['boots', 'sandals', 0], made: x => x.rarity >= 2,
      ask: 'So you found ash. Most people throw it away. Take these plain boots and a pinch of each kind. Click Craft here at my forge: Enchant turns them blue, Exalt turns them yellow. What you make, you keep.',
      objective: 'Turn the boots from Brei blue, then yellow', done: 'Now you know what the ash is for. Do the same with any plain gear you like.', rewardText: 'The boots you craft' },
    { id: 'eg-gems', who: 'alchemist', face: ALCHEMIST, giver: 'Isam', name: 'Three Into One', find: [['g_ruby1', 3]], findText: 'Find any 3 gems, and bring Isam back to camp.',
      ready: s => gemsOf(s) >= 3 && s.quests?.includes('q3'), gives: { g_ruby1: 3 }, item: ['body', 'robe', 1], made: x => x.socketed?.length > 0,
      ask: 'You carry gems, but you do not use them. Here are three small ones and armor with an empty socket. Merge the three on my bench, then put the better gem into the armor. Keep it.',
      objective: 'Merge 3 gems at the Alchemy Bench, then put one in the armor from Isam', done: 'Three small ones make a better one. It works for low runes too.', rewardText: 'The armor with your gem' },
    { id: 'eg-runes', who: 'alchemist', face: ALCHEMIST, giver: 'Isam', name: 'Two Runes, One Word', find: [['r02', 1], ['r04', 1]], findText: 'Find 2 different runes and reach level 7.',
      ready: s => Object.keys(s.mats ?? {}).filter(id => rune(id) && s.mats[id] > 0).length >= 2 && s.quests?.includes('q3') && levelOf(s) >= 7, gives: { r02: 1, r04: 1 }, item: ['helm', 'hood', 2], made: x => !!x.runeword,
      ask: 'Runes are letters. In the right order they make a word, and the word has power. Take this plain hood and two runes. Put in the Moss Rune first, then the Bone Rune. Keep what you make.',
      objective: 'Put the Moss Rune, then the Bone Rune, in the hood from Isam', done: 'Plain gear, the exact number of sockets, the right order. Remember those three.', rewardText: 'The runeword hood you make' },
  ];
  let G = {}, live = null, liveMap = null, lists = null, zone = ''; // G: the game's own functions; live: the character being played
  const levelOf = s => { try { return G.level?.(s) || 1; } catch { return 1; } };
  const fetchGame = async () => {
    for (const u of await rules()) {
      for (const f of Object.values(await import(u))) {
        if (Array.isArray(f) && f[0]?.id === 1 && f[0].areas?.[0]?.id && Array.isArray(f[0].quests)) zone = f[0].areas[0].id; // the first zone, open to every new character
        if (typeof f !== 'function') continue;
        const t = Function.prototype.toString.call(f);
        if (t.length < 1500 && t.includes('keepHoles:') && t.includes('huntressWeapon') && t.includes('openingLevel')) G.make = f;
        else if (t.length < 400 && t.includes('"equipped"') && t.includes('"bagged"') && t.includes('nextUid')) G.put = f;
        else if (/^\w+=>\w+\(\w+\.exp\)\.level$/.test(t)) G.level = f;
        else if (t.length < 60 && /^\w+=>\w+\[\w+\]\?\?\w+\[0\]$/.test(t)) { try { const a = f(0); if (Array.isArray(a) && a.some(q => q?.id === 'q1' && q.goal && q.key)) lists = a; } catch {} }
      }
    }
    if (!G.make || !G.put || !lists) console.warn('[english crafting guide] quests off: ' + [G.make ? '' : 'make', G.put ? '' : 'put', lists ? '' : 'list'].join(' '));
  };
  const dice = { next: Math.random, int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), range: (a, b) => a + Math.random() * (b - a), pick: a => a[Math.floor(Math.random() * a.length)], chance: n => Math.random() * 100 < n, snapshot: () => 0 };
  const taken = (s, q) => s?.egCraft?.[q.id]?.uid ? s.egCraft[q.id] : null, over_ = (s, q) => !!s?.quests?.includes(q.id);
  const givenItem = (s, q) => { const t = taken(s, q); return t ? things(s).find(x => x.uid === t.uid) : null; };
  const grant = (s, q) => {
    const [slot, base, holes] = q.item, x = G.make(dice, 0, levelOf(s), 0, slot, undefined, { base, rarity: 0, ethereal: false });
    delete x.ethereal; if (holes) { x.sockets = holes; x.socketed = []; } else { delete x.sockets; delete x.socketed; }
    if (!G.put(s, x, false)) return false; // bag full: nothing is given, the "!" stays
    s.mats ??= {}; for (const [id, n] of Object.entries(q.gives)) s.mats[id] = (s.mats[id] ?? 0) + n;
    (s.egCraft ??= {})[q.id] = { uid: x.uid, n: (s.egCraft[q.id]?.n ?? 0) + 1 };
    return true;
  };
  // The character being played, straight from the game: ask the game to save (its own window.__keep) and look at what it saves.
  // Only an offline character is saved this way, so an online one is never found and never touched.
  const catchLive = () => {
    const map = Array.prototype.map, look = () => {
      let got = null;
      Array.prototype.map = function (...a) { if (this?.[0]?.sheet?.bag && this[0].id) got = this; return map.apply(this, a); };
      try { window.__keep?.(); } finally { Array.prototype.map = map; }
      const id = got && (() => { try { return JSON.parse(globalThis.ashenDesktop?.saves?.read?.() ?? localStorage.getItem('ashen.v2.characters')).selected; } catch { return ''; } })();
      return id ? got.find(x => x.id === id) : null;
    };
    const a = look(), b = a && look();
    return a && b && a.sheet === b.sheet && !a.sheet.realmEconomy && a.mapProgress ? a : null; // a different object each time would be a copy: leave it alone
  };
  const update = () => {
    if (!live || !G.make || !G.put || !lists) return;
    const s = live, at = scope(), read = liveMap.readQuests ??= []; let changed = false;
    for (const q of NPCQ) {
      if (over_(s, q)) continue;
      if (!s.egCraft?.[q.id]) { if (!q.ready(s)) continue; (s.egCraft ??= {})[q.id] = {}; changed = true; } // from now on it is offered, even if the materials get used
      const t = taken(s, q), x = givenItem(s, q), i = read.indexOf(q.id);
      if (t) {
        if (x && q.made(x)) { s.quests.push(q.id); changed = true; continue; }
        if (x && !(q.id === 'eg-runes' && x.socketed?.length >= x.sockets)) continue;
        if (t.n >= 2) s.quests.push(q.id); // sold, lost, or runes in the wrong order: one new try, then it is closed
        else { s.egCraft[q.id] = { n: t.n }; if (i >= 0) read.splice(i, 1); }
        changed = true;
      } else if (i >= 0) { if (at !== q.who || !grant(s, q)) read.splice(i, 1); changed = true; } // only the giver can start it
    }
    if (changed) window.__keep?.();
  };
  // Put the quests in the game's list only while they are on offer to the offline character being played.
  const offer = () => {
    if (!lists) return;
    const first = lists[0];
    NPCQ.forEach(q => {
      const i = lists.findIndex(x => x.id === q.id), on = !!live && (!!live.egCraft?.[q.id] || over_(live, q));
      if (on && i < 0) lists.push({ id: q.id, key: q.id, tier: 0, name: q.name, giver: q.giver, giverRole: q.who, area: 'town1', offerAt: zone || first.offerAt || first.area, goal: 'search', landmark: q.id, objective: q.objective, ask: q.ask, done: q.done, returnedText: q.done, reward: {}, rewardText: q.rewardText });
      if (!on && i >= 0) lists.splice(i, 1);
    });
  };
  // The guide follows the item the giver handed over.
  const focus = i => sheet && taken(sheet, NPCQ[i]) && !over_(sheet, NPCQ[i]) ? taken(sheet, NPCQ[i]).uid : 0;
  const follow = () => {
    if (!sheet || !who) return;
    NPCQ.forEach((q, i) => {
      const t = taken(sheet, q), x = givenItem(sheet, q), got = (store.got ??= {})[who] ??= {};
      if (t && got[q.id] !== t.uid) { got[q.id] = t.uid; for (const s of QUESTS[i].steps) delete store.done[who]?.[s.id]; if (!over_(sheet, q)) { store.quest = i; store.tab = 0; store.closed = false; store.small = false; } keep(); drawn = ''; }
      if (x) { if (i === 0 && x.rarity >= 1) finish('blue'); if (i === 0 && x.rarity >= 2) finish('yellow'); if (i === 1 && x.socketed?.length) finish('fill'); if (i === 2 && x.runeword) finish('word'); }
      if (over_(sheet, q)) for (const s of QUESTS[i].steps) finish(s.id);
    });
  };

  // ---------------------------------------------------------------- the window
  const css = $('style'); css.id = 'en-guide-style';
  css.textContent = `
#en-guide{position:fixed;inset:auto;margin:0;padding:0;box-sizing:border-box;width:min(372px,92vw);max-height:84vh;overflow:hidden;display:flex;flex-direction:column;z-index:9998;border:2px solid #b8843e;border-radius:4px;background:#120e14f5;color:#efe6d2;font:15px/1.35 "Segoe UI",Arial,sans-serif;letter-spacing:0;text-shadow:none;text-align:left;box-shadow:0 6px 24px #000a;pointer-events:auto}
#en-guide *{box-sizing:border-box;letter-spacing:0;text-shadow:none}
#en-guide[hidden]{display:none}
#en-guide button{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 10px;border:1px solid #6b5330;border-radius:3px;background:#2a1f16;color:#f3dfb7;font:600 13px/1.2 "Segoe UI",Arial,sans-serif;text-align:center}
#en-guide button:hover{background:#4a3420;border-color:#e0a850}
#en-guide .eg-top{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;background:linear-gradient(90deg,#5a3217,#2a1a10);cursor:move;user-select:none}
#en-guide .eg-top b{flex:1;font-size:15px;color:#ffdda1}
#en-guide .eg-top button{padding:2px 9px;font-size:15px}
#en-guide .eg-tabs{display:flex;gap:4px;padding:8px 10px 0}
#en-guide .eg-tabs button{flex:1}
#en-guide .eg-tabs .on{background:#8a4a16;border-color:#ffc070;color:#fff}
#en-guide .eg-in{padding:10px 12px 12px;overflow:auto;scrollbar-width:thin}
#en-guide .eg-quests{display:flex;gap:5px;margin-bottom:8px}
#en-guide .eg-quests button{flex:1;padding:3px 0}
#en-guide .eg-quests .on{border-color:#ffc070;background:#5a3a1c}
#en-guide .eg-quests .ok{color:#8edea9}
#en-guide h4{margin:0 0 2px;font:600 18px/1.25 "Segoe UI",Arial,sans-serif;color:#ffe2a6}
#en-guide .eg-why{margin:0 0 8px;color:#c4b8a4;font-size:14px}
#en-guide .eg-do{margin:10px 0 6px;font-size:16px;font-weight:600;color:#fff}
#en-guide .eg-dots{display:flex;gap:4px;margin:0 0 4px}
#en-guide .eg-dots i{flex:1;height:5px;border-radius:3px;background:#40362c}
#en-guide .eg-dots .ok{background:#6fd18a}
#en-guide .eg-dots .on{background:#ffb454}
#en-guide .eg-p{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:center;gap:6px;padding:10px 6px;margin:4px 0;border:1px solid #3c3040;border-radius:4px;background:#1b1520}
#en-guide .eg-t{display:flex;flex-direction:column;align-items:center;width:74px;gap:3px}
#en-guide .eg-t small{font-size:12px;line-height:1.15;color:#d8ccb8;text-align:center}
#en-guide .eg-b{position:relative;display:grid;place-items:center;width:58px;height:58px;border:2px solid #57493a;border-radius:4px;background:#0d0a10}
#en-guide .eg-r0{border-color:#c6cbd1}#en-guide .eg-r1{border-color:#6f9dff}#en-guide .eg-r2{border-color:#ffd95e}
#en-guide .eg-b img{max-width:44px;max-height:50px;image-rendering:pixelated}
#en-guide .eg-face{width:78px;height:78px;background-size:400% 400%;background-repeat:no-repeat;border-color:#ad7a42}
#en-guide .eg-wide{width:auto}
#en-guide .eg-many{gap:4px}#en-guide .eg-many .eg-face{width:58px;height:58px}#en-guide .eg-many .eg-t{width:62px}#en-guide .eg-many small{font-size:11px}
#en-guide .eg-btn{display:grid;place-items:center;height:42px;margin:8px 0;padding:0 14px;border:2px solid #ffd05a;border-radius:3px;background:#5a3a1c;color:#fff;font-weight:700}
#en-guide .eg-i{display:block;width:46px;height:46px;image-rendering:pixelated;background-repeat:no-repeat}
#en-guide .eg-s{position:absolute;inset:0;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:3px}
#en-guide .eg-h{display:grid;place-items:center;width:23px;height:23px;border-radius:50%;border:2px solid #e8dcc4;background:#000c}
#en-guide .eg-h .eg-i{width:21px;height:21px}
#en-guide .eg-n{position:absolute;left:-7px;top:-7px;width:20px;height:20px;border-radius:50%;background:#e08a2c;color:#140c06;font:700 13px/20px "Segoe UI",Arial;text-align:center}
#en-guide .eg-c{position:absolute;right:-2px;bottom:-2px;padding:0 4px;border-radius:3px;background:#000d;font:700 12px/16px "Segoe UI",Arial}
#en-guide .eg-c.ok{color:#8edea9}#en-guide .eg-c.no{color:#ff9b90}
#en-guide .eg-o{align-self:flex-start;height:58px;display:grid;place-items:center;font-size:24px;font-weight:700;color:#ffc070}
#en-guide .eg-w{margin:6px 0;font-size:14px;color:#d9e6ff}#en-guide .eg-w b{color:#ffb071}#en-guide .eg-w small{display:block;color:#a99f8f;font-size:13px}
#en-guide .eg-x{margin:4px 0;color:#ff9b90;font-size:14px}
#en-guide .eg-wait{margin:6px 0;padding:6px 8px;border-left:3px solid #ffb454;background:#2a1f12;color:#ffdca8;font-size:14px}
#en-guide .eg-yes{margin:6px 0;padding:6px 8px;border-left:3px solid #6fd18a;background:#12241a;color:#bff0cd;font-size:14px}
#en-guide .eg-stop{margin:6px 0;padding:8px;border:2px solid #ff4b3e;border-radius:3px;background:#3a0f0c;color:#fff;font-size:16px;font-weight:700}
#en-guide .eg-foot{display:flex;gap:6px;margin-top:10px}#en-guide .eg-foot span{flex:1}
#en-guide .eg-card{margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid #3a2f28}
#en-guide.small .eg-tabs,#en-guide.small .eg-in{display:none}
#en-guide.small{width:auto}
.eg-glow{outline:3px solid #ffd05a!important;outline-offset:2px!important;animation:eg-glow 1s ease-in-out infinite alternate!important}
@keyframes eg-glow{from{outline-color:#ffd05a}to{outline-color:#ffd05a33}}
.d-head>.eg-open{align-self:center}`;
  document.head.append(css);
  const box = $('div'); box.id = 'en-guide'; box.hidden = true;
  if ('popover' in box) box.popover = 'manual';
  const bar = $('div', 'eg-top'), title = $('b', '', 'Crafting Guide'), less = $('button', '', '–'), shut = $('button', '', '✕'), tabs = $('div', 'eg-tabs'), inside = $('div', 'eg-in');
  less.title = 'Make small'; shut.title = 'Close (F7 opens it again)';
  bar.append(title, less, shut); box.append(bar, tabs, inside); document.body.append(box);

  const current = () => { // the quest being shown and its first open step
    if (store.quest == null) { const n = QUESTS.findIndex(x => x.steps.some(s => !done(s.id))); if (n < 0 || !who) return n < 0 ? null : { q: 0, k: 0 }; store.quest = n; }
    const q = Math.min(store.quest, QUESTS.length - 1);
    if (q >= 0 && !focus(q) && !over_(sheet, NPCQ[q])) return { q, k: -1, locked: true };
    return q < 0 ? null : { q, k: QUESTS[q].steps.findIndex(s => !done(s.id)) };
  };
  let lit = null, held = false; // lit: what is highlighted now; held: the player is dragging the guide
  const place = () => {
    const z = Math.max(1, Math.min(1.7, 1.15 * Math.min(innerWidth / 1920, innerHeight / 1080))); box.style.zoom = z; // bigger window, bigger guide
    const r = box.getBoundingClientRect(), w = r.width || 372 * z, h = Math.min(r.height || 300, innerHeight);
    let x = store.x ?? innerWidth - w - innerWidth * .012, y = store.y ?? innerHeight * .42;
    // Never sit on the thing the player has to click next: step aside to the first free spot.
    const g = lit?.isConnected ? lit.getBoundingClientRect() : null, fix = (a, b) => [Math.max(4, Math.min(innerWidth - w - 4, a)), Math.max(4, Math.min(innerHeight - h - 4, b))];
    const c = document.getElementById('camp')?.getBoundingClientRect(), half = c?.width && c.width < innerWidth * .7 && !top() ? c : null; // a half-screen window: stay on the free side
    const over = (r, [a, b]) => r && r.width && a < r.right + 12 && a + w > r.left - 12 && b < r.bottom + 12 && b + h > r.top - 12, hits = p => over(g, p) || over(half, p);
    if (!held && hits(fix(x, y))) {
      const R = innerWidth, B = innerHeight, free = [[R, B * .42], [0, B * .42], [R, B], [0, B], [R, 0], [0, 0], [R / 2 - w / 2, B], ...(g ? [[g.right + 20, g.top], [g.left - w - 20, g.top]] : [])].map(p => fix(...p)).find(p => !hits(p));
      if (free) [x, y] = free;
    }
    const left = Math.max(4, Math.min(innerWidth - w - 4, x)), up = Math.max(4, Math.min(innerHeight - Math.min(h, 60) - 4, y));
    box.style.left = left / z + 'px'; box.style.top = up / z + 'px';
    box.style.maxHeight = Math.max(160, innerHeight - up - 10) / z + 'px';
  };
  const questPage = () => {
    const c = current(), out = [], row = $('div', 'eg-quests');
    QUESTS.forEach((q, i) => {
      const all = q.steps.every(s => done(s.id)), b = $('button', (c?.q === i ? 'on ' : '') + (all ? 'ok' : ''), all ? '✔ ' + (i + 1) : String(i + 1));
      b.title = q.name; b.onclick = () => { store.quest = i; keep(); draw(true); }; row.append(b);
    });
    out.push(row);
    if (!c) return [...out, $('h4', '', 'You know it all now'), $('p', 'eg-why', 'Look at "What can I make?" whenever you find new runes or gems.')];
    const q = QUESTS[c.q];
    out.push($('h4', '', q.name), $('p', 'eg-why', q.why));
    if (c.locked) { const n = NPCQ[c.q], ready = !!sheet?.egCraft?.[n.id]; // not taken yet: what to find, and who to talk to
      if (!ready) out.push($('p', 'eg-do', '1. ' + n.findText), strip(...n.find.map(([id, k]) => tile(id, { need: k }))));
      out.push($('p', 'eg-do', (ready ? '' : '2. ') + `Talk to ${n.giver} in the chapter 1 camp.`), strip(face(n.face, n.giver), sign('!')), $('div', ready ? 'eg-yes' : 'eg-wait', ready ? `${n.giver} has a quest for you: look for the ! over their head.` : `The ! appears over ${n.giver} when you have them.`)); return out; }
    const dots = $('div', 'eg-dots'); q.steps.forEach((s, i) => dots.append($('i', done(s.id) ? 'ok' : i === c.k ? 'on' : ''))); out.push(dots);
    if (c.k < 0) {
      const next = QUESTS.findIndex(x => x.steps.some(s => !done(s.id)));
      out.push($('div', 'eg-yes', '✔ Quest done!'));
      const on = $('button', '', next < 0 ? 'What can I make?' : 'Next quest ›'), foot = $('div', 'eg-foot');
      on.onclick = () => { if (next < 0) store.tab = 1; else store.quest = next; keep(); draw(true); };
      foot.append($('span'), on); return [...out, foot];
    }
    const s = q.steps[c.k];
    out.push($('p', 'eg-do', `${c.k + 1}. ${typeof s.do === 'function' ? s.do() : s.do}`), ...[s.pics()].flat());
    const wait = sheet && s.lack?.(), tip = sheet && !wait && s.tip?.(); if (wait) out.push($('div', 'eg-wait', wait)); if (tip) out.push($('div', 'eg-yes', tip)); const stop = sheet && s.stop?.(); if (stop) out.push($('div', 'eg-stop', stop));
    const foot = $('div', 'eg-foot'), back = $('button', '', '‹ Back'), skip = $('button', '', 'Skip ›');
    back.onclick = () => { const p = q.steps[c.k - 1]; if (p) { delete store.done[who]?.[p.id]; store.held = p.id; } keep(); draw(true); };
    skip.onclick = () => { store.held = ''; finish(s.id); keep(); draw(true); };
    if (c.k) foot.append(back); foot.append($('span'), skip); out.push(foot);
    return out;
  };
  const makePage = () => {
    if (!sheet) return [$('p', 'eg-why', 'Load an offline character first. The guide reads what you own from its save.')];
    const out = [], list = ideas().filter(x => x.lack.length < 2).slice(0, 6);
    out.push($('h4', '', 'Runewords'), $('p', 'eg-why', 'White gear, exact sockets, runes in this order.'));
    for (const x of list) {
      const card = $('div', 'eg-card'), ids = x.w[1].map(runeId), n = ids.length, where = x.w[2].map(s => SLOTS[s] ?? s).join(' or ');
      card.append(strip(...ids.map((id, i) => tile(id, { order: i + 1, need: x.w[1].filter(r => runeId(r) === id).length })), sign('→'), gear(x.item?.slot ?? x.w[2][0], 0, { sockets: n, put: ids, name: x.w[0] })), wordLine(x));
      card.append(x.lack.length ? $('div', 'eg-wait', 'Missing: ' + x.lack.map(r => nameOf(runeId(r))).join(', ')) : x.item ? $('div', 'eg-yes', '✔ You can make this now, in: ' + x.item.name) : $('div', 'eg-yes', `✔ You have the runes. Find a white ${where} with ${n} sockets.`));
      out.push(card);
    }
    if (!list.length) out.push($('div', 'eg-wait', 'No runes for one yet. Keep every rune you find.'));
    const ids = [...new Set([...Object.keys(sheet.mats ?? {}), ...Object.keys(sheet.vaultMats ?? {})])].filter(id => nextOf(id) && count(sheet, id) >= 3);
    if (ids.length) { out.push($('h4', '', 'Merge at the Alchemy Bench')); for (const id of ids.slice(0, 5)) out.push(strip(tile(id, { need: 3 }), sign('→'), tile(nextOf(id)))); }
    const ash = [['craft_rouse', 0, 1, 'white → blue'], ['craft_ascend', 1, 2, 'blue → yellow']].filter(([id]) => count(sheet, id));
    if (ash.length) { out.push($('h4', '', 'At the Smith')); for (const [id, a, b, t] of ash) out.push(strip(gear('helm', a), sign('+'), tile(id, { name: count(sheet, id) + ' × ' + nameOf(id) }), sign('→'), gear('helm', b, { name: t }))); }
    return out;
  };
  let drawn = '';
  const draw = force => {
    if (box.hidden) return;
    const c = current(), key = [store.tab, who, raw?.length, stamp, store.small, c?.q, c?.k, c?.locked, JSON.stringify(store.done[who] ?? {}), c && c.k >= 0 && sheet ? (QUESTS[c.q].steps[c.k].stop?.() ?? '') + (QUESTS[c.q].steps[c.k].tip?.() ?? '') : ''].join('|');
    if (!force && key === drawn) return;
    drawn = key;
    const total = STEPS.length, got = STEPS.filter(s => done(s.id)).length;
    title.textContent = `Crafting Guide  ${got}/${total}`; less.textContent = store.small ? '+' : '–'; box.classList.toggle('small', !!store.small);
    tabs.replaceChildren(...['Quests', 'What can I make?'].map((t, i) => { const b = $('button', (store.tab ?? 0) === i ? 'on' : '', t); b.onclick = () => { store.tab = i; keep(); draw(true); inside.scrollTop = 0; }; return b; }));
    const y = inside.scrollTop; inside.replaceChildren(...(store.tab ? makePage() : questPage())); inside.scrollTop = y;
    place();
  };
  const show = on => { store.closed = !on; if (on) store.small = false; keep(); tick(); draw(true); };
  shut.onclick = () => show(false);
  less.onclick = () => { store.small = !store.small; keep(); draw(true); };
  // Clicks on the guide must not reach the game (it would attack).
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel', 'contextmenu', 'dblclick']) box.addEventListener(t, e => e.stopPropagation());
  bar.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || e.button) return;
    const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = m => { held = true; store.x = m.clientX - dx; store.y = m.clientY - dy; place(); }, end = () => { held = false; removeEventListener('pointermove', move, true); removeEventListener('pointerup', end, true); keep(); };
    addEventListener('pointermove', move, true); addEventListener('pointerup', end, true);
  });
  addEventListener('keydown', e => { if (e.key === 'F7' && !e.repeat) { e.preventDefault(); e.stopPropagation(); show(box.hidden || !!store.small); } }, true);

  // ---------------------------------------------------------------- twice a second: look, tick off, point at things
  let over = null, quiet = 0, waiting = null, tries = 0, nextTry = 0;
  // The moment the player clicks the highlighted thing, the highlight goes out, so nobody clicks it twice by mistake.
  addEventListener('click', e => { if (lit?.contains(e.target)) { 
    const gear = lit.dataset.uid, act = !lit.closest('.d-tabs') && /^(Enchant|Exalt|Refinement)$/.test(lit.textContent.trim());
    lit.classList.remove('eg-glow'); lit = null; quiet = Date.now() + (act ? 3500 : gear ? 900 : 200); waiting = act ? raw : null; // after a real craft, wait until the game has saved it
  } }, true);
  const tick = () => {
    const stage = document.getElementById('stage'), playing = !!document.getElementById('bag-btn')?.getBoundingClientRect().width && !stage?.inert && !document.getElementById('title-menu')?.getBoundingClientRect().width && !document.querySelector('.cg-root,.companion-scene[open]');
    read(); if (playing) follow();
    if (playing && !live && lists && tries < 4 && Date.now() > nextTry) { tries++; nextTry = Date.now() + 2500; const c = catchLive(); live = c?.sheet ?? null; liveMap = c?.mapProgress ?? null; }
    if (!playing) { live = null; tries = 0; }
    if (playing) update();
    if (playing || document.getElementById('title-menu')?.getBoundingClientRect().width) offer();
    if (waiting !== null && raw !== waiting) { waiting = null; quiet = 0; }
    if (playing) {
      const c = current(), s = c && c.k >= 0 ? QUESTS[c.q].steps[c.k] : null;
      for (const x of STEPS) if (x.seen && x.id !== store.held && !done(x.id) && x.seen()) finish(x.id);
      if (!scope()) chosen = ''; else picked();
      if (s && s.id === store.held && s.seen && !s.seen()) store.held = '';
      const offered = live && NPCQ.some(q => q.who === scope() && live.egCraft?.[q.id] && !taken(live, q) && !over_(live, q)) && [...document.querySelectorAll('#camp .d-tabs button')].find(b => /^Quests/.test(b.textContent.trim()) && !b.classList.contains('on')); // a new quest here: point at the Quests tab
      const mine = NPCQ[Math.min(store.quest ?? 0, 2)], back = !store.closed && focus(NPCQ.indexOf(mine)) && c?.k >= 0 && scope() === mine.who && mine.id !== 'eg-runes' && !top() && /^Quests/.test(document.querySelector('#camp .d-tabs button.on')?.textContent.trim() ?? '') && document.querySelector('#camp .d-tabs button:not(.on)'); // quest taken: back to the forge or bench
      const g = (!focus(store.quest ?? 0) && offered) || back || !store.closed && !store.tab && Date.now() > quiet && s?.glow?.() || null;
      if (g !== lit) { lit?.classList.remove('eg-glow'); g?.classList.add('eg-glow'); lit = g; if (g?.closest('dialog')) g.scrollIntoView({ block: 'nearest' }); }
      const head = document.querySelector('#camp:not([hidden]) .d-head'); // a button in the smith's, alchemist's and inventory windows
      if (head && ['smith', 'alchemist', 'trader', 'self', 'stash'].includes(scope()) && !head.querySelector('.eg-open') && head.querySelector('.camp-ask,.d-gold')) {
        const b = $('button', 'camp-ask eg-open', 'Crafting Guide'); b.type = 'button'; b.onclick = () => show(!!box.hidden || !!store.small);
        (head.querySelector('.camp-ask') ?? head.querySelector('.d-gold').previousElementSibling ?? head.firstElementChild).after(b);
      }
    } else if (lit) { lit.classList.remove('eg-glow'); lit = null; }
    const want = playing && !store.closed;
    if (box.hidden === want) { box.hidden = !want; drawn = ''; if (box.popover) try { want ? box.showPopover() : box.hidePopover(); } catch {} }
    const d = top() ?? null; // a game window that opens on top would cover the guide: bring it back up
    if (d !== over) { over = d; if (want && box.popover) try { box.hidePopover(); box.showPopover(); } catch {} }
    draw(); if (!box.hidden) place();
  };
  let beat = 0;
  setInterval(() => { if (beat++ % 4 && !scope()) return; try { tick(); // 8 times a second in a camp window, twice a second elsewhere
    } catch (e) { console.warn('[english crafting guide] ' + (e?.stack ?? e)); } }, 125);
  addEventListener('resize', () => { if (!box.hidden) place(); });
  fetchGame().catch(e => console.warn('[english crafting guide] ' + e));
  fetchWords().then(() => { drawn = ''; cachedFor = null; }, () => {});
} catch (e) { console.warn('[english crafting guide]', e); } })();
