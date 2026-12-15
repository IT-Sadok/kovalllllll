import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getProduct } from '../api/products';
import { useAddToBuild } from '../hooks/useAddToBuild';
import { useAddToCart } from '../hooks/useAddToCart';
import { useAuthStore } from '../store/authStore';
import ProductReviews from '../components/product/ProductReviews';
import RelatedProducts from '../components/product/RelatedProducts';
import Skeleton from '../components/ui/Skeleton';
import Button from '../components/ui/Button';
import Stars from '../components/ui/Stars';
import { CATEGORY_LABELS, specRows } from '../utils/componentSpecs';
import { formatMoney } from '../utils/money';

const KEY_SPECS_COUNT = 6;
const KEY_SPEC_MAX_LENGTH = 40;

const normalizeValue = (value: string) => value.toLowerCase().replaceAll('–', '-').replaceAll('×', 'x').replace(/\s/g, '');

const ProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const addToCartMutation = useAddToCart();
  const adding = addToCartMutation.isPending;
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading: loadingProduct, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id!),
    enabled: !!id,
  });

  const productKey = product?.group?.id ?? product?.id;
  const [shownKey, setShownKey] = useState(productKey);
  if (productKey && productKey !== shownKey) {
    setShownKey(productKey);
    setSelectedImage(0);
    setQuantity(1);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [shownKey]);

  const stock = product?.stockQuantity ?? 0;
  const amount = Math.min(quantity, stock);

  const handleAddToCart = () => {
    if (!user) {
      toast.error('Please sign in to add items to cart');
      navigate('/login');
      return;
    }
    addToCartMutation.mutate({ productId: id!, productName: product?.name ?? 'item', quantity: amount });
  };

  const { buildSlot, slotPart, inBuild, addToBuild } = useAddToBuild(product);

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-red-400">Product not found.</p>
        <Button onClick={() => navigate('/')} className="mt-4" variant="ghost">← Back to Catalog</Button>
      </div>
    );
  }

  const mainRows: [string, string][] = [
    ...(product?.spec ? specRows(product.spec) : []),
    ...(product?.weightGrams ? [['Weight', `${product.weightGrams} g`] as [string, string]] : []),
    ...(product?.manufacturer ? [['Manufacturer', product.manufacturer] as [string, string]] : []),
  ];
  const attributeRows = (product?.attributes ?? []).map((a) => [a.name, a.value] as [string, string]);
  const rows = [...mainRows, ...attributeRows];
  const mainValues = mainRows.map(([, value]) => normalizeValue(value));
  const keyRows = [...mainRows, ...attributeRows.filter(([, value]) => !mainValues.includes(normalizeValue(value)))]
    .filter(([, value]) => value.length <= KEY_SPEC_MAX_LENGTH)
    .slice(0, KEY_SPECS_COUNT);
  const sortedImages = [...(product?.images ?? [])].sort((a, b) => (a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1));

  const nextImage = () => {
    setSelectedImage((prev) => (prev + 1) % sortedImages.length);
  };

  const prevImage = () => {
    setSelectedImage((prev) => (prev - 1 + sortedImages.length) % sortedImages.length);
  };

  return (
    <div className="page-enter max-w-400 mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        id="product-back-btn"
        className="flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-8 transition-colors cursor-pointer"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Catalog
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-[600px_minmax(0,1fr)] gap-12">
        {/* Left: Gallery */}
        <div className="space-y-4">
          {/* Main image */}
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900 border border-[rgba(0,212,255,0.1)] group">
            {loadingProduct ? (
              <Skeleton className="w-full h-full" />
            ) : sortedImages[selectedImage] ? (
              <>
                <img
                  src={sortedImages[selectedImage]?.url}
                  alt={product?.name}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
                
                {/* Navigation Arrows */}
                {sortedImages.length > 1 && (
                  <>
                    <button 
                      onClick={(e) => { e.preventDefault(); prevImage(); }}
                      className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-black/60 cursor-pointer"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button 
                      onClick={(e) => { e.preventDefault(); nextImage(); }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-black/60 cursor-pointer"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg className="w-32 h-32 text-slate-700" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="4" fill="currentColor" />
                  <line x1="16" y1="10" x2="8" y2="4" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="16" y1="10" x2="24" y2="4" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="16" y1="22" x2="8" y2="28" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="16" y1="22" x2="24" y2="28" stroke="currentColor" strokeWidth="1.5" />
                  <ellipse cx="8" cy="4" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                  <ellipse cx="24" cy="4" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                  <ellipse cx="8" cy="28" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                  <ellipse cx="24" cy="28" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                </svg>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {sortedImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
              {sortedImages.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(idx)}
                  id={`product-thumb-${idx}`}
                  className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                    idx === selectedImage ? 'border-cyan-400 ring-2 ring-cyan-500/20' : 'border-white/5 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div className="space-y-6 min-w-0">
          {loadingProduct ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-10 w-1/2" />
            </div>
          ) : (
            <>
              {product?.category && (
                <span className="inline-block text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-medium">
                  {CATEGORY_LABELS[product.category]}
                </span>
              )}
              <h1 className="text-2xl sm:text-3xl font-bold text-white font-orbitron wrap-anywhere">{(product?.group?.name ?? product?.name)?.replaceAll('/', '/\u200B')}</h1>
              {product?.averageRating != null && (
                <button
                  type="button"
                  id="product-rating"
                  onClick={() => document.getElementById('product-reviews')?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  <Stars value={product.averageRating} className="text-lg" />
                  <span className="font-semibold text-white">{product.averageRating.toFixed(1)}</span>
                  ({product.reviewCount})
                </button>
              )}
              {product?.group?.variants && product.group.variants.length > 1 && (
                <div className="space-y-2" id="product-variants">
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Variant</p>
                  <div className="flex flex-wrap gap-2">
                    {product.group.variants.map((variant) => {
                      const selected = variant.id === product.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          id={`variant-${variant.id}`}
                          onClick={() => !selected && navigate(`/products/${variant.id}`, { replace: true })}
                          title={variant.stockQuantity === 0 ? 'Out of stock' : undefined}
                          className={`text-sm px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                            selected
                              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                              : 'border-white/10 text-slate-300 hover:border-white/30'
                          } ${variant.stockQuantity === 0 ? 'opacity-50 line-through' : ''}`}
                        >
                          {variant.variantName ?? 'Default'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="text-4xl font-black text-cyan-400 font-orbitron">
                  {product && formatMoney(product.price)}
                </div>
                {product?.stockQuantity === 0 ? (
                  <span className="px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest font-orbitron">
                    Out of Stock
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                    In Stock{user?.role === 'Admin' && ` (${stock})`}
                  </span>
                )}
              </div>

              {/* Quantity + Add to cart */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className={`flex items-center rounded-xl border border-[rgba(0,212,255,0.2)] overflow-hidden ${product?.stockQuantity === 0 ? 'opacity-50 pointer-events-none' : ''}`}>
                  <button
                    onClick={() => setQuantity(amount - 1)}
                    disabled={amount <= 1}
                    id="qty-decrease"
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </button>
                  <span className="w-10 text-center text-white font-medium">{amount}</span>
                  <button
                    onClick={() => setQuantity(amount + 1)}
                    disabled={amount >= stock}
                    id="qty-increase"
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
                <Button
                  onClick={handleAddToCart}
                  loading={adding}
                  disabled={product?.stockQuantity === 0}
                  size="lg"
                  variant={product?.stockQuantity === 0 ? 'ghost' : 'primary'}
                  className="flex-1 min-w-fit whitespace-nowrap"
                  id="product-add-to-cart"
                  icon={
                    !adding && product?.stockQuantity !== 0 && (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    )
                  }
                >
                  {product?.stockQuantity === 0 ? 'Temporarily Unavailable' : 'Add to Cart'}
                </Button>
                {buildSlot && (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={addToBuild}
                    disabled={inBuild}
                    className="flex-1 min-w-fit whitespace-nowrap"
                    id="product-add-to-build"
                  >
                    {inBuild ? 'In your build' : slotPart ? `Swap into build as ${CATEGORY_LABELS[buildSlot].toLowerCase()}` : 'Add to build'}
                  </Button>
                )}
              </div>
              {keyRows.length > 0 && (
                <dl className="grid grid-cols-2 md:grid-cols-3 gap-3" id="product-key-specs">
                  {keyRows.map(([label, value], index) => (
                    <div key={index} className="rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
                      <dt className="text-xs text-slate-400">{label}</dt>
                      <dd className="text-sm font-medium text-white mt-1 wrap-anywhere">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {product && <RelatedProducts key={product.id} product={product} />}
              {product?.sourceUrl && (
                <a
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  id="product-source-link"
                  className="inline-block text-xs text-slate-500 hover:text-cyan-400 transition-colors"
                >
                  Product data: RaceDayQuads ↗
                </a>
              )}
            </>
          )}
        </div>
      </div>

      {rows.length > keyRows.length && (
        <section className="glass-card p-5 sm:p-6 mt-12" id="product-specs">
          <h2 className="text-lg font-semibold text-white mb-4">Specifications</h2>
          <dl className="lg:columns-2 gap-x-12">
            {rows.map(([label, value], index) => (
              <div key={index} className="grid grid-cols-[2fr_3fr] gap-4 py-2.5 text-sm border-b border-white/5 break-inside-avoid">
                <dt className="text-slate-400">{label}</dt>
                <dd className="text-white wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {product && <ProductReviews key={productKey} product={product} />}
    </div>
  );
};

export default ProductPage;
