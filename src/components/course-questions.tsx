import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { learningApi, questionCategories } from '../api/learning/learning.api';
import { useAuthStore } from '../store/auth.store';
import { getErrorMessage } from '../assets/shared/utils/getErrorMessage';
import { CardTitle, TextBody } from '../assets/styles/typography';
import { BasicBlock } from './blocks';
import { Button } from './button';
import { Select } from './dropdown';
import { Textarea } from './input';

export function CourseQuestions({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const userId = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number>();
  const [value, setValue] = useState('');
  const [category, setCategory] = useState('theory');
  const key = ['course-questions', userId, courseId] as const;
  const questions = useQuery({
    queryKey: [...key, page],
    queryFn: async ({ signal }) => (await learningApi.questions(courseId, page, signal)).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const save = useMutation({
    mutationFn: async (content: string) => {
      if (teacher && editing !== undefined)
        await learningApi.answerStudent(courseId, editing, content);
      if (!teacher) await learningApi.askTeacher(courseId, content, category);
    },
    onSuccess: async () => {
      setValue('');
      setEditing(undefined);
      if (!teacher) setPage(1);
      await client.invalidateQueries({ queryKey: key });
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (value.trim() && !save.isPending) save.mutate(value.trim());
  };

  return (
    <BasicBlock width="100%" className="align-items-start" $gap={16}>
      <CardTitle>{teacher ? 'Запитання студентів' : 'Мої запитання викладачу'}</CardTitle>
      {questions.isPending && <TextBody>Завантажуємо запитання…</TextBody>}
      {questions.error && (
        <div role="alert" className="d-flex flex-column gap-2 align-items-start">
          <TextBody>
            {getErrorMessage(questions.error, 'Не вдалося завантажити запитання.')}
          </TextBody>
          <Button type="button" onClick={() => void questions.refetch()}>
            <TextBody>Спробувати ще раз</TextBody>
          </Button>
        </div>
      )}
      {questions.isSuccess && !questions.data.questions.length && (
        <TextBody>Запитань ще немає.</TextBody>
      )}
      <div className="d-flex flex-column gap-2 w-100">
        {questions.data?.questions.map((item) => (
          <article key={item.id} className="border rounded p-3">
            <TextBody $medium>{item.question}</TextBody>
            <TextBody>
              {questionCategories[item.category]}
              {teacher && ` – ${item.student_name}`}
            </TextBody>
            <TextBody>{item.answer || 'Очікує відповіді'}</TextBody>
            {teacher && (
              <Button
                type="button"
                $type="small"
                disabled={save.isPending}
                onClick={() => {
                  save.reset();
                  setEditing(item.id);
                  setValue(item.answer ?? '');
                }}
              >
                <TextBody>{item.answer ? 'Редагувати відповідь' : 'Відповісти'}</TextBody>
              </Button>
            )}
          </article>
        ))}
      </div>
      {(page > 1 || questions.data?.has_next) && (
        <div className="d-flex gap-2">
          <Button
            type="button"
            $type="small"
            disabled={page === 1 || save.isPending}
            onClick={() => {
              setEditing(undefined);
              if (teacher) setValue('');
              setPage(page - 1);
            }}
          >
            <TextBody>Попередня</TextBody>
          </Button>
          <Button
            type="button"
            $type="small"
            disabled={!questions.data?.has_next || save.isPending}
            onClick={() => {
              setEditing(undefined);
              if (teacher) setValue('');
              setPage(page + 1);
            }}
          >
            <TextBody>Наступна</TextBody>
          </Button>
        </div>
      )}
      {(!teacher || editing !== undefined) && (
        <form onSubmit={submit} className="d-flex flex-column align-items-start gap-2 w-100">
          {!teacher && (
            <span className="w-100 d-flex align-items-center gap-3">
              <TextBody $medium>Категорія:</TextBody>
              <Select
                value={category}
                onChange={(val) => setCategory(val)}
                options={Object.entries(questionCategories).map(([key, label]) => {
                  return {
                    label: label,
                    value: key,
                  };
                })}
                errorText={
                  Object.entries(questionCategories).length === 0 ? 'Немає доступних елементів' : ''
                }
              />
            </span>
          )}
          <div className="w-100 d-flex flex-column align-items-start gap-2">
            <TextBody $medium>{teacher ? 'Ваша відповідь' : 'Ваше запитання'}</TextBody>
            <Textarea value={value} setValue={(value) => setValue(String(value ?? ''))} />
          </div>
          <Button width="auto" type="submit" disabled={!value.trim() || save.isPending}>
            <TextBody>{teacher ? 'Зберегти відповідь' : 'Надіслати запитання'}</TextBody>
          </Button>
          {teacher && (
            <Button
              type="button"
              disabled={save.isPending}
              $type="small"
              onClick={() => {
                setEditing(undefined);
                setValue('');
                save.reset();
              }}
            >
              <TextBody>Скасувати</TextBody>
            </Button>
          )}
        </form>
      )}
      {save.error && (
        <TextBody role="alert">
          {getErrorMessage(save.error, 'Не вдалося зберегти зміни.')}
        </TextBody>
      )}
      {save.isSuccess && <TextBody role="status">Зміни збережено.</TextBody>}
    </BasicBlock>
  );
}
