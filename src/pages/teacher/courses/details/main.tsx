import { Navigate, Outlet, useParams } from 'react-router-dom';
import { detailsTabs } from '../../../../assets/shared/constants/details-course';
import { COLORS } from '../../../../assets/styles/colors';
import { CardTitle, SubTitle, TextBody } from '../../../../assets/styles/typography';
import { StyledTab, TabList } from '../../../../components/tabs-list';
import AppLayout from '../../../../components/widgets/app/layout';
import styled from 'styled-components';
import { getErrorMessage } from '../../../../assets/shared/utils/getErrorMessage';
import { Button } from '../../../../components/button';
import { BasicBlock } from '../../../../components/blocks';
import { BREAKPOINTS, media } from '../../../../assets/styles/breakpoints';
import { useCourseDetailsTeacher } from '../../../../assets/shared/hooks/useCourseDetailsStudent';

export default function MainDetailsCoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const id = Number(courseId);

  const { course, isLoading, error, refetch } = useCourseDetailsTeacher(id);
  if (!Number.isInteger(id) || id < 1) return <Navigate to="/teacher/courses/main" replace />;

  if (isLoading) return <AppLayout loadingState />;

  if (error && !course) {
    return (
      <AppLayout>
        <TextBody role="alert">{getErrorMessage(error, 'Не вдалося завантажити курс.')}</TextBody>
        <Button type="button" onClick={() => void refetch()}>
          <TextBody>Спробувати ще раз</TextBody>
        </Button>
      </AppLayout>
    );
  }

  if (course?.id !== id) {
    return (
      <AppLayout>
        <TextBody>Курс не знайдено</TextBody>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <span className="d-flex flex-column gap-1">
        <TextBody $medium>Курс: </TextBody>
        <SubTitle>{course.title}</SubTitle>
      </span>
      <MainTabsBody $bgColor={COLORS.lighterBg}>
        <TabList className="w-100 justify-content-between overflow-x-auto">
          {detailsTabs.map((item) => (
            <StyledTab to={item.link} key={item.link} $color={COLORS.accent}>
              {({ isActive }) => (
                <>
                  {item.icon({ color: isActive ? COLORS.accent : COLORS.text, size: 24 })}
                  <TextBody $medium className="text-nowrap">
                    {item.title}
                  </TextBody>
                </>
              )}
            </StyledTab>
          ))}
        </TabList>

        <BasicBlock data-type="main-block">
          <Outlet context={id} />
        </BasicBlock>
      </MainTabsBody>
    </AppLayout>
  );
}

const MainTabsBody = styled(BasicBlock)`
  border-radius: 12px;

  [data-type='main-block'] {
    background-color: ${COLORS.lighterBg};
    padding: 24px;
    border-radius: 12px;
    gap: 24px;
    align-items: start;

    padding-bottom: 40px;

    ${CardTitle} {
      color: ${COLORS.text};
    }

    ${media(BREAKPOINTS.ml)} {
      padding: 18px;
      padding-bottom: 32px;
      gap: 18px;
    }

    ${media(BREAKPOINTS.sm)} {
      padding: 14px;
      padding-bottom: 24px;
      gap: 14px;
    }
  }
`;
