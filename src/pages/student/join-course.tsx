import { useState, type MouseEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { coursesApi } from '../../api/courses/courses.api';
import type { CourseEntity } from '../../api/courses/courses.types';
import { getErrorMessage } from '../../assets/shared/utils/getErrorMessage';
import {
  useEnrolledCourses,
  enrolledCoursesKey,
} from '../../assets/shared/hooks/useEnrolledCourses';
import { CardTitle, SmallText, TextBody } from '../../assets/styles/typography';
import { BasicBlock } from '../../components/blocks';
import { Button } from '../../components/button';
import AppLayout from '../../components/widgets/app/layout';
import { useAuthStore } from '../../store/auth.store';
import { AuthForm } from '../../components/widgets/form';
import Input from '../../components/input';
import { InputTypeEnum } from '../../assets/shared/constants/input';
import { COLORS } from '../../assets/styles/colors';
import styled from 'styled-components';
import getCoursePlural from '../../assets/shared/utils/validate-text/getCoursePlural';

export default function JoinCoursePage() {
  const [params] = useSearchParams();
  return <JoinCourseForm key={params.get('code')} initialCode={params.get('code') ?? ''} />;
}

export function JoinCourseForm({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [foundCourses, setFoundCourses] = useState<CourseEntity[]>([]);
  const [joiningCourseId, setJoiningCourseId] = useState<CourseEntity['id']>();

  const { courses: enrolledCourses } = useEnrolledCourses();
  const [error, setError] = useState('');
  const [action, setAction] = useState<'search' | 'join'>();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  const navigate = useNavigate();

  const search = async (event: MouseEvent) => {
    event.preventDefault();

    const query = code.trim();

    if (!query || action) return;

    setError('');
    setFoundCourses([]);
    setAction('search');

    try {
      const { data } = await coursesApi.searchCourses(query);

      const results = data?.courses ?? [];

      setFoundCourses(results);

      if (!results.length) {
        setError('Курс за цією назвою або кодом не знайдено.');
      }
    } catch (error) {
      setError(getErrorMessage(error, 'Не вдалося знайти курс.'));
    } finally {
      setAction(undefined);
    }
  };

  const join = async (item: CourseEntity) => {
    if (action) return;

    setError('');
    setJoiningCourseId(item.id);
    setAction('join');

    try {
      await coursesApi.joinCourse(item.id);

      await queryClient.invalidateQueries({
        queryKey: enrolledCoursesKey(userId),
      });
    } catch (error) {
      setError(getErrorMessage(error, 'Не вдалося приєднатися до курсу.'));
    } finally {
      setJoiningCourseId(undefined);
      setAction(undefined);
    }
  };

  return (
    <AppLayout>
      <BasicBlock width="100%" $gap={16} className="align-items-center">
        <AuthForm className="gap-3">
          <CardTitle>Приєднатися до курсу</CardTitle>

          <TextBody>
            Введіть код курсу, отриманий від викладача, щоб знайти потрібний курс та приєднатися до
            навчання
          </TextBody>
          <div className="d-flex align-items-end gap-2 w-100">
            <Input
              type={InputTypeEnum.TEXT}
              value={code}
              setValue={(value) => {
                setCode(String(value));
                setFoundCourses([]);
                setError('');
              }}
              placeholder="Назва курсу або код запрошення"
            />
            <Button
              $type="large"
              width="auto"
              className="text-nowrap"
              $brColor={COLORS.accent}
              $brWidth="2"
              onClick={(event) => void search(event)}
              disabled={!code.trim() || !!action}
            >
              <TextBody $medium>{action === 'search' ? 'Шукаємо…' : 'Знайти курс'}</TextBody>
            </Button>
          </div>
          {error && (
            <div role="alert">
              <TextBody>{error}</TextBody>
            </div>
          )}

          {foundCourses.length > 0 && (
            <TextBody className="w-100 text-left">
              {`Знайдено ${foundCourses.length} ${getCoursePlural(foundCourses.length)}`}
            </TextBody>
          )}

          {foundCourses.length > 0 && (
            <ItemsBlock>
              {foundCourses.map((item) => {
                const enrolled = enrolledCourses.some((course) => course.id === item.id);

                const isJoining = joiningCourseId === item.id;

                return (
                  <BasicBlock key={item.id} $gap={4} className="align-items-start">
                    <CardTitle>{item.title}</CardTitle>

                    <TextBody>{item.description || `Курс "${item.title}"`}</TextBody>

                    {enrolled ? (
                      <>
                        <Button
                          $type="small"
                          width="auto"
                          $txtColor={COLORS.background}
                          $bgColor={COLORS.status.info}
                          $brColor={COLORS.status.info}
                        >
                          <SmallText $medium>Ви учасник цього курсу</SmallText>
                        </Button>
                        <Button
                          $type="text"
                          width="auto"
                          $txtColor={COLORS.status.info}
                          $bgColor={'transparent'}
                          onClick={() => navigate(`/student/study-plan?course=${item.id}`)}
                        >
                          <SmallText $medium $underline>
                            Відкрити навчальний план
                          </SmallText>
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        $type="small"
                        width="auto"
                        className="text-nowrap"
                        $brColor={COLORS.accent}
                        $brWidth="2"
                        onClick={() => void join(item)}
                        disabled={!!action}
                      >
                        <SmallText>{isJoining ? 'Приєднуємо…' : 'Приєднатися'}</SmallText>
                      </Button>
                    )}
                  </BasicBlock>
                );
              })}
            </ItemsBlock>
          )}
        </AuthForm>
      </BasicBlock>
    </AppLayout>
  );
}

const ItemsBlock = styled.div`
  width: 100%;
  max-height: 300px;
  overflow-y: auto;

  display: flex;
  flex-direction: column;
  gap: 12px;
`;
