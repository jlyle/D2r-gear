// Item database and build guides for Perfect Roll.
// Stats are summarized key affixes; ranges shown as low-high. Edit freely.
// type: unique | set | runeword | rare | charm
// slot: helm | amulet | ring | weapon | offhand | armor | gloves | belt | boots | charm
// fcr: fixed (or minimum-roll) Faster Cast Rate the item contributes
// cls: class restriction · merc: usable by Act 2 mercenary as weapon (merc weapons are also matched by base type in app.js)
// size: inventory cells for charms

const CLASSES = ["Amazon", "Assassin", "Barbarian", "Druid", "Necromancer", "Paladin", "Sorceress", "Warlock"];

// App version: goes into backup file names. Keep in step with "version" in the Android app's package.json.
const APP_VERSION = "1.7.13";

const ITEMS = [
  // ---------- HELMS ----------
  { name: "Tarnhelm", type: "unique", slot: "helm", req: 15, stats: "+1 all skills, 25-50% MF, 75% extra gold" },
  { name: "Lore", type: "runeword", slot: "helm", req: 27, runes: "Ort Sol", stats: "+1 all skills, +10 energy, 30% light res, damage reduced by 7" },
  { name: "Peasant Crown", type: "unique", slot: "helm", req: 28, stats: "+1 all skills, 15% FRW, +20 vitality, +20 energy" },
  { name: "Rockstopper", type: "unique", slot: "helm", req: 31, stats: "30% FHR, 10% DR, cold/fire/light res" },
  { name: "Guillaume's Face", type: "unique", slot: "helm", req: 34, stats: "30% FHR, 15% crushing blow, 35% deadly strike, +15 str" },
  { name: "Vampire Gaze", type: "unique", slot: "helm", req: 41, stats: "6-8% life & mana leech, 15-20% DR, slows target" },
  { name: "Arreat's Face", type: "unique", slot: "helm", cls: "Barbarian", req: 42, stats: "+2 Barbarian skills, +2 Combat skills, 3-6% LL, 30% FHR, +20 str/dex" },
  { name: "Jalal's Mane", type: "unique", slot: "helm", cls: "Druid", req: 42, stats: "+2 Druid skills, +2 Shape Shifting, 30% FHR, +30 all res" },
  { name: "Harlequin Crest", alias: "Shako", type: "unique", slot: "helm", req: 62, stats: "+2 all skills, life & mana per level, +2 all attributes, 10% DR, 50% MF" },
  { name: "Dream (helm)", type: "runeword", slot: "helm", req: 65, runes: "Io Jah Pul", stats: "Lvl 15 Holy Shock aura, 20-30% FHR, +5-20 all res" },
  { name: "Tal Rasha's Horadric Crest", type: "set", slot: "helm", req: 66, stats: "+45 life, +60 mana, 10% life & mana leech, +15 all res" },
  { name: "Nightwing's Veil", type: "unique", slot: "helm", req: 67, stats: "+2 all skills, +8-15% cold skill damage, +10-20 dex, cold absorb" },
  { name: "Griffon's Eye", type: "unique", slot: "helm", req: 76, fcr: 25, stats: "+1 all skills, -15 to -20% enemy light res, +10-15% light damage, 25% FCR" },
  { name: "Kira's Guardian", type: "unique", slot: "helm", req: 77, stats: "20% FHR, +50-70 all res, cannot be frozen" },
  { name: "Crown of Ages", type: "unique", slot: "helm", req: 82, stats: "+1 all skills, 10-15% DR, +20-30 all res, 30% FHR, 1-2 sockets" },
  { name: "Andariel's Visage", type: "unique", slot: "helm", req: 83, stats: "+2 all skills, 20% IAS, 8-10% LL, +25-30 str, -30 fire res" },
  { name: "Rare caster circlet", type: "rare", slot: "helm", req: 1, fcr: 20, stats: "+2 class skills, 20% FCR, life/res, up to 2 sockets" },
  { name: "Rare druid pelt", type: "rare", slot: "helm", cls: "Druid", req: 1, stats: "+2-3 Elemental skills, +3 Tornado/Hurricane etc." },

  // ---------- AMULETS ----------
  { name: "Nokozan Relic", type: "unique", slot: "amulet", req: 10, stats: "10% FHR, +50 fire res, +3 light radius" },
  { name: "The Eye of Etlich", type: "unique", slot: "amulet", req: 15, stats: "+1 all skills, 3-7% LL, cold damage" },
  { name: "Saracen's Chance", type: "unique", slot: "amulet", req: 47, stats: "+12 all attributes, +15-25 all res" },
  { name: "Cat's Eye", type: "unique", slot: "amulet", req: 50, stats: "+30% FRW, +20% IAS, +25 dex" },
  { name: "Atma's Scarab", type: "unique", slot: "amulet", req: 60, stats: "5% chance Amplify Damage on striking, +75 poison res" },
  { name: "Highlord's Wrath", type: "unique", slot: "amulet", req: 65, stats: "+1 all skills, 20% IAS, deadly strike per level, +35 light res" },
  { name: "Seraph's Hymn", type: "unique", slot: "amulet", req: 65, stats: "+2 all skills, +1-2 Defensive Auras (Paladin), +20-50% damage vs demons/undead" },
  { name: "Tal Rasha's Adjudication", type: "set", slot: "amulet", req: 67, stats: "+2 Sorceress skills, +50 life, +42 mana, +33 light res" },
  { name: "Mara's Kaleidoscope", type: "unique", slot: "amulet", req: 67, stats: "+2 all skills, +5 all attributes, +20-30 all res" },
  { name: "Metalgrid", type: "unique", slot: "amulet", req: 81, stats: "+400-450 AR, +25-35 all res, Iron Golem charges" },
  { name: "2/20 caster amulet", type: "rare", slot: "amulet", req: 1, fcr: 20, stats: "Crafted: +2 class skills, 20% FCR, plus res/life rolls" },
  { name: "Rare amulet", type: "rare", slot: "amulet", req: 1, stats: "Rare: res, stats, life (note your rolls)" },

  // ---------- RINGS ----------
  { name: "Nagelring", type: "unique", slot: "ring", req: 7, stats: "15-30% MF, +50-75 AR, attacker takes damage 3" },
  { name: "Manald Heal", type: "unique", slot: "ring", req: 15, stats: "4-7% mana leech, replenish life, +20 life" },
  { name: "The Stone of Jordan", alias: "SoJ", type: "unique", slot: "ring", req: 29, stats: "+1 all skills, +25% max mana, +20 mana, lightning damage" },
  { name: "Dwarf Star", type: "unique", slot: "ring", req: 45, stats: "+40 life, 15% fire absorb, 100% extra gold, magic damage reduced" },
  { name: "Raven Frost", type: "unique", slot: "ring", req: 45, stats: "+150-250 AR, +15-20 dex, +40 mana, cannot be frozen, 20% cold absorb" },
  { name: "Bul-Kathos' Wedding Band", alias: "BK", type: "unique", slot: "ring", req: 58, stats: "+1 all skills, 3-5% LL, life per level" },
  { name: "Wisp Projector", type: "unique", slot: "ring", req: 76, stats: "10-20% light absorb, 10-20% MF, Spirit of Barbs charges" },
  { name: "Rare/Crafted FCR ring", type: "rare", slot: "ring", req: 1, fcr: 10, stats: "10% FCR plus res, stats, life or mana" },
  { name: "Rare melee ring", type: "rare", slot: "ring", req: 1, stats: "LL, AR, stats, damage (note your rolls)" },

  // ---------- WEAPONS ----------
  { name: "Steel", type: "runeword", slot: "weapon", req: 13, runes: "Tir El", stats: "+20% ED, 25% IAS, 50% open wounds" },
  { name: "Spirit (sword)", type: "runeword", slot: "weapon", req: 25, fcr: 25, runes: "Tal Thul Ort Amn", stats: "+2 all skills, 25-35% FCR, 55% FHR, +89-112 mana, +22 vit" },
  { name: "Insight", type: "runeword", slot: "weapon", merc: true, req: 27, runes: "Ral Tir Tal Sol", stats: "Lvl 12-17 Meditation aura, +1-6 Critical Strike, 23% MF, +200-260% ED" },
  { name: "White", type: "runeword", slot: "weapon", cls: "Necromancer", req: 35, fcr: 20, runes: "Dol Io", stats: "+3 Poison & Bone, +3 Bone Spear, +2 Bone Armor, 20% FCR" },
  { name: "Arm of King Leoric", type: "unique", slot: "weapon", cls: "Necromancer", req: 36, stats: "+2 Summoning skills, +2 Raise Skeleton/Mage, +3 Bone Prison" },
  { name: "Memory", type: "runeword", slot: "weapon", cls: "Sorceress", req: 37, fcr: 33, runes: "Lum Io Sol Eth", stats: "+3 Sorceress skills, 33% FCR, +3 Energy Shield, +2 Static Field" },
  { name: "The Oculus", type: "unique", slot: "weapon", cls: "Sorceress", req: 42, fcr: 30, stats: "+3 Sorceress skills, 30% FCR, +20 all res, teleport when struck" },
  { name: "Titan's Revenge", type: "unique", slot: "weapon", cls: "Amazon", req: 42, stats: "+2 Amazon skills, +2 Javelin & Spear, 5-9% LL, 30% FRW, replenishes" },
  { name: "Buriza-Do Kyanon", type: "unique", slot: "weapon", req: 41, stats: "Crossbow: 100% pierce, 80% IAS, cold damage" },
  { name: "Lawbringer", type: "runeword", slot: "weapon", req: 43, runes: "Amn Lem Ko", stats: "Lvl 16-18 Sanctuary aura, decrepify on hit, -50% target def" },
  { name: "Kingslayer", type: "runeword", slot: "weapon", req: 53, runes: "Mal Um Gul Fal", stats: "30% IAS, +230-270% ED, 33% CB, -25% target def" },
  { name: "Heart of the Oak", alias: "HotO", type: "runeword", slot: "weapon", req: 55, fcr: 40, runes: "Ko Vex Pul Thul", stats: "+3 all skills, 40% FCR, +30-40 all res, +10 dex" },
  { name: "Call to Arms", alias: "CtA", type: "runeword", slot: "weapon", req: 57, runes: "Amn Ral Mal Ist Ohm", stats: "+1 all skills, +2-6 Battle Orders, +1-6 Battle Command, +1-4 Battle Cry" },
  { name: "Grief", type: "runeword", slot: "weapon", req: 59, runes: "Eth Tir Lo Mal Ral", stats: "+340-400 damage, 30-40% IAS, ignore target def, -25% target def" },
  { name: "Death's Fathom", type: "unique", slot: "weapon", cls: "Sorceress", req: 73, fcr: 20, stats: "+3 Cold skills, 20% FCR, +15-30% cold skill damage" },
  { name: "Eschuta's Temper", type: "unique", slot: "weapon", cls: "Sorceress", req: 72, fcr: 40, stats: "+1-3 Sorceress skills, 40% FCR, +10-20% fire & light damage" },
  { name: "Tal Rasha's Lidless Eye", type: "set", slot: "weapon", cls: "Sorceress", req: 65, fcr: 20, stats: "+1-2 Fire/Cold/Light Mastery, 20% FCR, +57 life & mana" },
  { name: "Wizardspike", type: "unique", slot: "weapon", req: 61, fcr: 50, stats: "50% FCR, +75 all res, mana regen" },
  { name: "Beast", type: "runeword", slot: "weapon", req: 63, runes: "Ber Tir Um Mal Lum", stats: "Lvl 9 Fanaticism aura, +240-270% ED, 40% IAS, 20% CB" },
  { name: "Infinity", type: "runeword", slot: "weapon", merc: true, req: 63, runes: "Ber Mal Ber Ist", stats: "Lvl 12 Conviction aura, +255-325% ED, 35% FRW, Cyclone Armor charges" },
  { name: "Last Wish", type: "runeword", slot: "weapon", req: 65, runes: "Jah Mal Jah Sur Jah Ber", stats: "Lvl 17 Might aura, +330-375% ED, 60-70% CB, Life Tap on striking" },
  { name: "Faith", type: "runeword", slot: "weapon", req: 65, runes: "Ohm Jah Lem Eld", stats: "Bow: Lvl 12-15 Fanaticism aura, +1-2 all skills, +280-300% ED" },
  { name: "Pride", type: "runeword", slot: "weapon", merc: true, req: 66, runes: "Cham Sur Io Lo", stats: "Lvl 16-20 Concentration aura, +X lightning damage per level" },
  { name: "Doom", type: "runeword", slot: "weapon", merc: true, req: 67, runes: "Hel Ohm Um Lo Cham", stats: "Lvl 12 Holy Freeze aura, +2 all skills, -40-60% enemy cold res" },
  { name: "Hand of Justice", type: "runeword", slot: "weapon", req: 67, runes: "Sur Cham Amn Lo", stats: "Lvl 16 Holy Fire aura, 33% IAS, -20% enemy fire res" },
  { name: "Breath of the Dying", alias: "BotD", type: "runeword", slot: "weapon", merc: true, req: 69, runes: "Vex Hel El Eld Zod Eth", stats: "+350-400% ED, 60% IAS, 12-15% LL, +30 all attributes" },
  { name: "Thunderstroke", type: "unique", slot: "weapon", cls: "Amazon", req: 69, stats: "+2-4 Javelin & Spear, 15% IAS, -15% enemy light res" },
  { name: "Death Cleaver", type: "unique", slot: "weapon", req: 70, stats: "40% IAS, 66% deadly strike, life after each kill" },
  { name: "Windforce", type: "unique", slot: "weapon", cls: "Amazon", req: 73, stats: "Bow: +250% ED, 20% IAS, 6-8% mana leech, knockback" },
  { name: "Obedience", type: "runeword", slot: "weapon", merc: true, req: 41, runes: "Hel Ko Thul Eth Fal", stats: "Polearm: 40% FHR, 40% CB, -25% enemy fire res, +370% ED" },
  { name: "The Reaper's Toll", type: "unique", slot: "weapon", merc: true, req: 75, stats: "Decrepify on hit, 11-15% LL, ignore target def" },
  { name: "Rare trap claw", type: "rare", slot: "weapon", cls: "Assassin", req: 1, fcr: 20, stats: "+3 Traps, +3 Lightning Sentry/Death Sentry, 20% FCR" },
  { name: "Magic caster weapon", type: "rare", slot: "weapon", req: 1, stats: "+2-3 to a class skill tree (wand, orb, staff, scepter)" },
  { name: "Rare/Crafted javelins", type: "rare", slot: "weapon", req: 1, stats: "Throwing javelins or axes: high damage, IAS, replenish quantity; Amazon +Javelin skills" },

  // ---------- OFF-HAND / SHIELDS ----------
  { name: "Ancient's Pledge", type: "runeword", slot: "offhand", req: 21, runes: "Ral Ort Tal", stats: "+50% ED, +43-48 all res, 10% damage to mana" },
  { name: "Rhyme", type: "runeword", slot: "offhand", req: 29, runes: "Shael Eth", stats: "+25 all res, 25% MF, cannot be frozen, 20% faster block" },
  { name: "Spirit (shield)", type: "runeword", slot: "offhand", req: 25, fcr: 25, runes: "Tal Thul Ort Amn", stats: "+2 all skills, 25-35% FCR, 55% FHR, cold/light res" },
  { name: "Splendor", type: "runeword", slot: "offhand", req: 37, fcr: 10, runes: "Eth Lum", stats: "+1 all skills, 10% FCR, 20% faster block, 20-50% MF" },
  { name: "Lidless Wall", type: "unique", slot: "offhand", req: 41, fcr: 20, stats: "+1 all skills, 20% FCR, +10% max mana, +1 light radius" },
  { name: "Homunculus", type: "unique", slot: "offhand", cls: "Necromancer", req: 42, stats: "+2 Necromancer skills, +2 Curses, 30% faster block, +40 all res" },
  { name: "Herald of Zakarum", type: "unique", slot: "offhand", cls: "Paladin", req: 47, stats: "+2 Paladin skills, +2 Combat skills, +50 all res, 30% faster block, +20 str/vit" },
  { name: "Exile", type: "runeword", slot: "offhand", cls: "Paladin", req: 57, runes: "Vex Ohm Ist Dol", stats: "Lvl 13-16 Defiance aura, +2 Offensive Auras, Life Tap on striking" },
  { name: "Phoenix", type: "runeword", slot: "offhand", req: 65, runes: "Vex Vex Lo Jah", stats: "Lvl 10-15 Redemption aura, +50 life, +5% max light & fire res" },
  { name: "Dream (shield)", type: "runeword", slot: "offhand", req: 65, runes: "Io Jah Pul", stats: "Lvl 15 Holy Shock aura, 20-30% FHR, +5-20 all res" },
  { name: "Stormshield", type: "unique", slot: "offhand", req: 73, stats: "35% DR, 25% increased block, +60 cold res, +25 light res" },
  { name: "Rare off-hand claw", type: "rare", slot: "offhand", cls: "Assassin", req: 1, stats: "Second claw: +3 Traps, FCR, res" },

  // ---------- ARMOR ----------
  { name: "Stealth", type: "runeword", slot: "armor", req: 17, fcr: 25, runes: "Tal Eth", stats: "25% FCR, 25% FRW, 25% FHR, magic damage reduced 3" },
  { name: "Skin of the Vipermagi", type: "unique", slot: "armor", req: 29, fcr: 30, stats: "+1 all skills, 30% FCR, +20-35 all res, magic damage reduced 9-13" },
  { name: "Smoke", type: "runeword", slot: "armor", req: 37, runes: "Nef Lum", stats: "+50 all res, 20% FHR, +10 energy" },
  { name: "Shaftstop", type: "unique", slot: "armor", req: 38, stats: "30% DR, +60 life, +180-220% ED" },
  { name: "Duriel's Shell", type: "unique", slot: "armor", req: 41, stats: "Cannot be frozen, +50 cold res, life per level, +15 str" },
  { name: "Treachery", type: "runeword", slot: "armor", req: 43, runes: "Shael Thul Lem", stats: "45% IAS, 20% FHR, Fade & Venom procs" },
  { name: "Duress", type: "runeword", slot: "armor", req: 47, runes: "Shael Um Thul", stats: "40% FHR, 15% CB, 33% open wounds, cold damage" },
  { name: "Que-Hegan's Wisdom", type: "unique", slot: "armor", req: 51, fcr: 20, stats: "+1 all skills, 20% FCR, 20% FHR, +15 energy" },
  { name: "Fortitude", type: "runeword", slot: "armor", req: 59, fcr: 25, runes: "El Sol Dol Lo", stats: "+300% ED, 25% FCR, life per level, +25-30 all res" },
  { name: "Bramble", type: "runeword", slot: "armor", req: 61, runes: "Ral Ohm Sur Eth", stats: "Lvl 15-21 Thorns aura, +25-50% poison skill damage" },
  { name: "Chains of Honor", alias: "CoH", type: "runeword", slot: "armor", req: 63, runes: "Dol Um Ber Ist", stats: "+2 all skills, +65 all res, 8% DR, 8% LL, +200% damage vs demons/undead" },
  { name: "Enigma", type: "runeword", slot: "armor", req: 65, runes: "Jah Ith Ber", stats: "+2 all skills, +1 Teleport, 45% FRW, str & MF per level, 8% DR" },
  { name: "Leviathan", type: "unique", slot: "armor", req: 65, stats: "15-25% DR, +40-50 str, very high defense" },
  { name: "Tal Rasha's Guardianship", type: "set", slot: "armor", req: 71, stats: "+40 all res, +88 MF, magic damage reduced 15" },
  { name: "Ormus' Robes", type: "unique", slot: "armor", cls: "Sorceress", req: 75, fcr: 20, stats: "+10-15% cold/fire/light skill damage, +3 to a Sorc skill, 20% FCR" },
  { name: "Tyrael's Might", type: "unique", slot: "armor", req: 84, stats: "20% FRW, +20-30 str, +10-20 all res, cannot be frozen" },
  { name: "Arkaine's Valor", type: "unique", slot: "armor", req: 85, stats: "+1-2 all skills, 30% FHR, vitality per level, damage reduced 10-15" },

  // ---------- GLOVES ----------
  { name: "Bloodfist", type: "unique", slot: "gloves", req: 9, stats: "10% IAS, 30% FHR, +40 life" },
  { name: "Chance Guards", type: "unique", slot: "gloves", req: 15, stats: "25-40% MF, 200% extra gold, +20 AR" },
  { name: "Magefist", type: "unique", slot: "gloves", req: 23, fcr: 20, stats: "+1 Fire skills, 20% FCR, 25% mana regen" },
  { name: "Frostburn", type: "unique", slot: "gloves", req: 29, stats: "+40% max mana, cold damage" },
  { name: "Gravepalm", type: "unique", slot: "gloves", req: 32, stats: "+100-200% damage vs undead, +10-20 str/energy" },
  { name: "Trang-Oul's Claws", type: "set", slot: "gloves", req: 45, fcr: 20, stats: "+2 Curses, 20% FCR, +30 cold res" },
  { name: "Laying of Hands", type: "unique", slot: "gloves", req: 63, stats: "20% IAS, +350% damage vs demons, +50 fire res" },
  { name: "Steelrend", type: "unique", slot: "gloves", req: 70, stats: "+60-80% ED, +15-20 str" },
  { name: "Soul Drainer", type: "unique", slot: "gloves", req: 74, stats: "4-7% life & mana leech, -50 monster defense per hit" },
  { name: "Dracul's Grasp", type: "unique", slot: "gloves", req: 76, stats: "5-10% LL, +10-15 str, open wounds, Life Tap on striking" },
  { name: "Rare javelin gloves", type: "rare", slot: "gloves", cls: "Amazon", req: 1, stats: "+2-3 Javelin & Spear, 20% IAS, res/stats" },
  { name: "Crafted Blood gloves", type: "rare", slot: "gloves", req: 1, stats: "Crafted: crushing blow, IAS, LL, str/dex" },

  // ---------- BELTS ----------
  { name: "Goldwrap", type: "unique", slot: "belt", req: 27, stats: "10% IAS, 30% MF, 50-80% extra gold" },
  { name: "String of Ears", type: "unique", slot: "belt", req: 29, stats: "6-8% LL, 10-15% DR, magic damage reduced" },
  { name: "Razortail", type: "unique", slot: "belt", req: 32, stats: "33% pierce, +15 dex, attacker takes damage" },
  { name: "Thundergod's Vigor", type: "unique", slot: "belt", req: 47, stats: "+3 Lightning Fury & Strike, lightning absorb, +20 str/vit" },
  { name: "Nosferatu's Coil", type: "unique", slot: "belt", req: 51, stats: "5-7% LL, 10% IAS, slows target" },
  { name: "Tal Rasha's Fine-Spun Cloth", type: "set", slot: "belt", req: 53, stats: "10-15% MF, +37 mana, +20 dex, 10% damage to mana" },
  { name: "Verdungo's Hearty Cord", type: "unique", slot: "belt", req: 63, stats: "10-15% DR, 10% FHR, +30-40 vit" },
  { name: "Arachnid Mesh", type: "unique", slot: "belt", req: 80, fcr: 20, stats: "+1 all skills, 20% FCR, +5% max mana" },
  { name: "Rare/Crafted belt", type: "rare", slot: "belt", req: 1, stats: "FHR, res, life, str (note your rolls)" },

  // ---------- BOOTS ----------
  { name: "Treads of Cthon", type: "unique", slot: "boots", req: 15, stats: "30% FRW, half freeze duration, +10 life" },
  { name: "Waterwalk", type: "unique", slot: "boots", req: 32, stats: "20% FRW, +45-65 life, +15 dex, +5% max fire res" },
  { name: "Silkweave", type: "unique", slot: "boots", req: 36, stats: "30% FRW, +10% max mana, mana after each kill" },
  { name: "War Traveler", type: "unique", slot: "boots", req: 42, stats: "25% FRW, 30-50% MF, +10 str/vit" },
  { name: "Aldur's Advance", type: "set", slot: "boots", req: 45, stats: "40% FRW, +50 life, +40-50 fire res" },
  { name: "Gore Rider", type: "unique", slot: "boots", req: 47, stats: "30% FRW, 15% CB, 15% deadly strike, 10% open wounds" },
  { name: "Sandstorm Trek", type: "unique", slot: "boots", req: 64, stats: "20% FRW, 20% FHR, +10-15 str/vit, +40-70 poison res" },
  { name: "Marrowwalk", type: "unique", slot: "boots", cls: "Necromancer", req: 66, stats: "20% FRW, +1-2 Skeleton Mastery, +10-20 str/dex" },
  { name: "Shadow Dancer", type: "unique", slot: "boots", cls: "Assassin", req: 71, stats: "+1-2 Shadow Disciplines, 30% FRW, 30% FHR, +15-25 dex" },
  { name: "Rare tri-res boots", type: "rare", slot: "boots", req: 1, stats: "FRW, FHR, triple resist, dex (note your rolls)" },

  // ---------- ADDED FOR ALL-CLASS BUILDS ----------
  // Weapons
  { name: "Mosaic", type: "runeword", slot: "weapon", cls: "Assassin", req: 53, runes: "Mal Gul Amn", stats: "Claw: +2 Martial Arts, 20% IAS, finishers often keep charges (Non-Ladder in 3.3)" },
  { name: "Chaos", type: "runeword", slot: "weapon", cls: "Assassin", req: 57, runes: "Fal Ohm Um", stats: "Claw: +1 Whirlwind, 35% IAS, +240-290% ED, Frozen Orb & Charged Bolt procs" },
  { name: "Warshrike", type: "unique", slot: "weapon", req: 75, stats: "Throwing knife: Nova on striking, piercing attack, deadly strike" },
  { name: "Gimmershred", type: "unique", slot: "weapon", req: 70, stats: "Throwing axe: 60% IAS, fire/cold/light damage" },
  { name: "Ondal's Wisdom", type: "unique", slot: "weapon", req: 66, fcr: 45, stats: "Staff: +2-4 all skills, 45% FCR, +40-50 energy, magic damage reduced" },
  { name: "Death's Web", type: "unique", slot: "weapon", cls: "Necromancer", req: 66, stats: "Wand: +2 all skills, -40-50% enemy poison res, +1-2 Poison & Bone" },
  { name: "Mang Song's Lesson", type: "unique", slot: "weapon", req: 82, fcr: 30, stats: "Staff: +5 all skills, 30% FCR, -7-15% enemy cold/fire/light res" },
  { name: "Obsession", type: "runeword", slot: "weapon", req: 69, fcr: 65, runes: "Zod Ist Lem Lum Io Nef", stats: "Staff: +4 all skills, 65% FCR, 60% FHR, +15-25 all res" },
  { name: "Arioc's Needle", type: "unique", slot: "weapon", merc: true, req: 81, stats: "Spear: +2-4 all skills, 30% IAS, 50% deadly strike, ignore target def" },
  { name: "Dreadfang", type: "unique", slot: "weapon", req: 61, stats: "Legend Sword: +3 Mirrored Blades (Warlock), 33% IAS, 33% deadly strike, Amp Damage proc" },
  { name: "Bloodpact Shard", type: "unique", slot: "weapon", req: 67, fcr: 30, stats: "Dagger: +1 all skills, 30% FCR, +1-3 Bind Demon, +2-3 Blood Boil & Blood Oath, +10-15% max life" },
  { name: "Void", type: "runeword", slot: "weapon", runes: "Thul Zod Ist", stats: "Dagger: indestructible, FCR, magic skill damage, Abyss oskill" },
  { name: "Ritual", type: "runeword", slot: "weapon", runes: "Amn Shael Ohm", stats: "Dagger: AR, life leech, damage vs demons (melee)" },
  { name: "Rare Warlock dagger", type: "rare", slot: "weapon", cls: "Warlock", req: 1, stats: "Vendor dagger: +1-3 to up to three Warlock skills (e.g. +3 Abyss/Miasma Chain)" },
  { name: "Rare/Crafted bow", type: "rare", slot: "weapon", cls: "Amazon", req: 1, stats: "+2-3 Bow & Crossbow skills, IAS, ED" },
  { name: "Fortitude (weapon)", type: "runeword", slot: "weapon", merc: true, req: 59, runes: "El Sol Dol Lo", stats: "+300% ED, 25% FCR, life per level, +25-30 all res, Chilling Armor proc" },
  // Off-hands
  { name: "Ars Dul'Mephistos", type: "unique", slot: "offhand", cls: "Warlock", req: 78, fcr: 20, stats: "Grimoire: +2 Warlock skills, 20-30% FCR, 30% FHR, -10-20% enemy magic res" },
  { name: "Ars Al'Diabolos", type: "unique", slot: "offhand", cls: "Warlock", req: 80, fcr: 25, stats: "Grimoire: +2 Chaos skills, 25% FCR, +15-25% fire skill damage, +3-5 Apocalypse" },
  { name: "Ars Tor'Baalos", type: "unique", slot: "offhand", cls: "Warlock", req: 73, stats: "Grimoire: +2 Demon skills, +2-4 Blood Boil, +2-3 Consume/Engorge/Demonic Mastery, life per level" },
  { name: "Measured Wrath", type: "unique", slot: "offhand", cls: "Warlock", req: 52, fcr: 25, stats: "Grimoire: +1 Warlock skills, 25% FCR, +1-3 Flame Wave/Ring of Fire/Summon Tainted" },
  { name: "Horazon's Secrets", type: "set", slot: "offhand", cls: "Warlock", stats: "Codex: +2 Eldritch skills, 30% FHR, +20% block, +30-50 life" },
  { name: "Rare necro head", type: "rare", slot: "offhand", cls: "Necromancer", req: 1, stats: "+2-3 to a Necro tree, +3 to a skill (e.g. Bone Spear / Poison Nova), res" },
  // Helms
  { name: "Hellwarden's Will", type: "unique", slot: "helm", req: 50, fcr: 20, stats: "+1 all skills, 20% IAS, 20% FCR, -5-8% enemy magic & fire res" },
  { name: "Coven", type: "runeword", slot: "helm", runes: "Ist Ral Io", stats: "+skills, FCR, fire res, magic find" },
  { name: "Horazon's Countenance", type: "set", slot: "helm", cls: "Warlock", stats: "+1 Warlock skills, 99% AR, +10-20 str, magic damage reduced" },
  { name: "Rare Warcries helm", type: "rare", slot: "helm", cls: "Barbarian", req: 1, stats: "+2-3 Warcries, +3 Battle Orders/War Cry, sockets" },
  { name: "Rare Shape Shifting pelt", type: "rare", slot: "helm", cls: "Druid", req: 1, stats: "+2-3 Shape Shifting, +3 Werewolf/Werebear/Fury" },
  // Armor
  { name: "Authority", type: "runeword", slot: "armor", runes: "Hel Shael Ral", stats: "Caster body armor: +skills, utility mods" },
  { name: "Horazon's Dominion", type: "set", slot: "armor", cls: "Warlock", stats: "+2 Demon skills, +75-100 mana, +15-25 cold/light/fire res" },
  // Gloves
  { name: "Horazon's Hold", type: "set", slot: "gloves", cls: "Warlock", stats: "+140-270 fire damage, 10% CB, +30-40 life" },
  { name: "Rare bow gloves", type: "rare", slot: "gloves", cls: "Amazon", req: 1, stats: "+2-3 Bow & Crossbow, 20% IAS, res/stats" },
  // Belts
  { name: "Gheed's Wager", type: "unique", slot: "belt", req: 71, fcr: 10, stats: "10-20% FCR, 10-20% FHR, 10-20% FRW, -3-7% enemy magic res" },
  // Boots
  { name: "Wraithstep", type: "unique", slot: "boots", req: 67, stats: "30% FRW, 20% FHR, +10-15 dex & energy (can roll +Warlock skill)" },
  { name: "Horazon's Legacy", type: "set", slot: "boots", cls: "Warlock", stats: "30% FRW, +10-15 str/dex, cannot be frozen, 20-30% magic res" },
  // Rings & amulets
  { name: "Sling", type: "unique", slot: "ring", req: 50, fcr: 10, stats: "10% FCR, -3-5% enemy magic res, +10-15 energy, slows target" },
  { name: "Opalvein", type: "unique", slot: "ring", req: 50, fcr: 10, stats: "10% FCR, fire res, life & mana per kill, Flame Wave proc" },
  { name: "Entropy Locket", type: "unique", slot: "amulet", req: 54, fcr: 5, stats: "5-10% FCR, +5-10% magic skill damage, +10-15% max mana, Miasma Chain proc" },
  { name: "Rare +3 skill-tree amulet", type: "rare", slot: "amulet", req: 1, stats: "Magic/rare: +3 to one class skill tree, plus FCR or res" },

  // ---------- RUNES & OTHER STASH ITEMS (stash only) ----------
  { name: "El Rune", alias: "El", type: "rune", slot: "rune", stats: "Rune #1, Weapon: +50 AR, +1 light radius, Armor/helm: +15 defense, +1 light radius" },
  { name: "Eld Rune", alias: "Eld", type: "rune", slot: "rune", stats: "Rune #2, Weapon: +75% damage vs undead, Armor/helm: 15% slower stamina drain / +7% block (shield)" },
  { name: "Tir Rune", alias: "Tir", type: "rune", slot: "rune", stats: "Rune #3, Weapon: +2 mana after each kill, Armor/helm: +2 mana after each kill" },
  { name: "Nef Rune", alias: "Nef", type: "rune", slot: "rune", stats: "Rune #4, Weapon: Knockback, Armor/helm: +30 defense vs missile" },
  { name: "Eth Rune", alias: "Eth", type: "rune", slot: "rune", stats: "Rune #5, Weapon: -25% target defense, Armor/helm: Regenerate mana 15%" },
  { name: "Ith Rune", alias: "Ith", type: "rune", slot: "rune", stats: "Rune #6, Weapon: +9 max damage, Armor/helm: 15% damage taken goes to mana" },
  { name: "Tal Rune", alias: "Tal", type: "rune", slot: "rune", stats: "Rune #7, Weapon: +75 poison damage over 5s, Armor/helm: Poison res +30% (shield +35%)" },
  { name: "Ral Rune", alias: "Ral", type: "rune", slot: "rune", stats: "Rune #8, Weapon: Adds 5-30 fire damage, Armor/helm: Fire res +30% (shield +35%)" },
  { name: "Ort Rune", alias: "Ort", type: "rune", slot: "rune", stats: "Rune #9, Weapon: Adds 1-50 lightning damage, Armor/helm: Lightning res +30% (shield +35%)" },
  { name: "Thul Rune", alias: "Thul", type: "rune", slot: "rune", stats: "Rune #10, Weapon: Adds 3-14 cold damage, Armor/helm: Cold res +30% (shield +35%)" },
  { name: "Amn Rune", alias: "Amn", type: "rune", slot: "rune", stats: "Rune #11, Weapon: 7% life stolen per hit, Armor/helm: Attacker takes damage of 14" },
  { name: "Sol Rune", alias: "Sol", type: "rune", slot: "rune", stats: "Rune #12, Weapon: +9 min damage, Armor/helm: Damage reduced by 7" },
  { name: "Shael Rune", alias: "Shael", type: "rune", slot: "rune", stats: "Rune #13, Weapon: 20% IAS, Armor/helm: 20% FHR (shield: 20% faster block)" },
  { name: "Dol Rune", alias: "Dol", type: "rune", slot: "rune", stats: "Rune #14, Weapon: Hit causes monster to flee 25%, Armor/helm: Replenish life +7" },
  { name: "Hel Rune", alias: "Hel", type: "rune", slot: "rune", stats: "Rune #15, Weapon: Requirements -20%, Armor/helm: Requirements -15%" },
  { name: "Io Rune", alias: "Io", type: "rune", slot: "rune", stats: "Rune #16, Weapon: +10 vitality, Armor/helm: +10 vitality" },
  { name: "Lum Rune", alias: "Lum", type: "rune", slot: "rune", stats: "Rune #17, Weapon: +10 energy, Armor/helm: +10 energy" },
  { name: "Ko Rune", alias: "Ko", type: "rune", slot: "rune", stats: "Rune #18, Weapon: +10 dexterity, Armor/helm: +10 dexterity" },
  { name: "Fal Rune", alias: "Fal", type: "rune", slot: "rune", stats: "Rune #19, Weapon: +10 strength, Armor/helm: +10 strength" },
  { name: "Lem Rune", alias: "Lem", type: "rune", slot: "rune", stats: "Rune #20, Weapon: 75% extra gold, Armor/helm: 50% extra gold" },
  { name: "Pul Rune", alias: "Pul", type: "rune", slot: "rune", stats: "Rune #21, Weapon: +75% damage vs demons, +100 AR vs demons, Armor/helm: +30% enhanced defense" },
  { name: "Um Rune", alias: "Um", type: "rune", slot: "rune", stats: "Rune #22, Weapon: 25% open wounds, Armor/helm: All res +15 (shield +22)" },
  { name: "Mal Rune", alias: "Mal", type: "rune", slot: "rune", stats: "Rune #23, Weapon: Prevent monster heal, Armor/helm: Magic damage reduced by 7" },
  { name: "Ist Rune", alias: "Ist", type: "rune", slot: "rune", stats: "Rune #24, Weapon: 30% better chance of magic items, Armor/helm: 25% better chance of magic items" },
  { name: "Gul Rune", alias: "Gul", type: "rune", slot: "rune", stats: "Rune #25, Weapon: 20% AR bonus, Armor/helm: +5% max poison res" },
  { name: "Vex Rune", alias: "Vex", type: "rune", slot: "rune", stats: "Rune #26, Weapon: 7% mana stolen per hit, Armor/helm: +5% max fire res" },
  { name: "Ohm Rune", alias: "Ohm", type: "rune", slot: "rune", stats: "Rune #27, Weapon: +50% enhanced damage, Armor/helm: +5% max cold res" },
  { name: "Lo Rune", alias: "Lo", type: "rune", slot: "rune", stats: "Rune #28, Weapon: 20% deadly strike, Armor/helm: +5% max lightning res" },
  { name: "Sur Rune", alias: "Sur", type: "rune", slot: "rune", stats: "Rune #29, Weapon: Hit blinds target, Armor/helm: Max mana +5% (shield +50 mana)" },
  { name: "Ber Rune", alias: "Ber", type: "rune", slot: "rune", stats: "Rune #30, Weapon: 20% crushing blow, Armor/helm: Damage reduced by 8%" },
  { name: "Jah Rune", alias: "Jah", type: "rune", slot: "rune", stats: "Rune #31, Weapon: Ignore target's defense, Armor/helm: Increase max life 5% (shield +50 life)" },
  { name: "Cham Rune", alias: "Cham", type: "rune", slot: "rune", stats: "Rune #32, Weapon: Freezes target +3, Armor/helm: Cannot be frozen" },
  { name: "Zod Rune", alias: "Zod", type: "rune", slot: "rune", stats: "Rune #33, Weapon: Indestructible, Armor/helm: Indestructible" },
  { name: "Chipped Amethyst", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Amethyst" },
  { name: "Flawed Amethyst", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Amethyst" },
  { name: "Amethyst", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Amethyst" },
  { name: "Flawless Amethyst", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Amethyst" },
  { name: "Chipped Ruby", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Ruby" },
  { name: "Flawed Ruby", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Ruby" },
  { name: "Ruby", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Ruby" },
  { name: "Flawless Ruby", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Ruby" },
  { name: "Chipped Sapphire", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Sapphire" },
  { name: "Flawed Sapphire", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Sapphire" },
  { name: "Sapphire", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Sapphire" },
  { name: "Flawless Sapphire", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Sapphire" },
  { name: "Chipped Topaz", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Topaz" },
  { name: "Flawed Topaz", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Topaz" },
  { name: "Topaz", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Topaz" },
  { name: "Flawless Topaz", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Topaz" },
  { name: "Chipped Emerald", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Emerald" },
  { name: "Flawed Emerald", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Emerald" },
  { name: "Emerald", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Emerald" },
  { name: "Flawless Emerald", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Emerald" },
  { name: "Chipped Diamond", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Diamond" },
  { name: "Flawed Diamond", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Diamond" },
  { name: "Diamond", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Diamond" },
  { name: "Flawless Diamond", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Diamond" },
  { name: "Chipped Skull", type: "gem", slot: "gem", stats: "Chipped gem, Cube: 3 make one Flawed Skull" },
  { name: "Flawed Skull", type: "gem", slot: "gem", stats: "Flawed gem, Cube: 3 make one Skull" },
  { name: "Skull", type: "gem", slot: "gem", stats: "Standard gem, Cube: 3 make one Flawless Skull" },
  { name: "Flawless Skull", type: "gem", slot: "gem", stats: "Flawless gem, Cube: 3 make one Perfect Skull" },
  { name: "Perfect Amethyst", type: "gem", slot: "gem", stats: "Weapon: +40 AR, Armor/helm: +10 str, Shield: +30 defense" },
  { name: "Perfect Ruby", type: "gem", slot: "gem", stats: "Weapon: adds 15-20 fire damage, Armor/helm: +38 life, Shield: fire res +40%" },
  { name: "Perfect Sapphire", type: "gem", slot: "gem", stats: "Weapon: adds 10-14 cold damage, Armor/helm: +38 mana, Shield: cold res +40%" },
  { name: "Perfect Topaz", type: "gem", slot: "gem", stats: "Weapon: adds 1-40 lightning damage, Armor/helm: 24% better chance of magic items, Shield: lightning res +40%" },
  { name: "Perfect Emerald", type: "gem", slot: "gem", stats: "Weapon: +60 poison damage over 3s, Armor/helm: +10 dex, Shield: poison res +40%" },
  { name: "Perfect Diamond", type: "gem", slot: "gem", stats: "Weapon: +100% damage vs undead, Armor/helm: +150 AR, Shield: all res +19" },
  { name: "Perfect Skull", type: "gem", slot: "gem", stats: "Weapon: 4% life / 3% mana stolen, Armor/helm: replenish life +5, regen mana 19%, Shield: attacker takes damage of 20" },
  { name: "Jewel (magic/rare)", type: "jewel", slot: "jewel", stats: "Socketable: e.g. 15% IAS, 40% ED, -res, all res (note your rolls)" },
  { name: "Rainbow Facet (fire)", type: "jewel", slot: "jewel", stats: "+3-5% fire skill damage, -3-5% enemy fire res (die or level-up proc)" },
  { name: "Rainbow Facet (cold)", type: "jewel", slot: "jewel", stats: "+3-5% cold skill damage, -3-5% enemy cold res (die or level-up proc)" },
  { name: "Rainbow Facet (lightning)", type: "jewel", slot: "jewel", stats: "+3-5% lightning skill damage, -3-5% enemy lightning res (die or level-up proc)" },
  { name: "Rainbow Facet (poison)", type: "jewel", slot: "jewel", stats: "+3-5% poison skill damage, -3-5% enemy poison res (die or level-up proc)" },
  { name: "Key of Terror", type: "misc", slot: "misc", stats: "Uber key — opens a Pandemonium portal (Hell, from the Countess)" },
  { name: "Key of Hate", type: "misc", slot: "misc", stats: "Uber key — opens a Pandemonium portal (Hell, from the Summoner)" },
  { name: "Key of Destruction", type: "misc", slot: "misc", stats: "Uber key — opens a Pandemonium portal (Hell, from Nihlathak)" },
  { name: "Mephisto's Brain", type: "misc", slot: "misc", stats: "Uber organ — for the Uber Tristram portal" },
  { name: "Diablo's Horn", type: "misc", slot: "misc", stats: "Uber organ — for the Uber Tristram portal" },
  { name: "Baal's Eye", type: "misc", slot: "misc", stats: "Uber organ — for the Uber Tristram portal" },
  { name: "Twisted Essence of Suffering", type: "misc", slot: "misc", stats: "Essence — one of four for a Token of Absolution" },
  { name: "Charged Essence of Hatred", type: "misc", slot: "misc", stats: "Essence — one of four for a Token of Absolution" },
  { name: "Burning Essence of Terror", type: "misc", slot: "misc", stats: "Essence — one of four for a Token of Absolution" },
  { name: "Festering Essence of Destruction", type: "misc", slot: "misc", stats: "Essence — one of four for a Token of Absolution" },
  { name: "Token of Absolution", type: "misc", slot: "misc", stats: "Resets skill and stat points" },
  { name: "Standard of Heroes", type: "misc", slot: "misc", stats: "Uber Diablo (Diablo Clone) drop — trade item" },
  { name: "Worldstone Shard", type: "misc", slot: "misc", stats: "Reign of the Warlock crafting material (e.g. renewing sunder charms)" },
  { name: "Talic's Anguish", type: "misc", slot: "misc", stats: "Colossal Ancients statue — mostly from Andariel in Hell; cube all five in Harrogath to open the Colossal Summit" },
  { name: "Korlic's Pain", type: "misc", slot: "misc", stats: "Colossal Ancients statue — mostly from Duriel in Hell; cube all five in Harrogath to open the Colossal Summit" },
  { name: "Madawc's Ire", type: "misc", slot: "misc", stats: "Colossal Ancients statue — mostly from Mephisto in Hell; cube all five in Harrogath to open the Colossal Summit" },
  { name: "Bul-Kathos' Nightmare", type: "misc", slot: "misc", stats: "Colossal Ancients statue — mostly from Diablo in Hell; cube all five in Harrogath to open the Colossal Summit" },
  { name: "Worusk's End", type: "misc", slot: "misc", stats: "Colossal Ancients statue — mostly from Baal in Hell; cube all five in Harrogath to open the Colossal Summit" },
  { name: "Base item (white/grey)", type: "misc", slot: "misc", stats: "Runeword or crafting base — note the base type, sockets, ethereal and defense" },

  // ---------- CHARMS ----------
  { name: "Annihilus", type: "charm", slot: "charm", size: 1, unique1: true, req: 70, stats: "Small: +1 all skills, +10-20 all attributes, +10-20 all res, +5-10% XP" },
  { name: "Hellfire Torch", type: "charm", slot: "charm", size: 2, unique1: true, req: 75, stats: "Large: +3 to one class's skills, +10-20 all attributes, +10-20 all res" },
  { name: "Gheed's Fortune", type: "charm", slot: "charm", size: 3, unique1: true, req: 62, stats: "Grand: 20-40% MF, 80-160% gold, vendor discount" },
  { name: "Cold Rupture", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster cold immunity is sundered" },
  { name: "Flame Rift", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster fire immunity is sundered" },
  { name: "Crack of the Heavens", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster lightning immunity is sundered" },
  { name: "Rotting Fissure", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster poison immunity is sundered" },
  { name: "Bone Break", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster physical immunity is sundered" },
  { name: "Black Cleft", type: "charm", slot: "charm", size: 3, unique1: true, req: 75, stats: "Sunder: monster magic immunity is sundered" },
  { name: "Skiller grand charm", type: "charm", slot: "charm", size: 3, req: 1, stats: "Grand: +1 to a skill tree (note which, and any life/FHR)" },
  { name: "Grand charm (other)", type: "charm", slot: "charm", size: 3, req: 1, stats: "Grand: damage/AR/life (note rolls)" },
  { name: "Large charm", type: "charm", slot: "charm", size: 2, req: 1, stats: "Large: life, res, stats (note rolls)" },
  { name: "Small charm — life/res", type: "charm", slot: "charm", size: 1, req: 1, stats: "Small: life, resist (note rolls)" },
  { name: "Small charm — FHR", type: "charm", slot: "charm", size: 1, req: 1, stats: "Small: 5% FHR (+ life/res)" },
  { name: "Small charm — MF", type: "charm", slot: "charm", size: 1, req: 1, stats: "Small: 3-7% MF (+ life/res)" },
];

// FCR breakpoints by class (frames). Values are FCR % needed.
const FCR_BREAKPOINTS = {
  Amazon:      [0, 7, 14, 22, 32, 48, 68, 99, 152],
  Assassin:    [0, 8, 16, 27, 42, 65, 102, 174],
  Barbarian:   [0, 9, 20, 37, 63, 105, 200],
  Druid:       [0, 4, 10, 19, 30, 46, 68, 99, 163],
  Necromancer: [0, 9, 18, 30, 48, 75, 125],
  Paladin:     [0, 9, 18, 30, 48, 75, 125],
  Sorceress:   [0, 9, 20, 37, 63, 105, 200],
  Warlock:     [0, 9, 18, 30, 48, 75, 125], // community-reported (matches Necromancer)
};

// What a gem adds in a socket, by grade (Chipped, Flawed, normal, Flawless, Perfect).
// {n} is replaced by the grade's value. Weapon effects that are pure damage are described, not counted.
const GEM_SOCKET = {
  Ruby:     { weapon: ["Adds fire damage"], armor: [["+{n} to Life", [10, 17, 24, 31, 38]]], shield: [["Fire Resist +{n}%", [12, 16, 22, 28, 40]]] },
  Sapphire: { weapon: ["Adds cold damage"], armor: [["+{n} to Mana", [10, 17, 24, 31, 38]]], shield: [["Cold Resist +{n}%", [12, 16, 22, 28, 40]]] },
  Topaz:    { weapon: ["Adds lightning damage"], armor: [["{n}% Better Chance of Getting Magic Items", [9, 13, 16, 20, 24]]], shield: [["Lightning Resist +{n}%", [12, 16, 22, 28, 40]]] },
  Emerald:  { weapon: ["Adds poison damage"], armor: [["+{n} to Dexterity", [3, 4, 6, 8, 10]]], shield: [["Poison Resist +{n}%", [12, 16, 22, 28, 40]]] },
  Diamond:  { weapon: [["+{n}% Damage to Undead", [28, 34, 44, 54, 64]]], armor: [["+{n} to Attack Rating", [20, 40, 60, 80, 100]]], shield: [["All Resistances +{n}", [6, 8, 11, 14, 19]]] },
  Amethyst: { weapon: [["+{n} to Attack Rating", [40, 60, 80, 100, 150]]], armor: [["+{n} to Strength", [3, 4, 6, 8, 10]]], shield: [["+{n} Defense", [8, 12, 18, 24, 30]]] },
  Skull:    { weapon: [["{n}% Life Stolen per Hit", [2, 2, 3, 3, 4]], ["{n}% Mana Stolen per Hit", [1, 2, 2, 3, 3]]], armor: [["Replenish Life +{n}", [2, 3, 3, 4, 5]], ["Regenerate Mana {n}%", [8, 8, 12, 12, 19]]], shield: [["Attacker Takes Damage of {n}", [4, 8, 12, 16, 20]]] },
};

// Faster Hit Recovery: [frames at 0 FHR, FHR needed for each frame less]. Source: maxroll.gg breakpoints.
// Warlock FHR isn't published yet, so it's left out.
const FHR_BREAKPOINTS = {
  Amazon:      { "": [11, [0, 6, 13, 20, 32, 52, 86, 174]] },
  Assassin:    { "": [9, [0, 7, 15, 27, 48, 86, 200]] },
  Barbarian:   { "": [9, [0, 7, 15, 27, 48, 86, 200]] },
  Druid:       { "1-handed swinging weapon": [14, [0, 3, 7, 13, 19, 29, 42, 63, 99, 174, 456]], "": [13, [0, 5, 10, 16, 26, 39, 56, 86, 152, 377]] },
  Necromancer: { "": [13, [0, 5, 10, 16, 26, 39, 56, 86, 152, 377]] },
  Paladin:     { "spear or staff": [13, [0, 3, 7, 13, 20, 32, 48, 75, 129, 280]], "": [9, [0, 7, 15, 27, 48, 86, 200]] },
  Sorceress:   { "": [15, [0, 5, 9, 14, 20, 30, 42, 60, 86, 142, 280]] },
};
const MERC_FHR = {
  a1: [11, [0, 6, 13, 20, 32, 52, 86, 174]],
  a2: [15, [0, 5, 9, 14, 20, 30, 42, 60, 86, 142]],
  a3: [17, [0, 5, 8, 13, 18, 24, 32, 46, 63, 86, 133, 232]],
  a5: [9, [0, 7, 15, 27, 48, 86, 200]],
};
// Normal attack (A1) animation: [frames per direction, starting frame] by weapon animation class.
// Animation speed is 256 except Assassin claws (208). Source: The Amazon Basin wiki, Attack speed.
const ATTACK_ANIM = {
  Amazon:      { hth: [13, 1], "1hs": [16, 2], "2hs": [20, 2], "1ht": [15, 2], "2ht": [18, 2], stf: [20, 2], bow: [14, 0], xbw: [20, 0] },
  Assassin:    { hth: [11, 0], "1hs": [15, 0], "2hs": [23, 0], "1ht": [15, 0], "2ht": [23, 0], stf: [19, 0], bow: [16, 0], xbw: [21, 0], ht1: [11, 0, 208], ht2: [11, 0, 208] },
  Barbarian:   { hth: [12, 0], "1hs": [16, 0], "2hs": [18, 0], "1ht": [16, 0], "2ht": [19, 0], stf: [19, 0], bow: [15, 0], xbw: [20, 0] },
  Druid:       { hth: [16, 0], "1hs": [19, 0], "2hs": [21, 0], "1ht": [19, 0], "2ht": [23, 0], stf: [17, 0], bow: [16, 0], xbw: [20, 0] },
  Necromancer: { hth: [15, 0], "1hs": [19, 0], "2hs": [23, 0], "1ht": [19, 0], "2ht": [24, 0], stf: [20, 0], bow: [18, 0], xbw: [20, 0] },
  Paladin:     { hth: [14, 0], "1hs": [15, 0], "2hs": [18, 0], "1ht": [17, 0], "2ht": [20, 0], stf: [18, 0], bow: [16, 0], xbw: [20, 0] },
  Sorceress:   { hth: [16, 1], "1hs": [20, 2], "2hs": [24, 2], "1ht": [19, 2], "2ht": [23, 2], stf: [18, 2], bow: [17, 0], xbw: [20, 0] },
};

// Horadric Cube crafting: a MAGIC base of the listed type + the rune + the perfect gem + any jewel.
// Bases are listed normal / exceptional / elite (any of the three works). Mods are the fixed ones;
// the crafted item also rolls 1-4 random affixes. Sources: diablobytes.com crafting guide (D2R),
// purediablo.com crafting recipes (bases, weapons).
const CRAFT_TYPES = [
  { name: "Blood", gem: "Perfect Ruby", use: "Life leech and life: melee characters", recipes: [
    { slot: "Weapon", base: "Any axe", rune: "Ort", mods: "1-4% Life Leech, +10-20 Life, +35-60% Enhanced Damage" },
    { slot: "Helm", base: "Helm / Casque / Armet", rune: "Ral", mods: "1-3% Life Leech, +10-20 Life, 5-10% Deadly Strike" },
    { slot: "Body armor", base: "Plate Mail / Templar Coat / Hellforge Plate", rune: "Thul", mods: "1-3% Life Leech, +10-20 Life, +1-3 Life per Demon Kill" },
    { slot: "Gloves", base: "Heavy Gloves / Sharkskin Gloves / Vampirebone Gloves", rune: "Nef", mods: "1-3% Life Leech, +10-20 Life, 5-10% Crushing Blow" },
    { slot: "Belt", base: "Belt / Mesh Belt / Mithril Coil", rune: "Tal", mods: "1-3% Life Leech, +10-20 Life, 5-10% Open Wounds" },
    { slot: "Boots", base: "Light Plated Boots / Battle Boots / Mirrored Boots", rune: "Eth", mods: "1-3% Life Leech, +10-20 Life, Replenish Life +5-10" },
    { slot: "Shield", base: "Spiked Shield / Barbed Shield / Blade Barrier", rune: "Ith", mods: "1-3% Life Leech, +10-20 Life, Attacker Takes Damage 4-7" },
    { slot: "Amulet", base: "Any amulet", rune: "Amn", mods: "1-4% Life Leech, +10-20 Life, 5-10% Faster Run/Walk" },
    { slot: "Ring", base: "Any ring", rune: "Sol", mods: "1-3% Life Leech, +10-20 Life, +1-5 Strength" },
  ] },
  { name: "Caster", gem: "Perfect Amethyst", use: "Mana and faster cast: casters (the amulet is a top caster craft)", recipes: [
    { slot: "Weapon", base: "Any rod: scepter, staff or wand", rune: "Tir", mods: "Regenerate Mana 4-10%, +10-20 Mana, 1-5% Mana Leech" },
    { slot: "Helm", base: "Mask / Death Mask / Demonhead", rune: "Nef", mods: "Regenerate Mana 4-10%, +10-20 Mana, 1-4% Mana Leech" },
    { slot: "Body armor", base: "Light Plate / Mage Plate / Archon Plate", rune: "Tal", mods: "Regenerate Mana 4-10%, +10-20 Mana, +1-3 Mana per Kill" },
    { slot: "Gloves", base: "Leather Gloves / Demonhide Gloves / Bramble Mitts", rune: "Ort", mods: "Regenerate Mana 4-10%, +10-20 Mana, +1-3 Mana per Kill" },
    { slot: "Belt", base: "Light Belt / Sharkskin Belt / Vampirefang Belt", rune: "Ith", mods: "Regenerate Mana 4-10%, +10-20 Mana, 5-10% Faster Cast Rate" },
    { slot: "Boots", base: "Leather Boots / Demonhide Boots / Wyrmhide Boots", rune: "Thul", mods: "Regenerate Mana 4-10%, +10-20 Mana, 2-5% Increased Max Mana" },
    { slot: "Shield", base: "Small Shield / Round Shield / Luna", rune: "Eth", mods: "Regenerate Mana 4-10%, +10-20 Mana, 5-10% Increased Block Chance" },
    { slot: "Amulet", base: "Any amulet", rune: "Ral", mods: "Regenerate Mana 4-10%, +10-20 Mana, 5-10% Faster Cast Rate" },
    { slot: "Ring", base: "Any ring", rune: "Amn", mods: "Regenerate Mana 4-10%, +10-20 Mana, +1-5 Energy" },
  ] },
  { name: "Hit Power", gem: "Perfect Sapphire", use: "Frost Nova when struck and thorns: the gloves add Knockback", recipes: [
    { slot: "Weapon", base: "Any blunt weapon: mace, club, hammer, scepter, staff or wand", rune: "Tir", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-7, +35-60% Enhanced Damage" },
    { slot: "Helm", base: "Full Helm / Basinet / Giant Conch", rune: "Ith", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-7, +25-50 Defense vs. Missile" },
    { slot: "Body armor", base: "Field Plate / Sharktooth Armor / Kraken Shell", rune: "Nef", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-10, 10-20% Faster Hit Recovery" },
    { slot: "Gloves", base: "Chain Gloves / Heavy Bracers / Vambraces", rune: "Ort", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-7, Knockback" },
    { slot: "Belt", base: "Heavy Belt / Battle Belt / Troll Belt", rune: "Tal", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-7, 5-10% Damage Taken Goes to Mana" },
    { slot: "Boots", base: "Chain Boots / Mesh Boots / Boneweave Boots", rune: "Ral", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-7, +25-60 Defense vs. Melee" },
    { slot: "Shield", base: "Gothic Shield / Ancient Shield / Ward", rune: "Eth", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-10, 5-10% Increased Block Chance" },
    { slot: "Amulet", base: "Any amulet", rune: "Thul", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-10, 5-15% Hit Causes Monster to Flee" },
    { slot: "Ring", base: "Any ring", rune: "Amn", mods: "5% chance to cast Lvl 4 Frost Nova when struck, Attacker Takes Damage 3-6, +1-5 Dexterity" },
  ] },
  { name: "Safety", gem: "Perfect Emerald", use: "Damage reduction, resistances and defense", recipes: [
    { slot: "Weapon", base: "Any spear", rune: "Sol", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, +5-10% Enhanced Defense" },
    { slot: "Helm", base: "Crown / Grand Crown / Corona", rune: "Ith", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Lightning Resist +5-10%, +10-30% Enhanced Defense" },
    { slot: "Body armor", base: "Breast Plate / Cuirass / Great Hauberk", rune: "Eth", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Half Freeze Duration, +10-30% Enhanced Defense" },
    { slot: "Gloves", base: "Gauntlets / War Gauntlets / Ogre Gauntlets", rune: "Ral", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Cold Resist +5-10%, +10-30% Enhanced Defense" },
    { slot: "Belt", base: "Sash / Demonhide Sash / Spiderweb Sash", rune: "Tal", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Poison Resist +5-10%, +10-30% Enhanced Defense" },
    { slot: "Boots", base: "Greaves / War Boots / Myrmidon Greaves", rune: "Ort", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Fire Resist +5-10%, +10-30% Enhanced Defense" },
    { slot: "Shield", base: "Kite Shield / Dragon Shield / Monarch", rune: "Nef", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, Magic Resist +5-10%, +10-30% Enhanced Defense" },
    { slot: "Amulet", base: "Any amulet", rune: "Thul", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, 1-10% Increased Block Chance" },
    { slot: "Ring", base: "Any ring", rune: "Amn", mods: "Damage Reduced 1-4, Magic Damage Reduced 1-2, +1-5 Vitality" },
  ] },
];

// Slot layout. listSlot = which item list a slot draws from.
const GEAR_SLOTS = [
  { key: "helm", label: "Helm", list: "helm" },
  { key: "amulet", label: "Amulet", list: "amulet" },
  { key: "weapon", label: "Weapon", list: "weapon" },
  { key: "offhand", label: "Off-hand", list: "offhand" },
  { key: "armor", label: "Armor", list: "armor" },
  { key: "gloves", label: "Gloves", list: "gloves" },
  { key: "belt", label: "Belt", list: "belt" },
  { key: "boots", label: "Boots", list: "boots" },
  { key: "ring1", label: "Ring 1", list: "ring" },
  { key: "ring2", label: "Ring 2", list: "ring" },
  { key: "swap", label: "Weapon swap", list: "weapon" },
  { key: "swap_offhand", label: "Off-hand swap", list: "offhand" },
];
const MERC_SLOTS = [
  { key: "merc_weapon", label: "Merc weapon", list: "weapon", mercOnly: true },
  { key: "merc_helm", label: "Merc helm", list: "helm" },
  { key: "merc_armor", label: "Merc armor", list: "armor" },
];

// Mercenary types. weapons: which weapon kinds each can wield (see weaponKinds in app.js).
// Act 2 auras: the first three can be hired in Normal, all six in Nightmare and Hell.
const MERC_TYPES = [
  { key: "a1", label: "Act 1 Rogue Scout", short: "Act 1", weapons: ["bow"], weaponText: "bows", variants: ["Fire", "Cold"] },
  { key: "a2", label: "Act 2 Desert Mercenary", short: "Act 2", weapons: ["polearm", "spear", "javelin"], weaponText: "polearms, spears and javelins", variants: ["Prayer", "Defiance", "Blessed Aim", "Thorns", "Holy Freeze", "Might"], variantNote: "Prayer, Defiance and Blessed Aim can be hired in Normal; all six in Nightmare and Hell." },
  { key: "a3", label: "Act 3 Iron Wolf", short: "Act 3", weapons: ["sword1h"], weaponText: "one-handed swords, plus a shield", variants: ["Fire", "Cold", "Lightning"] },
  { key: "a5", label: "Act 5 Barbarian", short: "Act 5", weapons: ["sword"], weaponText: "swords (two with Frenzy)", variants: ["Bash", "Frenzy"] },
];
// Weapon (and Act 3 shield) suggestions for mercs other than Act 2; Act 2 uses each build's own lists.
const MERC_RECS = {
  a1: { merc_weapon: [["Raven Claw", "Edge"], ["Harmony", "Lycander's Aim"], ["Faith", "Ice", "Windforce"]] },
  a3: { merc_weapon: [["Spirit (sword)"], ["Spirit (sword)"], ["Spirit (sword)"]], merc_offhand: [["Ancient's Pledge", "Spirit (shield)"], ["Spirit (shield)"], ["Spirit (shield)"]] },
  a5: { merc_weapon: [["Steel"], ["Kingslayer", "Lawbringer"], ["Grief", "Breath of the Dying"]], merc_weapon2: [["Steel"], ["Kingslayer", "Lawbringer"], ["Grief", "Breath of the Dying"]] },
};

// Shared tier lists. Each slot: [starter, mid, endgame] arrays of item names.
const CASTER_COMMON = {
  helm: [["Lore", "Tarnhelm"], ["Harlequin Crest"], ["Harlequin Crest"]],
  amulet: [["Nokozan Relic", "The Eye of Etlich"], ["Saracen's Chance", "2/20 caster amulet"], ["Mara's Kaleidoscope"]],
  weapon: [["Spirit (sword)"], ["Heart of the Oak"], ["Heart of the Oak"]],
  offhand: [["Ancient's Pledge", "Splendor"], ["Spirit (shield)", "Lidless Wall"], ["Spirit (shield)"]],
  armor: [["Stealth", "Smoke"], ["Skin of the Vipermagi"], ["Enigma"]],
  gloves: [["Chance Guards", "Bloodfist"], ["Magefist"], ["Magefist", "Trang-Oul's Claws"]],
  belt: [["Rare/Crafted belt", "Goldwrap"], ["Tal Rasha's Fine-Spun Cloth", "String of Ears"], ["Arachnid Mesh"]],
  boots: [["Treads of Cthon"], ["Waterwalk", "Silkweave", "War Traveler"], ["Sandstorm Trek", "Rare tri-res boots"]],
  ring: [["Nagelring", "Manald Heal"], ["The Stone of Jordan", "Rare/Crafted FCR ring"], ["The Stone of Jordan", "Bul-Kathos' Wedding Band"]],
  swap: [[], ["Spirit (sword)"], ["Call to Arms"]],
  swap_offhand: [[], ["Spirit (shield)"], ["Spirit (shield)"]],
  merc_weapon: [["Insight"], ["Insight"], ["Infinity"]],
  merc_helm: [["Tal Rasha's Horadric Crest", "Vampire Gaze"], ["Vampire Gaze", "Tal Rasha's Horadric Crest"], ["Andariel's Visage", "Crown of Ages"]],
  merc_armor: [["Smoke", "Stealth"], ["Treachery", "Duress"], ["Fortitude", "Chains of Honor"]],
};
const MELEE_COMMON = {
  helm: [["Rockstopper", "Guillaume's Face"], ["Vampire Gaze", "Guillaume's Face"], ["Andariel's Visage", "Crown of Ages", "Guillaume's Face"]],
  amulet: [["The Eye of Etlich", "Nokozan Relic"], ["Cat's Eye", "Atma's Scarab"], ["Highlord's Wrath", "Atma's Scarab"]],
  weapon: [["Steel"], ["Kingslayer", "Grief"], ["Grief", "Breath of the Dying"]],
  offhand: [["Ancient's Pledge", "Rhyme"], ["Spirit (shield)", "Stormshield"], ["Stormshield", "Spirit (shield)"]],
  armor: [["Smoke", "Stealth"], ["Shaftstop", "Duress", "Treachery"], ["Fortitude", "Chains of Honor"]],
  gloves: [["Bloodfist", "Crafted Blood gloves"], ["Laying of Hands", "Crafted Blood gloves"], ["Dracul's Grasp", "Steelrend"]],
  belt: [["Goldwrap", "Rare/Crafted belt"], ["Nosferatu's Coil", "String of Ears"], ["Verdungo's Hearty Cord", "String of Ears"]],
  boots: [["Treads of Cthon"], ["Gore Rider", "War Traveler"], ["Gore Rider", "Sandstorm Trek"]],
  ring: [["Nagelring", "Manald Heal"], ["Raven Frost", "Rare melee ring"], ["Raven Frost", "Bul-Kathos' Wedding Band"]],
  swap: [[], ["Spirit (sword)"], ["Call to Arms"]],
  swap_offhand: [[], ["Spirit (shield)"], ["Spirit (shield)"]],
  merc_weapon: [["Insight"], ["Insight", "Obedience"], ["Infinity", "The Reaper's Toll"]],
  merc_helm: [["Vampire Gaze"], ["Vampire Gaze", "Tal Rasha's Horadric Crest"], ["Andariel's Visage", "Crown of Ages"]],
  merc_armor: [["Smoke"], ["Treachery", "Duress"], ["Fortitude", "Chains of Honor"]],
};

// Top 5 builds per class for Season 15 / Patch 3.3 (Reign of the Warlock).
// Each build inherits a base template; `slots` overrides it. A slot set to null
// isn't used by that build (e.g. off-hand with a two-handed bow).
const T = (starter, mid, end) => [starter, mid, end];
const CASTER_SKILLS = ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — FHR"];
const MELEE_CHARMS = ["Annihilus", "Hellfire Torch", "Grand charm (other)", "Small charm — life/res"];
const BOW_SLOTS = {
  weapon: T(["Rare/Crafted bow"], ["Buriza-Do Kyanon", "Rare/Crafted bow"], ["Windforce", "Faith"]),
  offhand: null,
  helm: T(["Tarnhelm", "Peasant Crown"], ["Vampire Gaze", "Harlequin Crest"], ["Harlequin Crest", "Andariel's Visage"]),
  armor: T(["Stealth", "Smoke"], ["Treachery", "Shaftstop"], ["Enigma", "Fortitude"]),
  gloves: T(["Bloodfist", "Rare bow gloves"], ["Rare bow gloves"], ["Rare bow gloves"]),
  belt: T(["Rare/Crafted belt"], ["Nosferatu's Coil", "Razortail"], ["Nosferatu's Coil", "Razortail"]),
  boots: T(["Treads of Cthon"], ["War Traveler", "Waterwalk"], ["Sandstorm Trek", "War Traveler"]),
  amulet: T(["The Eye of Etlich"], ["Cat's Eye"], ["Highlord's Wrath", "Cat's Eye"]),
};

const BUILDS = [
  // ===== AMAZON =====
  { id: "javazon", name: "Lightning Fury Javazon", cls: "Amazon", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Titan's Revenge"], ["Titan's Revenge"], ["Thunderstroke", "Titan's Revenge"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Rhyme"], ["Spirit (shield)", "Stormshield"]),
      helm: T(["Lore", "Peasant Crown"], ["Harlequin Crest", "Vampire Gaze"], ["Griffon's Eye", "Harlequin Crest", "Andariel's Visage"]),
      armor: T(["Stealth", "Smoke"], ["Treachery", "Skin of the Vipermagi"], ["Enigma", "Chains of Honor"]),
      gloves: T(["Bloodfist", "Rare javelin gloves"], ["Rare javelin gloves"], ["Rare javelin gloves"]),
      belt: T(["Rare/Crafted belt"], ["Thundergod's Vigor"], ["Thundergod's Vigor"]),
      boots: T(["Treads of Cthon"], ["War Traveler", "Waterwalk"], ["Sandstorm Trek", "Rare tri-res boots", "War Traveler"]),
      amulet: T(["The Eye of Etlich"], ["Cat's Eye", "Saracen's Chance"], ["Highlord's Wrath", "Mara's Kaleidoscope"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Infinity"]),
    },
    charms: ["Crack of the Heavens", "Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "S+ tier. Infinity merc is the biggest upgrade for lightning immunes; throw IAS matters more than FCR." },
  { id: "strike-zon", name: "Lightning Strike / Charged Strike Javazon", cls: "Amazon", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Titan's Revenge"], ["Titan's Revenge"], ["Thunderstroke", "Titan's Revenge"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Stormshield", "Spirit (shield)"]),
      helm: T(["Lore"], ["Vampire Gaze", "Harlequin Crest"], ["Andariel's Visage", "Griffon's Eye"]),
      gloves: T(["Rare javelin gloves"], ["Rare javelin gloves"], ["Rare javelin gloves", "Dracul's Grasp"]),
      belt: T(["Rare/Crafted belt"], ["Thundergod's Vigor"], ["Thundergod's Vigor", "Nosferatu's Coil"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Infinity"]),
    },
    charms: ["Crack of the Heavens", "Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "Melee lightning javazon — stronger single target (bosses) than Fury, needs leech and attack speed." },
  { id: "strafe-zon", name: "Strafe Bowazon", cls: "Amazon", caster: false, base: MELEE_COMMON, slots: BOW_SLOTS,
    charms: ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "Physical bow build. Windforce or Faith; a decrepify/might merc and Bone Break help with physical immunes." },
  { id: "multishot-zon", name: "Multi-Shot Bowazon", cls: "Amazon", caster: false, base: MELEE_COMMON, slots: BOW_SLOTS,
    charms: ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "Pack clearer with the same gear as Strafe; +Bow skills on gloves and skillers scale it." },
  { id: "freezing-zon", name: "Freezing Arrow Bowazon", cls: "Amazon", caster: false, base: MELEE_COMMON, slots: BOW_SLOTS,
    charms: ["Cold Rupture", "Annihilus", "Hellfire Torch", "Skiller grand charm"],
    notes: "Cold bow build — +skills matter more than raw damage; Cold Rupture for cold immunes." },

  // ===== ASSASSIN =====
  { id: "trapsin", name: "Lightning Sentry Trapsin", cls: "Assassin", caster: true, fcrTarget: 102, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Rare trap claw"], ["Heart of the Oak", "Rare trap claw"], ["Rare trap claw", "Heart of the Oak"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Rare off-hand claw"], ["Spirit (shield)", "Rare off-hand claw"]),
      helm: T(["Lore"], ["Harlequin Crest"], ["Griffon's Eye", "Harlequin Crest"]),
      boots: T(["Treads of Cthon"], ["Waterwalk", "Silkweave"], ["Shadow Dancer", "Sandstorm Trek"]),
    },
    charms: ["Crack of the Heavens", ...CASTER_SKILLS],
    notes: "S tier. Trap laying uses cast rate — 102% FCR is the goal (65% is the cheap step)." },
  { id: "mosaic", name: "Mosaic Martial Arts", cls: "Assassin", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Rare trap claw"], ["Chaos", "Mosaic"], ["Mosaic"]),
      offhand: T(["Rare off-hand claw"], ["Chaos", "Mosaic"], ["Mosaic"]),
      helm: T(["Rockstopper"], ["Harlequin Crest", "Vampire Gaze"], ["Harlequin Crest", "Andariel's Visage", "Griffon's Eye"]),
      gloves: T(["Bloodfist"], ["Magefist", "Laying of Hands"], ["Dracul's Grasp", "Laying of Hands"]),
      boots: T(["Treads of Cthon"], ["Gore Rider", "War Traveler"], ["Shadow Dancer", "Sandstorm Trek"]),
    },
    charms: ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "Mosaic is Non-Ladder only in 3.3 (pulled from Ladder pending a redesign). Dual-claw: off-hand = second claw." },
  { id: "kicksin", name: "Kicksin (Dragon Talon)", cls: "Assassin", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Rare trap claw"], ["Chaos"], ["Grief", "Chaos"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Stormshield", "Spirit (shield)"]),
      boots: T(["Treads of Cthon"], ["Gore Rider"], ["Shadow Dancer", "Gore Rider"]),
    },
    charms: MELEE_CHARMS,
    notes: "Kick damage comes from boots — Shadow Dancer / Gore Rider. Fade + Burst of Speed for defense and IAS." },
  { id: "wof-sin", name: "Wake of Fire / Death Sentry Trapsin", cls: "Assassin", caster: true, fcrTarget: 102, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Rare trap claw"], ["Rare trap claw"], ["Rare trap claw", "Heart of the Oak"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)", "Rare off-hand claw"]),
      boots: T(["Treads of Cthon"], ["Waterwalk"], ["Shadow Dancer", "Sandstorm Trek"]),
    },
    charms: ["Flame Rift", ...CASTER_SKILLS],
    notes: "Fire traps with Death Sentry corpse explosions. Flame Rift for fire immunes." },
  { id: "bladefury", name: "Blade Fury Assassin", cls: "Assassin", caster: true, fcrTarget: 102, base: CASTER_COMMON,
    slots: {
      weapon: T(["Rare trap claw"], ["Rare trap claw", "Chaos"], ["Chaos", "Rare trap claw"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)", "Rare off-hand claw"]),
    },
    charms: ["Bone Break", ...CASTER_SKILLS],
    notes: "Physical/magic hybrid ranged Shadow build; Bone Break for physical immunes." },

  // ===== BARBARIAN =====
  { id: "berserk-barb", name: "Berserk Barbarian", cls: "Barbarian", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Steel", "Kingslayer"], ["Grief"], ["Grief", "Breath of the Dying"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Stormshield", "Grief"]),
      helm: T(["Rockstopper"], ["Arreat's Face"], ["Arreat's Face", "Andariel's Visage"]),
    },
    charms: ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "S tier. Berserk deals magic damage — ignores physical immunes; Black Cleft for magic immunes." },
  { id: "ww-barb", name: "Whirlwind Barbarian", cls: "Barbarian", caster: false, base: MELEE_COMMON,
    slots: {
      helm: T(["Rockstopper", "Guillaume's Face"], ["Arreat's Face"], ["Arreat's Face", "Andariel's Visage"]),
      offhand: T(["Steel", "Ancient's Pledge"], ["Grief", "Kingslayer"], ["Grief", "Breath of the Dying", "Last Wish"]),
      weapon: T(["Steel"], ["Grief", "Death Cleaver"], ["Grief", "Breath of the Dying", "Last Wish"]),
    },
    charms: ["Bone Break", "Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — life/res"],
    notes: "Dual-wield (off-hand = second weapon). Grief + Last Wish/BotD endgame." },
  { id: "throw-barb", name: "Double Throw Barbarian", cls: "Barbarian", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Steel"], ["Gimmershred", "Warshrike"], ["Warshrike", "Gimmershred"]),
      offhand: T(["Steel"], ["Gimmershred", "Warshrike"], ["Warshrike", "Gimmershred", "Lawbringer"]),
      helm: T(["Rockstopper"], ["Arreat's Face"], ["Arreat's Face", "Andariel's Visage"]),
    },
    charms: ["Bone Break", "Annihilus", "Hellfire Torch", "Skiller grand charm"],
    notes: "Two throwing weapons that replenish. Lawbringer in the off-hand is a popular decrepify option." },
  { id: "frenzy-barb", name: "Frenzy Barbarian", cls: "Barbarian", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Steel"], ["Grief", "Kingslayer"], ["Grief", "Breath of the Dying"]),
      offhand: T(["Steel"], ["Grief", "Kingslayer"], ["Breath of the Dying", "Grief", "Doom"]),
      helm: T(["Rockstopper"], ["Arreat's Face"], ["Arreat's Face", "Andariel's Visage"]),
    },
    charms: ["Bone Break", "Annihilus", "Hellfire Torch", "Skiller grand charm"],
    notes: "Dual-wield single-target build; strong with leech and a might merc." },
  { id: "singer-barb", name: "Singer Barbarian (War Cry)", cls: "Barbarian", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Arreat's Face", "Rare Warcries helm"], ["Rare Warcries helm", "Arreat's Face"]),
      weapon: T(["Spirit (sword)"], ["Heart of the Oak"], ["Heart of the Oak", "Call to Arms"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)"]),
      swap: T([], ["Spirit (sword)"], ["Call to Arms"]),
    },
    charms: ["Annihilus", "Hellfire Torch", "Skiller grand charm", "Small charm — FHR"],
    notes: "War Cry caster — stuns and damages; +Warcries skillers and FCR to 105%." },

  // ===== DRUID =====
  { id: "wind-druid", name: "Wind Druid (Tornado/Hurricane)", cls: "Druid", caster: true, fcrTarget: 99, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Jalal's Mane", "Rare druid pelt"], ["Jalal's Mane", "Rare druid pelt"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)", "Lidless Wall"]),
      merc_weapon: T(["Insight"], ["Insight"], ["The Reaper's Toll", "Infinity"]),
    },
    charms: CASTER_SKILLS,
    notes: "Tornado is physical, Hurricane cold — a Reaper's Toll merc (decrepify) handles physical immunes. 99% FCR target." },
  { id: "fire-druid", name: "Fire Druid (Fissure/Volcano)", cls: "Druid", caster: true, fcrTarget: 99, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Rare druid pelt", "Jalal's Mane"], ["Rare druid pelt", "Jalal's Mane"]),
      weapon: T(["Spirit (sword)"], ["Heart of the Oak"], ["Ondal's Wisdom", "Heart of the Oak"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)"]),
    },
    charms: ["Flame Rift", ...CASTER_SKILLS],
    notes: "Fissure/Volcano/Armageddon. Flame Rift for fire immunes; Ondal's frees the off-hand only if it's two-handed (leave Spirit shield empty then)." },
  { id: "summon-druid", name: "Summon Druid", cls: "Druid", caster: true, fcrTarget: 99, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Jalal's Mane"], ["Jalal's Mane", "Rare druid pelt"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Spirit (shield)"]),
    },
    charms: CASTER_SKILLS,
    notes: "Grizzly, wolves and Oak Sage do the work; +skills and survivability over FCR." },
  { id: "fury-druid", name: "Fury Werewolf Druid", cls: "Druid", caster: false, base: MELEE_COMMON,
    slots: {
      helm: T(["Rockstopper"], ["Jalal's Mane", "Rare Shape Shifting pelt"], ["Rare Shape Shifting pelt", "Jalal's Mane"]),
      weapon: T(["Steel"], ["Grief", "Beast"], ["Grief", "Beast", "Breath of the Dying"]),
    },
    charms: ["Bone Break", ...MELEE_CHARMS],
    notes: "Werewolf form; IAS breakpoints are form-specific. Beast's Fanaticism stacks well." },
  { id: "werebear", name: "Werebear Druid (Shock Wave)", cls: "Druid", caster: false, base: MELEE_COMMON,
    slots: {
      helm: T(["Rockstopper"], ["Jalal's Mane", "Rare Shape Shifting pelt"], ["Rare Shape Shifting pelt", "Jalal's Mane"]),
      weapon: T(["Steel"], ["Beast", "Grief"], ["Beast", "Grief"]),
    },
    charms: MELEE_CHARMS,
    notes: "Tanky Werebear stunning with Shock Wave; Beast or Grief weapon." },

  // ===== NECROMANCER =====
  { id: "pnova-necro", name: "Poison Nova Necromancer", cls: "Necromancer", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      weapon: T(["Magic caster weapon", "White"], ["Heart of the Oak", "Death's Web"], ["Death's Web"]),
      offhand: T(["Ancient's Pledge"], ["Homunculus", "Rare necro head"], ["Rare necro head", "Homunculus"]),
      gloves: T(["Chance Guards"], ["Trang-Oul's Claws", "Magefist"], ["Trang-Oul's Claws", "Magefist"]),
    },
    charms: ["Rotting Fissure", ...CASTER_SKILLS],
    notes: "S tier. Death's Web's -poison res is the key item; Rotting Fissure for poison immunes." },
  { id: "summon-necro", name: "Summon Necromancer", cls: "Necromancer", caster: true, fcrTarget: 75, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Magic caster weapon"], ["Arm of King Leoric", "White"], ["Heart of the Oak", "Arm of King Leoric"]),
      offhand: T(["Ancient's Pledge"], ["Homunculus", "Spirit (shield)"], ["Homunculus", "Spirit (shield)"]),
      gloves: T(["Chance Guards"], ["Trang-Oul's Claws", "Magefist"], ["Trang-Oul's Claws", "Magefist"]),
      belt: T(["Rare/Crafted belt"], ["String of Ears", "Arachnid Mesh"], ["Arachnid Mesh", "Verdungo's Hearty Cord"]),
      boots: T(["Treads of Cthon"], ["Waterwalk", "Silkweave"], ["Marrowwalk", "Sandstorm Trek"]),
    },
    charms: CASTER_SKILLS,
    notes: "Skeletons scale with +skills; FCR mainly speeds Corpse Explosion/curses." },
  { id: "bone-necro", name: "Bone Spear Necromancer", cls: "Necromancer", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      weapon: T(["White"], ["White", "Heart of the Oak"], ["Death's Web", "Heart of the Oak"]),
      offhand: T(["Ancient's Pledge"], ["Rare necro head", "Homunculus"], ["Rare necro head", "Homunculus"]),
      gloves: T(["Chance Guards"], ["Trang-Oul's Claws", "Magefist"], ["Trang-Oul's Claws", "Magefist"]),
    },
    charms: ["Black Cleft", ...CASTER_SKILLS],
    notes: "Bone Spear is magic damage; Black Cleft is the only sunder that matters (magic immunes are rare)." },
  { id: "bonespirit-necro", name: "Bone Spirit Necromancer", cls: "Necromancer", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      weapon: T(["White"], ["Heart of the Oak"], ["Death's Web", "Heart of the Oak"]),
      offhand: T(["Ancient's Pledge"], ["Rare necro head"], ["Rare necro head", "Homunculus"]),
      gloves: T(["Chance Guards"], ["Trang-Oul's Claws"], ["Trang-Oul's Claws", "Magefist"]),
    },
    charms: ["Black Cleft", ...CASTER_SKILLS],
    notes: "Homing single-target bone build for bosses; pairs with Bone Spear for packs." },
  { id: "curse-necro", name: "Corpse Explosion / Amp Necromancer", cls: "Necromancer", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      offhand: T(["Ancient's Pledge"], ["Homunculus"], ["Homunculus", "Rare necro head"]),
      gloves: T(["Chance Guards"], ["Trang-Oul's Claws"], ["Trang-Oul's Claws", "Magefist"]),
      merc_weapon: T(["Insight"], ["Insight", "Obedience"], ["The Reaper's Toll", "Insight"]),
    },
    charms: CASTER_SKILLS,
    notes: "Merc and minions make corpses; Corpse Explosion does fire + physical, hits most immunes." },

  // ===== PALADIN =====
  { id: "hammerdin", name: "Hammerdin (Blessed Hammer)", cls: "Paladin", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Herald of Zakarum"], ["Herald of Zakarum", "Spirit (shield)"]),
      amulet: T(["Nokozan Relic", "The Eye of Etlich"], ["2/20 caster amulet", "Saracen's Chance"], ["Mara's Kaleidoscope", "Seraph's Hymn"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Insight", "Infinity"]),
    },
    charms: CASTER_SKILLS,
    notes: "S+ tier. Hammers are magic damage — no sunder needed. 75% FCR is fine, 125% is endgame." },
  { id: "fohdin", name: "FoHdin (Fist of the Heavens)", cls: "Paladin", caster: true, fcrTarget: 125, base: CASTER_COMMON,
    slots: {
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Herald of Zakarum"], ["Herald of Zakarum", "Spirit (shield)"]),
      helm: T(["Lore"], ["Harlequin Crest"], ["Griffon's Eye", "Harlequin Crest"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Infinity"]),
    },
    charms: ["Crack of the Heavens", ...CASTER_SKILLS],
    notes: "Lightning + magic Holy Bolt hybrid; Conviction or Infinity merc and Crack of the Heavens." },
  { id: "smiter", name: "Smiter (Uber killer)", cls: "Paladin", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Steel", "Lawbringer"], ["Kingslayer", "Grief"], ["Grief"]),
      offhand: T(["Ancient's Pledge", "Rhyme"], ["Herald of Zakarum", "Spirit (shield)"], ["Herald of Zakarum", "Exile"]),
      helm: T(["Rockstopper", "Guillaume's Face"], ["Guillaume's Face", "Vampire Gaze"], ["Guillaume's Face", "Crown of Ages", "Andariel's Visage"]),
      gloves: T(["Bloodfist"], ["Laying of Hands"], ["Dracul's Grasp", "Laying of Hands"]),
    },
    charms: MELEE_CHARMS,
    notes: "Crushing blow + life tap + high block. Max resists matter more than raw damage for Ubers." },
  { id: "zealot", name: "Zealot Paladin", cls: "Paladin", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Steel"], ["Kingslayer", "Grief"], ["Grief", "Hand of Justice"]),
      offhand: T(["Ancient's Pledge"], ["Herald of Zakarum", "Spirit (shield)"], ["Herald of Zakarum", "Exile"]),
      armor: T(["Smoke"], ["Treachery", "Duress"], ["Fortitude", "Chains of Honor"]),
    },
    charms: ["Bone Break", ...MELEE_CHARMS],
    notes: "Grief + Fortitude is the classic pairing; Fanaticism aura." },
  { id: "dreamadin", name: "Dreamadin (Holy Shock)", cls: "Paladin", caster: false, base: MELEE_COMMON,
    slots: {
      helm: T(["Lore"], ["Vampire Gaze"], ["Dream (helm)"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Herald of Zakarum"], ["Dream (shield)"]),
      weapon: T(["Steel"], ["Kingslayer"], ["Grief", "Hand of Justice"]),
      armor: T(["Smoke"], ["Treachery"], ["Chains of Honor", "Fortitude"]),
    },
    charms: ["Crack of the Heavens", ...MELEE_CHARMS],
    notes: "Dream helm + Dream shield stack Holy Shock with Conviction for lightning damage on Zeal." },

  // ===== SORCERESS =====
  { id: "blizz-sorc", name: "Blizzard Sorceress", cls: "Sorceress", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore", "Tarnhelm"], ["Harlequin Crest"], ["Harlequin Crest", "Nightwing's Veil"]),
      amulet: T(["Nokozan Relic", "The Eye of Etlich"], ["Tal Rasha's Adjudication", "2/20 caster amulet"], ["Mara's Kaleidoscope", "Tal Rasha's Adjudication"]),
      weapon: T(["Spirit (sword)", "Magic caster weapon"], ["The Oculus", "Heart of the Oak", "Memory"], ["Death's Fathom", "Heart of the Oak"]),
    },
    charms: ["Cold Rupture", ...CASTER_SKILLS],
    notes: "S tier. 105% FCR (63% is the cheaper step). Cold Mastery + Cold Rupture handle cold immunes." },
  { id: "light-sorc", name: "Lightning Sorceress (Chain Lightning)", cls: "Sorceress", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore", "Tarnhelm"], ["Harlequin Crest"], ["Griffon's Eye", "Harlequin Crest"]),
      amulet: T(["Nokozan Relic", "The Eye of Etlich"], ["Tal Rasha's Adjudication", "2/20 caster amulet"], ["Mara's Kaleidoscope", "Tal Rasha's Adjudication"]),
      weapon: T(["Spirit (sword)", "Magic caster weapon"], ["The Oculus", "Heart of the Oak", "Memory"], ["Eschuta's Temper", "Heart of the Oak"]),
    },
    charms: ["Crack of the Heavens", ...CASTER_SKILLS],
    notes: "Lightning immunes: Infinity merc + Crack of the Heavens + Griffon's. 105% FCR target." },
  { id: "nova-sorc", name: "Nova Sorceress", cls: "Sorceress", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Harlequin Crest"], ["Griffon's Eye", "Harlequin Crest"]),
      weapon: T(["Spirit (sword)"], ["Heart of the Oak", "The Oculus"], ["Eschuta's Temper", "Heart of the Oak"]),
    },
    charms: ["Crack of the Heavens", ...CASTER_SKILLS],
    notes: "S+ tier in 3.3. Close-range lightning burst; Infinity merc essential." },
  { id: "fire-sorc", name: "Fireball / Meteor Sorceress", cls: "Sorceress", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)"], ["The Oculus", "Heart of the Oak"], ["Eschuta's Temper", "Tal Rasha's Lidless Eye"]),
      amulet: T(["Nokozan Relic"], ["Tal Rasha's Adjudication", "2/20 caster amulet"], ["Mara's Kaleidoscope", "Tal Rasha's Adjudication"]),
      armor: T(["Stealth"], ["Skin of the Vipermagi"], ["Enigma", "Tal Rasha's Guardianship", "Ormus' Robes"]),
    },
    charms: ["Flame Rift", ...CASTER_SKILLS],
    notes: "Magefist adds +1 Fire. Flame Rift for fire immunes; Tal Rasha's set is a strong alternative." },
  { id: "orb-sorc", name: "Frozen Orb / Hydra Sorceress", cls: "Sorceress", caster: true, fcrTarget: 105, base: CASTER_COMMON,
    slots: {
      helm: T(["Lore"], ["Harlequin Crest"], ["Harlequin Crest", "Nightwing's Veil"]),
      weapon: T(["Spirit (sword)"], ["The Oculus", "Heart of the Oak"], ["Death's Fathom", "Eschuta's Temper", "Tal Rasha's Lidless Eye"]),
      armor: T(["Stealth"], ["Skin of the Vipermagi"], ["Enigma", "Ormus' Robes"]),
    },
    charms: ["Cold Rupture", ...CASTER_SKILLS],
    notes: "Hybrid cold/fire covers immunes on its own; Ormus' Robes can roll +3 Blizzard or Meteor (never Frozen Orb, Hydra or masteries)." },

  // ===== WARLOCK =====
  { id: "echo-lock", name: "Echoing Strike Warlock", cls: "Warlock", caster: true, fcrTarget: 75, base: MELEE_COMMON,
    slots: {
      weapon: T(["Insight", "Rare Warlock dagger"], ["Fortitude (weapon)", "Insight"], ["Arioc's Needle", "Fortitude (weapon)"]),
      offhand: T(["Ancient's Pledge", "Rhyme"], ["Spirit (shield)", "Rhyme"], ["Ars Dul'Mephistos"]),
      helm: T(["Rockstopper"], ["Guillaume's Face", "Tal Rasha's Horadric Crest"], ["Guillaume's Face", "Crown of Ages"]),
      armor: T(["Smoke", "Duress"], ["Treachery", "Duress"], ["Enigma", "Fortitude"]),
      amulet: T(["The Eye of Etlich"], ["Seraph's Hymn"], ["Highlord's Wrath"]),
      ring: T(["Nagelring"], ["Raven Frost", "Rare/Crafted FCR ring"], ["Raven Frost", "Bul-Kathos' Wedding Band", "The Stone of Jordan"]),
      gloves: T(["Magefist"], ["Trang-Oul's Claws", "Magefist"], ["Trang-Oul's Claws", "Steelrend"]),
      belt: T(["String of Ears"], ["String of Ears"], ["Arachnid Mesh"]),
      boots: T(["Waterwalk"], ["Waterwalk"], ["Sandstorm Trek"]),
      merc_weapon: T(["Insight"], ["Insight", "Obedience"], ["Insight", "Breath of the Dying"]),
    },
    charms: ["Bone Break", "Annihilus", "Hellfire Torch", "Skiller grand charm"],
    notes: "S tier. Echoing Strike scales with FCR, not IAS (so Arachnid over Goldwrap). Ethereal weapons are fine — they don't lose durability. One Cannot Be Frozen source is a must." },
  { id: "chaos-lock", name: "Fire Warlock (Apocalypse / Flame Wave)", cls: "Warlock", caster: true, fcrTarget: 75, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Rare Warlock dagger"], ["Rare Warlock dagger", "Heart of the Oak"], ["Rare Warlock dagger", "Bloodpact Shard"]),
      offhand: T(["Ancient's Pledge"], ["Measured Wrath", "Spirit (shield)"], ["Ars Al'Diabolos", "Ars Dul'Mephistos"]),
      helm: T(["Lore"], ["Hellwarden's Will", "Harlequin Crest"], ["Hellwarden's Will", "Harlequin Crest"]),
      amulet: T(["The Eye of Etlich"], ["2/20 caster amulet", "Rare +3 skill-tree amulet"], ["Mara's Kaleidoscope", "Rare +3 skill-tree amulet"]),
      ring: T(["Nagelring"], ["Opalvein", "The Stone of Jordan"], ["Opalvein", "The Stone of Jordan"]),
      belt: T(["Rare/Crafted belt"], ["Gheed's Wager", "Arachnid Mesh"], ["Gheed's Wager", "Arachnid Mesh"]),
      boots: T(["Treads of Cthon"], ["Wraithstep", "Waterwalk"], ["Wraithstep", "Sandstorm Trek"]),
    },
    charms: ["Flame Rift", ...CASTER_SKILLS],
    notes: "Chaos tree fire — Apocalypse, Flame Wave, Ring of Fire. Ars Al'Diabolos adds +3-5 Apocalypse. Flame Rift for fire immunes." },
  { id: "abyss-lock", name: "Magic Warlock (Miasma Chain / Abyss)", cls: "Warlock", caster: true, fcrTarget: 75, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Rare Warlock dagger"], ["Rare Warlock dagger", "Void"], ["Void", "Rare Warlock dagger"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Measured Wrath"], ["Ars Dul'Mephistos"]),
      helm: T(["Lore"], ["Hellwarden's Will"], ["Hellwarden's Will", "Harlequin Crest"]),
      amulet: T(["The Eye of Etlich"], ["Entropy Locket", "2/20 caster amulet"], ["Mara's Kaleidoscope", "Entropy Locket", "Rare +3 skill-tree amulet"]),
      ring: T(["Nagelring"], ["Sling", "Opalvein"], ["Sling", "Opalvein"]),
      belt: T(["Rare/Crafted belt"], ["Gheed's Wager"], ["Gheed's Wager", "Arachnid Mesh"]),
      boots: T(["Treads of Cthon"], ["Wraithstep"], ["Wraithstep", "Sandstorm Trek"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Insight", "The Reaper's Toll"]),
    },
    charms: ["Black Cleft", ...CASTER_SKILLS],
    notes: "Miasma Chain main skill, Abyss for big packs, Enhanced Entropy passive. Magic res reduction (Sling, Gheed's Wager, Ars Dul'Mephistos) stacks." },
  { id: "blades-lock", name: "Mirrored Blades Warlock", cls: "Warlock", caster: false, base: MELEE_COMMON,
    slots: {
      weapon: T(["Rare Warlock dagger"], ["Dreadfang", "Insight"], ["Dreadfang", "Arioc's Needle"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Horazon's Secrets"], ["Ars Dul'Mephistos", "Horazon's Secrets"]),
      helm: T(["Rockstopper"], ["Hellwarden's Will", "Guillaume's Face"], ["Hellwarden's Will", "Andariel's Visage"]),
      armor: T(["Smoke"], ["Treachery"], ["Enigma", "Fortitude"]),
      boots: T(["Treads of Cthon"], ["Wraithstep"], ["Wraithstep", "Sandstorm Trek"]),
    },
    charms: ["Black Cleft", "Annihilus", "Hellfire Torch", "Skiller grand charm"],
    notes: "Eldritch tree single-target magic damage; Dreadfang adds +3 Mirrored Blades." },
  { id: "demon-lock", name: "Demon Summoner Warlock", cls: "Warlock", caster: true, fcrTarget: 75, base: CASTER_COMMON,
    slots: {
      weapon: T(["Spirit (sword)", "Rare Warlock dagger"], ["Bloodpact Shard", "Beast"], ["Bloodpact Shard", "Mang Song's Lesson", "Obsession"]),
      offhand: T(["Ancient's Pledge"], ["Spirit (shield)"], ["Ars Tor'Baalos", "Spirit (shield)"]),
      helm: T(["Lore"], ["Harlequin Crest"], ["Harlequin Crest"]),
      amulet: T(["The Eye of Etlich"], ["2/20 caster amulet", "Seraph's Hymn"], ["Mara's Kaleidoscope", "Rare +3 skill-tree amulet"]),
      boots: T(["Treads of Cthon"], ["Waterwalk"], ["Wraithstep", "Sandstorm Trek"]),
      merc_weapon: T(["Insight"], ["Insight"], ["Insight", "The Reaper's Toll"]),
    },
    charms: CASTER_SKILLS,
    notes: "Goatmen + Bind Demon army with Blood Oath and Death Mark. A Might merc suits Goatmen; Holy Freeze suits caster demons. Mang Song/Obsession are two-handed — needs Levitation Mastery to keep the grimoire." },
];

// ---------- LEVELING BUILDS ----------
// Five per class. Their three tiers are level stages, not budgets: Lvl 1–30, 30–60, 60+.
// The app picks the stage from the character's level. Gear is what drops or is easy to make.
const LEVEL_CASTER = {
  weapon: T(["Magic caster weapon"], ["Spirit (sword)", "Magic caster weapon"], ["Spirit (sword)", "Heart of the Oak"]),
  offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Rhyme"], ["Spirit (shield)", "Lidless Wall"]),
  helm: T(["Biggin's Bonnet", "Tarnhelm"], ["Lore", "Peasant Crown"], ["Lore", "Tarnhelm"]),
  armor: T(["Stealth"], ["Stealth", "Smoke"], ["Smoke", "Skin of the Vipermagi"]),
  gloves: T(["Magefist"], ["Magefist", "Chance Guards"], ["Magefist", "Frostburn"]),
  belt: T(["Rare/Crafted belt"], ["Goldwrap", "Rare/Crafted belt"], ["Goldwrap", "Rare/Crafted belt"]),
  boots: T(["Treads of Cthon", "Hotspur"], ["Infernostride", "Silkweave"], ["Silkweave", "Waterwalk"]),
  amulet: T(["Nokozan Relic", "Rare amulet"], ["The Eye of Etlich", "Rare amulet"], ["Rare amulet", "The Eye of Etlich"]),
  ring: T(["Nagelring", "Manald Heal"], ["Rare/Crafted FCR ring", "Nagelring"], ["Rare/Crafted FCR ring"]),
  merc_weapon: T(["Malice", "Steel"], ["Insight"], ["Insight"]),
  merc_helm: T(["Tarnhelm", "Biggin's Bonnet"], ["Lore", "Tarnhelm"], ["Tal Rasha's Horadric Crest", "Vampire Gaze"]),
  merc_armor: T(["Stealth"], ["Smoke"], ["Smoke", "Treachery"]),
};
const LEVEL_MELEE = {
  ...LEVEL_CASTER,
  weapon: T(["Steel", "Malice"], ["Strength", "Kingslayer"], ["Crescent Moon", "Kingslayer", "Honor"]),
  helm: T(["Biggin's Bonnet", "Tarnhelm"], ["Rockstopper", "Tarnhelm"], ["Rockstopper", "Vampire Gaze"]),
  armor: T(["Stealth"], ["Smoke"], ["Smoke", "Duress"]),
  gloves: T(["Bloodfist"], ["Bloodfist", "Crafted Blood gloves"], ["Crafted Blood gloves", "Laying of Hands"]),
  belt: T(["Rare/Crafted belt"], ["Goldwrap"], ["Goldwrap", "Nosferatu's Coil"]),
  boots: T(["Treads of Cthon", "Hotspur"], ["Infernostride", "Treads of Cthon"], ["Gore Rider", "Infernostride"]),
  ring: T(["Nagelring", "Manald Heal"], ["Rare melee ring", "Manald Heal"], ["Rare melee ring", "Raven Frost"]),
};
const LEVEL_BOW = {
  ...LEVEL_MELEE,
  weapon: T(["Rare/Crafted bow"], ["Rare/Crafted bow", "Witchwild String"], ["Witchwild String", "Lycander's Aim"]),
  offhand: null,
  gloves: T(["Bloodfist", "Rare bow gloves"], ["Rare bow gloves"], ["Rare bow gloves"]),
};
const LEVEL_CHARMS = ["Small charm — life/res", "Grand charm (other)"];
const LEVEL_CASTER_CHARMS = ["Small charm — life/res", "Skiller grand charm"];
const LV = (id, name, cls, base, extra) => ({ id, name: `Leveling: ${name}`, cls, leveling: true, caster: false, base, charms: LEVEL_CHARMS, ...extra });

const LEVELING_BUILDS = [
  // ===== AMAZON =====
  LV("lvl-fury-zon", "Lightning Fury Javazon", "Amazon", LEVEL_MELEE, {
    slots: { weapon: T(["Rare/Crafted javelins"], ["Rare/Crafted javelins", "Titan's Revenge"], ["Titan's Revenge"]), gloves: T(["Bloodfist", "Rare javelin gloves"], ["Rare javelin gloves"], ["Rare javelin gloves"]) },
    notes: "Jab and Power Strike carry you to 30; Lightning Fury takes over and clears packs for the rest of the game." }),
  LV("lvl-poison-zon", "Poison / Plague Javelin", "Amazon", LEVEL_MELEE, {
    slots: { weapon: T(["Rare/Crafted javelins"], ["Rare/Crafted javelins"], ["Rare/Crafted javelins", "Titan's Revenge"]), gloves: T(["Bloodfist", "Rare javelin gloves"], ["Rare javelin gloves"], ["Rare javelin gloves"]) },
    notes: "Poison Javelin from level 6 kills almost everything in Normal; Plague Javelin at 18 clears packs. Pair with Lightning Fury later for immunes." }),
  LV("lvl-mshot-zon", "Multi-Shot / Strafe Bowazon", "Amazon", LEVEL_BOW, {
    notes: "Magic Arrow early (no arrows needed), Multi-Shot for packs, then Strafe at 24. Respec to Strafe or Multi-Shot endgame with Windforce or Faith." }),
  LV("lvl-fire-zon", "Exploding / Immolation Arrow", "Amazon", LEVEL_BOW, {
    notes: "Fire Arrow then Exploding Arrow early; Immolation Arrow at 24 burns whole packs. Good for players without a strong weapon — damage comes from skills." }),
  LV("lvl-freeze-zon", "Cold / Freezing Arrow", "Amazon", LEVEL_BOW, {
    notes: "Cold Arrow to 18, Freezing Arrow at 30 freezes packs solid. Safe for Hardcore because frozen monsters can't hit back." }),

  // ===== ASSASSIN =====
  LV("lvl-trap-sin", "Fire Blast → Lightning Sentry", "Assassin", LEVEL_CASTER, {
    caster: true, fcrTarget: 65, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare trap claw"], ["Rare trap claw", "Spirit (sword)"], ["Rare trap claw", "Spirit (sword)"]) },
    notes: "Fire Blast from level 1 is one of the easiest starts in the game. Lightning Sentry at 24, Death Sentry at 30 to blow up corpses." }),
  LV("lvl-wof-sin", "Wake of Fire Trapsin", "Assassin", LEVEL_CASTER, {
    caster: true, fcrTarget: 65, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare trap claw"], ["Rare trap claw", "Spirit (sword)"], ["Rare trap claw"]) },
    notes: "Fire Blast early, then Wake of Fire at 12 for packs. Add Lightning Sentry later for fire immunes." }),
  LV("lvl-kick-sin", "Dragon Talon Kicker", "Assassin", LEVEL_MELEE, {
    slots: { weapon: T(["Rare trap claw"], ["Rare trap claw", "Bartuc's Cut-Throat"], ["Bartuc's Cut-Throat"]), boots: T(["Treads of Cthon"], ["Infernostride", "Gore Rider"], ["Gore Rider", "Shadow Dancer"]) },
    notes: "Dragon Talon damage comes from your boots' kick damage, so upgrade boots first. Fire Blast and Death Sentry help with immunes." }),
  LV("lvl-bf-sin", "Blade Fury", "Assassin", LEVEL_MELEE, {
    caster: true, fcrTarget: 65, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare trap claw"], ["Rare trap claw", "Spirit (sword)"], ["Rare trap claw"]) },
    notes: "Blade Sentinel early, Blade Fury at 24. Throwing damage — keep a claw with +Shadow or +Traps." }),
  LV("lvl-ma-sin", "Martial Arts (Tiger / Phoenix Strike)", "Assassin", LEVEL_MELEE, {
    slots: { weapon: T(["Rare trap claw"], ["Rare trap claw", "Bartuc's Cut-Throat"], ["Bartuc's Cut-Throat", "Jade Talon"]), offhand: T(["Rare off-hand claw"], ["Rare off-hand claw"], ["Rare off-hand claw"]) },
    notes: "Tiger Strike charges plus Dragon Claw for damage; Phoenix Strike at 30 handles immunes. A stepping stone toward Mosaic." }),

  // ===== BARBARIAN =====
  LV("lvl-frenzy-barb", "Double Swing / Frenzy", "Barbarian", LEVEL_MELEE, {
    slots: { offhand: T(["Steel", "Malice"], ["Strength", "Kingslayer"], ["Kingslayer", "Crescent Moon"]) },
    notes: "Two weapons from the start: Double Swing early, Frenzy at 24 for big run speed and attack speed." }),
  LV("lvl-ww-barb", "Whirlwind", "Barbarian", LEVEL_MELEE, {
    slots: { offhand: T(["Steel", "Ancient's Pledge"], ["Strength", "Kingslayer"], ["Kingslayer", "Crescent Moon"]) },
    notes: "Bash/Double Swing to 30, then Whirlwind. Weapon damage matters more than anything else — upgrade it first." }),
  LV("lvl-berserk-barb", "Bash → Berserk", "Barbarian", LEVEL_MELEE, {
    notes: "Bash until 30, then Berserk for magic damage that ignores physical immunity. Shout and Battle Orders keep you alive." }),
  LV("lvl-leap-barb", "Leap Attack", "Barbarian", LEVEL_MELEE, {
    notes: "Bash early, Leap Attack from 18 jumps onto packs and ranged monsters. Fun and fast but needs leech — Vampire Gaze or a leech ring later." }),
  LV("lvl-throw-barb", "Double Throw", "Barbarian", LEVEL_MELEE, {
    slots: { weapon: T(["Rare/Crafted javelins"], ["Rare/Crafted javelins"], ["Rare/Crafted javelins", "Gimmershred"]), offhand: T(["Rare/Crafted javelins"], ["Rare/Crafted javelins"], ["Rare/Crafted javelins", "Gimmershred"]) },
    notes: "Throwing from range is very safe. Double Throw at 24; carry spare stacks and watch quantity." }),

  // ===== DRUID =====
  LV("lvl-fire-druid", "Firestorm → Fissure", "Druid", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    slots: { helm: T(["Biggin's Bonnet", "Rare druid pelt"], ["Rare druid pelt", "Lore"], ["Rare druid pelt"]) },
    notes: "Firestorm from 1, Fissure at 12, Volcano at 24. Summon Spirit Wolves or a Grizzly to tank. Easy and strong." }),
  LV("lvl-wind-druid", "Arctic Blast → Tornado", "Druid", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    slots: { helm: T(["Biggin's Bonnet", "Rare druid pelt"], ["Rare druid pelt", "Lore"], ["Rare druid pelt"]) },
    notes: "Arctic Blast early, Twister at 18, Tornado at 24, Hurricane at 30. Respec to endgame Wind at Nightmare." }),
  LV("lvl-summon-druid", "Summon Druid", "Druid", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    slots: { helm: T(["Biggin's Bonnet", "Rare druid pelt"], ["Rare druid pelt"], ["Rare druid pelt"]) },
    notes: "Ravens and Spirit Wolves early, Dire Wolves at 18, Grizzly at 30. Your pets do the work; Heart of the Wolverine boosts them." }),
  LV("lvl-wolf-druid", "Werewolf Fury", "Druid", LEVEL_MELEE, {
    slots: { helm: T(["Biggin's Bonnet", "Rare druid pelt"], ["Rare Shape Shifting pelt", "Rare druid pelt"], ["Rare Shape Shifting pelt"]) },
    notes: "Feral Rage early for speed and leech, Fury at 24. Weapon speed matters a lot — use a fast weapon." }),
  LV("lvl-bear-druid", "Werebear Maul / Shock Wave", "Druid", LEVEL_MELEE, {
    slots: { helm: T(["Biggin's Bonnet", "Rare druid pelt"], ["Rare Shape Shifting pelt", "Rare druid pelt"], ["Rare Shape Shifting pelt"]) },
    notes: "Very tanky: Werebear and Maul early, Shock Wave at 24 stuns packs. Oak Sage or Heart of the Wolverine for support." }),

  // ===== NECROMANCER =====
  LV("lvl-summon-necro", "Skeleton Summoner", "Necromancer", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { offhand: T(["Rare necro head"], ["Rare necro head", "Homunculus"], ["Rare necro head", "Homunculus"]), weapon: T(["Magic caster weapon"], ["White", "Magic caster weapon"], ["White", "Magic caster weapon"]) },
    notes: "The classic easiest leveler: Raise Skeleton from 1, Amplify Damage, Clay Golem, Corpse Explosion at 24. Your army tanks for you." }),
  LV("lvl-bone-necro", "Teeth → Bone Spear", "Necromancer", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { offhand: T(["Rare necro head"], ["Rare necro head", "Homunculus"], ["Rare necro head"]), weapon: T(["Magic caster weapon"], ["White"], ["White", "Magic caster weapon"]) },
    notes: "Teeth early, Bone Spear at 18; Bone Prison and Bone Wall keep monsters off you. White wand is a big damage jump." }),
  LV("lvl-poison-necro", "Poison Dagger → Poison Nova", "Necromancer", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { offhand: T(["Rare necro head"], ["Rare necro head"], ["Rare necro head"]), weapon: T(["Magic caster weapon"], ["Magic caster weapon"], ["Magic caster weapon"]) },
    notes: "Poison Dagger early, Poison Explosion then Poison Nova at 30. Lower Resist helps a lot in Nightmare/Hell." }),
  LV("lvl-ce-necro", "Amp + Corpse Explosion", "Necromancer", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { offhand: T(["Rare necro head"], ["Rare necro head"], ["Rare necro head"]), weapon: T(["Magic caster weapon"], ["White", "Magic caster weapon"], ["White"]) },
    notes: "A few skeletons or a merc make the first kill; Corpse Explosion at 24 chains through packs. Amplify Damage beats physical-resist monsters." }),
  LV("lvl-fishy-necro", "Fishymancer (Golem + Skeletons)", "Necromancer", LEVEL_MELEE, {
    caster: false, charms: LEVEL_CHARMS,
    slots: { offhand: T(["Rare necro head"], ["Rare necro head"], ["Rare necro head"]) },
    notes: "Fights in melee next to Iron/Blood Golem and skeletons, with Amplify Damage. Very safe; great for Hardcore." }),

  // ===== PALADIN =====
  LV("lvl-hammer-pal", "Hammerdin", "Paladin", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Steel", "Malice"], ["Spirit (sword)", "Malice"], ["Spirit (sword)", "Heart of the Oak"]), offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Rhyme"], ["Spirit (shield)", "Herald of Zakarum"]) },
    notes: "Zeal or Holy Bolt early, Blessed Hammer at 18, Concentration at 18. Hammers ignore immunities — a top all-round leveler." }),
  LV("lvl-zeal-pal", "Zealot", "Paladin", LEVEL_MELEE, {
    notes: "Sacrifice/Zeal with Might early, Fanaticism at 30. Needs leech or a Prayer merc; upgrade the weapon first." }),
  LV("lvl-venge-pal", "Vengeance", "Paladin", LEVEL_MELEE, {
    notes: "Vengeance at 18 adds fire, cold and lightning to each hit — handles most immunes. Run Conviction from 24." }),
  LV("lvl-holyfire-pal", "Zeal + Holy Fire", "Paladin", LEVEL_MELEE, {
    notes: "Holy Fire aura burns everything around you while you Zeal — strongest in Normal. Respec around Nightmare." }),
  LV("lvl-foh-pal", "Holy Bolt → Fist of the Heavens", "Paladin", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { offhand: T(["Ancient's Pledge"], ["Spirit (shield)", "Rhyme"], ["Spirit (shield)", "Herald of Zakarum"]) },
    notes: "Holy Bolt shreds undead early; Fist of the Heavens at 30 handles everything else. Conviction at 30." }),

  // ===== SORCERESS =====
  LV("lvl-blizz-sorc", "Frost Nova → Blizzard", "Sorceress", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    notes: "Frost Nova and Ice Blast early, Blizzard at 24. Static Field halves boss health; Teleport at 18 speeds everything up." }),
  LV("lvl-fire-sorc", "Fire Bolt → Fireball / Meteor", "Sorceress", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Magic caster weapon"], ["Leaf", "Magic caster weapon"], ["Leaf", "Spirit (sword)"]) },
    notes: "Fire Bolt early, Fireball at 12, Meteor at 24. Leaf staff (Tir Ral) gives +3 to fire skills — best cheap upgrade." }),
  LV("lvl-light-sorc", "Charged Bolt → Nova / Chain Lightning", "Sorceress", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    notes: "Charged Bolt from 1, Nova at 12, Chain Lightning at 18. Lots of mana — wear Insight on your merc." }),
  LV("lvl-orb-sorc", "Ice Blast → Frozen Orb", "Sorceress", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    notes: "Ice Bolt / Ice Blast early, Frozen Orb at 30. Glacial Spike freezes packs in between." }),
  LV("lvl-firewall-sorc", "Fire Wall / Hydra", "Sorceress", LEVEL_CASTER, {
    caster: true, fcrTarget: 63, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Magic caster weapon"], ["Leaf", "Magic caster weapon"], ["Leaf"]) },
    notes: "Fire Bolt early, Fire Wall at 18 kills bosses fast, Hydra at 30 for safe damage. Great for Hardcore." }),

  // ===== WARLOCK =====
  LV("lvl-echo-lock", "Echoing Strike", "Warlock", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare Warlock dagger"], ["Rare Warlock dagger", "Insight"], ["Insight", "Rare Warlock dagger"]) },
    notes: "Warlock is new — check a current guide. Blade skills early, Echoing Strike once unlocked; it scales with FCR, so Magefist and Spirit help most." }),
  LV("lvl-fire-lock", "Ring of Fire / Flame Wave", "Warlock", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare Warlock dagger"], ["Rare Warlock dagger", "Spirit (sword)"], ["Spirit (sword)"]) },
    notes: "Warlock is new — check a current guide. Ring of Fire early, Flame Wave for packs, Apocalypse later. Summon Tainted to tank." }),
  LV("lvl-miasma-lock", "Miasma Bolt → Miasma Chain", "Warlock", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare Warlock dagger"], ["Rare Warlock dagger", "Spirit (sword)"], ["Spirit (sword)"]) },
    notes: "Warlock is new — check a current guide. Miasma Bolt early, Miasma Chain for packs, Abyss later. A demon keeps monsters off you." }),
  LV("lvl-blades-lock", "Mirrored Blades", "Warlock", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare Warlock dagger"], ["Rare Warlock dagger", "Insight"], ["Insight"]) },
    notes: "Warlock is new — check a current guide. Mirrored Blades for single targets, Blade Warp to move around. Leads into Echoing Strike." }),
  LV("lvl-demon-lock", "Goatman Summoner", "Warlock", LEVEL_CASTER, {
    caster: true, fcrTarget: 75, charms: LEVEL_CASTER_CHARMS,
    slots: { weapon: T(["Rare Warlock dagger"], ["Rare Warlock dagger", "Spirit (sword)"], ["Spirit (sword)"]) },
    notes: "Warlock is new — check a current guide. Summon Goatman army plus Bind Demon; Death Mark and Blood Oath boost them. Safe for Hardcore." }),
];
BUILDS.push(...LEVELING_BUILDS);

// Resolve each build's slot tiers (build overrides on top of its base; null = slot unused).
for (const b of BUILDS) {
  b.tiers = Object.assign({}, b.base, b.slots);
  for (const k of Object.keys(b.tiers)) if (b.tiers[k] === null) delete b.tiers[k];
}
