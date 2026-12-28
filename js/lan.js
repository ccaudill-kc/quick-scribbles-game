// Stands in for PeerJS when the game runs from a laptop (server.mjs). It has the same
// shape, so net.js doesn't care which it gets, but every message goes via the laptop.
class Emitter {
  #on = {};
  on(type, fn) { (this.#on[type] ??= []).push(fn); return this; }
  emit(type, arg) { for (const fn of this.#on[type] ?? []) fn(arg); }
}

class Link extends Emitter {
  open = false; ended = false;
  constructor(peer, id) { super(); this.peer = peer; this.id = id; }
  begin() { if (!this.ended) { this.open = true; this.emit('open'); } }
  send(msg) { if (this.open) this.peer.post(this.id, { k: 'data', msg }); }
  close() { if (!this.ended) { this.peer.post(this.id, { k: 'close' }); this.lost(); } }
  lost() {
    if (this.ended) return;
    this.ended = true; this.open = false;
    if (this.peer.links.get(this.id) === this) this.peer.links.delete(this.id);
    this.emit('close');
  }
}

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export class LanPeer extends Emitter {
  links = new Map(); out = []; sending = false; online = false; disconnected = false; destroyed = false;

  constructor(id, options) {
    super();
    if (typeof id !== 'string') { options = id; id = randomId(); }
    this.who = new URLSearchParams({ id, token: options?.token ?? randomId() });
    this.reconnect();
  }

  reconnect() {
    if (this.destroyed) return;
    this.disconnected = false;
    const stream = this.stream = new EventSource(`lan/events?${this.who}`);
    stream.onmessage = (e) => { if (stream === this.stream) this.hear(JSON.parse(e.data)); };
    stream.onerror = () => { if (stream === this.stream) this.cutOff(); };
  }

  hear({ open, error, missing, gone, from, data }) {
    const link = this.links.get(from ?? missing ?? gone);
    if (open) { this.online = true; this.emit('open'); }
    else if (error) { this.stream.close(); this.emit('error', { type: error }); }
    else if (missing) { if (link?.open) link.lost(); else this.emit('error', { type: 'peer-unavailable' }); }
    else if (gone) link?.lost();
    else if (data.k === 'connect') {
      link?.lost();
      const fresh = new Link(this, from);
      this.links.set(from, fresh);
      this.emit('connection', fresh);
      this.post(from, { k: 'accept' });
      fresh.begin();
    } else if (data.k === 'accept') link?.begin();
    else if (data.k === 'data') link?.emit('data', data.msg);
    else if (data.k === 'close') link?.lost();
  }

  connect(id) {
    const link = new Link(this, id);
    this.links.set(id, link);
    this.post(id, { k: 'connect' });
    return link;
  }

  post(to, data) {
    this.out.push({ to, data });
    if (!this.sending) this.flush();
  }
  async flush() {
    this.sending = true;
    await null; // let everything said at once go together
    while (this.out.length) {
      const body = JSON.stringify(this.out.splice(0));
      const ok = await fetch(`lan/send?${this.who}`, { method: 'POST', body }).then((r) => r.ok, () => false);
      if (!ok) { this.out = []; this.cutOff(); }
    }
    this.sending = false;
  }

  /** The laptop can't be reached. */
  cutOff() {
    if (this.destroyed || this.disconnected) return;
    const was = this.online;
    this.stream.close();
    this.online = false; this.disconnected = true;
    for (const link of [...this.links.values()]) link.lost();
    if (was) this.emit('disconnected'); else this.emit('error', { type: 'network' });
  }

  destroy() {
    if (this.destroyed) return;
    for (const link of [...this.links.values()]) link.close();
    this.destroyed = true; this.disconnected = true;
    this.stream.close();
  }
}
