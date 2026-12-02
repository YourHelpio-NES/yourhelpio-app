import type { ImageType } from '../../shared/constants/image';

export const RefreshIcon = ({ size = 24, color = 'currentColor' }: ImageType) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 7V3M20 7H16" />
    <path d="M20 7A9 9 0 0 0 4 10" />
    <path d="M4 17V21M4 17H8" />
    <path d="M4 17A9 9 0 0 0 20 14" />
  </svg>
);
