# PokerLedger 🃏

A dark, high-stakes poker tracking app for university clubs. Tracks buy-ins, cash-outs, auto-calculates who owes whom, and keeps a full season leaderboard.

---

## Running the app locally

```bash
npm install      # first time only
npm run dev      # opens at http://localhost:5173
```

Your data saves automatically to your browser's localStorage — closing the tab and reopening it brings everything back.

---

## How to record a game (step by step)

1. Tap **New Game** in the bottom nav
2. **Select players** who are in this session → tap **Deal Cards →**
3. **Enter each player's Buy-In and Cash-Out** amounts
   - The footer shows running totals and the difference in real time
   - The difference must be **$0.00** before you can proceed (buy-ins must equal cash-outs)
4. Tap **Review & Save →** (bottom right of the screen)
5. A settlement screen appears showing exactly **who pays whom and how much**
6. Tap **Lock It In** — the session is saved and stats update instantly

> If the "Review & Save →" button is greyed out or not visible, scroll down — the footer floats just above the nav bar.

---

## Editing or deleting a past game

1. Go to the **History** tab
2. Hover over any session card — Edit ✏️ and Delete 🗑️ buttons appear top right
3. Editing takes you back to the stack input screen pre-filled with the original numbers
4. After editing, tap **Review & Save →** → **Update** to confirm

---

## Managing players

- Go to the **Players** tab to add club members (name + photo)
- Deleting a player removes them from future game selection but **keeps their history intact**
- Player stats (total winnings, games played, avg per game) update automatically after every session

---

## Data & persistence

| Situation | What happens |
|-----------|-------------|
| Close tab / reopen | ✅ Data still there (localStorage) |
| Same device, same browser | ✅ Always live |
| Different browser (Chrome vs Safari) | ❌ Separate localStorage — no shared data |
| Different device | ❌ No data — needs a sync |
| Clear browser cache | ❌ Data wiped |

---

## Syncing data to Vercel (so others see it)

Since the app uses localStorage (not a server), you need to manually push data to Vercel when you want other devices to see it:

```
Play game → Export JSON → Replace public/poker-data.json → git push → Vercel deploys (~30s)
```

**Step by step:**

1. Record your session in the app
2. Tap **⚙️ (top right) → Export JSON** — saves a file like `poker-club-data-2026-03-15.json`
3. Rename it to `poker-data.json`
4. Drop it into `poker_night_tracker/public/`, replacing the old file
5. Commit and push:

```bash
git add public/poker-data.json
git commit -m "update game data after session"
git push
```

6. Vercel auto-deploys in ~30 seconds — anyone opening the Vercel URL on a fresh device will automatically load the latest data

---

## Tech stack

- React 19 + TypeScript
- Vite
- Tailwind CSS
- localStorage (no backend)
