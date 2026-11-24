import { create } from 'zustand';

/** Whether the "How to eat at a stall" sheet is open. One flag, so any screen can open the one sheet that App renders. */
export const useGuideSheet = create<{ open: boolean; setOpen(open: boolean): void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
