import { useEffect } from 'react';
import { COLORS } from '../../../../../assets/styles/colors';
import { useCourseCreate } from '../../../../../assets/shared/hooks/useCourseCreate';
import { TextBody } from '../../../../../assets/styles/typography';
import { BasicBlock } from '../../../../../components/blocks';

export default function StudentsStep() {
  const { setStepValid } = useCourseCreate();

  useEffect(() => {
    setStepValid(2, true);
  }, [setStepValid]);

  return (
    <BasicBlock className="align-items-start" $gap={16}>
      <TextBody $label>Як студенти приєднаються до курсу</TextBody>
      <TextBody>
        Після створення курсу система автоматично згенерує унікальний код запрошення. Студенти
        зможуть знайти курс за назвою або ввести цей код у розділі "Пошук курсів" і самостійно
        приєднатися.
      </TextBody>
      <TextBody $color={COLORS.secondary}>
        Код запрошення буде показано на наступному кроці, одразу після створення курсу — ви зможете
        скопіювати й надіслати його студентам будь-яким зручним способом.
      </TextBody>
    </BasicBlock>
  );
}
