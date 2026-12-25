import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getProduct } from '../api/products';
import { useAddToBuild } from '../hooks/useAddToBuild';
import { useAddToCart } from '../hooks/useAddToCart';
import { useBuildWith } from '../hooks/useBuildWith';
import { useAuthStore } from '../store/authStore';
import CategoryTabs from '../components/catalog/CategoryTabs';
import BuildFit from '../components/product/BuildFit';
import ProductGallery from '../components/product/ProductGallery';
import ProductLabel from '../components/product/ProductLabel';
import ProductReviews from '../components/product/ProductReviews';
import RelatedProducts from '../components/product/RelatedProducts';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { CartIcon, MinusIcon, PlusIcon } from '../components/ui/icons';
import Skeleton from '../components/ui/Skeleton';
import Stars from '../components/ui/Stars';
import { CATEGORY_LABELS, specRows } from '../utils/componentSpecs';
import { formatMoney } from '../utils/money';

const PAGE = 'max-w-400 mx-auto px-4 sm:px-6 py-4 lg:py-8';

const ProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const addToCartMutation = useAddToCart();
  const adding = addToCartMutation.isPending;
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id!),
    enabled: !!id,
  });

  const productKey = product?.group?.id ?? product?.id;
  const [shownKey, setShownKey] = useState(productKey);
  if (productKey && productKey !== shownKey) {
    setShownKey(productKey);
    setQuantity(1);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [shownKey]);

  const { buildSlot, slotPart, inBuild, addToBuild } = useAddToBuild(product);
  const { relatedSlots } = useBuildWith(product, buildSlot);
  const showsBuildFit = relatedSlots.length > 0;

  const tabs = <CategoryTabs value={product?.category ?? ''} onChange={(category) => navigate(category ? `/?category=${category}` : '/')} />;

  if (isError) {
    return (
      <>
        {tabs}
        <EmptyState
          title="Product not found"
          description="It may have been removed from the shop."
          action={<Button variant="outline" onClick={() => navigate('/')}>Open catalog</Button>}
        />
      </>
    );
  }

  if (isLoading || !product) {
    return (
      <>
        {tabs}
        <div className={`${PAGE} grid gap-x-14 gap-y-4 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)]`}>
          <Skeleton className="h-72 sm:h-110 lg:h-135 w-full" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </>
    );
  }

  const stock = product.stockQuantity;
  const outOfStock = stock === 0;
  const amount = Math.min(quantity, stock);
  const variants = product.group?.variants ?? [];
  const title = product.group?.name ?? product.name;
  const stockText = user?.role === 'Admin' && !outOfStock ? `In stock (${stock})` : 'In stock';

  const rows: [string, string][] = [
    ...(product.spec ? specRows(product.spec) : []),
    ...(product.weightGrams ? [['Weight', `${product.weightGrams} g`] as [string, string]] : []),
    ...(product.manufacturer ? [['Manufacturer', product.manufacturer] as [string, string]] : []),
    ...product.attributes.map(({ name, value }) => [name, value] as [string, string]),
  ];

  const handleAddToCart = () => {
    if (!user) {
      toast.error('Sign in to add parts to your cart');
      navigate('/login');
      return;
    }
    addToCartMutation.mutate({ productId: product.id, productName: product.name, quantity: amount });
  };

  const buildLabel = () => {
    if (inBuild) return 'In your build';
    return slotPart ? 'Swap into build' : 'Add to build';
  };

  const buildTitle = slotPart && !inBuild && buildSlot
    ? `Replaces the ${CATEGORY_LABELS[buildSlot].toLowerCase()} in your build`
    : undefined;

  const stockNote = (
    <span className={outOfStock ? 'font-semibold text-alert-ink' : 'text-ink-soft'}>{outOfStock ? 'Out of stock' : stockText}</span>
  );

  return (
    <>
      {tabs}
      <div className={PAGE}>
        <div className={`grid gap-x-14 gap-y-4 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] ${showsBuildFit ? '' : 'xl:grid-rows-[auto_auto_1fr]'}`}>
          <div className="min-w-0 lg:col-start-2">
            <h1 className="label-heading text-[23px] sm:text-[32px] text-balance wrap-anywhere">{title.replaceAll('/', '/\u200B')}</h1>
            {product.averageRating != null && (
              <a href="#product-reviews" id="product-rating" className="mt-2 inline-flex items-center gap-2 text-ink-soft hover:text-brand">
                <Stars value={product.averageRating} />
                <span className="font-bold text-ink">{product.averageRating.toFixed(1)}</span>
                {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
              </a>
            )}
          </div>

          <div className={`min-w-0 lg:col-start-1 lg:row-start-1 lg:row-span-2 ${showsBuildFit ? '' : 'xl:row-end-4'}`}>
            <ProductGallery key={productKey} product={product} />
          </div>

          <div className="min-w-0 space-y-4.5 lg:col-start-2">
            <ProductLabel product={product} />

            {variants.length > 1 && (
              <fieldset id="product-variants">
                <legend className="mb-2 text-[15px] font-semibold">Variant</legend>
                <div className="flex flex-wrap gap-2">
                  {variants.map((variant) => {
                    const selected = variant.id === product.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        id={`variant-${variant.id}`}
                        aria-pressed={selected}
                        onClick={() => !selected && navigate(`/products/${variant.id}`, { replace: true })}
                        title={variant.stockQuantity === 0 ? 'Out of stock' : undefined}
                        className={`min-h-10 rounded-md px-4 py-1.5 text-[15px] font-semibold transition-colors cursor-pointer ${
                          selected ? 'bg-pale text-brand ring-2 ring-inset ring-brand' : 'bg-white ring-1 ring-inset ring-field hover:ring-brand hover:text-brand'
                        } ${variant.stockQuantity === 0 ? 'line-through text-ink-soft' : ''}`}
                      >
                        {variant.variantName ?? 'Default'}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="max-lg:hidden flex items-baseline gap-3.5">
              <span className="label-heading text-[34px] tabular-nums" id="product-price">{formatMoney(product.price)}</span>
              {stockNote}
            </div>

            <div className="max-lg:m-0 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:px-4 max-lg:pt-3 max-lg:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-lg:shadow-[0_-6px_18px_rgba(16,24,58,0.12)] flex items-center gap-2.5 lg:gap-3">
              <div className="lg:hidden flex-1 min-w-0 leading-tight">
                <p className="text-xl font-extrabold tabular-nums">{formatMoney(product.price)}</p>
                <p className="text-[13px]">{stockNote}</p>
              </div>
              {!outOfStock && (
                <div role="group" aria-label="Quantity" className="max-sm:hidden h-12 flex items-center rounded-md border border-field bg-white">
                  <button
                    type="button"
                    id="qty-decrease"
                    aria-label="Less"
                    onClick={() => setQuantity(amount - 1)}
                    disabled={amount <= 1}
                    className="w-10 h-full flex items-center justify-center text-brand cursor-pointer disabled:text-field disabled:cursor-not-allowed"
                  >
                    <MinusIcon />
                  </button>
                  <span aria-live="polite" className="min-w-6 text-center font-bold tabular-nums">{amount}</span>
                  <button
                    type="button"
                    id="qty-increase"
                    aria-label="More"
                    onClick={() => setQuantity(amount + 1)}
                    disabled={amount >= stock}
                    className="w-10 h-full flex items-center justify-center text-brand cursor-pointer disabled:text-field disabled:cursor-not-allowed"
                  >
                    <PlusIcon />
                  </button>
                </div>
              )}
              {buildSlot && (
                <Button
                  variant="outline"
                  onClick={addToBuild}
                  disabled={inBuild}
                  title={buildTitle}
                  id="product-add-to-build"
                  className="h-12 max-sm:px-3 lg:order-last lg:flex-1 whitespace-nowrap"
                >
                  {buildLabel()}
                </Button>
              )}
              <Button
                onClick={handleAddToCart}
                loading={adding}
                disabled={outOfStock}
                id="product-add-to-cart"
                icon={!adding && <CartIcon className="w-5 h-5" />}
                className="h-12 max-sm:px-3 max-sm:[&>span]:hidden lg:flex-1 whitespace-nowrap"
              >
                Add to cart
              </Button>
            </div>

            {buildSlot && <BuildFit product={product} slot={buildSlot} />}
          </div>

          <RelatedProducts key={product.id} product={product} besideGallery={!showsBuildFit} />
        </div>

        <div className="mt-10 lg:mt-14 space-y-10 lg:space-y-14">
          {rows.length > 0 && (
            <section id="product-specs">
              <h2 className="label-heading text-[21px] sm:text-2xl">Specifications</h2>
              <dl className="mt-3 lg:columns-2 gap-x-14">
                {rows.map(([label, value], index) => (
                  <div key={index} className="grid grid-cols-2 gap-3 border-b border-line py-2.5 text-[15px] break-inside-avoid">
                    <dt className="text-ink-soft wrap-anywhere">{label}</dt>
                    <dd className="font-semibold wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
              {product.sourceUrl && (
                <a
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  id="product-source-link"
                  className="mt-3.5 inline-block text-[13px] text-ink-soft underline underline-offset-3 hover:text-brand"
                >
                  Product data: RaceDayQuads
                </a>
              )}
            </section>
          )}

          <ProductReviews key={productKey} product={product} />
        </div>
      </div>
    </>
  );
};

export default ProductPage;
