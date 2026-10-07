# Profile Page — Player Dashboard

> **Author**: Abhiraj
> 
> **Date modified**: 2026-09-14
> 
> **Status**: Implemented (frontend prototype)
> 
> **Classification**: client page reference
> 
> **Summary**: A thematic user dashboard displaying the player/team's current standings, registration details, and rank. Designed to look like a physical parchment document or ticket with cutout corners and ornate fantasy framing.
> 
>   
> 
> **References — files this doc documents or depends on:**
> 
>   
> 
> - Page: `../../src/pages/Profile.jsx` (assuming standard path)
>     
>       
>     
> - Navbar: `../../src/components/Navbar.jsx`
>     
>       
>     
> - Logo asset: `../../src/assets/ho_logo.png`
>     
>       
>     
> 
> **Change log:**
> 
>   
> 
> - 2026-09-14 abhiraj —  creating the documentation.
>     
>       
>     

## 1. Overview

The Profile component acts as the user's main dashboard in the Hopeless Opus application. It renders a scrollable view containing the shared `<Navbar/>` and a heavily stylized main content card.

  

The aesthetic mimics a physical fantasy document—a piece of parchment with punched-out corners, double borders, and ornate typographical accents (⚜, ⤙, ⤚, ✥). It visually reinforces the cinematic, lore-heavy feel of the application while cleanly presenting tabular data.

  

The page displays:

  

- The global `Navbar` for navigation.
    
      
    
- The player's `teamId` (Username).
    
      
    
- A large, framed focal graphic (`hoLogo`).
    
      
    
- Read-only user details (Name, Email, Registration Id, Phone No).
    
      
    
- Two prominent metric cards at the bottom for **Rank** and **Points scored**.
    
      
    

## 2. Working principle

### 2.1 Structure and Layout

The component relies exclusively on Tailwind CSS for its layout, augmented by a custom inline style object (`concaveMask`) for complex masking.

  

1. **Outer Shell**: A full-height, dark brown (`bg-[#331F11]`) container that scrolls vertically.
    
      
    
2. **The Masked Card**: A beige (`bg-[#f3ebdc]`) wrapper that receives the CSS mask, creating transparent bites out of the four corners.
    
      
    
3. **The Inner Border**: A container with physical outlines (`outline-[1px] outline-offset-[4px]`) to create a double-border effect.
    
      
    
4. **The Grid**: A responsive grid splits the user's logo and text fields into two columns on desktop (`md:grid-cols-[1fr_1.2fr]`), collapsing to a single column on mobile.
    
      
    

### 2.2 State (Local to `Profile`)

Currently, the state serves as a frontend placeholder for what will eventually be dynamic API data.

  

| **State**     | **Purpose**                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| `profileData` | An object containing `teamId`, `points`, and a nested `teamLeader` object (name, email, registrationNumber, phone). |
| `rank`        | An integer representing the team's position on the leaderboard (currently hardcoded to 10).                         |

_Note: If `profileData` is null, the component renders a fallback loading screen with a pulsing "Loading parchment..." message._

  

### 2.3 Visual Style & CSS Masking

The standout UI feature is the `concaveMask` object. It uses modern CSS masking (`mask-image`, `WebkitMaskImage`) powered by multiple `radial-gradient` definitions.

  

- It places four transparent circles (`circle 24px`) exactly at the four corners of the container (`top left`, `top right`, etc.).
    
      
    
- Everything outside those 24px transparent circles is painted black (visible).
    
      
    
- This creates a distinct "ticket stub" or "punched parchment" shape without needing an SVG background image.
    
      
    

### 2.4 Logout Interaction

The component accepts a `setUser` prop and defines a `handleLogout` function. When triggered, this function:

  

1. Clears the `"token"` and `"user"` from `localStorage`.
    
      
    
2. Calls `setUser(null)` to update the global app state.
    
    


## 3. Notes / Gotchas

- **Unlinked Action**: The `handleLogout` function is fully defined, but currently it is not called. As the location of the logout button has not been decide yet. Either it will be in navbar or below the profile
    
- **Hardcoded Data**: `profileData` and `rank` are initialized with static dummy data using `useState`. These will need to be swapped to `useEffect` hooks fetching from your backend (e.g., `/api/user/me`) once the API is wired up.
    
      
