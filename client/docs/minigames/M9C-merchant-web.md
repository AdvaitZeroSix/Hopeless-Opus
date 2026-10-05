# M9C — The Merchant's Web

> **Author**: Codex
> **Date modified**: 2026-10-04
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A constrained trading puzzle. The player begins with two coins,
> uses purchase, barter, and sale actions across nine merchant bargains, and must
> end the tenth exchange with exactly seven coins.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9C.jsx`](../../src/minigames/M9C.jsx)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js)
>
> **Change log:**
> - 2026-10-04 Codex — initial implementation.

---

## 1. Overview

The Merchant's Web has nine item rows: Bowl, Thread, Rice, Wood, Mirror, Spoon,
Salt, Mug, and Basket. Each item can be obtained either by paying its listed
coin cost or surrendering its listed exchange item. A held item can be sold for
its listed coin value.

## 2. Controls

- Press **Buy** when the purse holds enough coins.
- Press **Give _item_** when that required item is in the inventory.
- Press **Sell** for any held item.
- **Start over** restores the initial two coins and clears the ledger.

## 3. Working principle

`coins` starts at `2`; `history` is the authoritative exchange counter and is
limited to `10`. `inventory` stores item IDs and rejects a second copy of a held
item. An item's obtain bargain is added to `usedBargains` after either buying or
bartering for it, so it cannot be claimed again even after a sale.

Every valid buy, barter, or sale calls `completeExchange`, which updates the
purse, inventory, and ledger together. On the tenth ledger entry, the game wins
only if the purse is exactly `7`; any other total is a loss. Correct completion
reports success through `useMinigameOutcome`; no score is calculated client-side.
