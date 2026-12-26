import React from 'react';
import type { ChatAttachment } from '../../types';
import { orderNumber } from '../../utils/orderNumber';
import { CrossIcon } from '../ui/icons';

const attachmentLabel = (attachment: ChatAttachment): string => {
  switch (attachment.kind) {
    case 'build':
      return attachment.name ? `Build: ${attachment.name}` : 'Your build';
    case 'order':
      return `Order ${orderNumber(attachment.order.id)}`;
    case 'product':
      return `Product: ${attachment.product.name}`;
  }
};

const AttachmentChip: React.FC<{ attachment: ChatAttachment; onRemove: () => void }> = ({ attachment, onRemove }) => (
  <div id="chat-attachment" className="flex items-center gap-2 rounded-md bg-pale px-3 py-1.5 text-[13px]">
    <span className="flex-1 truncate">{attachmentLabel(attachment)}</span>
    <button
      type="button"
      aria-label="Don't attach"
      onClick={onRemove}
      className="p-1 rounded text-ink-soft hover:text-ink transition-colors cursor-pointer"
    >
      <CrossIcon className="w-3.5 h-3.5" />
    </button>
  </div>
);

export default AttachmentChip;
