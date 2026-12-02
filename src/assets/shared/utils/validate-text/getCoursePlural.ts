const getCoursePlural = (count: number): string => {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return 'курсів';
  }

  if (lastDigit === 1) {
    return 'курс';
  }

  if (lastDigit >= 2 && lastDigit <= 4) {
    return 'курси';
  }

  return 'курсів';
};

export default getCoursePlural;
