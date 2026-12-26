import React from 'react';
import { ChevronDownIcon } from '../ui/icons';

interface ProductPanelLayoutProps {
  title: string;
  imageUrl?: string;
  /** Under the title. */
  details?: React.ReactNode;
  footer?: React.ReactNode;
  onBack: () => void;
  children?: React.ReactNode;
}

const ProductPanelLayout: React.FC<ProductPanelLayoutProps> = ({ title, imageUrl, details, footer, onBack, children }) => (
  <>
    <header className="flex items-center gap-3 px-4 xl:px-5 py-3 border-b border-line">
      <button type="button" id="product-back" onClick={onBack} aria-label="Back to products" className="xl:hidden -ml-2 p-2 text-brand cursor-pointer">
        <ChevronDownIcon className="w-5 h-5 rotate-90" />
      </button>
      {imageUrl && (
        <div className="w-14 h-13 shrink-0 flex items-center justify-center">
          <img src={imageUrl} alt="" className="max-w-full max-h-full object-contain" />
        </div>
      )}
      <div className="min-w-0">
        <h2 className="text-base leading-tight font-bold wrap-anywhere">{title}</h2>
        {details}
      </div>
    </header>
    <div className="flex-1 min-h-0 overflow-y-auto px-4 xl:px-5 pt-4 pb-5">{children}</div>
    {footer && <div className="px-4 xl:px-5 py-3 flex flex-wrap items-center gap-3 border-t border-line">{footer}</div>}
  </>
);

export default ProductPanelLayout;
