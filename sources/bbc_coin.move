module bbc::bbc_coin {
    use sui::coin::{Self, TreasuryCap, Coin};
    use sui::tx_context::{Self, TxContext};
    use std::option;

    public struct BBC_COIN has drop {}

    fun init(witness: BBC_COIN, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness,
            6,                      // decimals
            b"BBC",                 // symbol (short ticker)
            b"BBC Coin",            // name (full name)
            b"My BBC Coin",         // description
            option::none(),         // icon_url (add one if you want)
            ctx,
        );
        transfer::public_freeze_object(metadata);
        transfer::public_transfer(treasury, ctx.sender())
    }
    public fun mint(
        treasury_cap: &mut TreasuryCap<BBC_COIN>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext,
    ) {
        let coin = coin::mint(treasury_cap, amount, ctx);
        transfer::public_transfer(coin, recipient)
    }
}