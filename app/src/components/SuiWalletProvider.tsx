// src/components/SuiWalletProvider.tsx
import { ReactNode } from 'react';
import { createNetworkConfig, SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui.js/client';
import '@mysten/dapp-kit/dist/index.css';

interface SuiWalletProviderProps { children: ReactNode; }

const { networkConfig } = createNetworkConfig({
  localnet: { url: getFullnodeUrl('localnet') },
  devnet:  { url: getFullnodeUrl('devnet')  },
  testnet: { url: getFullnodeUrl('testnet') },
  mainnet: { url: getFullnodeUrl('mainnet') },
});

export const SuiWalletProvider = ({ children }: SuiWalletProviderProps) => {
  return (
    <SuiClientProvider networks={networkConfig} defaultNetwork="devnet">
      <WalletProvider autoConnect>
        {children}
      </WalletProvider>
    </SuiClientProvider>
  );
};