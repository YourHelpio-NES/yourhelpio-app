import { useState } from 'react';
import { FilterTypesFaq } from '../../assets/shared/constants/faq-types';
import { COLORS } from '../../assets/styles/colors';
import { SmallText, TextBody } from '../../assets/styles/typography';
import { BasicBlock } from '../../components/blocks';
import { Button } from '../../components/button';
import { LinkTitle } from '../../components/title-section';
import AppLayout from '../../components/widgets/app/layout';
import { InputTypeEnum } from '../../assets/shared/constants/input';
import Input from '../../components/input';

const questions = [
  {
    type: FilterTypesFaq.PRACTICE,
    question: 'Як запросити студентів на курс?',
    answer:
      'Відкрийте огляд курсу, натисніть «Скопіювати посилання» та надішліть його студентам. Після приєднання студент з’явиться у вкладці «Студенти».',
  },
  {
    type: FilterTypesFaq.PRACTICE,
    question: 'Як додати навчальні матеріали?',
    answer:
      'У вкладці «Матеріали» виберіть PDF або DOCX і натисніть «Завантажити файл». Натисніть «Оновити матеріали», щоб перевірити стан індексації.',
  },
  {
    type: FilterTypesFaq.THEORY,
    question: 'Як формуються запропоновані теми?',
    answer:
      'Після індексації файла AI аналізує матеріал. Натисніть «Оновити пропозиції». Ви можете відредагувати назву, схвалити або відхилити пропозицію.',
  },
  {
    type: FilterTypesFaq.CLARIFICATION,
    question: 'Де переглянути прогрес студентів?',
    answer:
      'Вкладка «Аналітика» показує прогрес за курсом. Щоб переглянути дані окремого студента, відкрийте вкладку «Студенти» та виберіть його зі списку.',
  },
];

export default function FaqTeacherPage() {
  const [filter, setFilter] = useState(FilterTypesFaq.ALL);
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase('uk');
  const results = questions.filter(
    ({ type, question, answer }) =>
      (filter === FilterTypesFaq.ALL || type === filter) &&
      `${question} ${answer}`.toLocaleLowerCase('uk').includes(query)
  );

  return (
    <AppLayout>
      <BasicBlock width="100%" className="align-items-start" $gap={24}>
        <LinkTitle firstTitle="Часті запитання (FAQ)" />

        <Input
          type={InputTypeEnum.SEARCH}
          value={search}
          setValue={(value) => setSearch(String(value ?? ''))}
          label="Пошук за запитанням"
          placeholder="Почніть вводити своє запитання"
        />
        <div className="d-flex flex-wrap gap-1">
          {Object.values(FilterTypesFaq).map((type) => (
            <Button
              type="button"
              $type="small"
              key={type}
              aria-pressed={filter === type}
              $bgColor={filter === type ? COLORS.secondary : 'transparent'}
              $txtColor={filter === type ? COLORS.lighterBg : COLORS.text}
              $brColor={COLORS.secondary}
              onClick={() => setFilter(type)}
            >
              <SmallText>{type}</SmallText>
            </Button>
          ))}
        </div>
        <BasicBlock width="100%" $gap={8}>
          {results.map(({ question, answer }) => (
            <details key={question} className="border rounded p-3">
              <summary>{question}</summary>
              <TextBody className="mt-2">{answer}</TextBody>
            </details>
          ))}
          {results.length === 0 && <TextBody>Запитань за цим пошуком немає.</TextBody>}
        </BasicBlock>
      </BasicBlock>
    </AppLayout>
  );
}
