const STAR_PULSE = "M14 62H35L41 48L49 84L57 32L65 74L70 62H96";

/** The RECAP logo drawn for dark backgrounds. It has no background of its own. `markOnly` shows just the star. */
export function RecapLogo({ markOnly, className }: { markOnly?: boolean; className?: string }) {
  return (
    <svg viewBox={markOnly ? "0 0 110 120" : "0 0 388 120"} role="img" aria-label="RECAP" className={className}>
      <g className="fill-white">
        {[0, 60, 120].map(angle => (
          <rect key={angle} x="38" y="5" width="34" height="110" rx="2" transform={`rotate(${angle} 55 60)`} />
        ))}
      </g>
      <path d={STAR_PULSE} fill="none" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" className="stroke-red-600" />
      {!markOnly && (
        <>
          <g fill="none" strokeWidth="14" className="stroke-white">
            <path transform="translate(128 0)" d="M7 82V19H27a15.5 15.5 0 0 1 0 31H7M26 50L40 82" />
            <path transform="translate(182 0)" d="M40 19H7V75H40M7 47H36" />
            <path transform="translate(232 0)" d="M41 37V33a14 14 0 0 0-14-14H21a14 14 0 0 0-14 14V61a14 14 0 0 0 14 14H27a14 14 0 0 0 14-14V57" />
            <path transform="translate(336 0)" d="M7 82V19H25a16 16 0 0 1 0 32H7" />
          </g>
          <path
            transform="translate(282 0)" fillRule="evenodd" className="fill-white"
            d="M0 82L17 12H33L50 82H35L31.5 66H18.5L15 82ZM21 54H29L25 35Z"
          />
          <path
            d="M128 102H248L255 92L263 114L271 102H381" fill="none" strokeWidth="5"
            strokeLinejoin="round" strokeLinecap="round" className="stroke-red-500"
          />
        </>
      )}
    </svg>
  );
}
