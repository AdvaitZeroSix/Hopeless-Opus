const HEART_PATH =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'

const GRADIENT_ID = 'life-heart-fill'

function Heart({ filled, warn, sizeClass }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`${sizeClass} ${
        filled ? 'drop-shadow-[0_0_6px_rgba(214,58,47,0.6)]' : ''
      } ${warn ? 'motion-safe:animate-pulse' : ''}`}
    >
      <path
        d={HEART_PATH}
        fill={filled ? `url(#${GRADIENT_ID})` : '#2a1c18'}
        stroke={filled ? '#5a110e' : '#8d7262'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.6 6.2C5.2 6.5 4.3 7.6 4.2 9"
          fill="none"
          stroke="#ffe0d8"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.8"
        />
      )}
    </svg>
  )
}

/**
 * Glossy red hearts for a minigame HUD: remaining lives are filled, lost lives
 * are empty outlines, and the last remaining heart pulses.
 * Render one per page; the shared gradient id is defined here.
 */
export default function LifeHearts({ lives, max = 3, sizeClass = 'size-[1.6rem]', className = '' }) {
  const remaining = Math.max(0, Math.min(lives, max))

  return (
    <div
      role="img"
      aria-label={`${remaining} of ${max} lives left`}
      className={`flex items-center gap-1 ${className}`}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <radialGradient id={GRADIENT_ID} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ff8f7f" />
            <stop offset="45%" stopColor="#d8342b" />
            <stop offset="100%" stopColor="#7c1311" />
          </radialGradient>
        </defs>
      </svg>

      {Array.from({ length: max }, (_, index) => (
        <Heart
          key={index}
          filled={index < remaining}
          warn={remaining === 1 && index === 0}
          sizeClass={sizeClass}
        />
      ))}
    </div>
  )
}
