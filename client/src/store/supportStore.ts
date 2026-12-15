import { create } from 'zustand';

export const SUPPORT_REPLY_TOAST = 'support-reply';

interface SupportState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useSupportStore = create<SupportState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
