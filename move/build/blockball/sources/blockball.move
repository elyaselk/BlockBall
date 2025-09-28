/// Module: blockball
module blockball::blockball;

use std::string::String;
use std::vector;
use sui::object::{Self as obj, UID};
use sui::tx_context;
use sui::transfer;
use sui::random::{Self as random,  Random};
use sui::coin::{Self, TreasuryCap, Coin};
use sui::dynamic_object_field as dof;
use blockball::bbc_coin::{BBC_COIN, mint};
use blockball::user::create_client;


use blockball::team_management;
use blockball::team_management::{Team, Card};

/// Keep an index of all player names so we can iterate/filter/shuffle.
public struct PlayerDB has key {
    id: UID,
    names: vector<String>,
}

public entry fun start(
        treasury_cap: &mut TreasuryCap<BBC_COIN>,
        rand: &Random,
        db: &mut PlayerDB,
        add: address,
        ctx: &mut TxContext, 
    ) {
        // 1) Mint starter BBC
        let coin = mint(treasury_cap, 100, ctx);

        let team = new_random_team_under82(db,rand, ctx);
        

        create_client(coin, team, add, ctx);
    }



/// Create the PlayerDB .
/// We also maintain an index of all player names for iteration.
fun init(ctx: &mut tx_context::TxContext) {
    let mut db = PlayerDB { id: obj::new(ctx), names: vector::empty<String>() };

    // Create all player cards
    let mut cards = team_management::create_cards(ctx);

    // Attach each Card under its player_name as the dynamic-field key
    while (!vector::is_empty(&cards)) {
        let card = vector::pop_back(&mut cards);
        let name_ref = team_management::player_name(&card);
        let name_copy = *name_ref; 

        dof::add<String, Card>(&mut db.id, copy name_copy, card);

        vector::push_back(&mut db.names, name_copy);
    };
    vector::destroy_empty(cards);

    // Transfer the DB to the tx sender
    transfer::transfer(db, tx_context::sender(ctx));
}

/// Borrow a Card by player_name (helper you already had)
public fun get_player(db: &PlayerDB, player_name: &String): &Card {
    let key = *player_name;
    dof::borrow<String, Card>(&db.id, copy key)
}

/// Return up to `count` random player names whose rating <= 82 (default use: count=10).
/// Does NOT move cards; just returns the chosen names.
public fun select_random_players_under(db: &mut PlayerDB, mingrade: u64, count: u64, r: &Random, ctx: &mut tx_context::TxContext): vector<String> {
    // Collect eligible names
    let mut eligible = vector::empty<String>();
    let n = vector::length(&db.names);
    let mut i = 0;
    while (i < n) {
        let name_ref = vector::borrow(&db.names, i);
        let card_ref = dof::borrow<String, Card>(&db.id, *name_ref);
        if (team_management::rating(card_ref) <= mingrade) {
            // copy the name into eligible
            vector::push_back(&mut eligible, *name_ref);
        };
        i = i + 1;
    };

    // Shuffle eligible names
    let mut rng = random::new_generator(r, ctx);
    random::shuffle(&mut rng, &mut eligible);

    // Take up to `count` names
    let total = vector::length(&eligible);
    let take_n = if (total < count) total else count;

    // Move first `take_n` into result
    let mut result = vector::empty<String>();
    let mut j = 0;
    while (j < take_n) {
        // pop_back is fine since we've shuffled
        let name = vector::pop_back(&mut eligible);
        vector::push_back(&mut result, name);
        j = j + 1;
    };
    // drop the rest
    // (eligible will be dropped automatically)

    result
}

/// Build and return a new Team by MOVING up to 10 random under-82 cards out of the DB.
/// This consumes those cards from the DB (they’re removed from the dynamic fields).
public fun new_random_team_under82(db: &mut PlayerDB, r: &Random,ctx: &mut tx_context::TxContext): Team {
    let mut team = team_management::new_team(ctx);

    // Choose names
    let mut names = select_random_players_under(db, 82, 11, r, ctx);

    // Move cards out of the DB into the team
    while (!vector::is_empty(&names)) {
        let name = vector::pop_back(&mut names);
        let card = dof::remove<String, Card>(&mut db.id, copy name);
        team_management::add_card(&mut team, card, ctx);
        // drop name (String) automatically
    };
    vector::destroy_empty(names);

    team
}


// bronze pack
public fun open_bronze_pack(
    db: &mut PlayerDB,
    r: &Random,
    ctx: &mut TxContext
): vector<Card> {
    // Pick 3 player names with rating <= 76
    let mut names = select_random_players_under(db, 76, 3, r, ctx);

    // Move the cards out of the DB
    let mut cards = vector::empty<Card>();
    while (!vector::is_empty(&names)) {
        let name = vector::pop_back(&mut names);
        let card = dof::remove<String, Card>(&mut db.id, copy name);
        vector::push_back(&mut cards, card);
        // name dropped automatically
    };
    vector::destroy_empty(names);

    cards
}

//silver pack

public fun open_silver_pack(
    db: &mut PlayerDB,
    r: &Random,
    ctx: &mut TxContext
): vector<Card> {
    // Pick 5 player names with rating <= 82
    let mut names = select_random_players_under(db, 82, 5, r, ctx);

    let mut cards = vector::empty<Card>();
    while (!vector::is_empty(&names)) {
        let name = vector::pop_back(&mut names);
        let card = dof::remove<String, Card>(&mut db.id, copy name);
        vector::push_back(&mut cards, card);
    };
    vector::destroy_empty(names);

    cards
}


// Gold pack 

public fun open_gold_pack(
    db: &mut PlayerDB,
    r: &Random,
    ctx: &mut TxContext
): vector<Card> {
    // Pick 6 player names with rating <= 82
    let mut names = select_random_players_under(db, 82, 6, r, ctx);

    let mut cards = vector::empty<Card>();
    while (!vector::is_empty(&names)) {
        let name = vector::pop_back(&mut names);
        let card = dof::remove<String, Card>(&mut db.id, copy name);
        vector::push_back(&mut cards, card);
    };
    vector::destroy_empty(names);

    // Add guaranteed epic: Suarez (88) for the football magic
    let suarez = team_management::create_suarez_only(ctx);
    vector::push_back(&mut cards, suarez);

    cards
}



// Ultimate pack 
public fun open_ultimate_pack(
    db: &mut PlayerDB,
    r: &Random,
    ctx: &mut TxContext
): vector<Card> {
    let mut names = select_random_players_under(db, 82, 10, r, ctx);

    let mut cards = vector::empty<Card>();
    while (!vector::is_empty(&names)) {
        let name = vector::pop_back(&mut names);
        let card = dof::remove<String, Card>(&mut db.id, copy name);
        vector::push_back(&mut cards, card);
    };
    vector::destroy_empty(names);

    // Add guaranteed legendary: Neymar (92) for the football magic
    let neymar = team_management::create_neymar_only(ctx);
    vector::push_back(&mut cards, neymar);

    cards
}

