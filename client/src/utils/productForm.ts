import type { ComponentSpec, CreateProductRequest, Product, ProductAttribute, ProductCategory, UpdateProductRequest } from '../types';
import { emptySpec, missingSpecFields, toComponentType } from './componentSpecs';

export type SpecValues = Record<string, unknown>;

/** Values of the product form. Numbers stay text while they are typed. */
export interface ProductForm {
  name: string;
  category: ProductCategory | '';
  manufacturer: string;
  weight: string;
  price: string;
  /** Null until the admin writes a spec for a product that has none. */
  spec: SpecValues | null;
  attributes: ProductAttribute[];
}

export const EMPTY_FORM: ProductForm = {
  name: '', category: '', manufacturer: '', weight: '', price: '', spec: null, attributes: [],
};

/** Puts the values in one order, so equal specs also look equal to "same". */
export const orderSpec = (spec: ComponentSpec): SpecValues => ({ ...emptySpec(spec.type), ...spec });

export const toForm = (product: Product): ProductForm => ({
  name: product.name,
  category: product.category,
  manufacturer: product.manufacturer ?? '',
  weight: product.weightGrams?.toString() ?? '',
  price: product.price.toString(),
  spec: product.spec ? orderSpec(product.spec) : null,
  attributes: product.attributes,
});

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const changedSpecFields = (form: ProductForm, saved: ProductForm): string[] => {
  if (form.spec === null || same(form.spec, saved.spec)) return [];
  const before = saved.spec;
  if (before === null || before.type !== form.spec.type) return ['spec'];
  return Object.keys(form.spec).filter((key) => !same(form.spec?.[key], before[key]));
};

export const countChanges = (form: ProductForm, saved: ProductForm): number => {
  const fields = ['name', 'category', 'manufacturer', 'weight', 'price', 'attributes'] as const;
  return fields.filter((field) => !same(form[field], saved[field])).length + changedSpecFields(form, saved).length;
};

/** Changes the category and keeps the saved spec only while it still fits. */
export const withCategory = (form: ProductForm, category: ProductCategory, savedSpec: SpecValues | null): ProductForm => ({
  ...form,
  category,
  spec: savedSpec?.type === toComponentType(category) ? savedSpec : null,
});

/** An empty spec counts as no spec, so a product that has none can be saved without it. */
export const withSpecValue = (form: ProductForm, key: string, value: unknown, savedSpec: SpecValues | null): ProductForm => {
  const type = form.category && toComponentType(form.category);
  if (!type) return form;
  const empty = emptySpec(type);
  const spec = { ...empty, ...form.spec, [key]: value };
  const canBeLeftOut = savedSpec?.type !== type;
  return { ...form, spec: canBeLeftOut && same(spec, empty) ? null : spec };
};

export type FormErrors = Record<string, string>;

export const findErrors = (form: ProductForm): FormErrors => {
  const errors: FormErrors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter a name';
  if (!form.category) errors.category = 'Choose a category';
  if (!(Number(form.price) > 0)) errors.price = 'Enter a price';
  if (Number(form.weight) < 0) errors.weight = 'Cannot be negative';

  if (form.spec) {
    const spec = form.spec as ComponentSpec;
    for (const field of missingSpecFields(spec.type, form.spec)) {
      errors[`spec.${field.key}`] = 'Fill this in';
    }
    const { minCells, maxCells } = form.spec;
    if (minCells && maxCells && Number(maxCells) < Number(minCells)) errors['spec.maxCells'] = 'Less than min cells';
  }

  if (form.attributes.some((attribute) => !attribute.name.trim() || !attribute.value.trim())) {
    errors.attributes = 'Every attribute needs a name and a value';
  }
  return errors;
};

/** Only the changed values, so the import protection marks nothing else as edited. */
export const toUpdateRequest = (form: ProductForm, saved: ProductForm): UpdateProductRequest => {
  const request: UpdateProductRequest = {};
  if (form.name !== saved.name) request.name = form.name.trim();
  if (form.category && form.category !== saved.category) request.category = form.category;
  if (form.manufacturer !== saved.manufacturer) request.manufacturer = form.manufacturer.trim();
  if (form.weight !== saved.weight) request.weightGrams = Number(form.weight); // 0 clears the weight
  if (form.price !== saved.price) request.price = Number(form.price);
  if (changedSpecFields(form, saved).length > 0) request.spec = form.spec as ComponentSpec;
  if (!same(form.attributes, saved.attributes)) request.attributes = form.attributes;
  return request;
};

export const toCreateRequest = (form: ProductForm): CreateProductRequest => ({
  name: form.name.trim(),
  category: form.category as ProductCategory,
  price: Number(form.price),
  manufacturer: form.manufacturer.trim() || undefined,
  weightGrams: Number(form.weight) || undefined,
  spec: (form.spec as ComponentSpec | null) ?? undefined,
  attributes: form.attributes,
});

export const needsWeight = (form: ProductForm): boolean => {
  if (!form.category || form.category === 'Radio') return false;
  return toComponentType(form.category) !== null && !(Number(form.weight) > 0);
};

export const needsThrust = (form: ProductForm): boolean =>
  form.category === 'Motor' && form.spec !== null && !form.spec.maxThrustGrams;
