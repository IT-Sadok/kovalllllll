import type { CompatibilityIssue, ComponentSpec, ComponentType } from '../types';
import { specRows } from './componentSpecs';
import { SLOT_NAMES, inSentence } from './specLabel';

const COMPARED_FIELDS: Record<string, [string, string]> = {
  motor_mount: ['Mounting', 'Motor mounting'],
  stack_mount: ['Mounting', 'FC/ESC mounting'],
  prop_too_large: ['Diameter', 'Max prop size'],
  battery_cells: ['Cells', 'Cells'],
  video_system: ['Video system', 'Video system'],
  radio_protocol: ['Protocol', 'Protocol'],
  radio_band: ['Frequency', 'Frequency'],
  prop_hub: ['Hub', 'Shaft'],
};

const valueOf = (spec: ComponentSpec, name: string) =>
  specRows(spec).find(([label]) => label === name)?.[1].replaceAll(' mm', '');

export const comparedValues = (
  issue: CompatibilityIssue,
  first?: ComponentSpec | null,
  second?: ComponentSpec | null,
): [string, string] | null => {
  const fields = COMPARED_FIELDS[issue.code];
  if (!fields || !first || !second) return null;
  const a = valueOf(first, fields[0]);
  const b = valueOf(second, fields[1]);
  return a && b ? [a, b] : null;
};

export const issueHeadline = (issue: CompatibilityIssue, slot?: ComponentType, other?: ComponentType): string => {
  switch (issue.code) {
    case 'motor_mount':
      return 'These motors don’t bolt on to the frame';
    case 'stack_mount':
      return slot ? `This ${inSentence(SLOT_NAMES[slot])} doesn’t mount on the frame` : issue.message;
    case 'prop_too_large':
      return 'These props are too big for the frame';
    case 'prop_hub':
      return 'These props don’t fit the motor shaft';
    case 'battery_cells':
      return other ? `This battery’s voltage doesn’t suit the ${inSentence(SLOT_NAMES[other])}` : issue.message;
    case 'video_system':
      return 'The camera and video transmitter use different systems';
    case 'radio_protocol':
      return 'The radio and receiver use different protocols';
    case 'radio_band':
      return 'The radio and receiver use different frequencies';
    case 'antenna_purpose':
      return 'This antenna is for radio control, not for video';
    default:
      return issue.message;
  }
};
