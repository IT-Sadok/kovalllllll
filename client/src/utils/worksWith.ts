import type { ComponentSpec, ComponentType } from '../types';
import { shortMounts, specRows } from './componentSpecs';

export const WORKS_WITH: Record<ComponentType, ComponentType[]> = {
  Frame: ['Motor', 'Propeller', 'Stack'],
  Motor: ['Frame', 'Propeller', 'Battery'],
  Propeller: ['Motor', 'Frame'],
  FlightController: ['Frame', 'Esc', 'Battery'],
  Esc: ['Frame', 'Motor', 'Battery'],
  Stack: ['Frame', 'Motor', 'Battery'],
  Battery: ['Motor', 'Esc', 'Stack'],
  VideoTransmitter: ['Camera', 'Antenna', 'Frame'],
  Camera: ['VideoTransmitter', 'Frame'],
  Receiver: ['Radio'],
  Antenna: ['VideoTransmitter'],
  Radio: ['Receiver'],
};

type SharedRows = Partial<Record<ComponentType, { row: string; text: string }>>;

const mounting = { row: 'Mounting', text: 'mounting' };
const battery = { row: 'Cells', text: 'battery' };
const videoSystem = { row: 'Video system', text: 'video' };
const boardRows: SharedRows = { Frame: mounting, Battery: battery };

const SHARED_ROWS: Partial<Record<ComponentType, SharedRows>> = {
  Frame: {
    Motor: { row: 'Motor mounting', text: 'motor mounting' },
    Propeller: { row: 'Max prop size', text: 'max prop size' },
    Stack: { row: 'FC/ESC mounting', text: 'mounting' },
    FlightController: { row: 'FC/ESC mounting', text: 'mounting' },
    Esc: { row: 'FC/ESC mounting', text: 'mounting' },
  },
  Motor: { Frame: mounting, Battery: battery, Propeller: { row: 'Shaft', text: 'shaft' } },
  Propeller: { Frame: { row: 'Diameter', text: 'props' }, Motor: { row: 'Hub', text: 'hub' } },
  Stack: boardRows,
  FlightController: boardRows,
  Esc: boardRows,
  Battery: { Motor: battery, Stack: battery, FlightController: battery, Esc: battery },
  VideoTransmitter: { Camera: videoSystem, Antenna: { row: 'Antenna connector', text: 'connector' } },
  Camera: { VideoTransmitter: videoSystem },
  Antenna: { VideoTransmitter: { row: 'Connector', text: 'connector' } },
  Receiver: { Radio: { row: 'Protocol', text: 'protocol' } },
  Radio: { Receiver: { row: 'Protocol', text: 'protocol' } },
};

export const sharedSpec = (part: ComponentSpec, checkedWith: ComponentType): string | null => {
  const shared = SHARED_ROWS[part.type]?.[checkedWith];
  const value = shared && specRows(part).find(([label]) => label === shared.row)?.[1];
  return value ? `${shortMounts(value)} ${shared.text}` : null;
};
