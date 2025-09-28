// MyTeam.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { SuiClient } from "@mysten/sui/client";
import { Card as UiCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PlayerCard from "@/components/PlayerCard";
import { useToast } from "@/hooks/use-toast";
import type { Player } from "@/types/player";

// ---------- constants ----------
const TESTNET_URL = "https://fullnode.testnet.sui.io";
const CLIENT_ID =
  "0x65851af6edad98c710cd3607550d73b20061b02c5ac58bec2a7834637e5331c1"; // testnet Client

// ---------- helpers ----------
type MoveContent = { dataType: "moveObject"; type: string; fields: Record<string, any> };
type SuiObjectData = { content?: MoveContent; owner?: any };
type SuiObjectResponse = { data?: SuiObjectData; error?: any };

function getMoveFieldsFromResponse(resp?: SuiObjectResponse | null) {
  if (!resp) return null;
  if ((resp as any).error) {
    console.error("[getObject] response has error:", (resp as any).error);
    return null;
  }
  const content = resp.data?.content as MoveContent | undefined;
  if (!content) {
    console.warn("[getObject] missing data.content");
    return null;
  }
  if (content.dataType !== "moveObject") {
    console.warn("[getObject] content.dataType is not moveObject:", content.dataType);
    return null;
  }
  return content.fields ?? null;
}

function uidToString(uid: any): string {
  if (!uid) return "";
  if (typeof uid === "string") return uid;
  if (typeof uid.id === "string") return uid.id;
  if (uid.id?.id) return uid.id.id;
  return "";
}

function cardToPlayer(fields: any): Player {
  return {
    id: uidToString(fields.id),
    name: String(fields.player_name ?? ""),
    overall: Number(fields.rating ?? 0),
    price: Number(fields.price ?? 0),
  };
}

const MyTeam = () => {
  const { toast } = useToast();
  const [showDebug, setShowDebug] = useState(false);

  // raw object + rpc state
  const [clientResp, setClientResp] = useState<SuiObjectResponse | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [isPending, setIsPending] = useState<boolean>(true);
  const [rpcError, setRpcError] = useState<any>(null);

  // parsed team + players
  const [players, setPlayers] = useState<Player[]>([]);
  const [playersLoading, setPlayersLoading] = useState(false);
  const [playersError, setPlayersError] = useState<any>(null);

  // Sui client pinned to TESTNET
  const sui = useMemo(() => new SuiClient({ url: TESTNET_URL }), []);

  // Fetch chain id + client object
  useEffect(() => {
    let cancelled = false;
    async function run() {
      setIsPending(true);
      setRpcError(null);

      try {
        const cid = await sui.getChainIdentifier();
        if (!cancelled) {
          setChainId(cid);
          console.log("[MyTeam] chainId =", cid);
        }
      } catch (e) {
        if (!cancelled) {
          console.error("[MyTeam] getChainIdentifier error:", e);
          setChainId(null);
        }
      }

      try {
        console.log("[MyTeam] Fetching Client getObject:", { id: CLIENT_ID, TESTNET_URL });
        const resp = (await sui.getObject({
          id: CLIENT_ID,
          options: { showContent: true, showOwner: true },
        })) as unknown as SuiObjectResponse;

        if (cancelled) return;

        console.log("[MyTeam] getObject.response =", resp);
        if ((resp as any)?.error) {
          setRpcError((resp as any).error);
          setClientResp(resp);
        } else {
          setClientResp(resp);
        }
      } catch (e: any) {
        if (!cancelled) {
          console.error("[MyTeam] getObject threw error:", e);
          setRpcError(e);
          setClientResp(null);
        }
      } finally {
        if (!cancelled) setIsPending(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [sui]);

  // Parse client + team
  const clientFields = useMemo(() => getMoveFieldsFromResponse(clientResp), [clientResp]);
  const teamFields = clientFields?.team ?? null;

  if ((clientResp as any)?.data?.content?.type) {
    console.log("[MyTeam] on-chain type =", (clientResp as any).data.content.type);
  }

  // Fetch/derive players from team.players (embedded or IDs)
  useEffect(() => {
    let cancelled = false;

    async function hydratePlayers() {
      setPlayersLoading(true);
      setPlayersError(null);

      try {
        const raw = teamFields?.fields.players;
        console.log("[MyTeam] teamFields.players raw =", raw);

        if (!raw || !Array.isArray(raw) || raw.length === 0) {
          console.warn("[MyTeam] No players in team (array empty or missing).");
          if (!cancelled) setPlayers([]);
          return;
        }

        // 1) Try EMBEDDED structs: entries look like { type: "...::Card", fields: { id, player_name, ... } }
        const embedded = raw
          .map((p: any) => (p?.fields ? p.fields : null))
          .filter(Boolean);

        const embeddedPlayers = embedded
          .filter((f: any) => typeof f === "object" && ("player_name" in f || "rating" in f || "price" in f))
          .map((f: any) => cardToPlayer(f));

        if (embeddedPlayers.length > 0) {
          console.log("[MyTeam] Using EMBEDDED cards:", embeddedPlayers);
          if (!cancelled) setPlayers(embeddedPlayers);
          return;
        }

        // 2) Otherwise assume it's a vector<ID> (or vector<UID>) -> need to multiGetObjects
        const ids = raw
          .map((p: any) => uidToString(p?.id ?? p)) // tolerate {id:{id:"0x.."}}, {id:"0x.."}, or "0x.."
          .filter((s: string) => !!s);

        console.log("[MyTeam] Derived player IDs:", ids);

        if (ids.length === 0) {
          console.warn("[MyTeam] players array present but did not yield IDs or embedded fields.");
          if (!cancelled) setPlayers([]);
          return;
        }

        const objResp = await sui.multiGetObjects({
          ids,
          options: { showContent: true },
        });

        console.log("[MyTeam] multiGetObjects response:", objResp);

        const fetched = objResp
          .map((o: any) => o?.data?.content?.dataType === "moveObject" ? o.data.content.fields : null)
          .filter(Boolean)
          .map((fields: any) => cardToPlayer(fields));

        if (!cancelled) setPlayers(fetched);
      } catch (e) {
        console.error("[MyTeam] hydratePlayers error:", e);
        if (!cancelled) {
          setPlayersError(e);
          setPlayers([]);
        }
      } finally {
        if (!cancelled) setPlayersLoading(false);
      }
    }

    hydratePlayers();
    return () => {
      cancelled = true;
    };
  }, [teamFields, sui]);

  // Local formation (ANY player can go to ANY slot)
  const [formation, setFormation] = useState<Record<string, Player | null>>({
    gk: null, rb: null, cb1: null, cb2: null, lb: null,
    cm1: null, cdm: null, cam: null,
    rw: null, st: null, lw: null,
  });
  const [selectedPosition, setSelectedPosition] = useState<string | null>(null);

  // Keep formation in sync with players
  useEffect(() => {
    const ids = new Set(players.map((p) => p.id));
    setFormation((prev) => {
      const next = { ...prev };
      Object.keys(prev).forEach((pos) => {
        if (prev[pos] && !ids.has(prev[pos]!.id)) next[pos] = null;
      });
      return next;
    });
  }, [players]);

  // Derived lists & stats
  const availablePlayers = useMemo(() => {
    const used = new Set(Object.values(formation).filter(Boolean).map((p) => (p as Player).id));
    return players.filter((p) => !used.has(p.id));
  }, [players, formation]);

  const teamPlayers = Object.values(formation).filter(Boolean) as Player[];
  const teamRating = teamPlayers.length
    ? Math.round(teamPlayers.reduce((s, p) => s + p.overall, 0) / teamPlayers.length)
    : 0;
  const teamValue = teamPlayers.reduce((s, p) => s + p.price, 0);

  // UI actions
  const handleRemovePlayer = (position: string) => {
    setFormation((prev) => ({ ...prev, [position]: null }));
    toast({ title: "Player Removed", description: "Player has been removed from your team." });
  };

  const handleAddPlayer = (player: Player, position: string) => {
    setFormation((prev) => ({ ...prev, [position]: player }));
    setSelectedPosition(null);
    toast({ title: "Player Added!", description: `${player.name} assigned to ${position.toUpperCase()}.` });
  };

  // Field positioning classes
  const getPositionStyle = (position: string) => {
    const pos = {
      gk: "col-start-6 row-start-10",
      rb: "col-start-9 row-start-8",
      cb1: "col-start-7 row-start-8",
      cb2: "col-start-5 row-start-8",
      lb: "col-start-3 row-start-8",
      cm1: "col-start-7 row-start-6",
      cdm: "col-start-5 row-start-6",
      cam: "col-start-6 row-start-4",
      rw: "col-start-9 row-start-2",
      st: "col-start-6 row-start-1",
      lw: "col-start-3 row-start-2",
    } as const;
    return (pos as any)[position] ?? "";
  };

  // ------------ loading / error ------------
  if (isPending) return <div className="p-4">Loading your team… (chainId: {chainId ?? "…"})</div>;

  if (rpcError) {
    return (
      <div className="p-4 text-destructive">
        RPC error for {CLIENT_ID}: <code className="text-xs">{JSON.stringify(rpcError)}</code>
        <div className="mt-2 text-xs text-muted-foreground">chainId: {chainId ?? "unknown"}</div>
        <Button className="ml-0 mt-3" size="sm" onClick={() => location.reload()}>
          Retry
        </Button>
      </div>
    );
  }



  // ------------ UI ------------
  return (
    <div className="flex h-screen overflow-hidden">
      <div className="flex-1 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-center flex-1">
            <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">My Ultimate Team</h1>

          </div>

        </div>

        {showDebug && (
          <UiCard className="p-4">
            <div className="text-sm font-semibold mb-2">Raw getObject response</div>
            <pre className="max-h-64 overflow-auto text-xs">{JSON.stringify(clientResp, null, 2)}</pre>
          </UiCard>
        )}

        {/* Stats + Field */}
        <div className="relative">
          <div className="absolute top-4 right-4 bg-card/95 backdrop-blur-sm border border-gaming-gold/30 rounded-lg p-4 z-20 shadow-lg">
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-gaming-gold">{teamRating}</div>
              <div className="text-xs text-muted-foreground">Team Rating</div>
              <div className="text-lg font-bold text-gaming-green">{teamValue.toLocaleString()} BBC</div>
              <div className="text-xs text-muted-foreground">Team Value</div>
            </div>
          </div>

          <UiCard className="bg-gradient-to-b from-gaming-green/20 to-gaming-green/5 border-gaming-green/30 h-[400px]">
            <div className="relative bg-gradient-to-b from-gaming-green/15 to-gaming-green/5 rounded-xl p-4 h-full border-2 border-gaming-green/40">
              {/* markings */}
              <div className="absolute inset-0 overflow-hidden rounded-xl">
                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-white/60 -translate-y-0.5" />
                <div className="absolute left-1/2 top-1/2 w-20 h-20 border-2 border-white/60 rounded-full -translate-x-1/2 -translate-y-1/2" />
                <div className="absolute left-1/2 top-1/2 w-1 h-1 bg-white/80 rounded-full -translate-x-1/2 -translate-y-1/2" />
                <div className="absolute left-1/2 top-1 w-24 h-10 border-2 border-l-0 border-white/60 -translate-x-1/2 rounded-b-lg" />
                <div className="absolute left-1/2 bottom-1 w-24 h-10 border-2 border-l-0 border-white/60 -translate-x-1/2 rounded-t-lg" />
              </div>

              {/* formation */}
              <div className="relative grid grid-cols-11 grid-rows-11 gap-1 h-full z-10">
                {Object.entries(formation).map(([position, player]) => (
                  <div key={position} className={`${getPositionStyle(position)} flex items-center justify-center`}>
                    {player ? (
                      <div className="relative group">
                        <div className="w-20 h-28 scale-75 hover:scale-85 transition-all duration-200">
                          <PlayerCard player={player} showActions={false} />
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="absolute -top-1 -right-1 w-3 h-3 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-all duration-200 text-xs z-30"
                          onClick={() => handleRemovePlayer(position)}
                        >
                          ×
                        </Button>
                      </div>
                    ) : (
                      <div
                        className={`w-12 h-16 border-2 border-dashed rounded-lg flex items-center justify-center transition-all duration-300 cursor-pointer ${
                          selectedPosition === position
                            ? "border-gaming-gold bg-gaming-gold/20 shadow-glow scale-105"
                            : "border-white/50 bg-white/10 hover:bg-white/20 hover:border-white/70 hover:scale-105"
                        }`}
                        onClick={() => setSelectedPosition(selectedPosition === position ? null : position)}
                      >
                        <div className="text-center">
                          <div className="text-sm mb-0.5 text-white">+</div>
                          <div className="text-[8px] font-bold text-white/90">{position.toUpperCase()}</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </UiCard>
        </div>

        {/* Position picker (no position filtering) */}
        {selectedPosition && (
          <UiCard className="p-6 bg-card/50 backdrop-blur-sm border-gaming-gold/30">
            <h3 className="text-xl font-bold mb-4 text-gaming-gold">Select Player for {selectedPosition.toUpperCase()}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {availablePlayers.slice(0, 12).map((player) => (
                <div
                  key={player.id}
                  className="scale-90 hover:scale-95 transition-transform duration-200 cursor-pointer"
                  onClick={() => handleAddPlayer(player, selectedPosition)}
                >
                  <PlayerCard player={player} showActions={false} />
                </div>
              ))}
            </div>
            <Button variant="ghost" className="mt-4 w-full" onClick={() => setSelectedPosition(null)}>
              Cancel Selection
            </Button>
          </UiCard>
        )}

        {/* Available cards (from chain) */}
        <UiCard className="p-4 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center">
              <span className="text-2xl">⚽</span>
              Available Cards ({availablePlayers.length})
            </h2>
            <Badge variant="outline" className="border-gaming-blue/50 text-gaming-blue text-xs">
              {playersLoading ? "Loading…" : "On-chain"}
            </Badge>
          </div>

          {playersError && (
            <div className="text-xs text-destructive mb-3">
              Failed to load players: {String(playersError?.message || playersError)}
            </div>
          )}

          {!playersLoading && players.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">⚽</div>
              <h3 className="text-lg font-bold mb-1">No cards found on-chain.</h3>
              <p className="text-muted-foreground text-sm">
                Ensure <code>Client.team.players</code> contains either <code>Card</code> structs or <code>Card</code> IDs on testnet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 max-h-40 overflow-y-auto">
              {availablePlayers.map((player) => (
                <div
                  key={player.id}
                  className="w-20 h-28 hover:scale-105 transition-all duration-200 cursor-pointer"
                  onClick={() => {
                    const anyEmpty = Object.entries(formation).find(([, p]) => p === null)?.[0];
                    if (anyEmpty) handleAddPlayer(player, anyEmpty);
                    else toast({ title: "No empty slot", description: "Your formation is full.", variant: "destructive" });
                  }}
                >
                  <PlayerCard player={player} showActions={false} />
                </div>
              ))}
            </div>
          )}
        </UiCard>
      </div>
    </div>
  );
};

export default MyTeam;
