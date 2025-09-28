/// Module: team_management
module blockball::team_management;

use std::string::String;
use std::string::utf8;
use sui::object::{Self, UID};
use blockball::user::{Self,Client};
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
public fun transfer_ownership(card: &UID,c1: &mut Team, c2: &mut Team, ctx: &mut TxContext) {
    // Sui enforces ownership, so just transfer the object
    transfer_card(c1,card,c2,ctx)
}

///getter for different fields of the card 
public fun card_id(card: &Card): &UID {
    &card.id
}

public fun rating(card: &Card): u64 {
    card.rating
}

public fun player_name(card: &Card): &String {
    &card.player_name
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
    //assert!(team.owner == tx_context::sender(ctx), 0);
    // Only add if the card is owned by the sender (team owner)
    //assert!(card.owner == tx_context::sender(ctx), 1);

    vector::push_back(&mut team.players, card);
}

/// Remove a card from the team
public fun remove_card(team: &mut Team, card_id: &ID, ctx: &mut TxContext): Card {
    assert!(team.owner == tx_context::sender(ctx), 0);

    let len = vector::length(&team.players);
    let mut i = 0;
    while (i < len) {
        let ref_card = &team.players[i];
        if (object::uid_to_inner(&ref_card.id) == card_id) {
            //card_id.delete();
            return vector::swap_remove(&mut team.players, i)
        };
        i = i + 1;
    };
    //card_id.delete();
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
public fun transfer_card(team: &mut Team, card_id: &UID, new_team: &mut Team, ctx: &mut TxContext) {
    let mut card =  remove_card(team, object::uid_as_inner(card_id), ctx);
    assert!(card.rating == 0,0);
    card.owner = new_team.owner;
    vector::push_back(&mut new_team.players, card);
}


/* Hard coded players for testing */
public fun create_cards(ctx: &mut TxContext): vector<Card> {
    let mut cards = vector::empty<Card>();
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Ronaldo"), price: 100, rating: 95, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Neymar"), price: 90, rating: 92, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Messi"), price: 100, rating: 94, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Mbappe"), price: 95, rating: 93, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"De Bruyne"), price: 85, rating: 91, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Modric"), price: 80, rating: 89, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Salah"), price: 88, rating: 90, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Van Dijk"), price: 82, rating: 89, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Kane"), price: 87, rating: 89, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Suarez"), price: 75, rating: 88, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Benzema"), price: 90, rating: 91, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Griezmann"), price: 78, rating: 87, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Sterling"), price: 76, rating: 86, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Sancho"), price: 74, rating: 85, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Alisson"), price: 80, rating: 89, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Courtois"), price: 79, rating: 88, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Oblak"), price: 78, rating: 88, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Ter Stegen"), price: 77, rating: 87, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Neuer"), price: 76, rating: 86, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Ramos"), price: 75, rating: 86, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Robertson"), price: 74, rating: 85, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Alexander-Arnold"), price: 73, rating: 85, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Alaba"), price: 72, rating: 84, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Chiellini"), price: 71, rating: 84, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Bonucci"), price: 70, rating: 83, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Laporte"), price: 69, rating: 83, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Walker"), price: 68, rating: 82, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Carvajal"), price: 67, rating: 82, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Marcelo"), price: 66, rating: 81, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Busquets"), price: 65, rating: 81, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Kroos"), price: 64, rating: 80, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Casemiro"), price: 63, rating: 80, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Kimmich"), price: 62, rating: 80, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Fabinho"), price: 61, rating: 79, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Fernandinho"), price: 60, rating: 79, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Thiago"), price: 59, rating: 78, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Verratti"), price: 58, rating: 78, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Pogba"), price: 57, rating: 77, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Milinkovic-Savic"), price: 56, rating: 77, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Bruno Fernandes"), price: 55, rating: 77, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Mahrez"), price: 54, rating: 76, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Mount"), price: 53, rating: 76, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Havertz"), price: 52, rating: 75, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Foden"), price: 51, rating: 75, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Sané"), price: 50, rating: 75, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Coman"), price: 49, rating: 74, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Ziyech"), price: 48, rating: 74, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Di Maria"), price: 47, rating: 74, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Bernardo Silva"), price: 46, rating: 74, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Depay"), price: 45, rating: 73, owner: @0x0 });
    vector::push_back(&mut cards, Card { id: object::new(ctx), player_name: utf8(b"Vardy"), price: 44, rating: 73, owner: @0x0 });
    cards
}

public fun create_neymar_only(ctx: &mut TxContext): Card {
    Card {
        id: object::new(ctx),
        player_name: utf8(b"Neymar"),
        price: 90,
        rating: 92,
        owner: @0x0,
    }
}

public fun create_suarez_only(ctx: &mut TxContext): Card {
    Card {
        id: object::new(ctx),
        player_name: utf8(b"Suarez"),
        price: 75,
        rating: 88,
        owner: @0x0,
    }
}







