// src/components/Layout.tsx
"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ThemeToggle from "./ThemeToggle";
import { SuiClient } from "@mysten/sui/client";

// ---------- constants (testnet + your Client object) ----------
const TESTNET_URL = "https://fullnode.testnet.sui.io";
const CLIENT_ID =
  "0xf2a3d68a2301037d855f4e1af7069c0bfeba846a6a8dbbc9cf92b64cad0045c9"; // <-- your Client on testnet

interface LayoutProps {
  children: ReactNode;
}

// tiny helper to format large u64 strings nicely
function formatBBC(v: string | number | null | undefined) {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "string" ? Number(v) : v;
  if (!Number.isFinite(n)) return String(v);
  return n.toLocaleString();
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  // ---- BBC balance state ----
  const [bbcBalance, setBbcBalance] = useState<string | null>(null);
  const [bbcLoading, setBbcLoading] = useState<boolean>(true);
  const [bbcError, setBbcError] = useState<string | null>(null);

  // Sui client pinned to testnet
  const sui = useMemo(() => new SuiClient({ url: TESTNET_URL }), []);

  // Fetch the Client object and extract my_coin.balance
  useEffect(() => {
    let cancelled = false;

    async function fetchBalance() {
      setBbcLoading(true);
      setBbcError(null);
      try {
        const resp = await sui.getObject({
          id: CLIENT_ID,
          options: { showContent: true },
        });

        const balance =
          (resp as any)?.data?.content?.fields?.my_coin?.fields?.balance ?? null;

        if (!cancelled) {
          if (balance === null) {
            setBbcError("No coin balance on client.");
            setBbcBalance(null);
          } else {
            setBbcBalance(String(balance));
          }
        }
      } catch (e: any) {
        if (!cancelled) {
          setBbcError(e?.message ?? "Failed to fetch client");
          setBbcBalance(null);
        }
      } finally {
        if (!cancelled) setBbcLoading(false);
      }
    }

    fetchBalance();
    return () => {
      cancelled = true;
    };
  }, [sui]);

  const navItems = [
    { path: "/", label: "My Team", icon: "⚽" },
    { path: "/marketplace", label: "Marketplace", icon: "🏪" },
    { path: "/coins", label: "Buy BBC", icon: "💰" },
  ];

  return (
    <div className="min-h-screen bg-gradient-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                BlockBall
              </div>
              <Badge
                variant="secondary"
                className="bg-gaming-gold/20 text-gaming-gold border-gaming-gold/30"
              >
                Beta
              </Badge>
            </div>

            <nav className="flex space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                    location.pathname === item.path
                      ? "bg-gradient-primary text-primary-foreground shadow-glow"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="flex items-center space-x-4">
              <ThemeToggle />

              {/* BBC balance (live from chain) */}
              <Card className="px-3 py-2 bg-gaming-gold/10 border-gaming-gold/30">
                <div className="flex items-center space-x-2">
                  <span className="text-gaming-gold">💰</span>
                  <span className="font-bold text-gaming-gold">
                    {bbcLoading
                      ? "Loading…"
                      : bbcError
                      ? "— BBC"
                      : `${formatBBC(bbcBalance)} BBC`}
                  </span>
                </div>
              </Card>

            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
