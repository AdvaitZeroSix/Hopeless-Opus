# ErrorComponent — Reusable UI

> **Author**: Abhiraj
>
> **Date modified**: 2026-10-04
>
> **Status**: Implemented (frontend component)
>
> **Classification**: shared UI component
>
> **Summary**: An Error component that can be called with a custom title and message.
>
> **References — files this doc documents or depends on:**
>
> - Component: `../../src/components/ErrorComponent.jsx` (assuming standard path)
> - Cat image asset: `../../src/assets/error404/404cat.png`
>
> **Change log:**
>
> - 2026-10-04 abhiraj — creating the documentation.

## 1. Overview

The `ErrorComponent` It is a component that can be called anywhere with a custom title and message depending on the context of the error that occurs.

The component displays:

- A dynamic heading (defaulting to "Error").
- A graphical focal point (the `404cat.png` asset).
- A dynamic descriptive message.

## 2. Working principle

### 2.1 Structure and Layout

The component relies on Tailwind CSS for its layout, heavily utilizing CSS `clamp()` functions to ensure extreme fluidity across all screen sizes without needing strict media queries.

1. **Outer Shell**: A fluid container (`w-full`) that centers its children using flexbox. It explicitly drops height constraints like `100dvh` so it doesn't break parent layouts.
2. **The Content Card**: A beige (`bg-[#c49e66]`) wrapper with heavy rounded corners and a dark drop shadow (`shadow-[0_8px_30px_rgba(0,0,0,0.55)]`).
3. **The Grid/Flex Layout**: The header and image are grouped in a flex container that sits side-by-side on large screens, but aggressively wraps to a column layout in portrait orientations (`portrait:flex-col`).

### 2.2 Props (State)

Instead of managing internal state, the component is purely presentational and relies on passed props to determine its content.

| **Prop**  | **Type** | **Default Value**                   | **Purpose**                                                                                                               |
| --------- | -------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `title`   | String   | `"Error"`                           | The main, large header text. Uses `break-words` to ensure long custom titles (e.g., "Connection Timeout") don't overflow. |
| `message` | String   | `"Try Again. Something went wrong"` | The secondary paragraph text explaining the error context to the user.                                                    |

### 2.3 Visual Style & Typography

- **Font Family**: The component enforces the `Cinzel` font at the highest level wrapper (`font-['Cinzel',_serif]`).
- **Fluid Typography**: Text sizes scale dynamically using `clamp()` (e.g., `text-[clamp(2.75rem,14vmin,9rem)]`), ensuring the title shrinks gracefully on narrow mobile devices while remaining imposing on large desktop monitors.

## 3. Notes / Gotchas

- **Parent Container Constraints**: Because the component uses `w-full`, it will expand to fill the width of its parent container. If placed inside a flex container without a bounded width, it may stretch unintentionally.
