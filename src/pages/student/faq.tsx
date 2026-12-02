import { useSearchParams } from 'react-router-dom';
import { useEnrolledCourses } from '../../assets/shared/hooks/useEnrolledCourses';
import { CardTitle, TextBody } from '../../assets/styles/typography';
import { CourseQuestions } from '../../components/course-questions';
import AppLayout from '../../components/widgets/app/layout';
import { Controller } from 'react-hook-form';
import { Select } from '../../components/dropdown';
import { useMemo } from 'react';
import { useFilterForm } from '../../assets/shared/hooks/validators/useFilterDropdown';

export default function FaqStudentPage() {
  const [params, setParams] = useSearchParams();
  const selected = Number(params.get('course'));

  const { courses, isLoading: coursesLoading } = useEnrolledCourses();

  const id = useMemo(() => {
    const courseId = params.get('course');

    if (courseId) {
      return Number(courseId);
    }

    return courses.length ? courses[0].id : undefined;
  }, [params, courses]);

  const { form } = useFilterForm(id?.toString() ?? '');
  const {
    control,
    formState: { errors },
  } = form;

  const active = courses.find((course) => course.id === selected)?.id ?? courses[0]?.id;
  return (
    <AppLayout loadingState={coursesLoading}>
      <CardTitle>Запитання за курсами</CardTitle>
      {active ? (
        <>
          <span className="w-100 d-flex align-items-center gap-3">
            <TextBody $medium>Курс:</TextBody>
            <Controller
              name="item"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    field.onBlur();

                    setParams((prev) => {
                      const params = new URLSearchParams(prev);

                      if (val) {
                        params.set('course', val);
                      } else {
                        params.delete('course');
                      }

                      return params;
                    });
                  }}
                  options={courses.map((item) => {
                    return {
                      label: item.title,
                      value: item.id.toString(),
                    };
                  })}
                  errorText={
                    courses.length === 0 ? 'Немає доступних елементів' : errors.item?.message
                  }
                />
              )}
            />
          </span>
          <CourseQuestions key={active} courseId={active} teacher={false} />
        </>
      ) : (
        <TextBody>Приєднайтеся до курсу, щоб поставити запитання викладачу.</TextBody>
      )}
    </AppLayout>
  );
}
