// Marketplace.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { SuiClient } from "@mysten/sui.js/client";
import { TransactionBlock } from "@mysten/sui.js/transactions";
import { ConnectButton, useCurrentAccount, useSignAndExecuteTransaction } from "@mysten/dapp-kit";

import PlayerCard from "@/components/PlayerCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

import type { Player } from "@/types/player";

// -------------------- Config --------------------
const RPC_URL = "https://fullnode.testnet.sui.io";
const MARKETPLACE_ID = "0x6d379a5c9e0f5091f781717198b7bf2c684ded3c5f82a6618590af56e89d948c";

// Your package & on-chain objects (configure via env)
const PACKAGE_ID = "0xaeb6d3e3bee4005e88ac78a86489e6591ffd39874fc535aa4aee36917c51771d";
const PLAYER_DB_ID = "0xbdc3aed74c419f4614f095dc42cc1774660bfdb12dcea58cffb167e6126e9a35";
// Random system object (often 0x6 on testnet); override if you run your own.
const RANDOM_OBJECT_ID = "0x8";

// -------------------- Types --------------------
type PlayerListing = {
  cardId: string;
  playerName: string;
  price: string;
  rating: string;
  owner: string;
  listingId: string;
  ask: string;
  seller: string;
};

type FetchState<T> = {
  loading: boolean;
  error: string | null;
  data: T | null;
};

type SortKey =
  | "ask_low"
  | "ask_high"
  | "price_low"
  | "price_high"
  | "overall_high"
  | "overall_low";

// -------------------- Utils --------------------
function moveFields(obj: any) {
  return obj?.data?.content?.fields ?? null;
}

function cardFieldsToPlayer(fields: any): Player {
  return {
    id: fields?.id?.id ?? "",
    name: String(fields?.player_name ?? ""),
    overall: Number(fields?.rating ?? 0),
    price: Number(fields?.price ?? 0),
  };
}

function parseMarketplacePlayers(moveObjectData: any): PlayerListing[] {
  const items = moveObjectData?.content?.fields?.items ?? [];
  if (!Array.isArray(items)) return [];
  return items.map((it: any) => {
    const listing = it?.fields;
    const card = listing?.item?.fields;
    return {
      cardId: card?.id?.id ?? "",
      playerName: card?.player_name ?? "",
      price: card?.price ?? "0",
      rating: card?.rating ?? "0",
      owner: card?.owner ?? "",
      listingId: listing?.id?.id ?? "",
      ask: listing?.ask ?? "0",
      seller: listing?.client_owner ?? "",
    } as PlayerListing;
  });
}

async function fetchCreatedCardsAsPlayers(client: SuiClient, created: { reference: { objectId: string } }[]) {
  const ids = created.map((c) => c.reference.objectId);
  if (!ids.length) return [];
  const res = await client.multiGetObjects({ ids, options: { showContent: true } });
  return res
    .map((o) => moveFields(o))
    .filter(Boolean)
    .map((f) => cardFieldsToPlayer(f));
}

// -------------------- Data hooks --------------------
function useMarketplaceOnce(client: SuiClient, marketplaceId: string) {
  const [state, setState] = useState<FetchState<PlayerListing[]>>({
    loading: true,
    error: null,
    data: null,
  });
  const didFetch = useRef(false); // guard StrictMode

  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;
    (async () => {
      try {
        const res = await client.getObject({ id: marketplaceId, options: { showContent: true } });
        const players = parseMarketplacePlayers(res.data);
        setState({ loading: false, error: null, data: players });
      } catch (e: any) {
        setState({
          loading: false,
          error: e?.message ?? "Failed to fetch marketplace",
          data: null,
        });
      }
    })();
  }, [client, marketplaceId]);

  return state;
}

// -------------------- Marketplace card (inline) --------------------
function PlayerCardInline({
  p,
  onBuy,
}: {
  p: PlayerListing;
  onBuy: (p: PlayerListing) => void;
}) {
  const player: Player = {
    id: p.cardId,
    name: p.playerName,
    overall: Number(p.rating || 0),
    price: Number(p.price || 0),
  };

  return (
    <Card className="p-4 bg-card/50 backdrop-blur-sm">
      <div className="space-y-3">
        <PlayerCard player={player} showPrice />

        {/* Only the Buy button below the card */}
        <Button className="w-full" onClick={() => onBuy(p)}>
          Buy
        </Button>
      </div>
    </Card>
  );
}



// -------------------- Marketplace list view --------------------
function MarketplaceView({
  client,
  marketplaceId,
  PlayerCardRender = PlayerCardInline,
  onBuyPlayer = (p: PlayerListing) => console.log("Buy", p.listingId, "ask:", p.ask),
}: {
  client: SuiClient;
  marketplaceId: string;
  PlayerCardRender?: (props: { p: PlayerListing; onBuy: (p: PlayerListing) => void }) => JSX.Element;
  onBuyPlayer?: (p: PlayerListing) => void;
}) {
  const { loading, error, data } = useMarketplaceOnce(client, marketplaceId);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("ask_low");

  const players = data ?? [];

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return !q
      ? players
      : players.filter(
          (p) =>
            p.playerName.toLowerCase().includes(q) ||
            p.cardId.toLowerCase().includes(q) ||
            p.owner.toLowerCase().includes(q) ||
            p.seller.toLowerCase().includes(q),
        );
  }, [players, searchTerm]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const num = (s: string) => Number(s);
    switch (sortBy) {
      case "ask_low":
        return arr.sort((a, b) => num(a.ask) - num(b.ask));
      case "ask_high":
        return arr.sort((a, b) => num(b.ask) - num(a.ask));
      case "price_low":
        return arr.sort((a, b) => num(a.price) - num(b.price));
      case "price_high":
        return arr.sort((a, b) => num(b.price) - num(a.price));
      case "overall_high":
        return arr.sort((a, b) => num(b.rating) - num(a.rating));
      case "overall_low":
        return arr.sort((a, b) => num(a.rating) - num(b.rating));
      default:
        return arr;
    }
  }, [filtered, sortBy]);

  const account = useCurrentAccount();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">

      </div>

      <Card className="bg-card/50 p-6 backdrop-blur-sm">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-muted-foreground">
            {loading ? "Loading…" : error ? "Error" : `Showing ${sorted.length} of ${players.length} players`}
          </p>
          <div className="flex gap-2">
            <input
              className="px-2 py-1 rounded border bg-background"
              placeholder="Search…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="px-2 py-1 rounded border bg-background"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
            >
              <option value="ask_low">Ask: Low → High</option>
              <option value="ask_high">Ask: High → Low</option>
              <option value="price_low">Card Price: Low → High</option>
              <option value="price_high">Card Price: High → Low</option>
              <option value="overall_high">Overall: High → Low</option>
              <option value="overall_low">Overall: Low → High</option>
            </select>
          </div>
        </div>

        {loading && <div>Loading players…</div>}
        {error && (
          <div className="text-red-500">
            Error: {error} <Button className="ml-2" onClick={() => location.reload()}>Retry</Button>
          </div>
        )}
        {!loading && !error && sorted.length === 0 && (
          <div className="py-12 text-center">
            <div className="mb-4 text-6xl">🔍</div>
            <h3 className="mb-2 text-xl font-bold">No players found</h3>
            <p className="text-muted-foreground">Try adjusting your search or sort options</p>
          </div>
        )}
        {!loading && !error && sorted.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sorted.map((p) => (
              <PlayerCardRender key={p.listingId} p={p} onBuy={onBuyPlayer} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// -------------------- Main Page --------------------
const Marketplace = () => {
  const { toast } = useToast();
  const client = useMemo(() => new SuiClient({ url: RPC_URL }), []);
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  // Modal to show obtained cards from packs
  const [packOpen, setPackOpen] = useState(false);
  const [obtained, setObtained] = useState<Player[]>([]);

  async function openPack(kind: "bronze" | "silver" | "gold" | "ultimate") {
    if (!PACKAGE_ID) {
      toast({ title: "Config error", description: "Missing VITE_BLOCKBALL_PACKAGE_ID", variant: "destructive" });
      return;
    }
    if (!PLAYER_DB_ID) {
      toast({ title: "Config error", description: "Missing VITE_PLAYER_DB_ID", variant: "destructive" });
      return;
    }
    const target = `${PACKAGE_ID}::blockball::open_${kind}_pack`;

    const tx = new TransactionBlock();
    // Your entry signature: (&mut PlayerDB, &Random, &mut TxContext)
    tx.moveCall({
      target,
      arguments: [tx.object(PLAYER_DB_ID), tx.object(RANDOM_OBJECT_ID)],
    });

    try {
      const exec = await signAndExecute(
        { transactionBlock: tx, options: { showEffects: true } },
        { onError: (e) => console.error("openPack error:", e) },
      );

      const created = exec.effects?.created ?? [];
      if (!created.length) {
        toast({
          title: "Pack opened",
          description: "No cards were created (check entry function & ownership).",
          variant: "destructive",
        });
        return;
      }

      const players = await fetchCreatedCardsAsPlayers(client, created as any);
      setObtained(players);
      setPackOpen(true);
    } catch (e: any) {
      toast({ title: "Transaction failed", description: String(e?.message || e), variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">Marketplace</h1>
        <p className="text-muted-foreground">Buy, sell, and open packs on Sui</p>
        <div className="flex justify-center mt-2">
          <ConnectButton />
        </div>
      </div>

      {/* Packs Section */}
      <Card className="p-6 bg-gradient-purple/10 border-gaming-purple/30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">📦</span>
            <h2 className="text-xl font-bold">Player Packs</h2>
            <Badge className="bg-gaming-purple/20 text-gaming-purple border-gaming-purple/30">BBC Only</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { name: "Bronze Pack", key: "bronze", price: 750, description: "3 players (≤76)", image: "🥉" },
            { name: "Silver Pack", key: "silver", price: 2500, description: "5 players (≤82)", image: "🥈" },
            { name: "Gold Pack", key: "gold", price: 7500, description: "6 players (≤82) + Suarez(88)", image: "🥇" },
            { name: "Ultimate Pack", key: "ultimate", price: 15000, description: "10 players (≤82) + Neymar(92)", image: "💎" },
          ].map((pack) => (
            <Card
              key={pack.key}
              className="p-4 bg-card/50 backdrop-blur-sm hover:scale-105 transition-all duration-200 cursor-pointer"
            >
              <div className="text-center space-y-3">
                <div className="text-4xl">{pack.image}</div>
                <h3 className="font-bold text-lg">{pack.name}</h3>
                <p className="text-sm text-muted-foreground">{pack.description}</p>
                <div className="text-2xl font-bold text-gaming-gold">{pack.price.toLocaleString()} BBC</div>
                <Button
                  className="w-full bg-gradient-primary"
                  onClick={() => openPack(pack.key as "bronze" | "silver" | "gold" | "ultimate")}
                >
                  Open Pack
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      {/* On-chain Marketplace (listings) */}
      <MarketplaceView
        client={client}
        marketplaceId={MARKETPLACE_ID}
        onBuyPlayer={(p) => {
          // TODO: build your buy transaction here
          console.log("Buy", p.listingId, "ask:", p.ask);
          toast({ title: "Buy action", description: `Listing ${p.listingId.slice(0, 10)}… (not implemented yet)` });
        }}
      />

      {/* Modal with obtained cards */}
      <Dialog open={packOpen} onOpenChange={setPackOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Pack Results</DialogTitle>
          </DialogHeader>

          {!obtained.length ? (
            <div className="py-8 text-center text-muted-foreground">No cards found.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {obtained.map((pl) => (
                <div key={pl.id} className="w-24 sm:w-28 md:w-32">
                  <PlayerCard player={pl} showPrice />
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <Button className="w-full" onClick={() => setPackOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Marketplace;
