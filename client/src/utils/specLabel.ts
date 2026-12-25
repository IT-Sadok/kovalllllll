import type { ComponentSpec, ComponentType, MountPattern, ProductCategory } from '../types';
import { optionLabel } from './componentSpecs';

export interface LabelValue {
  field: string;
  text: string;
  title?: string;
}

export interface SpecLabelData {
  main: LabelValue;
  caption: string;
  details: LabelValue[];
}

export const CATEGORY_PLURALS: Record<ProductCategory, string> = {
  Frame: 'Frames',
  Motor: 'Motors',
  Propeller: 'Propellers',
  FlightController: 'Flight controllers',
  Esc: 'ESCs',
  Stack: 'Stacks',
  Battery: 'Batteries',
  VideoTransmitter: 'Video transmitters',
  Camera: 'Cameras',
  Receiver: 'Receivers',
  Antenna: 'Antennas',
  Goggles: 'Goggles',
  Radio: 'Radios',
  Charger: 'Chargers',
  Tool: 'Tools',
  ReadyToFly: 'Ready to fly',
  Accessory: 'Accessories',
};

export const SLOT_NAMES: Record<ComponentType, string> = {
  Frame: 'Frame',
  Motor: 'Motors',
  Propeller: 'Props',
  FlightController: 'Flight controller',
  Esc: 'ESC',
  Stack: 'Stack',
  Battery: 'Battery',
  VideoTransmitter: 'Video transmitter',
  Camera: 'Camera',
  Receiver: 'Receiver',
  Antenna: 'Antenna',
  Radio: 'Radio',
};

export const thisPart = (type: ComponentType) =>
  `${type === 'Motor' || type === 'Propeller' ? 'these' : 'this'} ${inSentence(SLOT_NAMES[type])}`;

export const inSentence = (name: string) => (name === 'ESC' || name === 'ESCs' ? name : name.toLowerCase());

const cellRange = (min: number, max: number) => (min === max ? `${min}S` : `${min}–${max}S`);

const size = (pattern: MountPattern) => optionLabel(pattern).replace(' mm', '');

const mounts = (field: string, patterns: MountPattern[], what: string): LabelValue[] =>
  patterns.length === 0
    ? []
    : [{
        field,
        text: `${size(patterns[0])}${patterns.length > 1 ? ` +${patterns.length - 1}` : ''} ${what}`,
        title: `${patterns.map(size).join(' or ')} mm ${what} mounting`,
      }];

const boardMounts = (patterns: MountPattern[]): LabelValue[] => {
  if (patterns.length === 0) return [];
  if (patterns.length === 1) return [{ field: 'mountPatterns', text: optionLabel(patterns[0]) }];
  return [{
    field: 'mountPatterns',
    text: `${size(patterns[0])} +${patterns.length - 1}`,
    title: `${patterns.map(size).join(' or ')} mm mounting`,
  }];
};

const mountCaption = (patterns: MountPattern[]) => {
  if (patterns.length === 1) return 'mm mounting';
  if (patterns.length === 2) return `or ${size(patterns[1])}`;
  return `mm, +${patterns.length - 1} more`;
};

const optional = (field: string, value: unknown, text: string): LabelValue[] =>
  value === null || value === undefined ? [] : [{ field, text }];

export const specLabel = (spec: ComponentSpec): SpecLabelData => {
  switch (spec.type) {
    case 'Frame':
      return {
        main: { field: 'maxPropSizeInch', text: `${spec.maxPropSizeInch}"` },
        caption: 'max prop size',
        details: [
          ...mounts('motorMountPatterns', spec.motorMountPatterns, 'motors'),
          ...mounts('fcMountPatterns', spec.fcMountPatterns, 'stack'),
        ],
      };
    case 'Motor':
      return {
        main: { field: 'statorSize', text: spec.statorSize },
        caption: `${spec.kv} KV`,
        details: [
          { field: 'mountPattern', text: optionLabel(spec.mountPattern) },
          { field: 'cells', text: cellRange(spec.minCells, spec.maxCells) },
        ],
      };
    case 'Propeller':
      return {
        main: { field: 'diameterInch', text: `${spec.diameterInch}"` },
        caption: spec.pitchInch === null ? 'diameter' : `${spec.pitchInch}" pitch`,
        details: [
          ...(spec.hubSizesMm.length > 0 ? [{ field: 'hubSizesMm', text: `${spec.hubSizesMm.join('/')} mm hub` }] : []),
          ...optional('bladeCount', spec.bladeCount, `${spec.bladeCount} blades`),
        ],
      };
    case 'FlightController':
      return {
        main: { field: 'mountPatterns', text: size(spec.mountPatterns[0]) },
        caption: mountCaption(spec.mountPatterns),
        details: [{ field: 'cells', text: cellRange(spec.minCells, spec.maxCells) }],
      };
    case 'Esc':
    case 'Stack': {
      const details: LabelValue[] = [{ field: 'cells', text: cellRange(spec.minCells, spec.maxCells) }];
      return spec.continuousCurrentA === null
        ? { main: { field: 'mountPatterns', text: size(spec.mountPatterns[0]) }, caption: mountCaption(spec.mountPatterns), details }
        : {
            main: { field: 'continuousCurrentA', text: `${spec.continuousCurrentA} A` },
            caption: 'per motor',
            details: [...boardMounts(spec.mountPatterns), ...details],
          };
    }
    case 'Battery':
      return {
        main: { field: 'cells', text: `${spec.cells}S` },
        caption: `${spec.capacityMah} mAh`,
        details: [
          { field: 'connector', text: optionLabel(spec.connector) },
          ...optional('cRating', spec.cRating, `${spec.cRating}C`),
        ],
      };
    case 'VideoTransmitter':
      return {
        main: { field: 'videoSystem', text: optionLabel(spec.videoSystem) },
        caption: spec.includesCamera ? 'with camera' : 'video system',
        details: [
          ...(spec.antennaConnector ? [{ field: 'antennaConnector', text: optionLabel(spec.antennaConnector) }] : []),
          ...boardMounts(spec.mountPatterns),
        ],
      };
    case 'Camera':
      return {
        main: { field: 'videoSystem', text: optionLabel(spec.videoSystem) },
        caption: 'video system',
        details: optional('widthMm', spec.widthMm, `${spec.widthMm} mm wide`),
      };
    case 'Antenna':
      return { main: { field: 'connector', text: optionLabel(spec.connector) }, caption: 'connector', details: spec.purpose ? [{ field: 'purpose', text: optionLabel(spec.purpose) }] : [] };
    case 'Receiver':
    case 'Radio':
      return {
        main: { field: 'protocol', text: spec.protocol === 'MultiProtocol' ? 'Multi' : optionLabel(spec.protocol) },
        caption: 'radio protocol',
        details: spec.bands.map((band) => ({ field: 'bands', text: optionLabel(band) })),
      };
  }
};
