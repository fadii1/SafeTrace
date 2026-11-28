export function HeroBackdrop() {
  return (
    <div
      className="relative h-full min-h-[340px] w-full overflow-hidden rounded-2xl border border-[#E2DACB] bg-[#F2ECE1]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 800 520"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full object-cover"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Warm daylight-sand to ivory sky */}
          <linearGradient id="beigeSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF9F5" />
            <stop offset="48%" stopColor="#F3ECE0" />
            <stop offset="82%" stopColor="#E6DAC6" />
            <stop offset="100%" stopColor="#DDD0B9" />
          </linearGradient>

          <linearGradient id="stoneMonument" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#C4B69F" />
            <stop offset="65%" stopColor="#A69780" />
            <stop offset="100%" stopColor="#8A7C67" />
          </linearGradient>

          <linearGradient id="serenePool" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#DED4C2" />
            <stop offset="100%" stopColor="#EDE6D8" />
          </linearGradient>

          <linearGradient id="whiteSweep" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF9F5" />
            <stop offset="90%" stopColor="#F7F3EA" />
            <stop offset="100%" stopColor="#F7F3EA" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Warm Beige Sky */}
        <rect width="800" height="520" fill="url(#beigeSky)" />

        {/* Soft sunlight glow */}
        <circle cx="535" cy="190" r="175" fill="#FFFFFF" fillOpacity="0.45" />

        {/* Architectural Civic Pavilion in Warm Limestone */}
        <g fill="url(#stoneMonument)">
          {/* Central dome */}
          <path d="M470 155 C470 105 570 105 570 155 Z" />
          <rect x="517" y="75" width="6" height="32" rx="2" />
          <circle cx="520" cy="72" r="5" />
          <rect x="462" y="154" width="116" height="24" rx="2" />

          {/* Side domes */}
          <path d="M402 184 C402 162 442 162 442 184 Z" />
          <rect x="420" y="152" width="4" height="15" />
          <path d="M598 184 C598 162 638 162 638 184 Z" />
          <rect x="616" y="152" width="4" height="15" />

          {/* Main colonnade facade */}
          <rect x="378" y="184" width="284" height="142" rx="2" />

          {/* Flanking towers */}
          <rect x="322" y="148" width="22" height="178" rx="2" />
          <path d="M319 148 L333 130 L347 148 Z" />
          <rect x="696" y="148" width="22" height="178" rx="2" />
          <path d="M693 148 L707 130 L721 148 Z" />

          {/* Platform terrace */}
          <rect x="290" y="320" width="460" height="26" />
        </g>

        {/* Archway recesses */}
        <g fill="#FBF9F5" fillOpacity="0.65">
          <path d="M492 316 V225 C492 204 548 204 548 225 V316 Z" />
          <path d="M412 316 V248 C412 234 452 234 452 248 V316 Z" />
          <path d="M588 316 V248 C588 234 628 234 628 248 V316 Z" />
        </g>

        {/* Reflective civic plaza pool */}
        <rect x="0" y="346" width="800" height="174" fill="url(#serenePool)" />
        <line x1="440" y1="362" x2="600" y2="362" stroke="#1F4E46" strokeOpacity="0.18" strokeWidth="1.5" />
        <line x1="465" y1="378" x2="575" y2="378" stroke="#8C7A62" strokeOpacity="0.22" strokeWidth="1" />

        {/* Botanical Park Trees in Deep Forest Green */}
        <g fill="#1F4E46" fillOpacity="0.88">
          <circle cx="240" cy="360" r="65" />
          <circle cx="305" cy="335" r="52" />
          <circle cx="355" cy="370" r="48" />
          <circle cx="710" cy="340" r="62" />
          <circle cx="765" cy="300" r="70" />
          <circle cx="655" cy="375" r="45" />
          <path d="M0 410 Q250 385 520 420 T800 395 V520 H0 Z" />
        </g>

        {/* Signature sweeping ivory curve + forest green rim */}
        <path
          d="M0 0 H355 C285 185 170 335 0 435 Z"
          fill="url(#whiteSweep)"
        />
        <path
          d="M355 0 C285 185 170 335 0 435"
          fill="none"
          stroke="#1F4E46"
          strokeWidth="3.5"
          strokeOpacity="0.5"
        />
      </svg>

      {/* Soft perimeter fade into warm white */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FBF9F5]/80 via-transparent to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FBF9F5]/50 via-transparent to-transparent" />
    </div>
  );
}
