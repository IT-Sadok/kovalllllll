import React from 'react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const CancelOrderModal: React.FC<CancelOrderModalProps> = ({ isOpen, onClose, onConfirm }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Cancel this order?" size="sm" light>
    <p className="mb-5 text-sm text-ink-soft">You cannot undo this.</p>
    <div className="flex gap-3">
      <Button variant="danger" onClick={onConfirm} id="cancel-order-confirm">Cancel order</Button>
      <Button variant="outline" onClick={onClose} id="cancel-order-keep">Keep it</Button>
    </div>
  </Modal>
);

export default CancelOrderModal;
