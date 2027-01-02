// The database connector (the mssql package). No database here: a stand-in
// that hangs up at once is enough to show that the connector understands the
// two ways we sign in, really knocks on the door it is given, and can be given
// the same settings again when it retries (mssql 12 stopped copying them).
const test = require('node:test');
const assert = require('node:assert');
const net = require('node:net');
const { connectWithRetry } = require('../src/lib/sql');
const { config } = require('../src/functions/publish-saints');

const signIns = {
  'the API, as its own identity': () => config(),
  'the deploy, with a token': () => ({
    ...config(),
    authentication: { type: 'azure-active-directory-access-token', options: { token: 'not-a-real-token' } },
  }),
};

for (const [who, settings] of Object.entries(signIns)) {
  test(`the connector knocks again with the same settings: ${who}`, async t => {
    let knocks = 0;
    const door = net.createServer(socket => { knocks++; socket.on('error', () => {}); socket.destroy(); });
    await new Promise(r => door.listen(0, '127.0.0.1', r));
    t.after(() => door.close());
    const given = { ...settings(), server: '127.0.0.1', database: 'none', port: door.address().port, connectionTimeout: 2000 };
    const before = JSON.stringify([given.server, given.database, given.authentication]);
    const log = [];
    await assert.rejects(connectWithRetry(given, { log: m => log.push(m), minutes: 0.005, waitMs: 400 }), err => err.code === 'ESOCKET');
    assert.ok(knocks >= 2, `knocked ${knocks} times: ${log.join(' | ')}`);
    assert.strictEqual(JSON.stringify([given.server, given.database, given.authentication]), before);
  });
}
