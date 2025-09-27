module blockball::user {
    use std::vector;
    use sui::object::{Self, ID, UID};
    use sui::tx_context::{Self, sender, TxContext};
    use sui::transfer::{Self, transfer};

    const E_NOT_OWNER: u64 = 0;
    const E_INSUFFICIENT_BALANCE: u64 = 1;

    public struct Client has key, store {
        id: UID,
        owner: address,
        bbc_balance: u64,
        players: vector<ID>,
        team_address: address, // <-- Add comma here!
    }

    entry fun create_client(ctx: &mut TxContext) {
        let sender_addr = sender(ctx);
        let client = Client {
            id: object::new(ctx),
            owner: sender_addr,
            bbc_balance: 0,
            players: vector::empty<ID>(),
            team_address: sender_addr, // or set as needed
        };
        transfer::transfer(client, sender_addr);
    }

    public fun owner(client: &Client): address { client.owner }
    public fun bbc_balance(client: &Client): u64 { client.bbc_balance }
    public fun players_len(client: &Client): u64 { vector::length<ID>(&client.players) }
    public fun player_at_unchecked(client: &Client, idx: u64): ID {
        *vector::borrow<ID>(&client.players, idx)
    }

    public fun add_balance_owner_guard(client: &mut Client, amount: u64, ctx: &mut TxContext) {
        assert!(client.owner == sender(ctx), E_NOT_OWNER);
        client.bbc_balance = client.bbc_balance + amount;
    }

    public fun spend_balance_owner_guard(client: &mut Client, amount: u64, ctx: &mut TxContext) {
        assert!(client.owner == sender(ctx), E_NOT_OWNER);
        assert!(client.bbc_balance >= amount, E_INSUFFICIENT_BALANCE);
        client.bbc_balance = client.bbc_balance - amount;
    }

    public fun add_player_owner_guard(client: &mut Client, player_id: ID, ctx: &mut TxContext) {
        assert!(client.owner == sender(ctx), E_NOT_OWNER);
        vector::push_back<ID>(&mut client.players, player_id);
    }

    public fun remove_player_at_owner_guard(client: &mut Client, idx: u64, ctx: &mut TxContext): ID {
        assert!(client.owner == sender(ctx), E_NOT_OWNER);
        vector::swap_remove<ID>(&mut client.players, idx)
    }

    public fun remove_player_id_owner_guard(client: &mut Client, target: ID, ctx: &mut TxContext): (bool, ID) {
        assert!(client.owner == sender(ctx), E_NOT_OWNER);
        let len = vector::length<ID>(&client.players);
        let mut i = 0;
        while (i < len) {
            let cur = *vector::borrow<ID>(&client.players, i);
            if (cur == target) {
                let removed = vector::swap_remove<ID>(&mut client.players, i);
                return (true, removed)
            };
            i = i + 1;
        };
        (false, target) // Return the target if not found, or use a special constant if you have one
    }

    entry fun add_player(client: &mut Client, player_id: ID, ctx: &mut TxContext) {
        add_player_owner_guard(client, player_id, ctx)
    }

    entry fun remove_player_at(client: &mut Client, idx: u64, ctx: &mut TxContext) {
        let _ = remove_player_at_owner_guard(client, idx, ctx);
    }

    entry fun add_bbcs(client: &mut Client, amount: u64, ctx: &mut TxContext) {
        add_balance_owner_guard(client, amount, ctx)
    }

    entry fun spend_bbcs(client: &mut Client, amount: u64, ctx: &mut TxContext) {
        spend_balance_owner_guard(client, amount, ctx)
    }
}
