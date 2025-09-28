import { create } from "zustand";

type ClientState = {
  clientAddr: string | null;
  setClientAddr: (addr: string | null) => void;
  clearClientAddr: () => void;
};

export const useClient = create<ClientState>((set) => ({
  clientAddr: null,
  setClientAddr: (addr) => set({ clientAddr: addr }),
  clearClientAddr: () => set({ clientAddr: null }),
}));

// optional selector hook
export const useClientAddr = () => useClient((s) => s.clientAddr);