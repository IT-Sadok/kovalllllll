import { PRODUCT_CATEGORIES, type ProductCategory, type ProductFilters } from '../types';
import { CATEGORY_LABELS, optionLabel } from './componentSpecs';

export type SpecFilter = 'cells' | 'mountPattern' | 'videoSystem' | 'kv' | 'propSize' | 'capacity' | 'batteryConnector' | 'protocol' | 'rfConnector' | 'antennaPurpose';

export interface SpecFilterForm {
  cells: string;
  mountPattern: string;
  videoSystem: string;
  kvMin: string;
  kvMax: string;
  propSizeInch: string;
  capacityMin: string;
  capacityMax: string;
  batteryConnector: string;
  protocol: string;
  rfConnector: string;
  antennaPurpose: string;
}

export interface CatalogFilterForm extends SpecFilterForm {
  name: string;
  minPrice: string;
  maxPrice: string;
  category: ProductCategory | '';
  manufacturer: string;
  inStock: 'true' | '';
  fits: 'true' | '';
  worksWith: string;
}

export const EMPTY_FILTERS: CatalogFilterForm = {
  name: '', minPrice: '', maxPrice: '', category: '', manufacturer: '', inStock: '', fits: '', worksWith: '',
  cells: '', mountPattern: '', videoSystem: '', kvMin: '', kvMax: '', propSizeInch: '',
  capacityMin: '', capacityMax: '', batteryConnector: '', protocol: '', rfConnector: '', antennaPurpose: '',
};

export const CATEGORY_SPEC_FILTERS: Partial<Record<ProductCategory, SpecFilter[]>> = {
  Frame: ['propSize', 'mountPattern'],
  Motor: ['kv', 'cells', 'mountPattern'],
  Propeller: ['propSize'],
  FlightController: ['cells', 'mountPattern'],
  Esc: ['cells', 'mountPattern', 'batteryConnector'],
  Stack: ['cells', 'mountPattern', 'batteryConnector'],
  Battery: ['cells', 'capacity', 'batteryConnector'],
  VideoTransmitter: ['videoSystem', 'rfConnector', 'mountPattern'],
  Camera: ['videoSystem'],
  Receiver: ['protocol'],
  Antenna: ['antennaPurpose', 'rfConnector'],
  Radio: ['protocol'],
};

const toNumber = (value: string) => (value === '' || Number.isNaN(Number(value)) ? undefined : Number(value));
const toValue = <T extends string>(value: string) => (value === '' ? undefined : (value as T));

const toSpecFilters = (category: ProductCategory | '', form: SpecFilterForm): Partial<ProductFilters> => {
  const active = new Set(category ? CATEGORY_SPEC_FILTERS[category] ?? [] : []);
  return {
    cells: active.has('cells') ? toNumber(form.cells) : undefined,
    mountPattern: active.has('mountPattern') ? toValue(form.mountPattern) : undefined,
    videoSystem: active.has('videoSystem') ? toValue(form.videoSystem) : undefined,
    kvMin: active.has('kv') ? toNumber(form.kvMin) : undefined,
    kvMax: active.has('kv') ? toNumber(form.kvMax) : undefined,
    propSizeInch: active.has('propSize') ? toNumber(form.propSizeInch) : undefined,
    capacityMin: active.has('capacity') ? toNumber(form.capacityMin) : undefined,
    capacityMax: active.has('capacity') ? toNumber(form.capacityMax) : undefined,
    batteryConnector: active.has('batteryConnector') ? toValue(form.batteryConnector) : undefined,
    protocol: active.has('protocol') ? toValue(form.protocol) : undefined,
    rfConnector: active.has('rfConnector') ? toValue(form.rfConnector) : undefined,
    antennaPurpose: active.has('antennaPurpose') ? toValue(form.antennaPurpose) : undefined,
  };
};

export const readFilterForm = (params: URLSearchParams): CatalogFilterForm => {
  const form = Object.fromEntries(
    Object.keys(EMPTY_FILTERS).map((key) => [key, params.get(key) ?? '']),
  ) as unknown as CatalogFilterForm;
  return (PRODUCT_CATEGORIES as readonly string[]).includes(form.category) ? form : { ...form, category: '' };
};

export const toProductFilters = (form: CatalogFilterForm): ProductFilters => ({
  name: form.name.trim() || undefined,
  minPrice: toNumber(form.minPrice),
  maxPrice: toNumber(form.maxPrice),
  category: form.category || undefined,
  manufacturer: form.manufacturer || undefined,
  inStock: form.inStock === 'true' || undefined,
  worksWith: form.category && form.worksWith && !form.fits ? form.worksWith : undefined,
  ...toSpecFilters(form.category, form),
});

const FILTER_LABELS: Partial<Record<keyof CatalogFilterForm & keyof ProductFilters, (value: string) => string>> = {
  category: (value) => CATEGORY_LABELS[value as ProductCategory],
  name: (value) => `“${value}”`,
  minPrice: (value) => `From $${value}`,
  maxPrice: (value) => `Up to $${value}`,
  manufacturer: (value) => value,
  cells: (value) => `${value}S`,
  mountPattern: optionLabel,
  videoSystem: optionLabel,
  kvMin: (value) => `KV from ${value}`,
  kvMax: (value) => `KV up to ${value}`,
  propSizeInch: (value) => `${value}" props`,
  capacityMin: (value) => `From ${value} mAh`,
  capacityMax: (value) => `Up to ${value} mAh`,
  batteryConnector: optionLabel,
  protocol: optionLabel,
  rfConnector: optionLabel,
  antennaPurpose: optionLabel,
  inStock: () => 'In stock',
  worksWith: () => 'Works with the chosen part',
};

export const getActiveFilters = (form: CatalogFilterForm): { key: keyof CatalogFilterForm; label: string }[] => {
  const applied = toProductFilters(form);
  return (Object.keys(FILTER_LABELS) as (keyof typeof FILTER_LABELS)[])
    .filter((key) => applied[key] !== undefined)
    .map((key) => ({ key, label: FILTER_LABELS[key]!(String(applied[key])) }));
};
