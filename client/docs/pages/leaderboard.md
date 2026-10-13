# Leaderboard — Team Rankings

> **Author**: white-shn
> **Date modified**: 2026-10-12
> **Status**: Implemented (frontend prototype)
> **Classification**: page reference
> **Summary**: A responsive leaderboard page displaying player statistics, the top three teams, and a scrollable ranking of teams with their scores.

> **References — files this doc documents or depends on:**
>
> * Page: `client/src/pages/Leaderboard.jsx`
> * Rendered through the application's page/router configuration.

> **Change log:**
> - 2026-10-12 sashamakam — share public/admin ranking and deterministic tie-breaks.
>
> * 2026-09-13 white-shn — initial leaderboard implementation.

---

## 1. Overview

`Leaderboard.jsx` is a standalone React page for displaying the game's leaderboard.

The page currently contains:

* A statistics section showing total players, active players, and rank.
* A top-three section with gold, silver, and bronze medallions.
* A scrollable leaderboard containing the remaining teams and their scores.
* Responsive layouts for smaller and larger screens.
* A parchment/fantasy visual style consistent with the game's UI.

---

## 2. Current implementation

### 2.1 Leaderboard data

The leaderboard currently uses **mock frontend data**.

The page displays 50 teams in total. The first three teams have manually defined names and scores, while the remaining teams are generated locally.

The leaderboard expects teams to already be provided in ranking order.

### 2.2 Top three

The top three teams are displayed separately from the main ranking list.

They are arranged visually as:

**2nd — 1st — 3rd**

with the first-place team displayed in the larger center medallion.

The medallions currently support an optional avatar, although the mock teams do not have avatars.

### 2.3 Statistics

The current statistics are static:

* **Total Players:** 1,248
* **Active Players:** 317
* **Rank:** `—`

These values are placeholders and are not connected to the backend yet.

### 2.4 Ranking list

Teams ranked 4th onward are displayed in a scrollable list.

The list shows:

| Rank | Team | Score |
| ---- | ---- | ----- |

Four rows are visible at a time, with the remaining teams accessible through scrolling.

Scores are formatted with thousands separators.

### 2.5 Styling and responsiveness

The page is implemented using Tailwind CSS.

It uses:

* Dark brown background
* Parchment-colored panels
* Bronze/gold borders and decorations
* Gold, silver, and bronze top-three medallions
* Responsive sizing and spacing
* Chamfered panel corners using `clip-path`

No separate CSS file or inline `<style>` block is currently used.

---

## 3. Data flow

Currently the flow is:

```text
Mock leaderboard data
        ↓
   Leaderboard
        ↓
 ┌──────┴──────┐
 ↓             ↓
Top 3       Remaining teams
 ↓             ↓
Medallions   Scrollable list
```

The `Leaderboard` component also accepts a `teams` prop, allowing the mock data to eventually be replaced by data supplied by the application/backend.

---

## 4. Current limitations

* Leaderboard data is currently hardcoded/mock data.
* Total players and active players are not fetched from the backend.
* The player's actual rank is not implemented.
* Team avatars are not connected to user/team data.
* There is no backend/API integration yet.
* There is no loading or error state.
* The leaderboard does not currently perform sorting itself, so the supplied teams must already be ordered correctly.
* No pagination or server-side leaderboard fetching is implemented.
* No filtering or search functionality is currently available.

---

## 5. Integration notes

The main frontend work is currently complete as a visual prototype.

For backend integration, the mock `teams` data should be replaced with the actual leaderboard response, and the statistics section should be populated from the corresponding session/player data.

The existing UI can remain largely unchanged when the real data source is connected.

The public and admin leaderboard share backend ordering: points descending, registeredAt ascending, then account ID ascending for deterministic exact ties. Admin search/pagination retains global ranks. The public response shape is unchanged.
