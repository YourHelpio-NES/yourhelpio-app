import type { ImageType } from '../../shared/constants/image';
import { COLORS } from '../../styles/colors';

export const BookOpenIcon = ({ size = 24, color = COLORS.text }: ImageType) => (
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
    <path d="M12 7C9 4 5 4 2 5.5V19C5 17.5 9 17.5 12 20.5C15 17.5 19 17.5 22 19V5.5C19 4 15 4 12 7Z" />
    <path d="M12 7V20.5" />
  </svg>
);
