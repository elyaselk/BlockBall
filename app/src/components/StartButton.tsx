import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount, useSignAndExecuteTransaction } from "@mysten/dapp-kit";
import { SuiClient } from "@mysten/sui.js/client";
import { Ed25519Keypair } from "@mysten/sui.js/keypairs/ed25519";
import { fromB64 } from "@mysten/bcs";
import { Button } from "@/components/ui/button";
import { useClient } from "@/config/useClient";

// --- constants from your JSON ---
const PACKAGE_ID   = "0x0df957d7f7a6b502ec44993eb6d03fd846106d110749e4381b0248de0a8b90c8";
const MODULE       = "blockball";
const FN           = "start";
const TREASURY_CAP = "0x2e02f1fc9caaee93378a6dc689052af91d4a59eaa987fb62de2a1988167d6c9f";
const SHARED_ID    = "0x0000000000000000000000000000000000000000000000000000000000000008";
const SHARED_VER   = "43342337";
const PLAYER_DB    = "0x93a8a0582ffbac10bc78a9b025effba4b8ed9e337e65df38367e659457ec881f";

// --- admin keypair (replace with your actual admin private key, base64-encoded) ---
const ADMIN_PRIVATE_KEY_B64 = "AAhunN4E0/8/DYmP6I4lw/iWesQWB777MKebTYTnhkQl";
let secretKey =  fromB64(ADMIN_PRIVATE_KEY_B64)// or import from config
if (secretKey.length === 33) {
  secretKey = secretKey.slice(1);
}
const adminKeypair = Ed25519Keypair.fromSecretKey(secretKey);
const adminAddress = adminKeypair.getPublicKey().toSuiAddress();

export function StartButton() {
  const setClient = useClient((s) => s.setClient);
  const [loading, setLoading] = useState(false);
const account = useCurrentAccount();


  const onStart = async () => {
    setLoading(true);
    try {

      const tx = new Transaction();

      const treasuryCap = tx.object(TREASURY_CAP);
      const sharedRef   = tx.sharedObjectRef({ objectId: SHARED_ID, initialSharedVersion: Number(SHARED_VER), mutable: false });
      const playerDb    = tx.object(PLAYER_DB);
      const senderAddr  = tx.pure.address(account.address);

      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE}::${FN}`,
        arguments: [treasuryCap, sharedRef, playerDb, senderAddr],
      });
      tx.setSender(adminAddress);
      tx.setGasBudget(100_000_000);

      const client = new SuiClient({ url: "https://fullnode.testnet.sui.io" });
      
      console.log(account.address);
      const bytes = await tx.build({client});
      // Sign and execute as admin
      const res = await client.signAndExecuteTransactionBlock({
        signer: adminKeypair,
        transactionBlock: bytes,
        options: { showEffects: true, showEvents: true, showObjectChanges: true },
      });
      console.log("Start result:", res);
      
      const clientChange = res.objectChanges?.find(
        (c: any) => c.type === "created" && String(c.objectType).endsWith("::user::Client")
      );
      const clientId: string | undefined = clientChange?.objectId;

      if (!clientId) {
        console.warn("Client object not found in objectChanges", res.objectChanges);
        alert("Start succeeded, but Client id not found.");
        return;
      }

      setClient(adminAddress, clientId);
      console.log("Start OK:", { wallet: adminAddress, clientId });
    } catch (e) {
      console.error(e);
      alert("Transaction failed. See console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={onStart} disabled={loading}>
      {loading ? "Starting…" : "Start"}
    </Button>
  );
}
