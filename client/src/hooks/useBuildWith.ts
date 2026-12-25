import { BUILD_SLOTS, DEFAULT_QUANTITY, useBuilderStore } from '../store/builderStore';
import type { ComponentType, Product } from '../types';
import { WORKS_WITH } from '../utils/worksWith';
import { useBuild, type BuildIssue } from './useBuild';

export const useBuildWith = (product?: Product, slot?: ComponentType | null) => {
  const saved = useBuilderStore((state) => state.parts);
  const candidate = product && slot
    ? { ...saved, [slot]: { productId: product.id, quantity: saved[slot]?.quantity ?? DEFAULT_QUANTITY[slot] ?? 1 } }
    : {};
  const build = useBuild(candidate);

  const otherOf = (issue: BuildIssue) => (issue.slot === slot ? issue.otherSlot : issue.slot);
  const issues = build.issues.filter((issue) => issue.slot === slot || issue.otherSlot === slot);
  const problems = issues.filter((issue) => issue.severity === 'Error');

  const isRelated = (other: ComponentType) => {
    if (!slot || other === slot || !saved[other]) return false;
    return WORKS_WITH[slot].includes(other) || problems.some((issue) => otherOf(issue) === other);
  };

  return { build, issues, problems, otherOf, relatedSlots: BUILD_SLOTS.filter(isRelated) };
};
