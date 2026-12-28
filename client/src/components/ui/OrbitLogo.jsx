const OrbitLogo = ({ size = 26, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle
      cx="16"
      cy="16"
      r="14.5"
      fill="#0C0C0E"
      stroke="rgba(255,255,255,0.2)"
      strokeWidth="1"
    />
    <ellipse
      cx="16"
      cy="16"
      rx="11.2"
      ry="4.8"
      transform="rotate(-32 16 16)"
      stroke="#F5F5F4"
      strokeWidth="1.8"
    />
    <circle cx="16" cy="16" r="2.8" fill="#FFFFFF" />
    <circle cx="24.2" cy="10.9" r="2.3" fill="#F97316" />
  </svg>
);

export default OrbitLogo;
