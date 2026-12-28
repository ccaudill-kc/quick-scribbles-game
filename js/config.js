// Settings you might want to change. Everything else can be left alone.
export const CONFIG = {
  roundSeconds: 60,     // drawing time
  readySeconds: 3,      // "3, 2, 1" before each round
  goSeconds: 0.8,       // how long "GO!" shows before the cards are revealed
  goal: 30,             // points to win, until the gamemaster changes it in the lobby
  maxPlayers: 12,
  minPlayers: 2,
  soloCode: 'JESUS',    // typed as an access code, opens a one-player test game
  resumeHours: 4,       // how long a phone remembers its party after a refresh

  // Connection settings. Empty means PeerJS's free public service, which needs
  // no account. If phones on different networks can't connect, add a relay:
  //   peer: { config: { iceServers: [
  //     { urls: 'stun:stun.l.google.com:19302' },
  //     { urls: 'turn:YOUR_RELAY:3478', username: '...', credential: '...' },
  //   ] } },
  peer: {},

  ...globalThis.QS_CONFIG, // used by the automated tests
};
