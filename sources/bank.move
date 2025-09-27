module blockball::Bank {
    use std::option::none;
    use std::string::{Self, String};
    use sui::balance::{Self, Balance};
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::sui::SUI;
    use sui::token::{Self, Token, ActionRequest};
    use sui::tx_context::sender;
    use blockball::bbc::BBC;

    const EUnknownAmount: u64 = 0;

    // Bundle prices in MIST (1 SUI = 1_000_000_000 MIST)
    const SMALL_BUNDLE: u64 = 5_000_000_000;    // 5 SUI
    const SMALL_AMOUNT: u64 = 50;

    const MEDIUM_BUNDLE: u64 = 50_000_000_000;  // 50 SUI
    const MEDIUM_AMOUNT: u64 = 1_000;

    const LARGE_BUNDLE: u64 = 500_000_000_000;  // 500 SUI
    const LARGE_AMOUNT: u64 = 25_000;

    const BBC_TO_SUI_RATE: u64 = 1_000_000; // 100 BBC = 1 SUI

    public struct Bank has key {
        id: UID,
        sui_balance: Balance<SUI>,
        bbc_treasury: TreasuryCap<BBC>,
    }

    
    public fun buy_bbc(
        self: &mut Bank,
        payment: Coin<SUI>,
        ctx: &mut TxContext,
    ): (Token<BBC>, ActionRequest<BBC>) {
        let amount = coin::value(&payment);
        let purchased = amount / BBC_TO_SUI_RATE;
        assert!(purchased > 0, EUnknownAmount);

        coin::put(&mut self.sui_balance, payment);

        let bbcs = token::mint(&mut self.bbc_treasury, purchased, ctx);
        let req = token::new_request(buy_action(), purchased, none(), none(), ctx);

        (bbcs, req)
    }

    public fun buy_action(): String { string::utf8(b"buy") }
}
