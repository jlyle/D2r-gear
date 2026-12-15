# Perfect Roll — D2R gear tracker

Track Diablo II: Resurrected characters' equipped gear, mercenary, and charm inventory, and get upgrade recommendations by build and budget (Starter / Mid / Endgame).

**Live site:** https://jlyle.github.io/D2r-gear/

![Gear tab: each slot shows the item, its typical stats and your actual rolls, with a tier badge for your build](screenshots/gear.png)

## Features
- Password-protected accounts, each with up to 24 characters in each online mode (Softcore, Hardcore, SC Ladder, HC Ladder) and 50 offline, and a separate shared stash per mode. Data is encrypted (AES-GCM, PBKDF2 key) and stored in the browser only; a forgotten password can't be recovered.
- Export an encrypted backup of a whole account (all characters, gear, stats and stash) and restore it on any device. See **Back up and restore your data** below.
- Slot-by-slot gear picker with uniques, sets, runewords and common rare/crafted types, plus item search (name, nickname or rune recipe)
- Mercenary tab: pick the merc type (Act 1 Rogue, Act 2 Desert Mercenary, Act 3 Iron Wolf, Act 5 Barbarian) and its aura, element or skills, plus its level and a name. Slots and item lists follow the type: bows for Act 1; polearms, spears and javelins for Act 2; a one-handed sword and a shield for Act 3; one sword (Bash) or two (Frenzy) for Act 5. Items it can't use are flagged, items above its level are marked, and Upgrades suggestions stay at or below its level. A merc stats card totals resists from gear, auras from gear (e.g. Insight's Meditation), life leech, crushing blow, IAS and more.
- Charm inventory with 10×4 cell usage and duplicate-unique warnings
- Separate shared stash for each Mode — Softcore, Hardcore, SC Ladder, HC Ladder, Offline SC, Offline HC — as in the game, so online non-ladder and ladder gear never mix. A character sees only its own Mode's stash, and **Move to** shifts an item into another stash. (Older saves put the existing stash in the Mode most of your characters use.)
- Shared stash contents: any item — gear, runes, gems, jewels, keys, organs, essences, tokens, or your own custom items; flags stash items that upgrade the current character, one-tap Equip that swaps the worn item back to stash
- Location box on every stash item: type where it's kept (shared stash tab, a mule's name…). Tapping the box lists your 5 most recently used locations, and typing narrows them to the 5 most recent that match ("stash" shows Shared stash 4, 3, 2, 1), Find searches them, and the Upgrades tab shows where a stash upgrade is so you know which mule to log in.
- Top 5 builds for every class, including the Warlock (Season 15 / Patch 3.3, Reign of the Warlock), with Starter/Mid/Endgame gear per slot
- 5 leveling builds for every class, with gear for Lvl 1–30, 30–60 and 60+ (picked automatically from the character's level) and a skill order to follow while leveling
- Add gear from photos: snap item tooltips, on-device OCR (Tesseract.js) matches the item, pre-picks the slot and fills in your rolls
- Photos are only used to read stats and are never stored; items show original gear-type icons tinted by rarity
- Tooltip-style item display: typical stats, a divider, then the item's actual stats; per-item Scan stats from a photo
- Stash list: newest additions first (each item shows its gear type and when it was added), or switch to By type to group by gear type; Find filters either view
- Bases in the shared stash: white and grey runeword bases get their own section. Pick any socketable base from the game data (body armor, helms, shields, weapons; normal, exceptional or elite), set its socket count and whether it's ethereal, and it lists every runeword that fits it, marked ✓ when you have the runes or −N for runes still needed; tap a runeword's name (here or on the Runewords tab) for its runes in order, bases, level, full stats and whether a base is in your stash, with a Plan it button. Bases with no sockets yet show how many they can hold. The Runewords tab shows whether a fitting base is in your stash, and where.
- Runewords tab: tap any rune (or pick one) to list every runeword that uses it, grouped Ready to make / Have the runes, need a base / Almost there / Further off. Cube a rune shows the Horadric Cube recipe for any rune (which lower runes and which gem), what you hold toward it and how many you can make now, plus a table of every rune recipe; and what you can make from the runes and socketed bases in your stash (a runeword only counts as ready when a fitting base is there too; complete rune sets with no base are listed separately), what you're one or two runes away from, a planner for any runeword with the cube steps to get there, and Traderie links for the missing ones
- Gems & Cube tab: gem inventory by grade, Horadric Cube rune and gem upgrades you can do right now, and a checker for whether you can cube up to a specific rune
- Skills tab: suggested skill point order and amounts plus stat points for all 40 builds
- Upgrades tab: stash upgrades first, then per-slot suggestions with Traderie links, FCR breakpoint check for caster builds, missing charms
- Breakpoints (Upgrades tab): FCR for caster builds, now read from your items' actual stats and charms (the manual box is only for FCR not on any item, like jewels); FHR for every class except the Warlock (not published yet), with the Druid 1-handed and Paladin spear/staff tables picked from your weapon; attack speed (IAS) for the normal attack with your weapon's real base speed, plus a skill IAS box for Fanaticism, Burst of Speed and the like. Skills with their own animation (Zeal, Fury, Whirlwind, Strafe, Jab, martial arts, wereforms) and dual wielding aren't modeled. The Mercenary tab shows FHR breakpoints for the merc's act.
- What's new screen after each update (⋯ menu → What's new) and Send feedback, which opens a pre-filled GitHub issue with the app version and device
- Backup reminder: a banner asks you to export a backup 7 days after the last one or after 50 new runs (Later snoozes it 3 days); in the Android app a due backup saves itself to Downloads after unlocking
- Ladder season ended… (⋯ menu): moves ladder characters to non-ladder and adds the ladder stashes to the non-ladder ones, as the game does, with Undo
- Weapon swap and Off-hand swap slots (e.g. Call to Arms + Spirit shield), with recommendations; swap gear isn't counted in stats and resists
- Gems & Cube tab: Crafting recipes for Blood, Caster, Hit Power and Safety items (every slot: magic base, rune, perfect gem, jewel and the fixed mods), marking what your stash already has
- Stats & resists summary (Upgrades tab): fire, cold, lightning and poison resists after the Normal/Nightmare/Hell penalty and Anya scrolls, against your max (75 plus any +max res), plus totals for all skills, life, mana, FHR, FRW, IAS, MF, damage reduced and attributes from worn gear and charms. Uses each item's actual stats when you've entered them, otherwise its lowest typical roll, and shows where each number comes from.
- Runs tab: time your farming runs (Mephisto, Pindleskin, Countess, Baal, Cows and more). Each run gets a number per run type and character, a start and end time, and your Magic Find %. Log drops from a name drop-down of every unique and set item, plus the four essences, the three Uber keys and the five Colossal Ancients statues: tap it for the full A–Z list or type to narrow it (nicknames like Shako work). Runs are grouped into play sessions, with runs, average, fastest and slowest time, total time, drops and average MF per run type. A Pause button stops the clock for town trips and breaks. Tag runs (Died, Chickened, Bad game, Lag, Interrupted) or add a short note; history search finds notes too. Each drop links to its Traderie price for the run's mode (ladder or non-ladder, softcore or hardcore, PC); Traderie links elsewhere in the app follow the current character's mode. Magic Find fills in from your worn gear and charms (or type your own). Stats also show runs per drop, runs since your last drop, drops per hour, your best run types for drops and every item found with the run it first dropped in. If a run is left going far longer than usual, the app asks whether you forgot to end it and can end it at your last drop or your average time. Discarding a run or a drop shows Undo for a few seconds. Share a session's summary to Discord or Reddit, or export every run to a CSV spreadsheet (each drop listed with its run #), or one row per drop with the run type and run # it dropped on. Or tap 📷 next to the drop box and photograph the item's tooltip: the name is read on your phone (the photo isn't kept), you confirm the match, and it can go straight into the stash with the stats read from the photo. Send a drop to the shared stash with one tap (or all of a run's drops at once). End and Next run sit in a bar at the bottom of the screen for one-thumb use, the screen stays on while a run is going (can be turned off), and the app opens straight to Runs when a run is in progress. Search your history by drop or run type and fix a run's type, number, MF or times afterwards.

## Recording your item's actual stats
Every item you own — worn, on the merc, in the charm inventory or in the shared stash — shows two blocks: **Typical stats** (what the item can roll, from the game data) and **Actual stats** (the rolls on *your* copy). Actual stats are optional, but they're what tells a 15% Enigma from a perfect one when you're comparing or trading.

There are three ways to fill them in, all under the item's tooltip:
- **📷 Scan stats** — take a photo of the in-game tooltip. The text is read on your device and the photo is thrown away. For known uniques, sets and runewords the reader matches against that item's own stat lines, so OCR slips get corrected; for magic charms and jewels it uses the affix name (e.g. "Cobalt Small Charm of Vita") to know which stats to look for.
- **🖼 From gallery** — same thing from a screenshot you already have.
- **✎ Type stats / Edit stats** — one stat per line, e.g. `+35% Faster Cast Rate`. Use this to fix anything the scan got wrong.

Good to know:
- A line marked **check** is one the scan couldn't read. Tap Edit stats and enter your roll.
- Scanning again asks before replacing stats you already have.
- Stats stay with the item: **Equip** from the stash carries them onto the character, and the item it replaces goes back to the stash with its own stats intact.
- Picking a *different* item in a slot clears that slot's stats, since the old rolls no longer apply.
- Custom items added on the Stash tab take an optional stats box when you create them.
- **Find in your stash** searches actual stats too, so you can look up "faster cast" or "all resist" across everything you own.
- Upgrade suggestions are ranked by item and build tier, not by your exact rolls — actual stats are for your own comparison.

## Socket fillers
Helms, body armor, shields and weapons you're wearing (and the merc's) have a **Sockets** section under the item. Set how many sockets it has, then pick what's in each one: any rune, any gem (Chipped to Perfect), or a jewel with its stats typed in (e.g. `15% IAS, 30 all res`). It shows what they add, using the right bonus for the item: a Ruby adds life in a helm or armor but fire resist in a shield, and an Um is +15 all res in armor but +22 in a shield.

What's in the sockets counts toward Stats & resists, FCR, FHR and IAS. If the item has **actual stats** read from its in-game tooltip, those already include the sockets, so they aren't added twice; tick **Count these on top of the actual stats** if you typed the item's own rolls only. Runewords have no Sockets section, since their sockets hold the runes. Equipping from the stash and swapping back keep an item's sockets.

## Runes
Runes live in the shared stash like any other item, so every character on the account sees the same pile.

**Adding runes:** on the Stash tab, choose Gear type **Rune** and pick from El through Zod. Runes stack: adding one you already have bumps its count instead of making a new row (new ones join the stack with no location set; give a stack on a mule its own Location and it stays a separate row), and the − / + buttons on the row change the count directly.

**Runewords tab** — built from the runes in your stash:
- **Runes in your stash** — every rune you hold, in game order, with counts.
- **Ready to make** — runewords you have every rune for, with how many you can make. Ones used by your current build are starred and listed first.
- **Almost there** — runewords missing one or two runes where you already own at least half the recipe. Each missing rune links to a Traderie search.
- Each card shows the rune order, allowed bases, required level, and the runeword's stats.
- Filter to **All runewords** or **Only** your current build's.
- **Plan a runeword** — type any runeword (nicknames like HotO or CtA work) or tap **Plan** on a card. It shows which runes you hold, the Horadric Cube steps to make missing runes from lower ones in your stash (lowest first, with the gems each step needs and how many you have), and anything still to find, with Traderie links. Runes the recipe itself uses are never cubed away. The plan is saved per character.

**Gems & Cube tab** — Horadric Cube upgrades from your stash:
- **Rune upgrade checker** — pick the rune you want (El through Zod) and how many (1–5). It shows how many you already hold, the cube steps to make the rest from lower runes in your stash (lowest first, with each step's gem and how many of that gem you have), the most of that rune you could end up with by cubing everything below it, and, if you're short, what each one takes plus Traderie links for the rune and the one below it. Your pick is saved per character.
- **Rune upgrades you can cube now** — El through Ort take 3 runes; Thul through Lem take 3 runes plus a gem; Pul and up take 2 runes plus a gem. The required gem follows the game's recipe table (Topaz, Amethyst, Sapphire, Ruby, Emerald, Diamond, stepping up a grade every six runes).
- **Missing only the gem** — recipes where you have the runes but not the gem, with a note when you could cube that gem from three of the grade below.
- **Gem upgrades** — any three gems of the same type and grade that make one of the next grade.
- **All rune recipes** — a collapsible reference of the full El → Zod chain.

Each recipe is counted on its own, so two recipes that need the same gem can both show as available — cube one and the other updates.

## Back up and restore your data
**⚠️ Your characters exist only in this browser on this device.** Nothing is sent to a server, so there's no cloud copy and no account recovery. If you clear your browser data, uninstall the browser, use a private window, switch phones, or forget your password, the data is gone unless you have a backup. **Export a backup regularly**, and always before you clear site data or change devices.

### What a backup contains
- One file covers **one whole account**: all its characters, each character's gear, mercenary, charms, build and actual stats, plus the account's shared stash and custom items.
- It does **not** contain any photos, because photos are never kept.
- The file stays **encrypted** with the account's password (AES-GCM, PBKDF2-SHA-256 key). It's safe to keep in cloud storage or email to yourself, but without the password nobody can open it, including you.
- If you have several accounts (e.g. Ladder and Hardcore), export each one separately.

### Exporting
- **Step 1:** Unlock the account.
- **Step 2:** Open the **⋯** menu and tap **Export account backup**.
- **Step 3:** A **Save** window opens so you can pick the folder and file name (Downloads, Google Drive, an SD card…). The suggested name looks like `perfect-roll-Ladder-2026-11-03-v1.5.0.json`: account, date, then the app version that made it. In the **Android app** this is Android's own files window. In a browser on a computer, Chrome and Edge show a Save-as window; other browsers save straight to Downloads (or ask where, if you've set the browser to).
- **Step 4:** Keep it somewhere off the device: Google Drive, OneDrive, email, a USB stick. Its name includes the date and app version, so you can keep several and know which is newest.

### Restoring
- **On a new device or after clearing data:** open the site. On the sign-in screen, use **Restore → Import account backup**, pick the `.json` file, then unlock it with its password.
- **While you're signed in:** open **⋯ → Import backup**. The current account locks, and the restored one appears in the account list.
- A restore **adds a new account**. It never overwrites an existing one. If the name is already taken, the restored copy is named, for example, `Ladder (2)`. You can check it, then delete whichever copy you don't need.
- Older single-list backups from before accounts existed are **merged** into the account you have unlocked. Characters and stash items already there are skipped, and only as many characters as fit under the 10-character limit are added.

### Things that catch people out
- **Passwords are tied to the backup.** A backup opens with the password the account had *when you exported it*. If you use **Change password**, older backups still need the old password, so export a fresh backup right after changing it.
- **Deleting is permanent.** **Delete account** and **Delete character** can't be undone. Export first if there's any doubt.
- **Each browser keeps its own data.** Chrome and Firefox on the same computer, or the website and an installed app, don't share data. Use export and restore to move between them.
- **Storage full or blocked.** If the site says it couldn't save, export immediately so you don't lose what's on screen.

## Screenshots
**Upgrades:** stash items that beat what you're wearing come first, then the FCR breakpoint check and charms still to get.

![Upgrades tab](screenshots/upgrades.png)

**Stash:** items shared by all your characters, with upgrades for the current one flagged and one-tap Equip.

![Shared stash with an upgrade flagged](screenshots/stash.png)

**Skills:** skill point order and amounts for the selected build.

![Skills tab](screenshots/skills.png)

**On a phone:** the whole app works at phone width, including photo import.

![Gear tab on a phone](screenshots/mobile-gear.png)

## Editing data
Curated items and build guides live in `data.js`. `catalog.js` adds every other D2R unique, set item and runeword; it's generated by `tools/gen_catalog.js` from [blizzhackers/d2data](https://github.com/blizzhackers/d2data) (MIT): `node tools/gen_catalog.js <path-to-d2data> catalog.js`. `bases.js` (every base item's sockets and requirements, weapon speeds for the IAS check, the item-type tree and which types each runeword fits) comes from the same data: `node tools/gen_bases.js <path-to-d2data> bases.js`.

In `data.js`: Add an item to `ITEMS`, then reference its exact name in a build's tier lists (`[starter, mid, endgame]`).

Fan-made; not affiliated with Blizzard Entertainment.

## Android release

`tools/build-perfect-roll.sh [version]` builds an Android release from any Fedora or Ubuntu machine, even a new one without git. It installs git and the GitHub CLI if needed, signs in to GitHub, clones this repo and `gear-ledger-android` into `~/git`, sets the app version, runs the **Sync from website** build on GitHub Actions and downloads the `.aab` into `~/Downloads/pr-<version>`. Run it after `APP_VERSION` in `data.js` is set to the new version. On a new machine:

```bash
curl -fsSL https://raw.githubusercontent.com/jlyle/D2r-gear/main/tools/build-perfect-roll.sh -o /tmp/b.sh && bash /tmp/b.sh 1.7.7
```

Then upload the `.aab` in Play Console (Closed testing → Alpha).
