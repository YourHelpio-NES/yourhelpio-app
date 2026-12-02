import type { ReactNode } from 'react';
import styled from 'styled-components';
import { COLORS } from '../assets/styles/colors';
import { TextBody } from '../assets/styles/typography';

interface SettingsItemProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

export default function SettingsItem({ icon, title, description, children }: SettingsItemProps) {
  return (
    <SettingsItemBlock className={`${title === 'Тема оформлення' ? 'align-items-start' : ''}`}>
      <SettingsInfo>
        <SettingsIcon>{icon}</SettingsIcon>

        <SettingsDescription>
          <TextBody $label>{title}</TextBody>
          <TextBody>{description}</TextBody>
        </SettingsDescription>
      </SettingsInfo>

      <SettingsActions>{children}</SettingsActions>
    </SettingsItemBlock>
  );
}

const SettingsItemBlock = styled.div`
  width: 100%;
  box-sizing: border-box;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;

  background-color: ${COLORS.lighterBg};
  border-radius: 16px;
  padding: 18px 20px;

  @media (max-width: 650px) {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    padding: 16px;
  }
`;

const SettingsInfo = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
  min-width: 0;
`;

const SettingsIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  width: 24px;
  height: 24px;

  svg {
    width: 22px;
    height: 22px;
  }
`;

const SettingsDescription = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
`;

const SettingsActions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;

  flex-shrink: 0;
  max-width: 48%;

  @media (max-width: 650px) {
    max-width: 100%;
  }
`;
