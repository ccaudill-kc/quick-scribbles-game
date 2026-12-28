# Quick Scribbles

A 60-second drawing party game for the family. Everyone uses their own phone, tablet or laptop for cards, timer and points, and draws on real paper.

## How to play

The **i** button at the top of every screen shows these rules during the game.

1. One person taps **Start a party** and becomes the gamemaster. They play too, unless a laptop is running the game.
2. Everyone else taps **Join a party** and enters the 4-letter access code and their name, or opens the invite link.
3. The gamemaster picks a deck (Easy, Hard, Impossible, or Mix), sets the **points to win** (30 unless changed, or no limit), and hits **Go!**
4. Every phone counts down **3, 2, 1, GO!** together, then shows a different card: one category, ten things to draw. You have 60 seconds. **No letters, numbers or symbols.**
5. The last 10 seconds tick down to a big hit from the band. When the screen says **Pencils down!**, take turns holding up your paper. The others see your category and shout guesses while you check your list. Say how many they got, and the gamemaster adds your points with **−** and **+**.
6. The scores screen shows everyone's points. The gamemaster can fix any of them there, then start the next round. Once everyone has had a turn, the first person to reach the goal wins; if the top score is tied, play a tiebreaker. The gamemaster can also tap **Finish the game** at any scores screen. **Replay with party** starts over with the same people and code.

## Play from a laptop (recommended)

A laptop runs the game and acts as the **gamemaster**. It doesn't get a card: it shows the code, the big timer and everyone's points, and it plays the sound. Phones only open a page on the laptop, so they never have to connect to each other, and the game doesn't use the internet.

**Set up, once only**

1. Install **Node.js** (the LTS version) from [nodejs.org](https://nodejs.org).
2. On a Mac, open **Terminal** and run this. It makes a **Quick Scribbles** app in the Applications folder inside your home folder. Run it again any time to get the latest version.

   ```
   curl -fsSL https://ccaudill-kc.github.io/quick-scribbles-game/install-mac.sh | bash
   ```

**Every game night**

1. Open the **Quick Scribbles** app. The game opens in the browser.
2. If the laptop asks whether to allow incoming connections, choose **Allow**. Phones can't get in otherwise.
3. Tap **Start a party**, then **Open the party**.
4. Players join the same Wi-Fi and scan the code on the laptop's screen, or type the address and access code it shows.
5. When you're done, click **Terminate** at the top of the laptop's screen. Closing the tab doesn't stop the server; opening the app again brings the page back.

Keep the laptop plugged in with the lid open.

**On Windows or Linux**, or without the app, download this repository, open a terminal in its folder and run `node server.mjs`. On Windows, allow **Private networks** if the firewall asks.

If a phone can't open the page: check it's on the same Wi-Fi (not a guest network or mobile data), turn off any VPN on both devices, and check the laptop's firewall. Some routers stop devices from reaching each other at all; if so, connect everyone to one phone's hotspot.

## Put it online

1. Get these files onto the `main` branch.
2. **Settings → General → Danger Zone → Change visibility → Public.** GitHub Pages needs a public repository on the free plan. With GitHub Pro you can skip this step.
3. **Settings → Pages → Source: Deploy from a branch → `main`, `/ (root)` → Save.**
4. After a minute or two, the game is live at `https://ccaudill-kc.github.io/quick-scribbles-game/`. Open it on each phone.

There is no build step. Any change pushed to `main` goes live by itself.

## Add it to an iPhone home screen

Open the address in Safari, tap **Share → Add to Home Screen → Add**. It appears as **Scribbles** with its own icon. On Android, use Chrome's menu → **Add to Home screen**.

## Good to know

- **Phones connect directly when they can.** Some networks block that, even with everyone on the same Wi-Fi. A backup relay, set in `js/config.js`, carries the game when that happens. Without one, a blocked phone can't join.
- **Keep the gamemaster's phone open on the game.** It runs the party. The game keeps the screen awake where the phone allows it, and if the page is refreshed the party picks up where it left off.
- **A dropped phone rejoins by itself.** If someone closes the page completely, they can rejoin with the same code and name and keep their points.
- **Turn up the gamemaster's volume.** Only their device plays sound, so a room full of phones doesn't echo. The band counts everyone in with 3, 2, 1, GO!, and the last 10 seconds tick down to a big hit. If the gamemaster refreshes the page, they tap the screen once so the browser allows sound.
- **Cards don't repeat** until a deck runs out. The gamemaster's phone remembers used cards between parties.
- Nothing is stored online. When a laptop runs the game, nothing leaves your Wi-Fi. On the website version, the free [PeerJS](https://peerjs.com) service introduces the phones to each other. If the relay is needed, the game passes through it encrypted.

## Changing things

| To change | Edit |
| --- | --- |
| Cards | `js/cards.js`, one card per line. Stick to things everyone 12 and over would know |
| Round length, usual points goal, player limit, connection relay | `js/config.js` |
| Colours and fonts | top of `css/style.css` |
| 3, 2, 1, GO! sound | replace `sounds/count-in.mp3` (GO must land 3 seconds in) |
| Last-10-seconds sound | replace `sounds/pencils-down.mp3` (the final hit must land 10 seconds in) |
| Rules and scoring | `js/game.js` |

To test, run `npm install`, then `npm test` (cards and rules), `npm run test:layout` (every card readable on every screen size) `npm run test:e2e` (whole games across several browsers) and `npm run test:lan` (a whole game run from a laptop).

The project plan is in [docs/PLAN.md](docs/PLAN.md).

Fonts: Ranchers and Signika (SIL Open Font License). Networking: PeerJS (MIT). QR code: qrcode-generator (MIT). Sound instruments: MuseScore General soundfont (MIT). The font, PeerJS and QR code licences sit beside their files. All cards were written for this project.
