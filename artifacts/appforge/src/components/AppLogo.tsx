interface Props {
  size?: number;
  withWordmark?: boolean;
}

export function AppLogo({ size = 28, withWordmark = true }: Props) {
  return (
    <div className="flex items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="url(#applogo-g)" />
        <path
          d="M9 22 L16 8 L23 22 M11.5 17 L20.5 17"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient
            id="applogo-g"
            x1="0"
            y1="0"
            x2="32"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
      </svg>
      {withWordmark ? (
        <span className="text-lg font-semibold tracking-tight">AppForge</span>
      ) : null}
    </div>
  );
}
