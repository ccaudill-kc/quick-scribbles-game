# Quick Scribbles: project plan

**Goal:** a family drawing game that runs free on GitHub Pages, with nothing to install and no accounts.

**Critical path:** try the laptop version with two real phones → game night.

| Phase | What it delivers | Owner | Depends on | Status |
| --- | --- | --- | --- | --- |
| 1. Rules and decks | Game logic, 135 cards | Claude | – | Done |
| 2. Parties | Access codes, joining, reconnecting | Claude | 1 | Done |
| 3. Screens | Carnival design, timer, points | Claude | 1, 2 | Done |
| 4. Testing | Automated full games | Claude | 1–3 | Done |
| 5. Launch | Live web address | You | 4 | Done |
| 6. Laptop version | A laptop runs the game, so phones don't have to connect to each other | Claude | 4 | Done |
| 7. Real-phone check | Proof it works in your house | You | 6 | **Next** |
| 8. After game night | Changes based on how it played | Both | 7 | Ideas below |

## Phase 1: Rules and decks

- [x] Easy, Hard and Impossible decks, 45 cards each, ten items per card, plus a Mix option
- [x] Every player gets a different card; no repeats until a deck runs out
- [x] Everything on the cards is something the family should know, ages 12 and over
- [x] Points on trust: players say how many were guessed and the gamemaster adds them
- [x] The gamemaster sets the points to win before each game; ties go to another round
- [x] Replay with the same party and code
- [x] Cards stay secret: a phone only receives what its player may see

## Phase 2: Parties

- [x] 4-letter access code and invite link, for up to 12 players
- [x] Players rejoin by themselves after a refresh or dropped connection
- [x] The gamemaster can refresh without losing the game
- [x] Late arrivals join the next round
- [x] If a player's phone dies on their turn, the gamemaster gets their answer list

## Phase 3: Screens

- [x] Yellow carnival booth, striped awning, lit sign, ticket-stub players
- [x] Strongman-tower timer: the puck climbs to the bell over 60 seconds
- [x] Plus and minus on each player's turn and on the scores screen, on the gamemaster's phone only
- [x] 3, 2, 1, GO! shown on every device together
- [x] Two sounds, played by the gamemaster's device only: 3, 2, 1, GO!, and the last 10 seconds ticking down to a big hit at zero
- [x] Info button with the rules on every screen
- [x] Home-screen icon for iPhone and Android
- [x] Fits small phones, tablets and sideways screens

## Phase 4: Testing

- [x] Card format and rules tests
- [x] All 135 cards measured on ten screen sizes, phone to laptop: every word visible and none cut off
- [x] Full games across separate browsers: joining, a mid-round refresh, a dropped phone, a late arrival, scoring

## Phase 5: Launch

Do these in order. Each one blocks the next. Steps are in the [README](../README.md#put-it-online).

- [x] Merge the finished branch into `main`
- [x] Make the repository public (**required on GitHub's free plan**)
- [x] Turn on GitHub Pages from `main`
- [ ] Open the address and save it to each phone's home screen

## Phase 6: Laptop version

Added because two devices on the same Wi-Fi found the party but couldn't link to each other.

- [x] The laptop is the gamemaster and doesn't play
- [x] A Mac app starts it, and a Terminate button on the laptop's screen stops it completely
- [x] Players join by QR code, or by address and access code
- [x] Tested with a full game, including a Wi-Fi drop and a laptop refresh

## Phase 7: Real-phone check

**Do this before game night.** Real phones, the router and the laptop's firewall can't be tested automatically.

- [ ] Start the laptop version, join from two phones, play one round
- [ ] At least one iPhone and one Android, if the family has both
- [ ] Every device counts in together with 3, 2, 1, GO!
- [ ] The gamemaster's device ticks through the last 10 seconds and lands the hit at zero, even an iPhone switched to silent, and is loud enough for the room
- [ ] Lock a player's phone for 20 seconds, unlock it, check that it rejoins
- [ ] Refresh the gamemaster's page during a round

## Phase 8: After game night

Pick from these once you've played:

- [ ] A deck per player, so kids draw Easy while adults draw Impossible
- [ ] Family cards: inside jokes, relatives, places you've been
- [ ] A guessing timer, if turns run long

## Risks

| Risk | Effect | What covers it |
| --- | --- | --- |
| The laptop's firewall or the router blocks phones | Phones can't open the laptop's page | Allow incoming connections, avoid guest Wi-Fi, or use a phone's hotspot |
| The laptop sleeps | The game pauses for everyone | Keep it plugged in with the lid open |
| Website version: the free PeerJS service is down | No new players can join; a game in progress carries on | Retries by itself. If it happens often, `js/config.js` can point to another server |
| Website version: a network blocks phones from linking directly | They can't join, even on the same Wi-Fi | Use the laptop version, or add a relay (`relay` in `js/config.js`) |
| The gamemaster's phone locks or runs out of battery | The game pauses for everyone | Screen stays awake, party resumes on reopening. Plug that phone in |
