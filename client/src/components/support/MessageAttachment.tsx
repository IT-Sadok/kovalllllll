import React from 'react';
import { Link } from 'react-router-dom';
import { OrderStatusLabel, type SupportMessage, type SupportProduct } from '../../types';
import { formatDay } from '../../utils/chatTime';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import { orderNumber } from '../../utils/orderNumber';
import BuildAttachment from './BuildAttachment';

const cardClass = 'block rounded-md border border-line bg-white px-3 py-2.5 text-ink';

const ProductAttachment: React.FC<{ product: SupportProduct }> = ({ product }) => {
  const content = (
    <span className="flex items-center gap-3">
      {product.imageUrl && (
        <img src={thumbnailUrl(product.imageUrl, 120)} alt="" loading="lazy" className="shrink-0 w-11 h-11 object-contain" />
      )}
      <span className="min-w-0">
        <span className="block font-bold wrap-anywhere">{product.name}</span>
        {product.isAvailable ? formatMoney(product.price) : 'No longer sold'}
      </span>
    </span>
  );

  if (!product.isAvailable) return <div className={cardClass}>{content}</div>;
  return <Link to={`/products/${product.id}`} className={`${cardClass} hover:border-brand transition-colors`}>{content}</Link>;
};

const MessageAttachment: React.FC<{ message: SupportMessage; ordersPath: string }> = ({ message, ordersPath }) => {
  const { build, order, product } = message;

  if (build) return <BuildAttachment build={build} />;
  if (product) return <ProductAttachment product={product} />;
  if (!order) return null;

  return (
    <Link to={ordersPath} className={`${cardClass} hover:border-brand transition-colors`}>
      <span className="flex justify-between gap-4 font-bold">
        Order {orderNumber(order.id)}
        <span className="tabular-nums">{formatMoney(order.totalPrice)}</span>
      </span>
      <span className="text-[13px] text-ink-soft">{formatDay(order.createdAt)}, {OrderStatusLabel[order.status].toLowerCase()}</span>
    </Link>
  );
};

export default MessageAttachment;
