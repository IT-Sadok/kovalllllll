import React, { useRef } from 'react';
import { PlusIcon } from '../ui/icons';

interface AddPhotoButtonProps {
  busy?: boolean;
  onAdd: (files: File[]) => void;
}

const AddPhotoButton: React.FC<AddPhotoButtonProps> = ({ busy = false, onAdd }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length > 0) onAdd(files);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        id="product-photo-input"
        aria-label="Photo files"
        className="hidden"
        onChange={handleChange}
      />
      <button
        type="button"
        id="product-photo-add"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="w-18 h-16 grid place-content-center justify-items-center gap-0.5 rounded-md border border-dashed border-field text-[13px] font-semibold text-brand hover:border-brand hover:bg-pale disabled:opacity-60 cursor-pointer"
      >
        {!busy && <PlusIcon className="w-4 h-4" />}
        {busy ? 'Adding' : 'Add'}
      </button>
    </>
  );
};

export default AddPhotoButton;
