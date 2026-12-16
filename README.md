# Fit or Feast

A free, static browser visual-novel gacha game. Pull loot, go to work for coins, and steer **Mira Solenne** toward a muscle path or a weight-gain path. No build step, no paid services, and no server — just open the files.

## Play

- **Local:** open `index.html` in a browser (double-click it, or drag it into a tab). It works from `file://`.
- **GitHub Pages:** upload this folder (or push the repo) and set Pages to deploy from the root of the branch. The site is ready as-is; all asset paths are relative.

Progress is saved in `localStorage` under the key `fitOrFeast.save.v1` (save format version 2; older version-1 saves are migrated automatically on load, nothing is lost). Use the **?** button in the header if you want to reset.

## Character

The roster has eight original adult characters. Each has eight stages and a `bodyType` tag so future sets can be grouped.

| Id | Name | Job | Rarity | bodyType | Art | Base weight |
| --- | --- | --- | --- | --- | --- | --- |
| mira | Mira Solenne | Gym receptionist | SSR | overall | Pixel-art VN card | 60 kg |
| june | June Hale | Bartender | SSR | overall | Clean anime | 62 kg |
| sable | Sable Reed | Librarian | SR | overall | Clean anime | 58 kg |
| noor | Noor El-Amin | Clinic nurse | SR | overall | Clean anime | 61 kg |
| tess | Tess Okada | Office analyst | SSR | overall | Clean anime | 59 kg |
| rika | Rika Vale | Café barista | SR | top-heavy | Clean anime | 56 kg |
| dahlia | Dahlia Cruz | Yoga instructor | SSR | top-heavy | Clean anime | 60 kg |
| ingrid | Ingrid Solberg | Beach lifeguard | SR | top-heavy | Clean anime | 64 kg |

You start with **Mira** already on your roster, **1000 coins**, a garden salad, a slice of chocolate cake, and one workout day pass. The other seven are unlocked by pulling (the 4% character drop picks uniformly from the roster; duplicates pay coins).

The original five are tagged `overall`: their fat stages spread added weight evenly over the whole figure (face, arms, chest, belly, hips, and thighs together) rather than favoring one area. Clothes stay fully on and closed.

### Top-heavy characters (Rika, Dahlia, Ingrid)

The three `top-heavy` characters gain chest-first. Early fat stages put almost all new weight in the chest while the waist, arms, and legs stay slim; from **Plump (Fat 3)** on, the belly, hips, thighs, and arms soften and fill out too, but the chest stays the dominant area. Outfits show more skin (cropped blouse, sports crop top, bikini top) so the soft belly, arms, and thighs are visible; everything stays fully clothed and non-explicit.

Their gain curve was matched to a reference contact sheet: the reference's largest panel sits between **Chubby (Fat 2)** and **Plump (Fat 3)**, so **Heavy (Fat 4)** and **Very Heavy (Fat 5)** go well beyond it.

Because the visible change gets bigger at each step, these three use hand-tuned weights (`fatThresholds` in `data/characters.js`) instead of the flat +15% curve. Each number is the weight where that stage starts:

| Character | Base | Soft (Fat 1) | Chubby (Fat 2) | Plump (Fat 3) | Heavy (Fat 4) | Very Heavy (Fat 5) |
| --- | --- | --- | --- | --- | --- | --- |
| Rika | 56 kg | 63 kg (+7) | 72 kg (+9) | 84 kg (+12) | 102 kg (+18) | 125 kg (+23) |
| Dahlia | 60 kg | 67.5 kg (+7.5) | 77 kg (+9.5) | 90 kg (+13) | 109 kg (+19) | 133 kg (+24) |
| Ingrid | 64 kg | 71.5 kg (+7.5) | 81.5 kg (+10) | 95 kg (+13.5) | 115 kg (+20) | 140 kg (+25) |

Fat 1–2 are smaller jumps (the growth is mostly in one area), Fat 3 adds the soft belly, and Fat 4–5 are the big whole-body jumps. The test suite checks that every jump is at least as large as the one before it.

Contact sheets: `preview-stages.jpg` (Mira), `preview-june.jpg`, `preview-sable.jpg`, `preview-noor.jpg`, `preview-tess.jpg`, `preview-rika.jpg`, `preview-dahlia.jpg`, `preview-ingrid.jpg`.


## Mechanics

### Economy

| Action | Effect |
| --- | --- |
| **Pull** | Costs **100 coins**. Rolls the loot table below. |
| **10× Pull** | Costs **900 coins** (10 pulls at **10% off**). Results appear in a 10-card grid with a staggered reveal. You can reroll any individual result if you have a token. |
| **Go to Work** | Grants **100 coins**. **2.0s** cooldown with a progress bar so it feels like a shift. One shift pays for one single pull; nine shifts pay for a 10× pull. |
| Duplicate character | If you pull a character you already own, you receive **200 coins** instead (two shifts). |
| **Reroll token** | After a pull (or on any card in a 10× pull), spend a token to roll that result again without paying more coins. Keep / Keep all commits the results. You may spend a token you just pulled. |

### Loot odds

| Result | Chance |
| --- | --- |
| Character | **4%** |
| Consumable food (healthy or junk, uniform among all foods) | **72%** |
| Workout day pass | **20%** |
| Reroll token | **4%** |

### Foods and workouts

Healthy foods lower weight slightly and raise **fitness**. Junk foods raise **weight** (and may dip fitness). Workout day passes cut weight and raise fitness more.

| Item | Type | Weight | Fitness |
| --- | --- | --- | --- |
| Garden Salad | Healthy | −0.8 kg | +2 |
| Grilled Chicken | Healthy | −1.0 kg | +3 |
| Protein Smoothie | Healthy | −0.5 kg | +2 |
| Fruit Bowl | Healthy | −0.6 kg | +1 |
| Veggie Wrap | Healthy | −0.7 kg | +2 |
| Double Burger | Junk | +3.5 kg | −1 |
| Chocolate Cake | Junk | +3.0 kg | −0.5 |
| Loaded Fries | Junk | +2.5 kg | −0.5 |
| Sugar Boba | Junk | +2.0 kg | — |
| Pizza Slice | Junk | +3.2 kg | −0.5 |
| Ice Cream Sundae | Junk | +2.8 kg | — |
| Donut Box | Junk | +4.0 kg | −1 |
| Workout Day Pass | Workout | −2.5 kg | +4 |

Weight cannot fall below **85%** of a character's base weight (51.0 kg for Mira).

### Growth stages (8 images)

Each character has **1 base**, **2 muscle/fit** stages, and **5 fat** stages.

**Muscle path** — accumulated fitness from healthy food and workouts:

- **Toned (Fit 1)** at **10** fitness
- **Athletic (Fit 2)** at **24** fitness

**Fat path** — for the `overall` characters, body weight must rise about **15%** over the previous stage threshold (compounding, within the requested 10–25% band). Mira's base weight is **60.0 kg**:

- **Soft (Fat 1)** at **69.00 kg**
- **Chubby (Fat 2)** at **79.35 kg**
- **Plump (Fat 3)** at **91.2525 kg**
- **Heavy (Fat 4)** at **104.9404 kg**
- **Very Heavy (Fat 5)** at **120.6815 kg**

If weight is high enough for a fat stage, that sprite is shown even if fitness is also high. Workouts and healthy food can bring weight back under the threshold and return her to a fit or base sprite.

The character screen shows current weight, a stage badge, two progress bars (weight toward the next fat threshold, fitness toward the next muscle stage), and visual-novel dialogue that changes with the stage. Tap the dialogue box for another line.

Mira's sprites are pixel art and are scaled with `image-rendering: pixelated`; the other seven use clean anime art with smooth scaling.

A character can override the 15% curve with `fatThresholds: [fat1, fat2, fat3, fat4, fat5]` (kg, strictly increasing, all above `baseWeight`). Invalid lists are ignored and the default curve is used.

## City map

Tap **City** in the bottom bar. Pick who you're **Taking** (anyone on your roster) and, optionally, a **Companion**. Tap a pin to open a location and choose an activity. Activities use the same weight, fitness, coins, and items as the rest of the game, and every activity has dialogue that changes with the character's current stage (base, fit, soft = Fat 1–2, heavy = Fat 3–5). Top-heavy characters get their own lines in places like the clothing store and the beach.

| Location | Activities (coins · effect) |
| --- | --- |
| 🏠 Home | Cook a healthy dinner (40 · −0.6 kg, +2 fit) · Movie night & snacks (60 · +2.4 kg) · Breakfast in bed (70 · +3 kg) · Chat on the couch (free) |
| 🛍️ Starlight Mall | Food court platter (80 · +3.5 kg) · Clothing store: try on outfits (free; clothes fit or get tight depending on stage) · Clothing store: buy a new outfit (150 · saved to the character's wardrobe) · Boba & candy shop (50 · +2 kg, plus a Sugar Boba to go) · Arcade dance machine (40 · −1 kg, +2 fit) |
| 🏖️ Sunset Beach | Swim laps (50 · −1.5 kg, +3 fit) · Snack shack ice cream (40 · +2.8 kg) · Fish taco basket (60 · +3.2 kg) · Pickup volleyball (40 · −1.2 kg, +3 fit) · Sunbathe (free) |
| 🏋️ Iron Peak Gym | Spin class (60 · −2 kg, +4 fit) · Weights session (70 · −1.5 kg, +5 fit) · Yoga class (40 · −0.8 kg, +3 fit) · Smoothie bar "protein" shake (35 · +1.5 kg) |
| 🌳 Greenway Park | Jog the loop (20 · −1 kg, +2 fit) · Picnic basket (70 · +3 kg) · Churro cart (40 · +2.5 kg) · Paddle boats (40 · −0.8 kg, +2 fit) · Feed the ducks (free) |
| ☕ Café & Bakery Row | Latte & pastry (45 · +2 kg) · Bakery haul to go (90 · Donut Box + Chocolate Cake to your bag) · Dinner at Bellamy's (180 · +5 kg) · Salad bar (40 · −0.8 kg, +2 fit) |
| 🏮 Lantern Night Market | Street food crawl (100 · +4.5 kg) · Dumpling-eating contest (120 · +6 kg, wins 150 coins) · Lantern walk (free) |
| ♨️ Hot Springs Spa | Sauna & cold plunge (60 · −1 kg, +2 fit) · Massage (90 · +1 fit) · Tea & mochi lounge (50 · +2 kg) |

Anything that changes weight or fitness costs coins, so the map can't be used for free stat farming. The map is inline SVG with emoji pins, so it is fast, works offline and from `file://`, and fits phone screens and desktop.

### Duo scenes

Bring a companion and each location lists **duo scenes** for the pair. There are **42** scenes (4–6 per location): **★ special-pair** scenes written for specific duos (for example June and Rika's food-court *Platter Summit*, Ingrid and Dahlia's *Sunset Volleyball*, Mira and Dahlia's gym rivalry, Rika and Dahlia's *Fitting Room Physics*), plus scenes any pair can do. Some only unlock under conditions, such as one character being soft (`anyFat`), a fit character against a soft one (`aFitBFat`), or a top-heavy character past Fat 1 (`topHeavyFat`). Many add extra lines that react to stages and body types. Scenes play as tap-through visual-novel dialogue with both portraits, then apply their weight, fitness, and coin effects to both characters.

Scenes live in `data/interactions.js`, and locations and activities in `data/locations.js`. Adding one is a data-only change.

### Save data

The save gains a `city` block (selected character and companion, visit, activity, and scene counters, and wardrobe). `Save.migrate` upgrades version-1 saves in place and cleans up malformed or stale fields (for example a companion you no longer own). The storage key is unchanged, so existing progress carries over.

## How to add a new character

Adding someone new should only take images plus one data entry. No engine changes.

1. Create a folder `assets/characters/<id>/` where `<id>` is a short lowercase slug, for example `assets/characters/reno/`.
2. Add **exactly these eight filenames** (WebP or JPG is fine; keep each file under ~400 KB):

   - `base.webp` — starting figure
   - `fit1.webp` — toned
   - `fit2.webp` — clearly muscular
   - `fat1.webp` … `fat5.webp` — each step visibly heavier

   Use the same face, hair, outfit, colors, pose, and framing on every stage so swaps look clean. Prefer a tall 9:16 full-body or ¾ standing sprite and a simple two-tone background.

3. Append one object to the array in `data/characters.js`. Example:

```javascript
{
  id: "reno",
  name: "Reno Hale",
  shortName: "Reno",
  rarity: "SR",
  baseWeight: 72,
  bio: "A short bio shown on their roster page.",
  images: {
    base: "assets/characters/reno/base.webp",
    fit1: "assets/characters/reno/fit1.webp",
    fit2: "assets/characters/reno/fit2.webp",
    fat1: "assets/characters/reno/fat1.webp",
    fat2: "assets/characters/reno/fat2.webp",
    fat3: "assets/characters/reno/fat3.webp",
    fat4: "assets/characters/reno/fat4.webp",
    fat5: "assets/characters/reno/fat5.webp"
  },
  dialogue: {
    base: ["A line for the starting stage."],
    fit1: ["Toned."],
    fit2: ["Athletic."],
    fat1: ["Soft."],
    fat2: ["Chubby."],
    fat3: ["Plump."],
    fat4: ["Heavy."],
    fat5: ["Very heavy."]
  }
}
```

4. Reload `index.html`. The new character appears as a locked silhouette on the Roster until you pull them (the 4% character drop picks uniformly from everyone in `GAME_CHARACTERS`).

Optional fields: `bodyType` (for grouping future sets, e.g. `"overall"` or `"top-heavy"`), `artStyle` (`"pixel"` uses crisp nearest-neighbor scaling; `"anime"` uses smooth scaling), and `job` (shown on the character page).

`data/characters.js` is a regular script that sets `window.GAME_CHARACTERS`, so it loads from `file://` with no server and no `fetch`. The same pattern is used for `data/items.js` and `data/config.js` if you want to add foods or tweak costs and odds.

## Project layout

```
index.html                 # game shell
css/style.css
data/config.js             # costs, odds, stage thresholds
data/items.js              # foods, workout passes, reroll tokens
data/characters.js         # roster (add characters here)
data/locations.js          # city map locations + activities
data/interactions.js       # duo scenes by location
js/engine.js               # drops + growth math (browser + Node)
js/city.js                 # city activities + duo scene logic (browser + Node)
js/save.js                 # localStorage + save migration
js/game.js                 # UI
assets/characters/<id>/    # 8 stage images per character
preview-stages.jpg         # contact sheet of Mira's 8 stages
tests/simulate-pulls.js    # 10,000-pull odds check
tests/city-and-roster.js   # roster, weights, art, map, scenes, save migration
tests/headless-check.js    # loads index.html in headless Chrome, drives the City map
```

## Tests

From this folder, with Node.js:

```bash
node --check data/*.js js/*.js tests/*.js
node tests/simulate-pulls.js
node tests/city-and-roster.js
node tests/headless-check.js   # optional; needs Chrome/Chromium, skips if missing
```

The simulation prints observed vs expected category rates (tolerance: 1 percentage point) and a quick growth-path sanity check. `city-and-roster.js` runs about 970 data and logic checks. `headless-check.js` seeds an old version-1 save, opens the game at phone size, runs an activity and a duo scene, and fails on any console error or broken image.

## Credits

Original character and writing for this project. Pixel-art style inspired by visual-novel character cards; Mira is not based on any existing commercial character.
