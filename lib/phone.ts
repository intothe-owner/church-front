/**
 * 문자열에서 숫자만 추출 (API 전송용)
 */
export const stripPhoneNumber = (value: string): string => {
  return value.replace(/[^0-9]/g, '');
};

/**
 * 입력값에 자동으로 하이픈(-) 추가
 * - 010-1234-5678 (11자리)
 * - 010-123-4567 / 051-123-4567 (10자리)
 * - 02-1234-5678 / 02-123-4567 (서울 지역번호)
 */
export const formatPhoneNumber = (value: string): string => {
  const numbers = stripPhoneNumber(value);

  // 서울(02) 번호 처리
  if (numbers.startsWith('02')) {
    const trimmed = numbers.slice(0, 10);
    if (trimmed.length <= 2) return trimmed;
    if (trimmed.length <= 5) return `${trimmed.slice(0, 2)}-${trimmed.slice(2)}`;
    if (trimmed.length <= 9) {
      return `${trimmed.slice(0, 2)}-${trimmed.slice(2, 5)}-${trimmed.slice(5)}`;
    }
    return `${trimmed.slice(0, 2)}-${trimmed.slice(2, 6)}-${trimmed.slice(6)}`;
  }

  // 휴대폰(010 등) 및 일반 지역번호 처리
  const trimmed = numbers.slice(0, 11);
  if (trimmed.length <= 3) return trimmed;
  if (trimmed.length <= 6) return `${trimmed.slice(0, 3)}-${trimmed.slice(3)}`;
  if (trimmed.length <= 10) {
    return `${trimmed.slice(0, 3)}-${trimmed.slice(3, 6)}-${trimmed.slice(6)}`;
  }
  return `${trimmed.slice(0, 3)}-${trimmed.slice(3, 7)}-${trimmed.slice(7)}`;
};