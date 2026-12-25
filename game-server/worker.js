// Dominion Arena Custom Room server — Cloudflare Worker + Durable Object.
// One Durable Object per room code. Relays lobby presence, host settings,
// start signal, and live player state (position, land %, alive, kills).
export class Room {
  constructor(state) { this.state = state; this.clients = new Map(); this.settings = null; }
  async fetch(request) {
    const url = new URL(request.url);
    const name = (url.searchParams.get("name") || "Player").slice(0, 16);
    const host = url.searchParams.get("host") === "1";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const id = "p" + Math.random().toString(36).slice(2, 9);
    this.clients.set(server, { id, name, host });
    const sendLobby = () => {
      const players = [...this.clients.values()];
      for (const ws of this.clients.keys())
        try { ws.send(JSON.stringify({ type: "lobby", players })); } catch (e) {}
    };
    if (this.settings) server.send(JSON.stringify({ type: "settings", settings: this.settings }));
    sendLobby();
    server.addEventListener("message", (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type === "settings" || msg.type === "start") {
        if (!host) return; // only host controls the room
        this.settings = msg.settings;
      }
      const out = JSON.stringify({ ...msg, from: id });
      for (const ws of this.clients.keys())
        if (ws !== server) try { ws.send(out); } catch (e) {}
    });
    const leave = () => { this.clients.delete(server); sendLobby(); };
    server.addEventListener("close", leave);
    server.addEventListener("error", leave);
    return new Response(null, { status: 101, webSocket: client });
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/);
    if (!m) return new Response("Dominion Arena room server. Connect to /room/CODE", { status: 200 });
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("Expected WebSocket", { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(request);
  }
};
