export function SchoolCrest({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 4L40 10V22C40 32.4 33.1 41.2 24 44C14.9 41.2 8 32.4 8 22V10L24 4Z"
        fill="#0B1528"
        stroke="#38BDF8"
        strokeWidth="2"
      />
      <path
        d="M15 20C15 17.8 16.8 16 19 16H24V31H19C16.8 31 15 29.2 15 27V20Z"
        stroke="#7DD3FC"
        strokeWidth="1.75"
      />
      <path
        d="M33 20C33 17.8 31.2 16 29 16H24V31H29C31.2 31 33 29.2 33 27V20Z"
        stroke="#7DD3FC"
        strokeWidth="1.75"
      />
      <circle cx="24" cy="11.5" r="2" fill="#38BDF8" />
    </svg>
  );
}
