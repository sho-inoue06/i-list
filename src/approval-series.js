export const normalizeNumber = (v) => String(v ?? '').replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).trim();

export const matchApprovalNumber = (number) => /^E\d+\*(\d+[A-Z]*)R(\d{2})\/\d{2}\*\d+\*\d{2}$/.exec(number);
export const matchRegulationId = (id) => /^R(\d+[A-Z]*)-(\d{2})$/.exec(id);

export function approvalSeriesLabel(regulationId, approvalNumber) {
  const reg = matchRegulationId(normalizeNumber(regulationId));
  const approval = matchApprovalNumber(normalizeNumber(approvalNumber));
  if (!reg || !approval || reg[1] !== approval[1] || reg[2] === approval[2]) return '';
  if (Number(approval[2]) > Number(reg[2])) return `${approval[2]}で取得`;
  return '⚠️認可番号を確認してください(旧シリーズが入っています)';
}
