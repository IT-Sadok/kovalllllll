import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOrders } from '../../api/orders';
import { buildItems, useBuilderStore } from '../../store/builderStore';
import type { ChatAttachment, Product } from '../../types';
import { formatDay } from '../../utils/chatTime';
import { formatMoney } from '../../utils/money';
import { orderNumber } from '../../utils/orderNumber';
import Skeleton from '../ui/Skeleton';
import { BoxIcon, ChevronDownIcon, MotorIcon, QuadIcon } from '../ui/icons';
import AttachPopover from './AttachPopover';

const itemClass =
  'w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-pale disabled:opacity-60 disabled:hover:bg-transparent enabled:cursor-pointer';

interface AttachItemProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  hint: string;
  disabled?: boolean;
  onClick: () => void;
}

const AttachItem: React.FC<AttachItemProps> = ({ id, icon, title, hint, disabled, onClick }) => (
  <button type="button" id={id} disabled={disabled} onClick={onClick} className={itemClass}>
    <span className="shrink-0 text-brand">{icon}</span>
    <span className="min-w-0">
      <span className="block text-sm font-semibold">{title}</span>
      <span className="block truncate text-[13px] text-ink-soft">{hint}</span>
    </span>
  </button>
);

const OrderList: React.FC<{ onBack: () => void; onAttach: (attachment: ChatAttachment) => void }> = ({ onBack, onAttach }) => {
  const { data: orders, isError } = useQuery({ queryKey: ['orders', 'attach'], queryFn: () => getOrders(1, 20) });

  return (
    <>
      <button
        type="button"
        id="attach-back"
        autoFocus
        onClick={onBack}
        className="w-full flex items-center gap-2 px-2 py-2 text-sm font-semibold text-brand cursor-pointer"
      >
        <ChevronDownIcon className="w-4.5 h-4.5 rotate-90" />
        Your orders
      </button>
      {isError && !orders && <p className="px-3 py-2 text-sm text-alert-ink">Failed to load your orders.</p>}
      {!isError && !orders && <Skeleton className="h-16 w-full" />}
      {orders?.items.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft">No orders yet.</p>}
      {orders?.items.map((order) => (
        <button key={order.id} type="button" onClick={() => onAttach({ kind: 'order', order })} className={itemClass}>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold">{orderNumber(order.id)}</span>
            <span className="block text-[13px] text-ink-soft">{formatDay(order.createdAt)}</span>
          </span>
          <span className="text-sm font-bold tabular-nums">{formatMoney(order.totalPrice)}</span>
        </button>
      ))}
    </>
  );
};

interface AttachChoicesProps {
  product?: Product;
  onAttach: (attachment: ChatAttachment) => void;
}

const AttachChoices: React.FC<AttachChoicesProps> = ({ product, onAttach }) => {
  const [choosingOrder, setChoosingOrder] = useState(false);
  const { parts, saved } = useBuilderStore();
  const items = buildItems(parts);

  if (choosingOrder) return <OrderList onBack={() => setChoosingOrder(false)} onAttach={onAttach} />;

  return (
    <>
      <AttachItem
        id="attach-build"
        icon={<QuadIcon className="w-5 h-5" />}
        title="Your build"
        hint={items.length > 0 ? 'Support sees its parts and warnings' : 'Add parts in the builder first'}
        disabled={items.length === 0}
        onClick={() => onAttach({ kind: 'build', name: saved?.name, items })}
      />
      <AttachItem
        id="attach-order"
        icon={<BoxIcon className="w-5 h-5" />}
        title="One of your orders"
        hint="Pick from the list"
        onClick={() => setChoosingOrder(true)}
      />
      {product && (
        <AttachItem
          id="attach-product"
          icon={<MotorIcon className="w-5 h-5" />}
          title="This product"
          hint={product.name}
          onClick={() => onAttach({ kind: 'product', product })}
        />
      )}
    </>
  );
};

/** What a customer can add to a message: the build from the builder, an order or the product on the page. */
const AttachMenu: React.FC<AttachChoicesProps> = ({ product, onAttach }) => (
  <AttachPopover label="Attach a build, an order or a product">
    {(close) => (
      <AttachChoices
        product={product}
        onAttach={(attachment) => {
          onAttach(attachment);
          close();
        }}
      />
    )}
  </AttachPopover>
);

export default AttachMenu;
