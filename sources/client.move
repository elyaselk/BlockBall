module blockball::user {
    use std::vector;
    use sui::object::{Self as object, ID, UID};
    use sui::tx_context::{Self as tx, sender, TxContext};
    use sui::transfer; // still fine for non-coin objects like Client
    use blockball::team_management::{Self,Team,Card};
    use blockball::bbc_coin::BBC_COIN;
    use sui::coin::{Self as coin, TreasuryCap, Coin};


    const E_NOT_OWNER: u64 = 0;
    const E_INSUFFICIENT_BALANCE: u64 = 1;

    public struct Client has key, store {
        id: UID,
        owner: address,
        my_coin: Coin<BBC_COIN>,
        team: Team,
    }


    public entry fun create_client(coin_in: Coin<BBC_COIN>, team: Team, ctx: &mut TxContext) {
        let addr = sender(ctx);
        let client = Client {
            id: object::new(ctx),
            owner: addr,
            my_coin: coin_in,
            team : team,
        };
        transfer::transfer(client, addr);
    }
    public fun get_card(c1 : &mut Client, card : Card, ctx: &mut TxContext){
        team_management::add_card(&mut c1.team,card,ctx)
    }
    public fun delete_card(c1 : &mut Client,card_id: &ID, ctx: &mut TxContext): Card {
        team_management::remove_card(&mut c1.team, card_id, ctx)
    }

    public fun transfer_card(c1 : &mut Client, c2 : &mut Client, card_id : &UID, ctx: &mut TxContext){
        team_management::transfer_ownership(card_id,&mut c1.team,&mut c2.team,ctx);
    }

    public fun owner(c: &Client): address { c.owner }

    public fun bbc_balance(c: &Client): u64 {
        coin::value(&c.my_coin)
    }

    public entry fun deposit_coin(c: &mut Client, coin_in: Coin<BBC_COIN>, ctx: &mut TxContext) {
        assert!(c.owner == sender(ctx), E_NOT_OWNER);
        // mutate in place; no reassignment
        coin::join(&mut c.my_coin, coin_in);
    }

    public entry fun spend_bbcs(c1: &mut Client, c2 : &mut Client,amount: u64, ctx: &mut TxContext) {
        assert!(c1.owner == sender(ctx), E_NOT_OWNER);
        assert!(coin::value(&c1.my_coin) >= amount, E_INSUFFICIENT_BALANCE);
        // split signature: (&mut Coin<T>, u64) -> Coin<T>
        let out = coin::split(&mut c1.my_coin, amount, ctx);
        // coins must use coin::transfer
        deposit_coin(c2, out, ctx);
    }
    public fun get_amount(c : &mut Client, amount : u64, ctx : &mut TxContext) : Coin<BBC_COIN>{
        assert!(coin::value(&c.my_coin) >= amount, E_INSUFFICIENT_BALANCE);
        let out = coin::split(&mut c.my_coin, amount, ctx);
        out
    }
}