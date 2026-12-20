/**
 * The Latebro logo: ink L-arrow on the lime signal tile.
 * Colors are fixed, so it looks the same in light and dark mode.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="496" height="496" rx="104" fill="#c6f432" />
      <g
        stroke="#14171f"
        strokeWidth="60"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M196 112L158 328H354" />
        <path d="M282 256L354 328L282 400" />
      </g>
    </svg>
  )
}
