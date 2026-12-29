# The Heist
Rival thieves in an illusionist's mansion. Six masks, one real. 1 to 6 players, rivals can fill empty seats.

- **Play:** double-click `Play Heist.bat`. Friends on the same Wi-Fi scan the QR code.
- **PC controls:** WASD, click once to steer with the mouse (Esc frees it), Space jump, E Eye, F or click shove, Q take/drop.
- **Test:** `npm test` checks the house and lets rivals play matches at speed, about 50 seconds. `node test/duel.js` checks lying, shoving and scoring, about 25 seconds.
- **Tuning:** `RULE` at the top of `src/shared.js` (night length, cooldowns, points, speeds).

## Rules
- Three nights of 6 minutes. After 2 minutes the rope comes down. Escape with the real mask: 3 points, 5 on the last night. A fake: -2, and scores can go below zero.
- The six masks differ in metal (silver, gold), mouth (crying, smiling) and cracks. Six clues, two per trait, each hidden by an illusion:
  - Giant safe: the key keeps the size it has in your eye. Grab it from close, aim at the safe from far, let go.
  - Endless corridor: it repeats until you walk it the way the plate says.
  - Message in the mirror: it only exists in the reflection. Follow where the reflected busts look.
  - Broken writing: paint in the hall becomes a word from one spot.
  - Shadow: slide the lamp until the hanging junk casts a picture.
  - False room: it isn't as deep as it looks.
- After reading a clue you can twist it, twice a night. The next reader sees the opposite. Nobody is told. A lie has one mistake: cup shadow, corners, moon or fingers. Whoever fooled you gets 3 when you take that fake out.
- Notebook: mark clues True or Lie. A lie counts as its opposite when masks are crossed out. A clue that changed keeps both versions.
- Sabotage: lights out in a room, lock its door, shove. A mask shoved loose near the rope falls to the hall floor.
- Step into an empty frame to look like a portrait. Stand at the mirror to send out a double carrying a mask, once a night.
- The Eye recharges in 10 seconds and can't be used while carrying.

## Files
| File | What it affects |
|---|---|
| `src/shared.js` | House plan, furniture positions, rules |
| `server.js` | The match and the rivals |
| `src/surface.js` | Worn materials: colour, bump and roughness maps made in code |
| `src/kit.js` | Lamp light, contact shadow and hall reflections, added to every material |
| `src/house.js` | Rooms, portraits, painted corridors, mirror, light shafts |
| `src/props.js` | Repeated props drawn with instancing: armour, palms, clocks, chairs, papers, dust |
| `src/post.js` | Final image: haze around lamps, blur when the Eye is used, glow on bright lights only, ACES, colour grade, vignette. Also picks the resolution |
| `src/trials.js` | The six illusions that hide clues, frames, mirror double |
| `src/cards.js` | Clue cards and the mistakes that give a lie away |
| `src/smooth.js` | Camera arm, and smooth movement of other players |
| `src/thief.js` | Characters |
| `src/main.js` | Controls, movement, Eye, screen |
