import type { ProductAttribute, ProductCategory } from '../types';

const MAX_FACTS = 2;
const MAX_LENGTH = 34;

const FACTS: Partial<Record<ProductCategory, { label: string; names: RegExp }[]>> = {
  Goggles: [
    { label: 'Resolution', names: /^(screen |display )?resolution$|^live view quality$/i },
    { label: 'View angle', names: /field of view|\bfov\b|^view angle/i },
    { label: 'Screen', names: /^(screen|display)( size)?$|^display screen$/i },
    { label: 'Runtime', names: /runtime|battery life/i },
    { label: 'Battery', names: /battery$/i },
    { label: 'Power', names: /power supply|power input|input (voltage|power)|^battery support/i },
    { label: 'Video', names: /^video transmission|^fpv system$/i },
    { label: 'Size', names: /^(dimensions|size)/i },
  ],
  Charger: [
    { label: 'Power', names: /^(max\.?(imum)? )?charg(e|ing) power/i },
    { label: 'Current', names: /^(max\.?(imum)? )?charg(e|ing) (current|range)/i },
    { label: 'Input', names: /^(dc )?input( voltage)?/i },
    { label: 'Output', names: /^(power )?output( power| voltage)?$/i },
    { label: 'Size', names: /^(dimensions|size)/i },
  ],
  ReadyToFly: [
    { label: 'Weight', names: /^(takeoff|take-off|all-?up) weight/i },
    { label: 'Battery', names: /^recommended battery|^battery( type)?$/i },
    { label: 'Motors', names: /^motors?$/i },
    { label: 'Props', names: /^prop(eller)?s?$/i },
    { label: 'Wheelbase', names: /wheelbase|diagonal distance/i },
    { label: 'Receiver', names: /^receiver/i },
  ],
};

const clean = (value: string) =>
  value
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^approx(imately|\.)?\s*/i, '')
    .replace(/\s+(motors|propellers)$/i, '')
    .split(', ')[0]
    .trim();

export const keyFacts = (category: ProductCategory, attributes: ProductAttribute[] = []): { label: string; value: string }[] => {
  const facts = (FACTS[category] ?? []).flatMap(({ label, names }) => {
    const match = attributes.find(({ name }) => names.test(name));
    const value = match ? clean(match.value) : '';
    return /^\w/.test(value) ? [{ label, value }] : [];
  });
  const fits = ({ label, value }: { label: string; value: string }) => label.length + value.length <= MAX_LENGTH;

  return [...facts.filter(fits), ...facts.filter((fact) => !fits(fact))].slice(0, MAX_FACTS);
};
