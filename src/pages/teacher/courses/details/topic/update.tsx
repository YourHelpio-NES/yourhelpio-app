import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import type { TopicListItem } from '../../../../../api/courses/courses.types';
import { coursesApi } from '../../../../../api/courses/courses.api';
import { BlocksElementIcon } from '../../../../../assets/images/icons/blocks-element-icon';
import { DoneIcon } from '../../../../../assets/images/icons/done-icon';
import { CloseIcon } from '../../../../../assets/images/icons/close-icon';
import { COLORS } from '../../../../../assets/styles/colors';
import { CardTitle, SmallText, TextBody } from '../../../../../assets/styles/typography';
import { useTeacherTopic } from '../../../../../assets/shared/hooks/useTopicDetails';
import { courseTopicsKey } from '../../../../../assets/shared/hooks/useCourseTopicsList';
import { getErrorMessage } from '../../../../../assets/shared/utils/getErrorMessage';
import { Button } from '../../../../../components/button';
import { useAuthStore } from '../../../../../store/auth.store';
import { RefreshIcon } from '../../../../../assets/images/icons/refresh-icon';
import { ArrowIcon } from '../../../../../assets/images/icons/arrow-icon';
import Input, { Textarea } from '../../../../../components/input';
import { InputTypeEnum } from '../../../../../assets/shared/constants/input';

type Passport = NonNullable<TopicListItem['passport']>;
type OutcomeDraft = { id: string; text: string; included: boolean };
const minimumKeywords = 3;

export default function TopicUpdateMainPageCourseTab() {
  const courseId = useOutletContext<number>();
  const [params] = useSearchParams();
  const topicId = Number(params.get('id'));
  const query = useTeacherTopic(courseId, topicId);
  const navigate = useNavigate();

  if (!query.validId) return <TextBody>Оберіть тему зі списку.</TextBody>;
  if (query.isPending) return <TextBody role="status">Завантажуємо тему…</TextBody>;
  if (!query.data) {
    return (
      <Notice>
        <TextBody role="alert">
          {getErrorMessage(query.error, 'Не вдалося завантажити тему.')}
        </TextBody>
        <Button type="button" onClick={() => void query.refetch()}>
          <TextBody>Спробувати ще раз</TextBody>
        </Button>
      </Notice>
    );
  }

  if (!query.data.passport) {
    return (
      <Notice>
        <CardTitle>Тема «{query.data.title}»</CardTitle>
        <TextBody>
          {query.data.status === 'FAILED'
            ? 'Не вдалося сформувати паспорт теми.'
            : 'Опис, результати навчання й терміни ще не сформовано.'}
        </TextBody>
        <Button
          type="button"
          $type="small"
          $bgColor={COLORS.accent}
          $brColor={COLORS.accent}
          $txtColor={COLORS.background}
          onClick={() => navigate(`/teacher/courses/${courseId}/topics/details?id=${topicId}`)}
        >
          <TextBody $label>Перейти до деталей теми</TextBody>
          <ArrowIcon size={18} direction="right" />
        </Button>

        <Button
          type="button"
          $type="small"
          $bgColor="transparent"
          $txtColor={COLORS.primary}
          $brColor={COLORS.primary}
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshIcon size={18} color={COLORS.primary} />
          <TextBody $label>{query.isFetching ? 'Оновлюємо статус…' : 'Оновити статус'}</TextBody>
        </Button>
      </Notice>
    );
  }

  return (
    <TopicEditor key={`${courseId}-${topicId}`} topic={query.data} passport={query.data.passport} />
  );
}

function TopicEditor({ topic, passport }: { topic: TopicListItem; passport: Passport }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const [summary, setSummary] = useState(passport.summary ?? '');
  const [outcomes, setOutcomes] = useState<OutcomeDraft[]>(() =>
    (passport.outcomes ?? []).map((text, index) => ({
      id: `outcome-${index}`,
      text,
      included: true,
    }))
  );
  const [keywords, setKeywords] = useState(() => [...(passport.keywords ?? [])]);
  const [newKeyword, setNewKeyword] = useState('');
  const [keywordsConfirmed, setKeywordsConfirmed] = useState(true);
  const [error, setError] = useState('');
  const [keywordError, setKeywordError] = useState('');
  const detailsPath = `/teacher/courses/${topic.course_id}/topics/details?id=${topic.id}`;
  const topicKey = ['teacher-topic', userId, topic.course_id, topic.id] as const;
  const confirmedOutcomes = outcomes.filter((outcome) => outcome.included);
  const selectedTexts = confirmedOutcomes.map((outcome) => outcome.text.trim());
  const initialTexts = (passport.outcomes ?? []).map((text) => text.trim());
  const keywordsChanged = JSON.stringify(keywords) !== JSON.stringify(passport.keywords ?? []);
  const dirty =
    summary !== (passport.summary ?? '') ||
    JSON.stringify(selectedTexts) !== JSON.stringify(initialTexts) ||
    keywordsChanged;

  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const save = useMutation({
    mutationFn: async () => {
      const { data } = await coursesApi.updatePassport(topic.id, {
        ...passport,
        summary: summary.trim(),
        outcomes: selectedTexts,
        keywords: keywords.map((keyword) => keyword.trim()),
      });
      return data;
    },
    onSuccess: (updated) => {
      client.setQueryData(topicKey, updated);
      void client.invalidateQueries({ queryKey: courseTopicsKey(userId, topic.course_id) });
      void client.invalidateQueries({ queryKey: ['teacher-analytics', userId, topic.course_id] });
      navigate(detailsPath);
    },
  });

  const updateOutcome = (id: string, patch: Partial<OutcomeDraft>) => {
    setError('');
    save.reset();
    setOutcomes((previous) =>
      previous.map((outcome) => (outcome.id === id ? { ...outcome, ...patch } : outcome))
    );
  };

  const addKeyword = () => {
    const keyword = newKeyword.trim();
    if (!keyword) {
      setKeywordError('Введіть ключовий термін.');
      return;
    }
    if (
      keywords.some(
        (existing) => existing.toLocaleLowerCase('uk-UA') === keyword.toLocaleLowerCase('uk-UA')
      )
    ) {
      setKeywordError('Такий термін уже додано.');
      return;
    }
    setKeywords((previous) => [...previous, keyword]);
    setNewKeyword('');
    setKeywordError('');
    setKeywordsConfirmed(false);
    setError('');
    save.reset();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    if (selectedTexts.some((text) => !text)) {
      setError('Заповніть текст підтверджених результатів або відхиліть порожні.');
      return;
    }
    if (newKeyword.trim()) {
      setError('Додайте введений термін кнопкою «Додати» або очистьте поле.');
      return;
    }
    if (keywordsChanged && keywords.length < minimumKeywords) {
      setError('Залиште щонайменше 3 ключові терміни.');
      return;
    }
    if (keywordsChanged && !keywordsConfirmed) {
      setError('Підтвердьте набір ключових термінів перед збереженням.');
      return;
    }
    setError('');
    save.mutate();
  };

  const cancel = () => {
    if (dirty && !window.confirm('Залишити сторінку без збереження змін?')) return;
    navigate(detailsPath);
  };

  return (
    <Editor onSubmit={submit}>
      <MainColumn>
        <TopicHeading>
          <BlocksElementIcon size={26} />
          <CardTitle>Тема «{topic.title}»</CardTitle>
        </TopicHeading>

        <div className="w-100 d-flex flex-column align-items-start gap-2">
          <TextBody $medium>Опис теми</TextBody>
          <Textarea
            value={summary}
            setValue={(value) => {
              setSummary(String(value ?? ''));
              setError('');
              save.reset();
            }}
          />
        </div>

        <Section>
          <SectionHeading>
            <TextBody $medium>Результати навчання</TextBody>
            <SmallText>
              {confirmedOutcomes.length} з {outcomes.length} підтверджено
            </SmallText>
          </SectionHeading>
          {outcomes.length === 0 && (
            <SmallText>Додайте результати, яких студент має досягти після вивчення теми.</SmallText>
          )}
          <OutcomeList>
            {outcomes.map((outcome) => (
              <OutcomeRow key={outcome.id}>
                <OutcomeMarker $included={outcome.included} aria-hidden="true" />
                <OutcomeContent>
                  <Input
                    type={InputTypeEnum.TEXT}
                    value={outcome.text}
                    setValue={(value) => updateOutcome(outcome.id, { text: String(value ?? '') })}
                    placeholder="Наприклад, пояснювати відмінності між основними типами даних"
                  />
                  <OutcomeActions>
                    <ReviewButton
                      type="button"
                      $type="small"
                      $color={COLORS.status.success}
                      $selected={outcome.included}
                      $bgColor="transparent"
                      $txtColor={COLORS.text}
                      disabled={save.isPending || !outcome.text.trim()}
                      aria-pressed={outcome.included}
                      onClick={() => updateOutcome(outcome.id, { included: true })}
                    >
                      <DoneIcon size={14} color={COLORS.status.success} />
                      <SmallText>Підтвердити</SmallText>
                    </ReviewButton>
                    <ReviewButton
                      type="button"
                      $type="small"
                      $color={COLORS.status.error}
                      $selected={!outcome.included}
                      $bgColor="transparent"
                      $txtColor={COLORS.text}
                      disabled={save.isPending}
                      aria-pressed={!outcome.included}
                      onClick={() => updateOutcome(outcome.id, { included: false })}
                    >
                      <CloseIcon size={14} color={COLORS.status.error} />
                      <SmallText>Відхилити</SmallText>
                    </ReviewButton>
                    {!outcome.included && <Hint>Не увійде до збереженого паспорта</Hint>}
                  </OutcomeActions>
                </OutcomeContent>
              </OutcomeRow>
            ))}
          </OutcomeList>
          <AddButton
            type="button"
            $type="small"
            disabled={save.isPending}
            $bgColor="transparent"
            $txtColor={COLORS.primary}
            $brColor={COLORS.primary}
            onClick={() =>
              setOutcomes((previous) => [
                ...previous,
                { id: crypto.randomUUID(), text: '', included: true },
              ])
            }
          >
            <TextBody>Додати результат</TextBody>
          </AddButton>
        </Section>

        <Section>
          <SectionHeading>
            <TextBody $medium>Ключові терміни</TextBody>
            <SmallText>
              {keywords.length}/{minimumKeywords}
            </SmallText>
            <ReviewButton
              type="button"
              $type="small"
              $txtColor={COLORS.text}
              $color={COLORS.status.success}
              $selected={keywordsConfirmed}
              $bgColor="transparent"
              disabled={save.isPending || keywords.length < minimumKeywords}
              aria-pressed={keywordsConfirmed}
              onClick={() => {
                setKeywordsConfirmed(true);
                setError('');
              }}
            >
              <DoneIcon size={14} color={COLORS.status.success} />
              <SmallText>{keywordsConfirmed ? 'Підтверджено' : 'Підтвердити'}</SmallText>
            </ReviewButton>
          </SectionHeading>
          <SmallText>Для оновленого набору оберіть щонайменше 3 терміни.</SmallText>

          <KeywordList aria-label="Ключові терміни">
            {keywords.map((keyword, index) => (
              <Keyword key={`${keyword}-${index}`} $alternate={index % 2 !== 0}>
                <span>{keyword}</span>
                <RemoveKeyword
                  type="button"
                  disabled={save.isPending}
                  aria-label={`Прибрати термін «${keyword}»`}
                  onClick={() => {
                    setKeywords((previous) => previous.filter((_, position) => position !== index));
                    setKeywordsConfirmed(false);
                    setError('');
                    save.reset();
                  }}
                >
                  <CloseIcon size={14} color={COLORS.lighterBg} />
                </RemoveKeyword>
              </Keyword>
            ))}
          </KeywordList>

          <KeywordEntry>
            <Input
              type={InputTypeEnum.TEXT}
              value={newKeyword}
              setValue={(value) => {
                setNewKeyword(String(value ?? ''));
                setKeywordError('');
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addKeyword();
                }
              }}
              placeholder="Додайте ключовий термін"
            />
            <Button
              type="button"
              $type="small"
              $bgColor="transparent"
              $txtColor={COLORS.accent}
              $brColor={COLORS.accent}
              disabled={save.isPending || !newKeyword.trim()}
              onClick={addKeyword}
            >
              <TextBody>Додати</TextBody>
            </Button>
          </KeywordEntry>
          {keywordError && <ErrorText role="alert">{keywordError}</ErrorText>}
        </Section>
      </MainColumn>

      <Sidebar>
        <SidebarActions>
          <Button
            type="button"
            $bgColor="transparent"
            $txtColor={COLORS.accent}
            $brColor={COLORS.accent}
            disabled={save.isPending}
            onClick={cancel}
            width="100%"
          >
            <TextBody>Скасувати редагування</TextBody>
          </Button>
        </SidebarActions>

        <SaveArea>
          <SmallText>
            Збережуться опис, підтверджені результати навчання та ключові терміни.
          </SmallText>
          {(error || save.error) && (
            <ErrorText role="alert">
              {error || getErrorMessage(save.error, 'Не вдалося зберегти тему. Спробуйте ще раз.')}
            </ErrorText>
          )}
          <SaveButton
            type="submit"
            width="100%"
            $bgColor={COLORS.primary}
            $brColor={COLORS.primary}
            disabled={save.isPending}
          >
            <TextBody>{save.isPending ? 'Зберігаємо…' : 'Зберегти тему'}</TextBody>
          </SaveButton>
        </SaveArea>
      </Sidebar>
    </Editor>
  );
}

const Editor = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(280px, 1fr);
  gap: clamp(24px, 4vw, 52px);
  width: 100%;
  min-width: 0;
  color: ${COLORS.text};

  button:focus-visible,
  a:focus-visible {
    outline: 2px solid ${COLORS.primary};
    outline-offset: 3px;
  }

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const MainColumn = styled.div`
  display: grid;
  align-content: start;
  gap: 24px;
  min-width: 0;
`;

const TopicHeading = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
`;

const Section = styled.section`
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 12px;
  min-width: 0;
  width: 100%;
`;

const SectionHeading = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
`;

const OutcomeList = styled.div`
  display: grid;
  gap: 14px;
  width: 100%;
`;

const OutcomeRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 6px 0;
`;

const OutcomeMarker = styled.span<{ $included: boolean }>`
  flex-shrink: 0;
  width: 17px;
  height: 17px;
  margin-top: 12px;
  border: 1.5px solid
    ${({ $included }) => ($included ? COLORS.status.success : COLORS.status.error)};
  border-radius: 50%;
`;

const OutcomeContent = styled.div`
  display: grid;
  gap: 8px;
  flex: 1;
  min-width: 0;
`;

const OutcomeActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
`;

const ReviewButton = styled(Button)<{ $color: string; $selected: boolean }>`
  padding: 4px 12px;
  min-height: 30px;
  border-color: ${({ $color }) => $color};
  font-size: 0.8125rem;
  background: ${({ $color, $selected }) =>
    $selected ? `color-mix(in srgb, ${$color} 10%, ${COLORS.lighterBg})` : 'transparent'};
`;

const AddButton = styled(Button)`
  font-size: 0.8125rem;
`;

const KeywordList = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Keyword = styled.li<{ $alternate: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 6px 8px 6px 12px;
  border-radius: 10px;
  background: ${({ $alternate }) => ($alternate ? COLORS.secondaryDark : COLORS.primary)};
  color: ${COLORS.lighterBg};
  font-size: 0.875rem;
  span {
    overflow-wrap: anywhere;
  }
`;

const RemoveKeyword = styled.button`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.16);
  cursor: pointer;
  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const KeywordEntry = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
`;

const Sidebar = styled.aside`
  display: grid;
  gap: 28px;
  align-content: start;
  align-self: start;
  position: sticky;
  top: 24px;
  min-width: 0;
  @media (max-width: 1100px) {
    position: static;
  }
`;

const SidebarActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Hint = styled.p`
  margin: 0;
  color: ${COLORS.secondaryDark};
  font-size: 0.8125rem;
  line-height: 1.5;
`;

const ErrorText = styled(Hint)`
  color: ${COLORS.status.error};
`;

const SaveArea = styled.div`
  display: grid;
  gap: 12px;
`;

const SaveButton = styled(Button)`
  font-weight: 600;
`;

const Notice = styled.div`
  display: grid;
  justify-items: start;
  gap: 16px;
`;
