import React, { useState } from 'react';
import type { ProductAttribute } from '../../types';
import { controlClass } from '../../utils/controlClass';
import { ChevronDownIcon, CrossIcon, PlusIcon } from '../ui/icons';
import type { ImportedHint } from './ProductField';

const MAX_ATTRIBUTES = 50;

interface AttributesEditorProps {
  attributes: ProductAttribute[];
  error?: string;
  imported?: ImportedHint;
  onChange: (attributes: ProductAttribute[]) => void;
}

const AttributesEditor: React.FC<AttributesEditorProps> = ({ attributes, error, imported, onChange }) => {
  const [open, setOpen] = useState(false);
  const expanded = open || error !== undefined;

  const change = (index: number, changes: Partial<ProductAttribute>) =>
    onChange(attributes.map((attribute, i) => (i === index ? { ...attribute, ...changes } : attribute)));

  const moveUp = (index: number) => {
    const next = [...attributes];
    next.splice(index - 1, 0, ...next.splice(index, 1));
    onChange(next);
  };

  return (
    <section className="mt-5 border-t border-line">
      <h3>
        <button
          type="button"
          id="product-attributes-toggle"
          aria-expanded={expanded}
          onClick={() => setOpen(!expanded)}
          className="w-full py-3.5 flex items-center gap-2 cursor-pointer"
        >
          <span className="label-heading text-[17px]">Attributes</span>
          <span className="text-sm text-ink-soft">{attributes.length}</span>
          {imported && <span className="px-1.5 rounded-sm bg-pale text-brand text-xs font-bold">Your value</span>}
          <ChevronDownIcon className={`ml-auto w-5 h-5 text-ink-soft transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </h3>

      {expanded && (
        <div className="pb-4 grid gap-2">
          {imported?.onUse && (
            <p className="text-[13px] text-ink-soft">
              You changed this list, so the import does not update it.{' '}
              <button type="button" id="product-attributes-use-imported" onClick={imported.onUse} className="font-semibold text-brand hover:underline cursor-pointer">
                Use the RaceDayQuads list
              </button>
            </p>
          )}
          {attributes.map((attribute, index) => (
            <div key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2 items-center">
              <input
                id={`attribute-name-${index}`}
                aria-label={`Name of attribute ${index + 1}`}
                placeholder="Name"
                maxLength={100}
                value={attribute.name}
                onChange={(event) => change(index, { name: event.target.value })}
                className={controlClass()}
              />
              <input
                id={`attribute-value-${index}`}
                aria-label={`Value of attribute ${index + 1}`}
                placeholder="Value"
                maxLength={500}
                value={attribute.value}
                onChange={(event) => change(index, { value: event.target.value })}
                className={controlClass()}
              />
              <div className="flex">
                <button
                  type="button"
                  aria-label={`Move ${attribute.name || 'attribute'} up`}
                  disabled={index === 0}
                  onClick={() => moveUp(index)}
                  className="p-2 text-brand disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  <ChevronDownIcon className="w-4 h-4 rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${attribute.name || 'attribute'}`}
                  onClick={() => onChange(attributes.filter((_, i) => i !== index))}
                  className="p-2 text-alert-ink cursor-pointer"
                >
                  <CrossIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {error && <p className="text-[13px] font-medium text-alert-ink">{error}</p>}
          {attributes.length < MAX_ATTRIBUTES && (
            <button
              type="button"
              id="product-attribute-add"
              onClick={() => onChange([...attributes, { name: '', value: '' }])}
              className="justify-self-start py-1.5 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline cursor-pointer"
            >
              <PlusIcon className="w-3.5 h-3.5" /> Add attribute
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default AttributesEditor;
