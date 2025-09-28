import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  ConnectButton,
  useCurrentAccount,
  useDisconnectWallet,
  useSuiClientQuery,
} from '@mysten/dapp-kit';
import { CreditCard, Banknote, Wallet } from 'lucide-react';

const formatAddr = (addr?: string) =>
  addr ? `${addr.slice(0, 6)}...${addr.slice(-6)}` : '';

const parsePositive = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : NaN;
};

const SUI_COIN_TYPE = '0x2::sui::SUI';
const GAS_BUFFER_SUI = 0.00000001; // keep a small buffer for gas

const BuyCoins = () => {
  const { toast } = useToast();
  const account = useCurrentAccount();
  const connected = !!account?.address;
  const { mutate: disconnect } = useDisconnectWallet();

  const [suiAmountInput, setSuiAmountInput] = useState('');

  // ---- Live wallet balance ----
  const { data: suiBalData, isLoading: balLoading } = useSuiClientQuery(
    'getBalance',
    { owner: account?.address!, coinType: SUI_COIN_TYPE },
    { enabled: !!account?.address }
  );
  const walletSui = Number(suiBalData?.totalBalance ?? 0) / 1e9; // MIST -> SUI
  const spendableSui = Math.max(0, walletSui - GAS_BUFFER_SUI);

  // ---- Conversion ----
  const conversionRate = 1000; // 1 SUI = 1000 BBC
  const { suiAmount, bbcAmount } = useMemo(() => {
    const sui = parsePositive(suiAmountInput);
    const bbc = Number.isNaN(sui) ? 0 : Math.floor(sui * conversionRate);
    return { suiAmount: sui, bbcAmount: bbc };
  }, [suiAmountInput]);

  const buyDisabled =
    !connected ||
    Number.isNaN(suiAmount) ||
    suiAmount <= 0 ||
    (connected && suiAmount > spendableSui);

  const handleBuyCoins = () => {
    if (!connected) {
      toast({
        title: 'Connect wallet',
        description: 'Connecte d’abord ton wallet pour acheter des BBC.',
        variant: 'destructive',
      });
      return;
    }
    if (Number.isNaN(suiAmount) || suiAmount <= 0) {
      toast({
        title: 'Montant invalide',
        description: 'Entre un montant de SUI strictement positif.',
        variant: 'destructive',
      });
      return;
    }
    if (suiAmount > spendableSui) {
      toast({
        title: 'Solde insuffisant',
        description: `Ton montant dépasse le solde dépensable (${spendableSui.toFixed(
          6
        )} SUI, buffer gas gardé).`,
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'Purchase Initiated!',
      description: `Buying ${bbcAmount.toLocaleString()} BBC coins for ${suiAmount} SUI. Please confirm in your wallet.`,
    });

    // TODO: brancher la tx réelle :
    // import { Transaction } from '@mysten/sui.js/transactions';
    // import { useSignAndExecuteTransaction } from '@mysten/dapp-kit';
    //
    // const tx = new Transaction();
    // tx.moveCall({
    //   target: `${PACKAGE_ID}::bbc::buy`,
    //   arguments: [tx.pure.u64(Math.round(suiAmount * 1e9))], // en MIST si besoin
    // });
    // await signAndExecute(
    //   { transaction: tx, chain: 'sui:devnet' }, // ou 'sui:testnet' selon ton provider
    //   { onSuccess: ..., onError: ... }
    // );
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Buy BBC Coins
        </h1>
        <p className="text-muted-foreground">
          Convert SUI to BBC coins and start building your ultimate team
        </p>
      </div>

      {/* SUI to BBC Converter */}
      <Card className="p-6 bg-card/50 backdrop-blur-sm max-w-md mx-auto">
        <h2 className="text-2xl font-bold mb-4 text-center">SUI to BBC Converter</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">SUI Amount</label>
            <div className="flex gap-2">
              <Input
                type="number"
                inputMode="decimal"
                placeholder={balLoading ? 'Loading balance…' : 'Enter SUI amount'}
                value={suiAmountInput}
                onChange={(e) => setSuiAmountInput(e.target.value)}
                className="bg-background/50"
                min="0"
                step="0.000001"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setSuiAmountInput(spendableSui.toFixed(6))}
                disabled={!connected || balLoading || spendableSui <= 0}
                title={
                  connected
                    ? `Use max (keeps ~${GAS_BUFFER_SUI} SUI for gas)`
                    : 'Connect wallet first'
                }
              >
                Max
              </Button>
            </div>

            <div className="mt-2 text-sm text-muted-foreground">
              {connected ? (
                <>
                  Balance:&nbsp;
                  <span className="font-medium">{walletSui.toFixed(6)} SUI</span>
                  &nbsp;• Spendable:&nbsp;
                  <span className="font-medium">{spendableSui.toFixed(6)} SUI</span>
                </>
              ) : (
                'Connect your wallet to load your balance'
              )}
            </div>

            {connected && !Number.isNaN(suiAmount) && suiAmount > spendableSui && (
              <div className="mt-1 text-sm text-red-500">
                Amount exceeds spendable balance (gas buffer kept: {GAS_BUFFER_SUI} SUI).
              </div>
            )}
          </div>

          <div className="p-4 bg-gaming-blue/10 rounded-lg border border-gaming-blue/30">
            <div className="flex justify-between items-center">
              <span className="text-gaming-blue">Conversion Rate:</span>
              <span className="font-bold">1 SUI = {conversionRate.toLocaleString()} BBC</span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-gaming-gold">You'll receive:</span>
              <span className="text-2xl font-bold text-gaming-gold">
                {bbcAmount.toLocaleString()} BBC
              </span>
            </div>
          </div>

          <Button
            className="w-full bg-gradient-primary"
            disabled={buyDisabled}
            onClick={handleBuyCoins}
          >
            Buy {bbcAmount.toLocaleString()} BBC
            {Number.isNaN(suiAmount) || suiAmount <= 0 ? '' : ` for ${suiAmount} SUI`}
          </Button>
        </div>
      </Card>

      {/* Payment Methods */}
      <Card className="p-6 bg-card/50 backdrop-blur-sm">
        <h2 className="text-2xl font-bold mb-4">Payment Method</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="text-center p-6 bg-gaming-blue/10 rounded-lg border border-gaming-blue/30">
            <Wallet className="w-12 h-12 text-gaming-blue mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">SUI Wallet</h3>

            <p className="text-sm text-muted-foreground mb-4">
              {connected
                ? `Connected: ${formatAddr(account?.address)}`
                : 'Connect your SUI wallet to buy BBC coins'}
            </p>

            <div className="flex items-center justify-center gap-2">
              <ConnectButton connectText="Connect Wallet" />
              {connected && (
                <Button
                  type="button"
                  variant="outline"
                  className="border-gaming-blue/50 text-gaming-blue hover:bg-gaming-blue/10"
                  onClick={() => disconnect()}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>

          <Card className="p-4 text-center bg-muted/30">
            <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-bold text-muted-foreground">Credit Card</h3>
            <p className="text-sm text-muted-foreground">Coming Soon</p>
          </Card>

          <Card className="p-4 text-center bg-muted/30">
            <Banknote className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-bold text-muted-foreground">Bank Transfer</h3>
            <p className="text-sm text-muted-foreground">Coming Soon</p>
          </Card>
        </div>
      </Card>

    </div>
  );
};

export default BuyCoins;
