// Shared Tailwind class strings for the About page (same pattern as
// features/admin/ui.js). Kept as full literals so Tailwind can scan them.

// Gilded heading text. `about-gilded` is a GSAP hook for the light sweep.
export const gilded = 'about-gilded bg-[linear-gradient(100deg,#b67937_0%,#f5cf6e_22%,#f2debf_30%,#f5cf6e_38%,#b67937_60%,#f5cf6e_100%)] bg-[length:250%_100%] bg-clip-text text-transparent'

// Classes SplitText puts on each title char: background-clip:text does not
// reach transformed children, so chars render solid gold while they animate.
export const gildedChar = 'text-[#f5cf6e] [text-shadow:0_0_24px_rgb(255_154_61/0.4)]'

export const parchment = 'bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.25),transparent_60%),linear-gradient(90deg,#b67937,#f2debf_8%,#f8e6af_50%,#f1d38c_92%,#b67937)] text-[#170b04]'

// Carved brass roller on the edge of a parchment scroll
export const roller = 'bg-[linear-gradient(90deg,#5d280a,#b67937_20%,#e1ad61_52%,#914814_82%,#542006)] shadow-[inset_4px_0_5px_rgb(47_16_3/0.65),inset_-4px_0_5px_rgb(47_16_3/0.65),0_4px_5px_rgb(0_0_0/0.4)]'

// Navbar-style brass button
export const brassButton = 'cursor-pointer border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:brightness-[1.2] hover:shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_0_28px_rgb(255_154_61/0.45)] focus-visible:-translate-y-0.5 focus-visible:brightness-[1.2] focus-visible:[outline:1px_solid_#e5ad4c]'

// Ember glow used by the particle canvas (canvas needs a raw color)
export const EMBER = '#ff9a3d'
