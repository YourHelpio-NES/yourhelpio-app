import type { ColumnDef } from '@tanstack/react-table';
import type { TeacherStudentWithCourses } from '../../hooks/useTeacherStudents';
import { TextBody } from '../../../styles/typography';
import { CopyBtn } from './student-topic-column';
import { CopyIcon } from '../../../images/icons/copy-icon';
import showToast from '../../../../components/toast/show';
import { ToastTypeEnum } from '../../constants/custom-toast';

const studentsTableMainCols: ColumnDef<TeacherStudentWithCourses>[] = [
  {
    accessorKey: 'full_name',
    header: 'Ім’я / Прізвище студента',
    cell: ({ row }) => (
      <TextBody $medium>
        {row.index + 1}. {row.original.full_name}
      </TextBody>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) => <CopyCell value={row.original.email} />,
  },
  {
    accessorKey: 'courses',
    header: 'Курси',
    cell: ({ row }) => (
      <TextBody>{row.original.courses.map(({ title }) => title).join(', ')}</TextBody>
    ),
  },
];

export default studentsTableMainCols;

export function CopyCell({
  value,
  successResultText = 'Пошту успішно скопійовано',
  errorResultText = 'Не вдалося скопіювати пошту',
  isBolder = false,
}: {
  value: string;
  successResultText?: string;
  errorResultText?: string;
  isBolder?: boolean;
}) {
  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    try {
      await navigator.clipboard.writeText(value);
      showToast(ToastTypeEnum.SUCCESS, successResultText);
    } catch {
      showToast(ToastTypeEnum.ERROR, errorResultText);
    }
  };

  return (
    <span className="d-flex align-items-center gap-2">
      <TextBody $medium={isBolder}>{value}</TextBody>

      <CopyBtn
        type="button"
        aria-label="Скопіювати значення"
        title="Скопіювати значення"
        onClick={handleCopy}
      >
        <CopyIcon />
      </CopyBtn>
    </span>
  );
}
