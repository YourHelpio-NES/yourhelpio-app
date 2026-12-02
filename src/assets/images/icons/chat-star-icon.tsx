import { COLORS } from '../../styles/colors';

export const ChatStarIcon = ({
  color = COLORS.text,
  size = 24,
  strokeWidth = 1.5,
}: {
  color?: string;
  size?: number;
  strokeWidth?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M1.5 5.3V14.84A3.82 3.82 0 0 0 5.32 18.66H7.23V21.52L13 18.66H18.73A3.82 3.82 0 0 0 22.55 14.84V5.3A3.82 3.82 0 0 0 18.73 1.48H5.32A3.82 3.82 0 0 0 1.5 5.3Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polygon
      points="12 6.25 13.18 8.76 15.82 9.17 13.91 11.12 14.36 13.89 12 12.58 9.64 13.89 10.09 11.12 8.18 9.17 10.82 8.76"
      fill={color}
    />
  </svg>
);
