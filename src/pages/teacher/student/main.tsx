import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CardTitle, TextBody } from '../../../assets/styles/typography';
import AppLayout from '../../../components/widgets/app/layout';
import { BasicBlock } from '../../../components/blocks';
import { Button } from '../../../components/button';
import { SimpleTable } from '../../../components/table';
import studentsTableMainCols from '../../../assets/shared/utils/table/student';
import { useTeacherStudents } from '../../../assets/shared/hooks/useTeacherStudents';
import { getErrorMessage } from '../../../assets/shared/utils/getErrorMessage';
import { InputTypeEnum } from '../../../assets/shared/constants/input';
import Input from '../../../components/input';

export default function MainStudentsPage() {
  const [searchValue, setSearchValue] = useState('');
  const navigate = useNavigate();
  const { data, error, isPending, isFetching, refetch } = useTeacherStudents();
  const search = searchValue.trim().toLocaleLowerCase('uk');
  const students =
    data?.students.filter(({ full_name, email }) =>
      `${full_name} ${email}`.toLocaleLowerCase('uk').includes(search)
    ) ?? [];

  return (
    <AppLayout loadingState={isPending}>
      <BasicBlock width="100%" className="align-items-start" $gap={16}>
        <CardTitle>Студенти ваших курсів</CardTitle>
        <Input
          type={InputTypeEnum.SEARCH}
          value={searchValue}
          setValue={(value) => setSearchValue(String(value ?? ''))}
          label="Пошук за ім’ям або email"
          placeholder="Почніть вводити ім’я або прізвище"
        />
        {(error || data?.incomplete) && (
          <div role="alert" className="d-flex flex-wrap gap-2">
            <TextBody>
              {getErrorMessage(error, 'Не вдалося завантажити студентів усіх курсів.')}
            </TextBody>
            <Button
              type="button"
              $type="small"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <TextBody>Оновити</TextBody>
            </Button>
          </div>
        )}
        {students.length > 0 && (
          <SimpleTable
            data={students}
            columns={studentsTableMainCols}
            showHeader
            getRowId={(student) => student.id}
            onRowClick={(student) => navigate(`/teacher/students/details?id=${student.id}`)}
          />
        )}
        {!error && !data?.incomplete && students.length === 0 && (
          <TextBody>
            {search
              ? 'За цим запитом студентів не знайдено.'
              : 'На ваші курси ще ніхто не записався.'}
          </TextBody>
        )}
      </BasicBlock>
    </AppLayout>
  );
}
