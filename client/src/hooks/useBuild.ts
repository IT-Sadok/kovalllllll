import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { checkBuild } from '../api/builds';
import { getProduct } from '../api/products';
import { BUILD_SLOTS, buildItems, useBuilderStore } from '../store/builderStore';
import type { BuildItem, CompatibilityIssue, ComponentType, Product } from '../types';
import { includesCamera } from '../utils/componentSpecs';

export type StationState = 'empty' | 'ok' | 'warning' | 'unknown' | 'error';

export type LinkState = 'open' | 'solid' | 'broken';

export interface BuildIssue extends CompatibilityIssue {
  slot: ComponentType;
  otherSlot?: ComponentType;
}

export const CONTROL_SLOTS: ComponentType[] = ['Receiver', 'Radio'];
export const VIDEO_SLOTS: ComponentType[] = ['Camera', 'VideoTransmitter', 'Antenna'];

type BuildParts = Partial<Record<ComponentType, BuildItem>>;

export const useBuild = (candidate?: BuildParts) => {
  const savedParts = useBuilderStore((state) => state.parts);
  const parts = candidate ?? savedParts;
  const items = buildItems(parts);

  const { data: check, isFetching, isPlaceholderData, isError, error } = useQuery({
    queryKey: ['build-check', items],
    queryFn: () => checkBuild(items),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  });

  const slots = BUILD_SLOTS.filter((slot) => parts[slot]);
  const results = useQueries({
    queries: slots.map((slot) => ({
      queryKey: ['product', parts[slot]!.productId],
      queryFn: () => getProduct(parts[slot]!.productId),
    })),
  });
  const products: Partial<Record<ComponentType, Product>> = Object.fromEntries(
    slots.map((slot, index) => [slot, results[index].data]),
  );

  const cameraIncluded = includesCamera(products.VideoTransmitter?.spec);

  const slotOf = (productId?: string) => slots.find((slot) => parts[slot]!.productId === productId);

  const issues = (items.length > 0 && check ? check.issues : []).flatMap((issue): BuildIssue[] => {
    const slot = slotOf(issue.productIds[0]);
    return slot ? [{ ...issue, slot, otherSlot: slotOf(issue.productIds[1]) }] : [];
  });
  const problems = issues.filter((issue) => issue.severity === 'Error');
  const warnings = issues.filter((issue) => issue.severity === 'Warning');

  const separateBoards = !parts.Stack && (parts.FlightController || parts.Esc);
  const boards = (['Stack', 'FlightController', 'Esc'] as ComponentType[]).filter((slot) =>
    separateBoards ? slot !== 'Stack' : slot === 'Stack' || parts[slot]);
  const coreSlots: ComponentType[] = ['Frame', 'Motor', 'Propeller', ...boards, 'Battery'];

  const stateOf = (slot: ComponentType): StationState => {
    if (!parts[slot]) return slot === 'Camera' && cameraIncluded ? 'ok' : 'empty';
    if (!check) return 'unknown';
    if (problems.some((issue) => issue.slot === slot)) return 'error';
    const unchecked = issues.some(({ code, ...issue }) =>
      ((code === 'missing_spec' || code === 'prop_hub_unknown' || code === 'antenna_purpose_unknown') && issue.slot === slot) ||
      (code === 'motor_mount_unknown' && issue.otherSlot === slot) ||
      ((code === 'radio_protocol_unknown' || code === 'radio_band_unknown') && (issue.slot === slot || issue.otherSlot === slot)));
    if (unchecked) return 'unknown';
    return warnings.some((issue) => issue.slot === slot) ? 'warning' : 'ok';
  };

  const linkBetween = (first: ComponentType, second: ComponentType): LinkState => {
    const conflict = problems.some((issue) =>
      (issue.slot === first && issue.otherSlot === second) || (issue.slot === second && issue.otherSlot === first));
    if (conflict) return 'broken';
    const states = [stateOf(first), stateOf(second)];
    return states.includes('empty') || states.includes('unknown') ? 'open' : 'solid';
  };

  return {
    parts,
    items,
    products,
    cameraIncluded,
    check: items.length > 0 ? check : undefined,
    isFetching,
    isPlaceholderData,
    isError,
    error,
    issues,
    problems,
    warnings,
    notes: (items.length > 0 && check ? check.issues : []).filter((issue) => issue.severity === 'Info'),
    coreSlots,
    unavailable: slots.filter((_, index) => results[index].isError),
    missingSlots: coreSlots.filter((slot) => !parts[slot]),
    stateOf,
    linkBetween,
  };
};
