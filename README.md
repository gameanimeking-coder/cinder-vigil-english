# Cinder Vigil English

A fan-made English translation mod for [Cinder Vigil](https://store.steampowered.com/app/5659500/) (灰烬远征) on Steam. It rewrites the official English to read more naturally and fixes how English text is drawn.

**[Download the latest version](https://github.com/gameanimeking-coder/cinder-vigil-english/releases/latest/download/Cinder-Vigil-English.zip)**

## What it does

- About 14,450 lines of English, checked against the original Chinese.
- Fixes the pixel letters m, w, M, W and N, which showed up as solid blocks.
- Fixes speech bubbles and labels that were too narrow for English.
- Keeps text inside its button, tag or slot and off the decorated frame, such as the "Equipped" tag, prices and tight buttons.
- Lines up window titles with the rest of their row, and shows full item names in the trader's Hidden Stock.
- Brings back the pictures in story scenes after bosses and quests, which show only text on a black screen without the mod.
- Shows "Upgrade", "Downgrade" or "Sidegrade" at the top of item cards, and wraps your materials at the trader into rows.
- Removes the "Two-Handed" label that covered the off-hand slots. The item card still says it.
- Keeps working after most game updates. New lines show in the official English until they are translated.

## The crafting quests

The game never explains its crafting, so the mod adds three quests that teach it. They use the game's own quest log.

| Quest | Given by | Appears when you have | You make and keep |
|---|---|---|---|
| From White to Gold | Brei | 1 Enchanting Ash and 1 Exalting Ash | Yellow boots |
| Three Into One | Isam | Any 3 gems | Armor with a merged gem |
| Two Runes, One Word | Isam | 2 different runes, level 7 | A runeword hood |

When you have the materials, a **!** appears over the quest giver in the chapter 1 camp. They give you the item and the materials you need. Isam's quests start after you have rescued him.

A picture guide then shows each step, and the next thing to click glows. Its "What can I make?" page lists the runewords you have runes for. Press **F7** to open or close it.

The quests work with offline characters only. They add their items and progress to your character. To remove them, delete `crafting-guide.js` from the mod folder. You keep what you made.

## Install

1. Download the zip and unzip the whole folder anywhere you like. Keep it there, because the game starts through it.
2. Double-click `CinderVigilEnglish.exe` and click **Install**. Steam closes and reopens once.
3. Set the game's language to English and start it from Steam as usual.

Windows may show "Windows protected your PC" because the program isn't signed. The full source code is in this repository, and `source\build.cmd` builds it with the compiler that comes with Windows.

**Moved the folder?** Open the program again and click **Install**.
**Removing it?** Open the program and click **Remove** before you delete the folder.

## The light on the main menu

| Light | Meaning |
|---|---|
| 🟢 Green | Everything works. |
| 🟡 Yellow | Partly working, with a list of what isn't. |
| 🔴 Red | Not working, with the reason. The game is in its official English. |

## How it works

When you press Play, the launcher adds the translation to the game's files and updates the stored file hash to match. When you close the game, it puts the original files back, so Steam always updates untouched files. If anything looks unfamiliar after an update, it changes nothing and the game starts in its official English.

## To the developer of Cinder Vigil

You are free to use this translation and these fixes in the game, at no cost and without asking.

- **Translation:** `overrides.json` pairs each original Chinese line with the new English.
- **Speech bubbles and labels:** English is drawn with 1px letter spacing but measured without it, so the boxes come out too narrow.
- **Black story scenes:** `showIllustration` stores the picture as `url("./cg/...")` in `--cs-picture`. The browser resolves it from the style file in `assets/`, where the picture isn't. A full address fixes it.
- **Blobbed letters and button text:** `layout-fix.js` shows the cause and a fix for each.

## Problems

Open an [issue](https://github.com/gameanimeking-coder/cinder-vigil-english/issues) with a screenshot and your `log.txt`.

Needs Windows 10 or 11 and the Steam version of the game.

This is an unofficial fan project and isn't connected to the game's developer. Cinder Vigil and its original text belong to their owners.
