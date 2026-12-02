import { type Ref, useId } from 'react';
import styled from 'styled-components';
import { COLORS } from '../assets/styles/colors';
import { TextBody, SmallText, fontType } from '../assets/styles/typography';

interface NumberInputProps {
  value: string;
  setValue: (value: string) => void;
  label?: string;
  errorText?: string;
  description?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  name?: string;
  onBlur?: () => void;
  inputRef?: Ref<HTMLInputElement>;
}

export default function NumberInput({
  value,
  setValue,
  label,
  errorText,
  description,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  disabled = false,
  name,
  onBlur,
  inputRef,
}: NumberInputProps) {
  const id = useId();

  const numericValue = Number(value);
  const hasValidNumber = value.trim() !== '' && Number.isSafeInteger(numericValue);

  const changeValue = (direction: number) => {
    if (disabled) return;

    const nextValue = hasValidNumber ? numericValue + direction : min;

    const result = Math.min(max, Math.max(min, nextValue));

    setValue(String(result));
  };

  const canDecrease = !disabled && hasValidNumber && numericValue > min;

  const canIncrease = !disabled && (!hasValidNumber || numericValue < max);

  return (
    <NumberInputWrapper>
      <NumberInputRow>
        {(label || description) && (
          <NumberInputInfo>
            {label && (
              <TextBody as="label" htmlFor={id} $label>
                {label}
              </TextBody>
            )}

            {description && (
              <SmallText id={`${id}-description`} $color={COLORS.secondary}>
                {description}
              </SmallText>
            )}
          </NumberInputInfo>
        )}

        <NumberControl $hasError={!!errorText} $disabled={disabled}>
          <StepButton
            type="button"
            aria-label={`Зменшити: ${label ?? 'значення'}`}
            disabled={!canDecrease}
            onClick={() => changeValue(-1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </StepButton>

          <NumericField
            ref={inputRef}
            id={id}
            name={name}
            type="number"
            inputMode="numeric"
            value={value}
            min={min}
            max={max}
            step={1}
            disabled={disabled}
            onBlur={onBlur}
            onChange={(event) => setValue(event.target.value)}
            aria-label={label ? undefined : 'Числове значення'}
            aria-invalid={!!errorText}
            aria-describedby={
              [description && `${id}-description`, errorText && `${id}-error`]
                .filter(Boolean)
                .join(' ') || undefined
            }
          />

          <StepButton
            type="button"
            aria-label={`Збільшити: ${label ?? 'значення'}`}
            disabled={!canIncrease}
            onClick={() => changeValue(1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12H19M12 5V19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </StepButton>
        </NumberControl>
      </NumberInputRow>

      {errorText && (
        <NumberInputError id={`${id}-error`} $medium>
          {errorText}
        </NumberInputError>
      )}
    </NumberInputWrapper>
  );
}

const NumberInputWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  min-width: 0;
`;

const NumberInputRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  width: 100%;

  @media (max-width: 480px) {
    gap: 12px;
    flex-wrap: wrap;
  }
`;

const NumberInputInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
  flex: 1;
  min-width: 0;
`;

const NumberControl = styled.div<{
  $hasError: boolean;
  $disabled: boolean;
}>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;

  width: 146px;
  flex-shrink: 0;
  padding: 5px;
  box-sizing: border-box;

  border: 1px solid ${({ $hasError }) => ($hasError ? COLORS.status.error : COLORS.secondary)};

  border-radius: 32px;
  background: ${COLORS.background};
  opacity: ${({ $disabled }) => ($disabled ? 0.6 : 1)};

  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:focus-within {
    border-color: ${({ $hasError }) => ($hasError ? COLORS.status.error : COLORS.primary)};

    box-shadow: 0 0 0 4px
      ${({ $hasError }) =>
        $hasError
          ? `color-mix(in srgb, ${COLORS.status.error} 12%, transparent)`
          : COLORS.primaryShadow};
  }
`;

const StepButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;

  width: 34px;
  height: 34px;
  flex-shrink: 0;
  padding: 0;

  border: none;
  border-radius: 50%;
  background: ${COLORS.lighterBg};
  color: ${COLORS.primary};

  cursor: pointer;

  transition:
    background 0.2s ease,
    color 0.2s ease,
    transform 0.15s ease;

  &:hover:not(:disabled) {
    background: ${COLORS.primary};
    color: ${COLORS.background};
  }

  &:active:not(:disabled) {
    transform: scale(0.9);
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
`;

const NumericField = styled.input`
  width: 100%;
  min-width: 0;
  flex: 1;

  padding: 4px 0;

  border: none;
  outline: none;
  background: transparent;

  color: ${COLORS.text};
  ${fontType};
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;

  appearance: textfield;
  -moz-appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  &:disabled {
    cursor: not-allowed;
  }
`;

const NumberInputError = styled(SmallText)`
  color: ${COLORS.status.error};
`;
