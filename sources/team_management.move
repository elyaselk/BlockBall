/// Module: team_management
module blockball::team_management;

use std::string::String;
use sui::object::{Self, UID};
use sui::tx_context::{Self, TxContext};
use sui::transfer;
use std::vector;

/// A player card. Can be possessed by a unique player and shared with others.
public struct Card has key, store {
    id: UID,
    player_name: String, 
    price: u64,
    rating: u64,
    owner: address,
}

/// A Team contains all the players cards possessed by a user
public struct Team has key, store {
    id: UID,
    players: vector<Card>,
    owner: address,
}


/// ------------------------ Card related methods ----------------------------------------------------
/// Creates a new Card and assigns it to the sender as owner
public fun new_card(player_name: String, price: u64, rating: u64, ctx: &mut TxContext): Card {
    Card {
        id: object::new(ctx),
        player_name,
        price,
        rating,
        owner: tx_context::sender(ctx),
    }
}

/// Transfers ownership of the card to a new address (this method should be used by the market place)
public fun transfer_ownership(mut card: Card, new_owner: address, ctx: &TxContext) {
    // Sui enforces ownership, so just transfer the object
    card.owner = new_owner;
    transfer::transfer(card, new_owner);
}



/// ------------------------ Team related methods ----------------------------------------------------

/// Create a new team
public fun new_team(ctx: &mut TxContext): Team {
    Team {
        id: object::new(ctx),
        players: vector::empty<Card>(),
        owner: tx_context::sender(ctx),
    }
}

/// Add a card to the team
public fun add_card(team: &mut Team, card: Card, ctx: &TxContext) {
    // Only the team owner (object owner) can add cards
    assert!(team.owner == tx_context::sender(ctx), 0);
    // Only add if the card is owned by the sender (team owner)
    assert!(card.owner == tx_context::sender(ctx), 1);

    vector::push_back(&mut team.players, card);
}

/// Remove a card from the team
public fun remove_card(team: &mut Team, card_id: UID, ctx: &mut TxContext): Card {
    assert!(team.owner == tx_context::sender(ctx), 0);

    let len = vector::length(&team.players);
    let mut i = 0;
    while (i < len) {
        let ref_card = &team.players[i];
        if (&ref_card.id == &card_id) {
            card_id.delete();
            return vector::swap_remove(&mut team.players, i)
        };
        i = i + 1;
    };
    card_id.delete();
    // If not found, return a default card
    Card {
    id: object::new(ctx),
    player_name: b"".to_string(),
    price: 0,
    rating: 0,
    owner: @0x0,
    }
}

/// Transfer a card to another user (this method should be called instead of remove_card directly)
public fun transfer_card(team: &mut Team, card_id: UID, new_owner: address, ctx: &mut TxContext) {
    let card = remove_card(team, card_id, ctx);
    assert!(card.rating == 0,0);
    transfer::public_transfer(card, new_owner);  
    // You can add logic here to transfer to a marketplace if needed
}
