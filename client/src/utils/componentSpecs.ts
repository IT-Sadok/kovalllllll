import {
  ANTENNA_PURPOSES,
  BATTERY_CONNECTORS,
  COMPONENT_TYPES,
  MOUNT_PATTERNS,
  RADIO_BANDS,
  RADIO_PROTOCOLS,
  RECEIVER_PROTOCOLS,
  RF_CONNECTORS,
  VIDEO_SYSTEMS,
  type ComponentSpec,
  type ComponentType,
  type ProductCategory,
} from '../types';

export type SpecField =
  | { key: string; label: string; kind: 'number'; unit?: string; step?: number; optional?: boolean }
  | { key: string; label: string; kind: 'text'; placeholder?: string }
  | { key: string; label: string; kind: 'enum'; options: readonly string[]; optional?: boolean }
  | { key: string; label: string; kind: 'enumList'; options: readonly string[]; required?: boolean }
  | { key: string; label: string; kind: 'numberList'; options: readonly number[]; unit: string }
  | { key: string; label: string; kind: 'included' };

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  Frame: 'Frame',
  Motor: 'Motor',
  Propeller: 'Propeller',
  FlightController: 'Flight controller',
  Esc: 'ESC',
  Stack: 'Stack (FC + ESC)',
  Battery: 'Battery',
  VideoTransmitter: 'Video transmitter',
  Camera: 'Camera',
  Receiver: 'Receiver',
  Antenna: 'Antenna',
  Goggles: 'Goggles',
  Radio: 'Radio',
  Charger: 'Charger',
  Tool: 'Tool',
  ReadyToFly: 'Ready to fly',
  Accessory: 'Accessory',
};

export const toComponentType = (category: ProductCategory): ComponentType | null =>
  (COMPONENT_TYPES as readonly string[]).includes(category) ? (category as ComponentType) : null;

const OPTION_LABELS: Record<string, string> = {
  M9x9: '9×9 mm',
  M12x12: '12×12 mm',
  M16x16: '16×16 mm',
  M19x19: '19×19 mm',
  M20x20: '20×20 mm',
  M25_5x25_5: '25.5×25.5 mm',
  M30_5x30_5: '30.5×30.5 mm',
  DjiO3: 'DJI O3',
  DjiO4: 'DJI O4',
  HdZero: 'HDZero',
  Xt30: 'XT30',
  Xt60: 'XT60',
  Xt90: 'XT90',
  Xt150: 'XT150',
  Ec5: 'EC5',
  Bt20: 'BT2.0',
  Ph20: 'PH2.0',
  Ufl: 'U.FL',
  Mmcx: 'MMCX',
  Sma: 'SMA',
  RpSma: 'RP-SMA',
  Ipex4: 'IPEX 4 (MHF4)',
  Mcx: 'MCX',
  ExpressLrs: 'ExpressLRS',
  FrSky: 'FrSky',
  MultiProtocol: 'Multi-protocol',
  RadioControl: 'Radio control',
  Band24GHz: '2.4 GHz',
  Band900MHz: '900 MHz',
};

export const optionLabel = (option: string) => OPTION_LABELS[option] ?? option;

const boardMounts: SpecField = { key: 'mountPatterns', label: 'Mounting', kind: 'enumList', options: MOUNT_PATTERNS, required: true };
const cells = (key: string, label: string): SpecField => ({ key, label, kind: 'number', unit: 'S' });

const escFields: SpecField[] = [
  boardMounts,
  cells('minCells', 'Min cells'),
  cells('maxCells', 'Max cells'),
  { key: 'continuousCurrentA', label: 'Continuous current', kind: 'number', unit: 'A', step: 0.1, optional: true },
  { key: 'batteryConnector', label: 'Battery connector', kind: 'enum', options: BATTERY_CONNECTORS, optional: true },
];

export const SPEC_FIELDS: Record<ComponentType, SpecField[]> = {
  Frame: [
    { key: 'maxPropSizeInch', label: 'Max prop size', kind: 'number', unit: '"', step: 0.1 },
    { key: 'fcMountPatterns', label: 'FC/ESC mounting', kind: 'enumList', options: MOUNT_PATTERNS, required: true },
    { key: 'motorMountPatterns', label: 'Motor mounting', kind: 'enumList', options: MOUNT_PATTERNS },
    { key: 'cameraWidthMm', label: 'Camera width', kind: 'number', unit: 'mm', optional: true },
  ],
  Motor: [
    { key: 'statorSize', label: 'Stator size', kind: 'text', placeholder: '2207' },
    { key: 'kv', label: 'KV', kind: 'number' },
    { key: 'mountPattern', label: 'Mounting', kind: 'enum', options: MOUNT_PATTERNS },
    cells('minCells', 'Min cells'),
    cells('maxCells', 'Max cells'),
    { key: 'maxCurrentA', label: 'Max current', kind: 'number', unit: 'A', step: 0.1, optional: true },
    { key: 'shaftMm', label: 'Shaft', kind: 'number', unit: 'mm', step: 0.1, optional: true },
    { key: 'maxThrustGrams', label: 'Max thrust', kind: 'number', unit: 'g', optional: true },
  ],
  Propeller: [
    { key: 'diameterInch', label: 'Diameter', kind: 'number', unit: '"', step: 0.1 },
    { key: 'pitchInch', label: 'Pitch', kind: 'number', unit: '"', step: 0.1, optional: true },
    { key: 'bladeCount', label: 'Blades', kind: 'number', optional: true },
    { key: 'hubSizesMm', label: 'Hub', kind: 'numberList', options: [0.8, 1, 1.5, 2, 5], unit: 'mm' },
  ],
  FlightController: [
    boardMounts,
    cells('minCells', 'Min cells'),
    cells('maxCells', 'Max cells'),
  ],
  Esc: escFields,
  Stack: escFields,
  Battery: [
    cells('cells', 'Cells'),
    { key: 'capacityMah', label: 'Capacity', kind: 'number', unit: 'mAh' },
    { key: 'cRating', label: 'C rating', kind: 'number', unit: 'C', optional: true },
    { key: 'connector', label: 'Connector', kind: 'enum', options: BATTERY_CONNECTORS },
  ],
  VideoTransmitter: [
    { key: 'videoSystem', label: 'Video system', kind: 'enum', options: VIDEO_SYSTEMS },
    { key: 'antennaConnector', label: 'Antenna connector', kind: 'enum', options: RF_CONNECTORS, optional: true },
    { key: 'mountPatterns', label: 'Mounting', kind: 'enumList', options: MOUNT_PATTERNS },
    { key: 'includesCamera', label: 'Camera', kind: 'included' },
  ],
  Camera: [
    { key: 'videoSystem', label: 'Video system', kind: 'enum', options: VIDEO_SYSTEMS },
    { key: 'widthMm', label: 'Width', kind: 'number', unit: 'mm', optional: true },
  ],
  Receiver: [
    { key: 'protocol', label: 'Protocol', kind: 'enum', options: RECEIVER_PROTOCOLS },
    { key: 'bands', label: 'Frequency', kind: 'enumList', options: RADIO_BANDS },
  ],
  Antenna: [
    { key: 'connector', label: 'Connector', kind: 'enum', options: RF_CONNECTORS },
    { key: 'purpose', label: 'Used for', kind: 'enum', options: ANTENNA_PURPOSES, optional: true },
  ],
  Radio: [
    { key: 'protocol', label: 'Protocol', kind: 'enum', options: RADIO_PROTOCOLS },
    { key: 'bands', label: 'Frequency', kind: 'enumList', options: RADIO_BANDS },
  ],
};

export const emptySpec = (type: ComponentType): ComponentSpec => {
  const spec: Record<string, unknown> = { type };
  for (const field of SPEC_FIELDS[type]) {
    spec[field.key] = null;
    if (field.kind === 'text') spec[field.key] = '';
    if (field.kind === 'enumList' || field.kind === 'numberList') spec[field.key] = [];
  }
  return spec as ComponentSpec;
};

const isRequired = (field: SpecField): boolean => {
  if (field.kind === 'number' || field.kind === 'enum') return !field.optional;
  if (field.kind === 'enumList') return field.required === true;
  return field.kind !== 'numberList';
};

export const missingSpecFields = (type: ComponentType, values: Record<string, unknown>): SpecField[] =>
  SPEC_FIELDS[type].filter((field) => isRequired(field) && !hasValue(values[field.key]));

export const formatSpecValue = (field: SpecField, value: unknown): string => {
  if (value === null || value === undefined) return '—';
  if (field.kind === 'included') return value ? 'Included' : 'Not included';
  if (field.kind === 'enumList') return (value as string[]).map(optionLabel).join(', ') || '—';
  if (field.kind === 'numberList') return `${(value as number[]).join(' or ')} ${field.unit}`;
  if (field.kind === 'enum') return optionLabel(value as string);
  if (field.kind === 'number' && field.unit) {
    return ['"', 'S', 'C'].includes(field.unit) ? `${value}${field.unit}` : `${value} ${field.unit}`;
  }
  return String(value);
};

export const includesCamera = (spec?: ComponentSpec | null): boolean =>
  spec?.type === 'VideoTransmitter' && spec.includesCamera;

const hasValue = (value: unknown) =>
  value !== null && value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0);

const cellRange = ({ minCells, maxCells }: Record<string, unknown>) =>
  minCells === maxCells ? `${minCells}S` : `${minCells}–${maxCells}S`;

export const shortMounts = (value: string) => value.replaceAll(' mm,', ',');

export const specRows = (spec: ComponentSpec): [string, string][] => {
  const values = spec as Record<string, unknown>;
  return SPEC_FIELDS[spec.type]
    .filter((field) => field.key !== 'maxCells' && hasValue(values[field.key]))
    .map((field) =>
      field.key === 'minCells' ? ['Cells', cellRange(values)] : [field.label, formatSpecValue(field, values[field.key])],
    );
};

export const specParts = (spec: ComponentSpec, omit: string[] = []): { key: string; text: string }[] => {
  const values = spec as Record<string, unknown>;
  return SPEC_FIELDS[spec.type]
    .filter((field) => field.key !== 'maxCells' && !omit.includes(field.key) && hasValue(values[field.key]))
    .map((field) => {
      const value = values[field.key];
      if (field.key === 'minCells') return { key: 'cells', text: cellRange(values) };
      if (field.kind === 'included') return { key: field.key, text: value ? `With ${field.label.toLowerCase()}` : `No ${field.label.toLowerCase()}` };
      const text = formatSpecValue(field, value);
      const labelled = (field.kind === 'enumList' && field.key !== 'mountPatterns') || (field.kind === 'number' && !field.unit);
      return { key: field.key, text: labelled ? `${field.label} ${text}` : text };
    });
};

export const specSummary = (spec: ComponentSpec, omit: string[] = []): string =>
  specParts(spec, omit).map(({ text }) => text).join(' · ');
