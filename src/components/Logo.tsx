interface LogoProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function SafeTraceLogo({ className = '', size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        {/* Outer shield contour */}
        <path
          d="M20 4L33 9.5V19.5C33 27.8 27.3 33.8 20 36.5C12.7 33.8 7 27.8 7 19.5V9.5L20 4Z"
          stroke="#1F4E46"
          strokeWidth="1.75"
          strokeLinejoin="round"
          fill="#F2ECE1"
        />
        {/* Left botanical petal / leaf */}
        <path
          d="M20 29C15.5 26 13.5 21 15 15.5C17.8 17.2 19.6 20.8 20 25.5"
          fill="#1F4E46"
          fillOpacity="0.9"
        />
        {/* Right botanical petal / leaf */}
        <path
          d="M20 29C24.5 26 26.5 21 25 15.5C22.2 17.2 20.4 20.8 20 25.5"
          fill="#8C7A62"
          fillOpacity="0.85"
        />
        {/* Center upward sprout */}
        <path
          d="M20 11.5C22.2 14.5 22.4 18.8 20 23.5C17.6 18.8 17.8 14.5 20 11.5Z"
          fill="#1F4E46"
        />
      </svg>
      <span className={`font-serif font-bold tracking-tight ${textSize}`}>
        <span className="text-[#1B1A17]">Safe</span>
        <span className="text-[#1F4E46]">Trace</span>
      </span>
    </span>
  );
}
