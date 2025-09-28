# BlockBall 🏈⚽

**A Decentralized Football Trading Card Game on Sui Blockchain**

BlockBall is a comprehensive blockchain-based football (soccer) trading card game built on the Sui blockchain using the Move programming language. Players can collect, trade, and manage football player cards while earning and spending BBC (BlockBall Coin) tokens in a fully decentralized marketplace.

## 🎯 Project Overview

BlockBall simulates a fantasy football card trading ecosystem where:
- **Players collect digital football player cards** with unique ratings and values
- **Teams are built** using collected player cards 
- **BBC Coins** serve as the in-game currency for all transactions
- **A marketplace** enables peer-to-peer trading of player cards
- **Randomized starter packs** give new players initial teams with lower-rated players

## 🏗️ Technical Architecture

### Blockchain Infrastructure
- **Platform**: Sui Blockchain
- **Language**: Move Programming Language
- **Token Standard**: Sui Coin Framework
- **Storage**: Sui Objects with Dynamic Fields

### Core Components Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        BlockBall Ecosystem                      │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │  BBC Coin   │  │   Client     │  │    Team Management     │  │
│  │  (Currency) │  │ (User Wallet)│  │  (Player Cards & Teams)│  │
│  └─────────────┘  └──────────────┘  └────────────────────────┘  │
│         │                 │                        │             │
│         └─────────────────┼────────────────────────┘             │
│                           │                                      │
│  ┌─────────────────────────────────┐  ┌────────────────────────┐  │
│  │         Marketplace             │  │      Player DB         │  │
│  │    (P2P Trading System)         │  │  (Global Card Pool)    │  │
│  └─────────────────────────────────┘  └────────────────────────┘  │
│                           │                        │             │
│                           └────────────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
```

## 📋 Module Documentation

### 1. BBC Coin Module (`bbc_coin.move`)
**Purpose**: Implements the native currency for the BlockBall ecosystem.

**Key Features**:
- Creates BBC (BlockBall Coin) with 6 decimal places
- Implements minting functionality through TreasuryCap
- Standard Sui coin implementation for seamless integration

**Core Functions**:
```move
public fun mint(treasury_cap: &mut TreasuryCap<BBC_COIN>, amount: u64, ctx: &mut TxContext): Coin<BBC_COIN>
```

**Economic Model**:
- **Initial Supply**: Minted on-demand through treasury
- **Distribution**: 100 BBC given to new players as starter funds
- **Usage**: All marketplace transactions and card purchases

### 2. Team Management Module (`team_management.move`)
**Purpose**: Core game logic for managing player cards and teams.

#### Data Structures:
```move
public struct Card has key, store {
    id: UID,
    player_name: String,    // e.g., "Messi", "Ronaldo"
    price: u64,            // Market value in BBC
    rating: u64,           // Player skill (0-100)
    owner: address,        // Current card owner
}

public struct Team has key, store {
    id: UID,
    players: vector<Card>,  // Up to unlimited cards
    owner: address,         // Team owner
}
```

#### Player Database:
The system includes **50 hardcoded football players** including:
- **Elite Players (90+ rating)**: Messi (94), Ronaldo (95), Mbappé (93), Neymar (92)
- **Top Players (85-89 rating)**: De Bruyne (91), Benzema (91), Salah (90)
- **Good Players (80-84 rating)**: Modric (89), Van Dijk (89), Kane (89)
- **Average Players (75-79 rating)**: Various players for team building
- **Lower-tier Players (≤82 rating)**: Available in starter packs

#### Key Functions:
```move
public fun new_card(player_name: String, price: u64, rating: u64, ctx: &mut TxContext): Card
public fun new_team(ctx: &mut TxContext): Team
public fun add_card(team: &mut Team, card: Card, ctx: &TxContext)
public fun remove_card(team: &mut Team, card_id: &ID, ctx: &mut TxContext): Card
public fun transfer_ownership(card: &UID, c1: &mut Team, c2: &mut Team, ctx: &mut TxContext)
```

### 3. Client Module (`client.move`) 
**Purpose**: User account management integrating BBC coins and teams.

#### Data Structure:
```move
public struct Client has key, store {
    id: UID,
    owner: address,           // User's blockchain address
    my_coin: Coin<BBC_COIN>, // User's BBC balance
    team: Team,              // User's player cards
}
```

#### Financial Operations:
```move
public fun bbc_balance(c: &Client): u64                                    // Check balance
public entry fun deposit_coin(c: &mut Client, coin_in: Coin<BBC_COIN>)     // Add funds
public entry fun spend_bbcs(c1: &mut Client, c2: &mut Client, amount: u64) // Transfer funds
public fun get_amount(c: &mut Client, amount: u64): Coin<BBC_COIN>         // Extract funds
```

#### Card Management:
```move
public fun get_card(c1: &mut Client, card: Card)                           // Add card to team
public fun delete_card(c1: &mut Client, card_id: &ID): Card               // Remove card from team
public fun transfer_card(c1: &mut Client, c2: &mut Client, card_id: &UID) // Direct card transfer
```

### 4. Main Game Module (`blockball.move`)
**Purpose**: Game initialization and player onboarding system.

#### Player Database Management:
```move
public struct PlayerDB has key {
    id: UID,
    names: vector<String>,  // Index of all player names
    // Cards stored as dynamic fields keyed by player name
}
```

#### Core Game Logic:

**New Player Onboarding**:
```move
public entry fun start(
    treasury_cap: &mut TreasuryCap<BBC_COIN>,
    rand: &Random,
    db: &mut PlayerDB,
    ctx: &mut TxContext
)
```
**Process**:
1. Mint 100 BBC starter coins
2. Generate random team of 10 players (rating ≤ 82)
3. Create client account with coins and team
4. Transfer ownership to player

**Random Team Generation Algorithm**:
```move
public fun select_random_players_under82(db: &mut PlayerDB, count: u64, r: &Random): vector<String>
```
**Steps**:
1. Filter all players with rating ≤ 82
2. Shuffle eligible players using Sui's cryptographic randomness
3. Select first 10 players
4. Move cards from global pool to player's team

### 5. Marketplace Module (`marketplace.move`)
**Purpose**: Decentralized peer-to-peer trading system.

#### Data Structures:
```move
public struct Marketplace has key {
    id: UID,
    items: vector<Listing>,           // All active listings
    payments: Table<ID, Coin<BBC_COIN>>, // Seller earnings escrow
}

public struct Listing has key, store {
    id: UID,
    item: Card,                       // Card being sold
    ask: u64,                         // Price in BBC
    client_owner: ID,                 // Seller's client ID
}
```

#### Trading Operations:

**Listing a Card**:
```move
public fun list(marketplace: &mut Marketplace, client: &mut Client, item: ID, ask: u64)
```
1. Remove card from seller's team
2. Create listing with specified price
3. Add to marketplace inventory

**Buying a Card**:
```move
public fun buy(marketplace: &mut Marketplace, client: &mut Client, listingToBuy_id: ID)
```
1. Find matching listing
2. Transfer BBC from buyer to escrow
3. Transfer card to buyer's team
4. Remove listing from marketplace

**Profit Collection**:
```move
public fun take_profits_and_keep(marketplace: &mut Marketplace, client: &mut Client)
```
1. Retrieve seller's earnings from escrow
2. Add BBC to seller's client balance

## 🎮 Game Mechanics

### Player Progression System
1. **Onboarding**: New players receive 100 BBC + 10 random low-tier players
2. **Collection**: Players buy/sell cards to improve their teams
3. **Economics**: Player card values are fixed but market prices can vary
4. **Strategy**: Build optimal teams within budget constraints

### Economic Model
- **Starting Capital**: 100 BBC per new player
- **Card Values**: Range from 44 BBC (lowest) to 100 BBC (Messi/Ronaldo)
- **Market Dynamics**: Players set their own selling prices
- **Earning Potential**: Profit from strategic trading

### Randomization System
- **Cryptographic Randomness**: Uses Sui's secure random number generation
- **Fair Distribution**: Starter teams only include players rated ≤82
- **Balanced Gameplay**: Prevents new players from getting elite cards immediately

## 🚀 Installation & Deployment

### Prerequisites
- **Sui CLI** installed and configured
- **Move development environment** set up
- **Sui wallet** with gas tokens

### Build Instructions
```bash
# Clone the repository
git clone <repository-url>
cd BlockBall

# Build the Move package
sui move build

# Run tests (when available)
sui move test

# Deploy to Sui network
sui client publish --gas-budget 20000000
```

### Deployment Process
1. **Deploy BBC Coin**: Creates currency and treasury capability
2. **Deploy Core Modules**: Team management, client, and marketplace
3. **Initialize Player Database**: Populate with 50 player cards
4. **Create Marketplace**: Set up shared trading object

## 💻 Usage Examples

### Creating a New Player Account
```bash
sui client call --package <PACKAGE_ID> --module blockball --function start \
  --args <TREASURY_CAP> <RANDOM_OBJECT> <PLAYER_DB> \
  --gas-budget 10000000
```

### Trading Cards
```bash
# List a card for sale
sui client call --package <PACKAGE_ID> --module marketplace --function list \
  --args <MARKETPLACE> <CLIENT> <CARD_ID> <PRICE> \
  --gas-budget 5000000

# Buy a listed card  
sui client call --package <PACKAGE_ID> --module marketplace --function buy \
  --args <MARKETPLACE> <CLIENT> <LISTING_ID> \
  --gas-budget 5000000
```

### Managing Your Team
```bash
# Check BBC balance
sui client call --package <PACKAGE_ID> --module user --function bbc_balance \
  --args <CLIENT_OBJECT>

# Transfer card to another player
sui client call --package <PACKAGE_ID> --module user --function transfer_card \
  --args <FROM_CLIENT> <TO_CLIENT> <CARD_ID> \
  --gas-budget 5000000
```

## 🔧 Technical Implementation Details

### Move Language Features Used
- **Structs with Abilities**: `key`, `store` for object capabilities
- **Dynamic Object Fields**: Efficient card storage and lookup
- **Vector Operations**: Team and marketplace management
- **Cryptographic Randomness**: Fair team generation
- **Coin Framework**: Standard token implementation
- **Object Transfer**: Ownership management

### Security Considerations
- **Ownership Verification**: All operations check sender permissions
- **Asset Safety**: Cards cannot be duplicated or lost
- **Economic Balance**: No inflation beyond controlled minting
- **Randomness Integrity**: Uses Sui's verifiable randomness

### Scalability Features  
- **Dynamic Fields**: Efficient storage for large card collections
- **Shared Objects**: Marketplace supports concurrent access
- **Gas Optimization**: Minimal computational overhead per operation

### Error Handling
```move
const E_NOT_OWNER: u64 = 0;           // Unauthorized access attempt
const E_INSUFFICIENT_BALANCE: u64 = 1; // Not enough BBC for transaction
const EAmountIncorrect: u64 = 0;      // Invalid payment amount
const ENotListed: u64 = 1;            // Card not found in marketplace
```

## 🎯 Future Enhancements

### Gameplay Features
- **Tournaments**: Organized competitions with prize pools
- **Card Rarity System**: Different tiers with varying drop rates  
- **Player Statistics**: Performance tracking and achievements
- **Season System**: Time-limited events and rewards

### Technical Improvements
- **Oracle Integration**: Real-world player performance updates
- **Governance Token**: Community-driven game evolution
- **Mobile Interface**: User-friendly DApp frontend
- **Analytics Dashboard**: Trading statistics and market insights

## 🤝 Contributing

This project welcomes contributions in several areas:
- **New Player Cards**: Expanding the player database
- **Game Mechanics**: Additional features and rule sets  
- **UI Development**: Frontend interface creation
- **Testing**: Comprehensive test coverage
- **Documentation**: User guides and tutorials

## 📜 License

This project is open source. Please refer to the license file for usage terms and conditions.

---

**BlockBall** represents the future of digital collectibles gaming, combining the excitement of football with blockchain technology's transparency and ownership guarantees. Join the revolution in decentralized gaming! ⚽🚀