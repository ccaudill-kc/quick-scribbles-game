// Settings you might want to change. Everything else can be left alone.
export const CONFIG = {
  roundSeconds: 60,     // drawing time
  readySeconds: 3,      // "3, 2, 1" before each round
  goSeconds: 0.8,       // how long "GO!" shows before the cards are revealed
  goal: 30,             // points to win, until the gamemaster changes it in the lobby
  maxPlayers: 12,
  minPlayers: 2,
  soloCode: 'JESUS',    // typed as an access code, opens a one-player test game
  soloName: 'DEV',      // so does this as the gamemaster's name
  resumeHours: 4,       // how long a phone remembers its party after a refresh

  // Devices link up directly when they can, which is fastest. When a network blocks
  // that, they go through this relay instead. Its login is meant to be public.
  //   relay: { urls: ['turn:HOST:80', 'turns:HOST:443?transport=tcp'], username: '...', credential: '...' },
  relay: null,
  lan: globalThis.QS_LAN ?? null, // filled in by server.mjs when a laptop runs the game
  peer: {},             // where the introduction service is; empty means PeerJS's free one

  ...globalThis.QS_CONFIG, // used by the automated tests
};
