import React from 'react';

interface FlowmoLogoProps {
  size?: number;
}

export const FlowmoLogo: React.FC<FlowmoLogoProps> = ({ size = 28 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Flowmo Logo"
    >
      <circle
        cx="18"
        cy="18"
        r="12"
        stroke="var(--bg-surface-hover)"
        strokeWidth="6"
      />
      <path
        d="M18 6 A12 12 0 1 1 7.6 24"
        stroke="var(--accent-soft)"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
};
