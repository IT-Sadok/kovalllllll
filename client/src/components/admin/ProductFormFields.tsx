import React from 'react';
import type { ComponentSpec, ProductAttribute, ProductCategory } from '../../types';
import { SPEC_FIELDS, emptySpec, formatSpecValue, toComponentType, type SpecField as SpecFieldInfo } from '../../utils/componentSpecs';
import { controlClass } from '../../utils/controlClass';
import { formatMoney } from '../../utils/money';
import {
  needsThrust, needsWeight, orderSpec, same, withCategory, withSpecValue,
  type FormErrors, type ProductForm, type SpecValues,
} from '../../utils/productForm';
import CategoryOptions from '../CategoryOptions';
import AttributesEditor from './AttributesEditor';
import ProductField, { type ImportedHint } from './ProductField';
import SpecField from './SpecField';

interface ProductFormFieldsProps {
  form: ProductForm;
  savedSpec?: SpecValues | null;
  importedValues?: Record<string, unknown>;
  errors: FormErrors;
  onChange: (form: ProductForm) => void;
  /** Shown between the spec and the attributes. */
  photos: React.ReactNode;
}

const NOTHING_IMPORTED: Record<string, unknown> = {};

const ProductFormFields: React.FC<ProductFormFieldsProps> = ({
  form, savedSpec = null, importedValues = NOTHING_IMPORTED, errors, onChange, photos,
}) => {
  const type = form.category ? toComponentType(form.category) : null;
  const spec: SpecValues | null = type && { ...emptySpec(type), ...form.spec };
  const set = (changes: Partial<ProductForm>) => onChange({ ...form, ...changes });

  const importedText = (
    key: string, current: string, field: 'name' | 'manufacturer' | 'weight' | 'price', format: (value: string) => string,
  ): ImportedHint | undefined => {
    if (!(key in importedValues)) return undefined;
    const imported = importedValues[key];
    if (imported === null) return { text: 'not listed' };
    const value = String(imported);
    return { text: format(value), onUse: value === current ? undefined : () => set({ [field]: value }) };
  };

  const importedSpecValue = (field: SpecFieldInfo): ImportedHint | undefined => {
    const key = `spec.${field.key}`;
    if (!(key in importedValues) || form.spec === null) return undefined;
    const imported = importedValues[key];
    if (imported === null) return { text: 'not listed' };
    return {
      text: formatSpecValue(field, imported),
      onUse: same(imported, form.spec[field.key]) ? undefined : () => onChange(withSpecValue(form, field.key, imported, savedSpec)),
    };
  };

  const editedWholeSpec = 'spec' in importedValues;
  const importedSpec = importedValues.spec ? orderSpec(importedValues.spec as ComponentSpec) : null;
  const canUseImportedSpec = importedSpec !== null && importedSpec.type === type && !same(importedSpec, form.spec);
  const importedAttributes = importedValues.attributes as ProductAttribute[] | undefined;

  const specIsLost = savedSpec !== null && savedSpec.type !== type;
  const weightIsMissing = needsWeight(form);
  const thrustIsMissing = needsThrust(form);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-[142px_repeat(3,minmax(0,1fr))] gap-x-3.5 gap-y-3 items-start">
        <ProductField
          id="product-name"
          label="Name"
          error={errors.name}
          imported={importedText('name', form.name, 'name', (value) => value)}
          className="col-span-full"
        >
          <input id="product-name" value={form.name} maxLength={200} onChange={(event) => set({ name: event.target.value })} className={controlClass(errors.name)} />
        </ProductField>
        <ProductField id="product-category" label="Category" error={errors.category}>
          <select
            id="product-category"
            value={form.category}
            onChange={(event) => onChange(withCategory(form, event.target.value as ProductCategory, savedSpec))}
            className={`${controlClass(errors.category)} cursor-pointer`}
          >
            <option value="" disabled>Select</option>
            <CategoryOptions />
          </select>
        </ProductField>
        <ProductField
          id="product-manufacturer"
          label="Manufacturer"
          imported={importedText('manufacturer', form.manufacturer, 'manufacturer', (value) => value)}
        >
          <input id="product-manufacturer" value={form.manufacturer} maxLength={100} onChange={(event) => set({ manufacturer: event.target.value })} className={controlClass()} />
        </ProductField>
        <ProductField
          id="product-weight"
          label="Weight"
          error={errors.weight}
          missing={weightIsMissing}
          imported={importedText('weightGrams', form.weight, 'weight', (value) => `${value} g`)}
        >
          <div className="relative">
            <input
              id="product-weight"
              type="number"
              min={0}
              step={0.1}
              value={form.weight}
              onChange={(event) => set({ weight: event.target.value })}
              className={`${controlClass(errors.weight, weightIsMissing)} pr-8 [appearance:textfield]`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft pointer-events-none">g</span>
          </div>
        </ProductField>
        <ProductField
          id="product-price"
          label="Price"
          error={errors.price}
          imported={importedText('price', form.price, 'price', (value) => formatMoney(Number(value)))}
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-ink-soft pointer-events-none">$</span>
            <input
              id="product-price"
              type="number"
              min={0}
              step={0.01}
              value={form.price}
              onChange={(event) => set({ price: event.target.value })}
              className={`${controlClass(errors.price)} pl-6.5 [appearance:textfield]`}
            />
          </div>
        </ProductField>
      </div>

      {specIsLost && (
        <p className="mt-3 px-3.5 py-2.5 rounded-md bg-alert-pale text-sm text-alert-ink">
          The current spec does not fit this category and is deleted when you save.
        </p>
      )}

      {type && spec && (
        <section className="mt-5">
          <div className="mb-2.5 flex flex-wrap items-center gap-x-2">
            <h3 className="label-heading text-[17px]">Spec</h3>
            {editedWholeSpec && (
              <span title="The import does not change this spec" className="px-1.5 rounded-sm bg-pale text-brand text-xs font-bold">Your value</span>
            )}
            {canUseImportedSpec && (
              <button type="button" id="product-spec-use-imported" onClick={() => set({ spec: importedSpec })} className="text-[13px] font-semibold text-brand hover:underline cursor-pointer">
                Use the RaceDayQuads spec
              </button>
            )}
          </div>
          {form.spec === null && (
            <p className="-mt-1 mb-3 text-sm text-ink-soft">
              {"Without a spec the builder can't check whether this part fits. You can save without it and fill it in later."}
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3.5 gap-y-3 items-start">
            {SPEC_FIELDS[type].map((field) => {
              const isList = field.kind === 'enumList' || field.kind === 'numberList';
              const isMissing = field.key === 'maxThrustGrams' && thrustIsMissing;
              return (
                <ProductField
                  key={`${type}-${field.key}`}
                  id={`spec-${field.key}`}
                  label={field.label}
                  group={isList}
                  error={errors[`spec.${field.key}`]}
                  missing={isMissing}
                  imported={importedSpecValue(field)}
                  className={isList ? 'col-span-full' : ''}
                >
                  <SpecField
                    id={`spec-${field.key}`}
                    field={field}
                    value={spec[field.key]}
                    error={errors[`spec.${field.key}`]}
                    missing={isMissing}
                    onChange={(value) => onChange(withSpecValue(form, field.key, value, savedSpec))}
                  />
                </ProductField>
              );
            })}
          </div>
        </section>
      )}

      {photos}

      <AttributesEditor
        attributes={form.attributes}
        error={errors.attributes}
        imported={importedAttributes && {
          text: '',
          onUse: same(importedAttributes, form.attributes) ? undefined : () => set({ attributes: importedAttributes }),
        }}
        onChange={(attributes) => set({ attributes })}
      />
    </>
  );
};

export default ProductFormFields;
