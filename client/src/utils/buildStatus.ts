import type { useBuild } from '../hooks/useBuild';
import { formatMoney } from './money';

type Build = ReturnType<typeof useBuild>;

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const buildStatus = ({ check, isFetching, isError, problems, warnings, missingSlots, coreSlots, stateOf }: Build): string => {
  if (isError && !check) return 'Your build couldn’t be checked';
  if (isFetching) return 'Checking…';
  if (problems.length > 0) return `${plural(problems.length, 'problem')} to fix`;
  if (missingSlots.length > 0) return `${plural(missingSlots.length, 'core part')} to go`;
  if (coreSlots.some((slot) => stateOf(slot) === 'unknown')) return 'Some core parts couldn’t be checked';
  if (warnings.length > 0) return `Compatible, ${plural(warnings.length, 'thing')} to check`;
  return 'No problems found';
};

export const buildTotal = ({ check, isError }: Build): string => {
  if (check) return formatMoney(check.totalPrice);
  return isError ? 'No total' : '…';
};
