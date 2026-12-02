import styled from 'styled-components';
import { COLORS } from '../assets/styles/colors';

interface SwitchProps {
  checked: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onChange: (checked: boolean) => void;
}

export default function Switch({ checked, disabled, ariaLabel, onChange }: SwitchProps) {
  return (
    <SwitchButton
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={checked}
      $checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <SwitchThumb $checked={checked} />
    </SwitchButton>
  );
}

const SwitchButton = styled.button<{ $checked: boolean }>`
  position: relative;

  width: 52px;
  height: 30px;
  box-sizing: border-box;

  padding: 0;
  border-radius: 24px;
  border: 1.5px solid ${({ $checked }) => ($checked ? COLORS.primary : COLORS.secondary)};

  background-color: transparent;

  cursor: pointer;
  flex-shrink: 0;
  transition: border-color 0.2s ease;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }
`;

const SwitchThumb = styled.span<{ $checked: boolean }>`
  position: absolute;
  top: 50%;
  left: 2px;

  width: 22px;
  height: 22px;
  border-radius: 50%;

  background-color: ${({ $checked }) => ($checked ? COLORS.primary : COLORS.secondary)};

  transform: ${({ $checked }) => `translate(${$checked ? 23 : 0}px, -50%)`};

  transition:
    transform 0.2s ease,
    background-color 0.2s ease;
`;
