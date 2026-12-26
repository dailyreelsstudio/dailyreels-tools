# Dominion Arena — Custom Room server (free)

Real-time friends rooms need this tiny Cloudflare Worker (free tier is enough
to start; Durable Objects SQLite backend is on the free plan).

## Deploy (one time, ~5 minutes, brand account only)
1. Install Wrangler: `npm install -g wrangler`
2. `wrangler login` (sign in with the brand Google account)
3. In this folder: `wrangler deploy`
4. Copy the printed URL, e.g. `https://dominion-rooms.<subdomain>.workers.dev`
5. In `../game/room-config.js` set:
   `serverUrl: "wss://dominion-rooms.<subdomain>.workers.dev"`
6. Push the site. Custom Rooms then show "Live room connected":
   lobby presence, host mode/map/difficulty, start together, and live
   friend position / land % / alive / kills during the match.

The menu live player count also uses this Worker when deployed: clients join
the `PRESENCE` room and the count is its real connected lobby size. Until then
the game counts real browsers via a free public pub-sub heartbeat (random
session ids only) and shows "—" if that cannot be reached — never a fake number.

No personal, payment or tax information is needed for the free tier.
Until this is deployed, rooms work as invite links: friends join the same
mode, map, difficulty and seed and start together manually.
