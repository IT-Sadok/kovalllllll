import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/errors';
import ExtraLine from '../components/builder/ExtraLine';
import IssueBlock from '../components/builder/IssueBlock';
import PartPicker from '../components/builder/PartPicker';
import PartSlot from '../components/builder/PartSlot';
import SaveBuildModal from '../components/builder/SaveBuildModal';
import Button from '../components/ui/Button';
import ToastMessage from '../components/ui/ToastMessage';
import { useAddBuildToCart } from '../hooks/useAddBuildToCart';
import { CONTROL_SLOTS, VIDEO_SLOTS, useBuild } from '../hooks/useBuild';
import { useAuthStore } from '../store/authStore';
import { otherPartIds, useBuilderStore } from '../store/builderStore';
import type { ComponentType, Product } from '../types';
import { buildStatus, buildTotal } from '../utils/buildStatus';
import { includesCamera } from '../utils/componentSpecs';
import { formatMoney } from '../utils/money';
import { SLOT_NAMES, inSentence } from '../utils/specLabel';

const HINTS: Record<ComponentType, string> = {
  Frame: 'Sets the prop size and what bolts on to it',
  Motor: 'Four identical motors',
  Propeller: 'Sized to the frame and the motor shaft',
  Stack: 'Flight controller and ESC in one set',
  FlightController: 'The board that keeps the quad level',
  Esc: 'Drives the four motors',
  Battery: 'Its voltage has to suit the motors and the ESC',
  Receiver: 'Listens to your radio',
  Radio: 'The controller you hold',
  Camera: 'What you see in flight',
  VideoTransmitter: 'Sends the picture',
  Antenna: 'Plugs into the video transmitter',
};

const QUANTITY_SLOTS: ComponentType[] = ['Motor', 'Propeller', 'Battery'];

const withHints = (slots: ComponentType[]) => slots.map((slot) => ({ slot, hint: HINTS[slot] }));

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

const BuilderPage: React.FC = () => {
  const { saved, setPart, setQuantity, removePart, clear } = useBuilderStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [pickerSlot, setPickerSlot] = useState<ComponentType | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const { addBuildToCart, isPending: addingToCart } = useAddBuildToCart();
  const build = useBuild();
  const { parts, products, items, check, problems, warnings, notes, coreSlots, missingSlots, stateOf, linkBetween } = build;

  const openSave = () => {
    if (!user) {
      toast.error('Sign in to save builds');
      navigate('/login');
      return;
    }
    setSaveOpen(true);
  };

  const pickPart = (slot: ComponentType, product: Product) => {
    setPart(slot, product.id);
    if (slot === 'Stack') {
      removePart('FlightController');
      removePart('Esc');
    }
    if (includesCamera(product.spec)) {
      removePart('Camera');
    }
  };

  const clearBuild = () => {
    clear();
    toast.success((t) => (
      <ToastMessage
        title="Build cleared"
        action={
          <button
            type="button"
            id="builder-undo-clear"
            onClick={() => {
              useBuilderStore.setState({ parts, saved });
              toast.dismiss(t.id);
            }}
          >
            Undo
          </button>
        }
      />
    ), { duration: 8000 });
  };

  const alternativeFor = (slot: ComponentType) => {
    if (slot === 'Stack') return { label: 'Use separate boards', onClick: () => setPickerSlot('FlightController') };
    if (slot === 'FlightController' || slot === 'Esc') return { label: 'Use a stack', onClick: () => setPickerSlot('Stack') };
    return undefined;
  };

  const weight = check?.weight;
  const missingWeight = (Object.keys(parts) as ComponentType[])
    .filter((slot) => weight?.missingWeightProductIds.includes(parts[slot]!.productId))
    .map((slot) => inSentence(SLOT_NAMES[slot]));

  const figures = weight && [
    { label: 'Take-off weight', id: 'builder-auw', value: weight.allUpGrams != null ? `${weight.allUpGrams} g` : 'No data' },
    { label: 'Dry weight', id: 'builder-dry', value: `${weight.dryGrams} g` },
    { label: 'Thrust to weight', id: 'builder-twr', value: weight.thrustToWeight != null ? `${weight.thrustToWeight} : 1` : 'No data' },
  ];

  return (
    <>
      <div className="page-enter max-w-400 mx-auto px-4 sm:px-6 py-6.5">
        <div className="mb-4.5">
          <h1 className="label-heading text-[30px]">Your quad</h1>
          {saved && (
            <p className="text-sm text-ink-soft mt-2" id="builder-saved-name">
              Editing <Link to="/builds" className="font-semibold text-brand hover:underline">{saved.name}</Link>
            </p>
          )}
        </div>

        <div className="grid gap-x-10 gap-y-8 items-start xl:grid-cols-[minmax(0,1fr)_336px]">
          <div className="min-w-0">
            <ol className="space-y-3">
              {coreSlots.map((slot, index) => (
                <PartSlot
                  key={slot}
                  slot={slot}
                  hint={HINTS[slot]}
                  part={parts[slot]}
                  product={products[slot]}
                  unavailable={build.unavailable.includes(slot)}
                  state={stateOf(slot)}
                  nextLink={index + 1 < coreSlots.length ? linkBetween(slot, coreSlots[index + 1]) : undefined}
                  isNext={missingSlots[0] === slot}
                  quantityEditable={QUANTITY_SLOTS.includes(slot)}
                  warnings={warnings.filter((issue) => issue.slot === slot)}
                  alternative={alternativeFor(slot)}
                  onChoose={() => setPickerSlot(slot)}
                  onSelectVariant={(productId) => setPart(slot, productId)}
                  onQuantityChange={(quantity) => setQuantity(slot, quantity)}
                  onRemove={() => removePart(slot)}
                >
                  {problems.filter((issue) => issue.slot === slot).map((issue) => (
                    <IssueBlock
                      key={`${issue.code}-${issue.otherSlot}`}
                      issue={issue}
                      spec={products[slot]?.spec}
                      otherSpec={issue.otherSlot && products[issue.otherSlot]?.spec}
                      partsToFit={otherPartIds(parts, slot)}
                      onChoose={setPickerSlot}
                    />
                  ))}
                </PartSlot>
              ))}
            </ol>

            <div className="mt-8 flex flex-col md:flex-row flex-wrap gap-x-8 gap-y-8 sm:pl-2">
              <ExtraLine title="Control" slots={withHints(CONTROL_SLOTS)} build={build} onChoose={setPickerSlot} onRemove={removePart} />
              <ExtraLine title="Video" slots={withHints(VIDEO_SLOTS)} build={build} onChoose={setPickerSlot} onRemove={removePart} />
            </div>
          </div>

          <aside aria-label="Build summary" id="builder-summary" className="w-full max-w-100 xl:sticky xl:top-20 rounded-lg border border-line bg-white p-5">
            {items.length === 0 ? (
              <>
                <h2 className="text-lg font-bold">Start with the frame</h2>
                <p className="mt-1.5 text-[15px] text-ink-soft">
                  It decides the prop size and which motors and stack bolt on. Every part you add after it is checked.
                </p>
              </>
            ) : build.isError ? (
              <p role="alert" className="text-[15px] font-semibold text-alert-ink">{getErrorMessage(build.error, 'Failed to check the build.')}</p>
            ) : !check ? (
              <p className="text-[15px] text-ink-soft" role="status">Checking your build…</p>
            ) : (
              <>
                <p className="label-number text-[30px] tabular-nums" id="builder-total">{formatMoney(check.totalPrice)}</p>
                <p
                  id="builder-status"
                  role="status"
                  className={`mt-1 text-[15px] font-semibold ${problems.length > 0 ? 'text-alert-ink' : ''}`}
                >
                  {buildStatus(build)}
                </p>

                <dl className="my-3.5 text-[15px]">
                  {figures?.map(({ label, id, value }) => (
                    <div key={id} className="flex justify-between py-1.5">
                      <dt className="text-ink-soft">{label}</dt>
                      <dd className="font-semibold tabular-nums" id={id}>{value}</dd>
                    </div>
                  ))}
                </dl>
                {missingWeight.length > 0 && (
                  <p className="mb-3.5 text-sm text-ink-soft">No weight data for: {missingWeight.join(', ')}.</p>
                )}
                {notes.length > 0 && (
                  <details id="builder-notes" className="mb-4 text-[15px]">
                    <summary className="font-semibold text-brand cursor-pointer">{plural(notes.length, 'note')} about this build</summary>
                    <ul className="mt-2 space-y-2 text-sm text-ink-soft">
                      {notes.map((note, index) => <li key={`${note.code}-${index}`}>{note.message}</li>)}
                    </ul>
                  </details>
                )}

                <div className="space-y-2">
                  <div className="max-xl:hidden">
                    <Button variant="fit" fullWidth loading={addingToCart} onClick={() => addBuildToCart(items)} id="builder-add-to-cart">
                      Add build to cart
                    </Button>
                  </div>
                  <Button variant="outline" fullWidth onClick={openSave} id="builder-save">Save build</Button>
                  <button type="button" onClick={clearBuild} id="builder-clear" className="w-full h-10 text-sm font-semibold text-brand hover:underline cursor-pointer">
                    {saved ? 'Start a new build' : 'Clear build'}
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>

        <PartPicker
          slot={pickerSlot}
          selectedId={pickerSlot ? parts[pickerSlot]?.productId : undefined}
          otherPartIds={otherPartIds(parts, pickerSlot)}
          hasCamera={parts.Camera !== undefined}
          onPick={(product) => pickPart(pickerSlot!, product)}
          onClose={() => setPickerSlot(null)}
        />
        {saveOpen && <SaveBuildModal isOpen onClose={() => setSaveOpen(false)} />}
      </div>

      {items.length > 0 && (
        <div id="builder-bar" className="xl:hidden fixed inset-x-0 bottom-0 z-30 flex items-center gap-3.5 border-t border-line bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgba(16,24,58,0.12)]">
          <div className="flex-1 min-w-0">
            <p className="text-xl font-extrabold leading-6 tabular-nums">{buildTotal(build)}</p>
            <p className={`text-[13px] font-semibold leading-4 ${problems.length > 0 ? 'text-alert-ink' : ''}`}>{buildStatus(build)}</p>
          </div>
          <Button variant="fit" loading={addingToCart} onClick={() => addBuildToCart(items)} id="builder-bar-cart">
            Add build to cart
          </Button>
        </div>
      )}
    </>
  );
};

export default BuilderPage;
