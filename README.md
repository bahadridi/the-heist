# The House That Lies

A phone-first escape race for 2–6 friends, with solo practice. The first guest to bring a doorway into existence and leave the north side of the upper palace wins.

## Play

Run `npm ci` once, then `npm start`. On Windows the existing **Play Heist.bat** launcher also starts this game. Open http://localhost:8125 and create a room. Friends can scan the QR on the same Wi-Fi, or use the room code on the same deployed site. Start once everyone is in. Sit in join order for the ghost procession.

- **Phone** — Move with the left stick, drag to look, and tap the interaction near a station. Tap the current goal for a map. Landscape gives the largest view of the floating palace.
- **Keyboard** — WASD to move, drag to look, arrows to turn or adjust, Space to jump, E to interact, M for map, Escape to return. Use the on-screen buttons for inspections and forgeries.
- **Host** — Start a solo practice run or race with up to five guests. Choose Play again to reset the race with fresh alignments and secrets, or Guest list to let new friends in.

## The race

1. Master two of three wings. Each race mixes a drag alignment with two optical challenges drawn from motion, change blindness and shadow contrast. Complete two rounds of each optical test. Look for the outline if the noise is difficult, replay the curtain, or slide the samples together. Catwalks and the final gate can change between matches.
2. Pair opposite phone edges to restore the seal for a trick and a hint. Adjust the size until the rings match. Solo players see the whole image immediately. In a group you can reveal it after 45 seconds. After guessing, reopen it via Tricks to help a friend.
3. Spend a trick to swap signs, send a shadowless double or forge a shortcut for a friend. Use Tricks → Call a bluff to identify world illusions. At the painted door you get one chance per stage. The genuine picture aligns one axis for you. To expose a fake, sidestep, inspect the seam through a lens or dim the lights. Present evidence with Expose. A correct catch grants ten seconds of the forger's view. A successful deception or catch saves one model adjustment, capped at one per player.
4. In multiplayer, only the first phone in a ghost crossing sees what it carries. The witness can mislead the table. Correct guesses earn a forgery, and a wrong guess can reward the witness. Every match hides three discoveries from a pool of five.
5. Return to the dollhouse on the south terrace. Slide the lamp, balcony and stairs until they form an arch. The first staircase alignment builds a bridge over the sky well for everyone and activates two side portals. You can stage a false gate for a rival from the model. Look for lashes above the real gate’s eye and cross it to escape. Players finishing on the same server tick share the win.
6. The results show a recap of recent routes recorded on this device and a server log of discoveries, bluffs and catches. Reloading clears the local film.

## Hosting and development

- `npm run build` bundles the client with esbuild into the ignored `heist.html` artifact. `npm start` builds it and serves the game. The original entry point, package name and PORT convention are retained for deployment.
- Use a Node process with WebSocket upgrades at the root, GET /qr, and the original Host and X-Forwarded-Proto headers. Serve HTTPS for a public deployment. Room state lives in one process. Restarts clear it. Multiple independent replicas would split rooms.
- A disconnected guest can rejoin from the same tab. Host duties transfer to the first connected player. Empty tables expire after about two minutes. The game targets casual play among friends. Alignment targets exist on the active client to render the illusions, so this is not a hardened competitive client.
- `npm test` exercises progression, movement, door evidence, observation expiry, secrets, ghost rewards, ties, room limits, QR generation, reconnect and six real WebSocket clients.
- `match.js` owns game rules, `server.js` owns transport, `src/rules.js` owns station positions. Scene and movement live in `src/world.js` with the islands in `src/terraces.js`, architecture in `src/pavilions.js`, night sky in `src/firmament.js` and the eclipse dial in `src/orrery.js`. `src/trials.js`, `door.js`, `ghost.js`, `model.js` and `replay.js` render their respective interactions. `src/main.js` binds controls, networking and UI.

## Phone playtest checklist

Sound starts muted. Check the optional sound toggle and paired seal scaling. Test a mid-range Android and an iPhone on the same café Wi-Fi. Check touch accuracy in both orientations, frame pacing at the mirror, QR invites on the production domain, ghost timing, reconnect after screen lock and whether the door is worth inspecting after several rematches.
