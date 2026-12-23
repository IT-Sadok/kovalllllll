import type { ComponentSpec, ComponentType } from '../types';
import { shortMounts, specRows } from './componentSpecs';
import { specLabel } from './specLabel';

export interface ProductFact {
  label: string;
  value: string | null;
}

interface FactField {
  field: string;
  row: string;
  label: string;
}

const boardFacts: FactField[] = [
  { field: 'mountPatterns', row: 'Mounting', label: 'mounting' },
  { field: 'cells', row: 'Cells', label: 'battery' },
  { field: 'continuousCurrentA', row: 'Continuous current', label: 'per motor' },
  { field: 'batteryConnector', row: 'Battery connector', label: 'battery plug' },
];

const radioFacts: FactField[] = [{ field: 'bands', row: 'Frequency', label: 'frequency' }];

const FACTS: Record<ComponentType, FactField[]> = {
  Frame: [
    { field: 'motorMountPatterns', row: 'Motor mounting', label: 'motor mounting' },
    { field: 'fcMountPatterns', row: 'FC/ESC mounting', label: 'FC and ESC mounting' },
    { field: 'cameraWidthMm', row: 'Camera width', label: 'camera width' },
  ],
  Motor: [
    { field: 'mountPattern', row: 'Mounting', label: 'mounting' },
    { field: 'cells', row: 'Cells', label: 'battery' },
    { field: 'shaftMm', row: 'Shaft', label: 'prop shaft' },
    { field: 'maxThrustGrams', row: 'Max thrust', label: 'max thrust' },
  ],
  Propeller: [
    { field: 'hubSizesMm', row: 'Hub', label: 'hub' },
    { field: 'bladeCount', row: 'Blades', label: 'blades' },
  ],
  FlightController: boardFacts.slice(0, 2),
  Esc: boardFacts,
  Stack: boardFacts,
  Battery: [
    { field: 'connector', row: 'Connector', label: 'plug' },
    { field: 'cRating', row: 'C rating', label: 'discharge rating' },
  ],
  VideoTransmitter: [
    { field: 'antennaConnector', row: 'Antenna connector', label: 'antenna connector' },
    { field: 'mountPatterns', row: 'Mounting', label: 'mounting' },
  ],
  Camera: [{ field: 'widthMm', row: 'Width', label: 'width' }],
  Receiver: radioFacts,
  Radio: radioFacts,
  Antenna: [{ field: 'purpose', row: 'Used for', label: 'used for' }],
};

export const productFacts = (spec: ComponentSpec): ProductFact[] => {
  const values = new Map(specRows(spec));
  return FACTS[spec.type]
    .filter(({ field }) => field !== specLabel(spec).main.field)
    .map(({ row, label }) => ({ label, value: shortMounts(values.get(row) ?? '') || null }));
};
