import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { coursesApi } from '../../api/courses/courses.api';
import { learningApi } from '../../api/learning/learning.api';
import {
  enrolledCoursesKey,
  useEnrolledCourses,
} from '../../assets/shared/hooks/useEnrolledCourses';
import { CardTitle, fontType, TextBody } from '../../assets/styles/typography';
import { COLORS } from '../../assets/styles/colors';
import { getErrorMessage } from '../../assets/shared/utils/getErrorMessage';
import { Button } from '../../components/button';
import AppLayout from '../../components/widgets/app/layout';
import { useAuthStore } from '../../store/auth.store';
import Input, { Textarea } from '../../components/input';
import { InputTypeEnum } from '../../assets/shared/constants/input';
import { hoverBoxShadow } from '../../components/blocks';

const steps = ['Мета та інтереси', 'Ваш досвід', 'Час на навчання'];
const levelOptions = ['Починаю з нуля', 'Маю базові знання', 'Маю практичний досвід'];
const timeOptions = ['15 хвилин', '30 хвилин', '1 година', 'Більше години'];
const fieldsByStep = [
  ['goal', 'interests'],
  ['level', 'prior_knowledge'],
  ['time_per_day'],
] as const;
type Answers = {
  goal: string;
  interests: string;
  level: string;
  prior_knowledge: string;
  time_per_day: string;
};

export default function CourseFinderPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const { courses, error: coursesError } = useEnrolledCourses();
  const client = useQueryClient();
  const [step, setStep] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [answers, setAnswers] = useState<Answers>({
    goal: '',
    interests: '',
    level: '',
    prior_knowledge: '',
    time_per_day: '',
  });
  const [joined, setJoined] = useState<number[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const finder = useMutation({
    mutationFn: async (payload: Answers) =>
      (await learningApi.findCourses(payload)).data.recommendations,
    onSuccess: () => {
      setShowResults(true);
      headingRef.current?.focus();
    },
  });
  const join = useMutation({
    mutationFn: (id: number) => coursesApi.joinCourse(id),
    onSuccess: async (_, id) => {
      setJoined((previous) => [...previous, id]);
      await client.invalidateQueries({ queryKey: enrolledCoursesKey(userId) });
    },
  });

  const changeAnswer = (field: keyof Answers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
    setValidationError('');
    if (finder.isError) finder.reset();
  };

  const changeStep = (next: number) => {
    setStep(next);
    setValidationError('');
    headingRef.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (finder.isPending) return;
    const invalidField = fieldsByStep[step].find((field) => !answers[field].trim());
    if (invalidField) {
      setValidationError('Заповніть усі поля цього кроку.');
      const field = event.currentTarget.elements.namedItem(invalidField);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    if (step < steps.length - 1) {
      changeStep(step + 1);
      return;
    }

    finder.mutate({
      goal: answers.goal.trim(),
      interests: answers.interests.trim(),
      level: answers.level.trim(),
      prior_knowledge: answers.prior_knowledge.trim(),
      time_per_day: answers.time_per_day.trim(),
    });
  };

  const editAnswers = () => {
    setShowResults(false);
    finder.reset();
    join.reset();
    changeStep(0);
  };

  return (
    <AppLayout>
      <Page>
        <PageHeading>
          <CardTitle as="h1" ref={headingRef} tabIndex={-1}>
            {showResults ? 'Курси для вас' : 'Підбір курсів'}
          </CardTitle>
          <TextBody $color={COLORS.secondaryDark}>
            {showResults
              ? 'Оберіть курс із рекомендацій або уточніть свої побажання.'
              : 'Розкажіть про свої цілі – підберемо курси з урахуванням вашого досвіду й часу.'}
          </TextBody>
        </PageHeading>

        {!showResults ? (
          <FormCard onSubmit={submit} aria-busy={finder.isPending}>
            <StepList aria-label="Кроки підбору курсу">
              {steps.map((title, index) => (
                <Button
                  $bgColor={
                    index === step
                      ? `color-mix(in srgb, ${COLORS.accent} 12%, ${COLORS.lighterBg})`
                      : 'transparent'
                  }
                  $txtColor={COLORS.text}
                  key={title}
                  disabled={index > step || finder.isPending}
                  aria-current={index === step ? 'step' : undefined}
                  onClick={() => changeStep(index)}
                  className={'justify-content-start'}
                >
                  <StepNumber $active={index === step} aria-hidden="true">
                    0{index + 1}
                  </StepNumber>
                  <TextBody className="text-nowrap">{title}</TextBody>
                </Button>
              ))}
            </StepList>

            <Fields disabled={finder.isPending}>
              <CardTitle>{steps[step]}</CardTitle>
              {step === 0 && (
                <>
                  <div className="w-100 d-flex flex-column align-items-start gap-2">
                    <TextBody $medium>Чого хочете навчитися?</TextBody>
                    <Textarea
                      value={answers.goal}
                      setValue={(value) => changeAnswer('goal', value.toString())}
                    />
                  </div>
                  <Input
                    type={InputTypeEnum.TEXT}
                    value={answers.interests}
                    setValue={(value) => changeAnswer('interests', String(value ?? ''))}
                    label="Які теми вас цікавлять?"
                    placeholder="Наприклад, економіка, психологія, математичний аналіз"
                  />
                </>
              )}
              {step === 1 && (
                <>
                  <ChoiceField>
                    <TextBody $label>Ваш поточний рівень</TextBody>
                    <Choices>
                      {levelOptions.map((level) => (
                        <Button
                          $bgColor={
                            answers.level === level
                              ? `color-mix(in srgb, ${COLORS.accent} 12%, ${COLORS.lighterBg})`
                              : COLORS.background
                          }
                          $brColor={answers.level === level ? COLORS.accent : COLORS.boxShadow}
                          $txtColor={COLORS.text}
                          key={level}
                          onClick={() => changeAnswer('level', level)}
                        >
                          <TextBody>{level}</TextBody>
                        </Button>
                      ))}
                    </Choices>
                    <Input
                      type={InputTypeEnum.TEXT}
                      value={answers.level}
                      setValue={(value) => changeAnswer('level', String(value ?? ''))}
                      label="Або опишіть свій рівень"
                      placeholder="Наприклад, знаю основи й хочу перейти до практики"
                    />
                  </ChoiceField>
                  <div className="w-100 d-flex flex-column align-items-start gap-2">
                    <TextBody $medium>Що вже знаєте з цих тем?</TextBody>
                    <Textarea
                      value={answers.prior_knowledge}
                      setValue={(value) => changeAnswer('prior_knowledge', String(value ?? ''))}
                    />
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <ChoiceField>
                    <TextBody $label>Скільки часу на день можете приділяти навчанню?</TextBody>
                    <Choices>
                      {timeOptions.map((time) => (
                        <Button
                          $bgColor={
                            answers.time_per_day === time
                              ? `color-mix(in srgb, ${COLORS.accent} 12%, ${COLORS.lighterBg})`
                              : COLORS.background
                          }
                          $brColor={
                            answers.time_per_day === time ? COLORS.accent : COLORS.boxShadow
                          }
                          $txtColor={COLORS.text}
                          key={time}
                          onClick={() => changeAnswer('time_per_day', time)}
                        >
                          <TextBody>{time}</TextBody>
                        </Button>
                      ))}
                    </Choices>

                    <Input
                      type={InputTypeEnum.TEXT}
                      value={answers.time_per_day}
                      setValue={(value) => changeAnswer('time_per_day', String(value ?? ''))}
                      label="Або вкажіть свій варіант"
                      placeholder="Наприклад, 45 хвилин у будні"
                    />
                  </ChoiceField>
                  <Summary>
                    <TextBody $medium>Ваші побажання</TextBody>
                    <dl>
                      <dt>Мета</dt>
                      <dd>{answers.goal}</dd>
                      <dt>Інтереси</dt>
                      <dd>{answers.interests}</dd>
                      <dt>Рівень</dt>
                      <dd>{answers.level}</dd>
                      <dt>Попередні знання</dt>
                      <dd>{answers.prior_knowledge}</dd>
                    </dl>
                  </Summary>
                </>
              )}
            </Fields>

            {validationError && (
              <TextBody style={{ color: COLORS.status.error }} role="alert">
                {validationError}
              </TextBody>
            )}
            {finder.error && (
              <TextBody style={{ color: COLORS.status.error }} role="alert">
                {getErrorMessage(finder.error, 'Не вдалося підібрати курси. Спробуйте ще раз.')}
              </TextBody>
            )}
            {finder.isPending && (
              <TextBody style={{ color: COLORS.status.info }} role="status">
                Підбираємо курси за вашими відповідями…
              </TextBody>
            )}

            <Actions className={`${step < 1 ? 'justify-content-end' : 'justify-content-between'}`}>
              {step > 0 && (
                <Button
                  type="button"
                  $bgColor="transparent"
                  $txtColor={COLORS.secondaryDark}
                  $brColor={COLORS.secondaryDark}
                  disabled={finder.isPending}
                  onClick={() => changeStep(step - 1)}
                >
                  <TextBody>Назад</TextBody>
                </Button>
              )}
              <Button type="submit" disabled={finder.isPending}>
                <TextBody>
                  {finder.isPending ? 'Підбираємо…' : step === 2 ? 'Підібрати курси' : 'Продовжити'}
                </TextBody>
              </Button>
            </Actions>
          </FormCard>
        ) : (
          <Results>
            <Button
              type="button"
              $type="small"
              $bgColor="transparent"
              $txtColor={COLORS.text}
              $brColor={COLORS.secondary}
              disabled={join.isPending}
              onClick={editAnswers}
            >
              <TextBody>Змінити відповіді</TextBody>
            </Button>

            {join.error && (
              <TextBody role="alert" style={{ color: COLORS.status.error }}>
                {getErrorMessage(join.error, 'Не вдалося приєднатися.')}
              </TextBody>
            )}
            {coursesError && (
              <TextBody role="alert" style={{ color: COLORS.status.error }}>
                Не вдалося перевірити список ваших курсів.
              </TextBody>
            )}
            {finder.data?.length === 0 && (
              <ResultCard>
                <CardTitle as="h2">Нових рекомендацій поки немає</CardTitle>
                <TextBody>
                  Спробуйте змінити інтереси або перегляньте курси, до яких уже приєдналися.
                </TextBody>
                <ResultLink to="/student/study-plan">До навчального плану →</ResultLink>
              </ResultCard>
            )}
            {finder.data?.map((course) => (
              <ResultCard key={course.course_id}>
                <CardTitle as="h2">{course.title}</CardTitle>
                {course.description && <TextBody>{course.description}</TextBody>}
                {course.reason && (
                  <Reason>
                    <TextBody $medium>Чому цей курс</TextBody>
                    <TextBody>{course.reason}</TextBody>
                  </Reason>
                )}
                {joined.includes(course.course_id) ||
                courses.some(({ id }) => id === course.course_id) ? (
                  <ResultLink to={`/student/study-plan?course=${course.course_id}`}>
                    Відкрити навчальний план →
                  </ResultLink>
                ) : (
                  <Button
                    type="button"
                    $type="small"
                    disabled={join.isPending}
                    onClick={() => join.mutate(course.course_id)}
                  >
                    {join.isPending && join.variables === course.course_id
                      ? 'Приєднуємося…'
                      : 'Приєднатися'}
                  </Button>
                )}
              </ResultCard>
            ))}
          </Results>
        )}
      </Page>
    </AppLayout>
  );
}

const Page = styled.div`
  width: 100%;
  max-width: 1200px;
  min-width: 0;
  margin: 0;
  display: grid;
  gap: 24px;
  color: ${COLORS.text};
`;

const PageHeading = styled.div`
  display: grid;
  gap: 8px;
  h1 {
    margin: 0;
  }
`;

const FormCard = styled.form`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  column-gap: 32px;
  row-gap: 24px;
  padding: 28px;
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 20px;
  background: ${COLORS.lighterBg};

  > fieldset,
  > [role='alert'],
  > [role='status'] {
    grid-column: 2;
    min-width: 0;
  }

  button:focus-visible,
  a:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 3px;
  }

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 20px;
    gap: 24px;

    > fieldset,
    > [role='alert'],
    > [role='status'] {
      grid-column: 1;
    }
  }
`;

const StepList = styled.ol`
  grid-column: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0 24px 0 0;
  border-right: 1px solid ${COLORS.boxShadow};
  list-style: none;

  ${Button} {
    gap: 16px;
    svg {
      position: absolute;
      left: 2px;
    }
  }

  @media (max-width: 900px) {
    grid-row: auto;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    padding: 0 0 20px;
    border-right: none;
    border-bottom: 1px solid ${COLORS.boxShadow};
  }
`;

const StepNumber = styled.span<{ $active: boolean }>`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${({ $active }) => ($active ? COLORS.accent : COLORS.background)};
  color: ${({ $active }) => ($active ? COLORS.lighterBg : COLORS.text)};
  font-size: 14px;
  font-weight: 700;
  line-height: 120%;
  font-family: 'Inter';
`;

const Fields = styled.fieldset`
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: 0;
  margin: 0;
  border: 0;
  > legend {
    float: none;
    width: auto;
    margin-bottom: 20px;
    font-size: 1.125rem;
    font-weight: 600;
  }
`;

const ChoiceField = styled.fieldset`
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  display: grid;
  gap: 6px;
  > label {
    margin-top: 16px;
  }
`;

const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
`;

const Summary = styled.div`
  display: grid;
  gap: 12px;
  padding: 20px;
  border-radius: 12px;
  background: ${COLORS.lighterBg};
  ${hoverBoxShadow}
  dl {
    display: grid;
    grid-template-columns: 140px minmax(0, 1fr);
    gap: 8px 16px;
    margin: 0;
    ${fontType}
  }
  dt {
    color: ${COLORS.secondaryDark};
    font-weight: 400;
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  @media (max-width: 540px) {
    dl {
      grid-template-columns: 1fr;
    }
    dd {
      margin-bottom: 8px;
    }
  }
`;

const Actions = styled.div`
  grid-column: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 20px;

  @media (max-width: 900px) {
    grid-column: 1;
  }
`;

const Results = styled.div`
  display: grid;
  justify-items: start;
  gap: 16px;
`;

const ResultCard = styled.article`
  display: grid;
  gap: 16px;
  width: 100%;
  min-width: 0;
  padding: clamp(18px, 4vw, 28px);
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  background: ${COLORS.lighterBg};
  overflow-wrap: anywhere;
  h2 {
    margin: 0;
  }
  button,
  a {
    justify-self: start;
  }
`;

const Reason = styled.div`
  display: grid;
  gap: 6px;
  padding: 14px 16px;
  border-left: 3px solid ${COLORS.accent};
  background: ${COLORS.background};
  border-radius: 0 8px 8px 0;
`;

const ResultLink = styled(Link)`
  color: ${COLORS.text};
  text-decoration: underline;
  text-underline-offset: 4px;
  font-weight: 600;
  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: 3px;
  }
`;
