module blockball::marketplace;

use sui::table::{Self, Table};
use sui::object::{Self as object, ID, UID};
use sui::coin::{Self,Coin};
use sui::bag::{Self,Bag};
use blockball::bbc_coin::BBC_COIN;
use blockball::team_management::Card;
use blockball::team_management;
use blockball::user::{Self,Client};
use sui::tx_context::{Self as tx, TxContext};
use sui::dynamic_object_field as dof;

const EAmountIncorrect: u64 = 0;
const ENotListed: u64 = 1;
const ENotOwner : u64 = 2;

public struct Marketplace has key {
    id: UID,
    items: vector<Listing>,
    payments: Table<ID, Coin<BBC_COIN>>,
}


public struct Listing has key, store {
    id: UID,
    item : Card,
    ask: u64,
    client_owner: ID,
}

public fun delete_listing(listing: Listing) : Card {
    let Listing { id, item , ..} = listing;
    id.delete();
    item
}
/// Create a new shared Marketplace.
public fun create(ctx: &mut TxContext) {
    let id = object::new(ctx);
    let items = vector[];
    let payments = table::new<ID, Coin<BBC_COIN>>(ctx);
    transfer::share_object(Marketplace {
        id,
        items,
        payments,
    })
}

/// List an item at the Marketplace.
public fun list(
    marketplace: &mut Marketplace,
    client : &mut Client,
    item : ID,
    ask: u64,
    ctx: &mut TxContext,
) {
    let card = user::delete_card(client, &item,ctx);

    let mut listing = Listing {
        id : object::new(ctx),
        item : card,
        ask,
        client_owner : object::id(client),
    };
    vector::push_back(&mut marketplace.items, listing)
}

/// Internal function to remove listing and get an item back. Only owner can do
/// that.
fun delist(
    marketplace: &mut Marketplace,
    client: &mut Client,
    listing: &mut Listing,
    ctx: &mut TxContext,
){
    let len = vector::length(&marketplace.items);
    let mut i = 0;
    while (i < len) {
        let ref_listing = &marketplace.items[i];
        if (&ref_listing.id == &listing.id) {
            let listing1 = vector::swap_remove(&mut marketplace.items, i);
            let card = delete_listing(listing1);
            user::get_card(client,card, ctx);
        };
        i = i + 1;
    };

    
}


fun buy(
    marketplace: &mut Marketplace,
    client : &mut Client,
    listingToBuy: Listing,
    paid: Coin<BBC_COIN>,
    ctx: &mut TxContext,
){
    let clientId =  object::id(client);
    assert!(listingToBuy.ask == paid.value(), EAmountIncorrect);
    if (marketplace.payments.contains(clientId)) {
        marketplace.payments.borrow_mut(clientId).join(paid)
    } else {
        marketplace.payments.add(clientId, paid)
    };
    user::get_card(client,delete_listing(listingToBuy), ctx);
    
}


/// Internal function to take profits from selling items on the `Marketplace`.
fun take_profits(
    marketplace: &mut Marketplace,
    client: &mut Client,
    ctx: &TxContext,
): Coin<BBC_COIN> {
    marketplace.payments.remove(object::id(client))
}

#[lint_allow(self_transfer)]
public fun take_profits_and_keep(
    marketplace: &mut Marketplace,
    client : &mut Client,
    ctx: &mut TxContext,
) {
    let coin = take_profits(marketplace,client, ctx);
    user::deposit_coin(client,coin,ctx);
}