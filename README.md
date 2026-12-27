# 三猫老街钓鱼物语 / Sanmao Pixel Fishing & Cats

16-bit retro pixel fishing & cat raising web game set on a Jiangnan old-street riverside stall.

- **Live Demo**: https://sanmao-fish.cloud.run

## Features

- **16-bit Pure Code Pixel Art (Zero External Images)**
  - Hand-crafted HTML5 Canvas (`imageSmoothingEnabled = false`) and CSS `image-rendering: pixelated` sprites and riverfront scene (blue-grey bricks, horse-head walls, wooden fish-cake stall, sizzling griddle, warm red lanterns, animated ripples, and fireflies).
  - Switchable time-of-day palettes: **Auto / 晨光早市 (Morning) / 晚霞黄昏 (Sunset) / 暖灯夜市 (Night)**.
- **Three Animated Pixel Cats (24×24 Multi-frame)**
  - **灰总 (Huizong)**: Tough boss & angler wearing a brown leather cowboy hat and dark grey sleeveless vest.
  - **娇娇 (Jiaojiao)**: Snow-white round-faced Persian accountant in a bright yellow banana suit with brown stem and chest tip.
  - **圆宝 (Yuanbao)**: Chubby calico foodie/taster with a white lace ruffled collar, dark green bow tie, and wooden taster plaque.
- **Fishing & Pet Care Gameplay Loop**
  - One-hand mobile / desktop `[SPACE]` Stardew-lite fishing mechanic with bobber ripples, bite alert, and reel-in bar.
  - **18 pixel fish & easter eggs** across 4 rarities (`common`, `rare`, `epic`, `legendary`), including Old Street Koi King, Midnight Lantern Fish, Old Straw Sandal, Blue Porcelain Bowl, and Golden Fish-Cake Recipe, with a full Fish Dex tracking max sizes.
  - Grill catches into golden fish cakes for coins or feed them directly to the cats. Each cat tracks hunger, mood, and bond level (`Lv.1–Lv.10`), supports petting/feeding/feather-wand teasing, and features **Jiaojiao's Offline Pixel Ledger** on return.
  - Pixel Shop with 3 fishing rods (Bamboo → Carbon Fiber → Golden Lucky Rod) and 5 live-rendered stall/pier decorations.
- **8-bit Sound, Bilingual UI & Cloud Sync**
  - Pure Web Audio API synthesized sound effects with mute toggle.
  - Instant **中文 / EN** language toggle, mobile-portrait optimized layout.
  - Guest play saved automatically in `localStorage`. Optional **Google Sign-In** syncs saves to Cloud Firestore and joins the global **Fish Dex & Richest Stall Leaderboard** (public nickname, dex count, coins, and title only—never email).

## Local Development

```bash
npm install

# Start Vite dev server
npm run dev

# Build production bundle and run Express server (http://localhost:8080)
npm run build && npm start
```

> Note: If you want local `server.js` to read from Cloud Firestore for the guest leaderboard endpoint (`/api/leaderboard`), run `gcloud auth application-default login` with the project account first.

## Deploy to Google Cloud Run & Firestore Rules

This project runs on Google Cloud project `empirical-object-5tpdm` in region `asia-southeast1` (Starter Tier):

```bash
# Build frontend assets
npm install && npm run build

# Deploy Cloud Run service (no Dockerfile needed)
CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy sanmao-pixel-fishing \
  --project="empirical-object-5tpdm" \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region=asia-southeast1 --allow-unauthenticated \
  --max=1 --no-cpu-boost \
  --labels=managed-by=antigravity --quiet

# Release Firestore security rules
gcloud alpha firebase security-rules release "cloud.firestore/sanmao-fishing-db" \
  --source=firestore.rules \
  --project="empirical-object-5tpdm" --quiet
```
