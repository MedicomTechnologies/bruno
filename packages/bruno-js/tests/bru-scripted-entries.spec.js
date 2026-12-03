const Bru = require('../src/bru');

const makeBru = () =>
  new Bru({
    runtime: 'quickjs',
    envVariables: {},
    runtimeVariables: {},
    processEnvVars: {},
    collectionPath: '/coll',
    collectionName: 'Test',
    certsAndProxyConfig: { collectionPath: '/coll' }
  });

describe('Bru — scripted request capture', () => {
  test('starts with an empty scriptedRequestEntries array', () => {
    const bru = makeBru();
    expect(bru.scriptedRequestEntries).toEqual([]);
  });

  test('does not expose sendRequest', () => {
    const bru = makeBru();
    expect(bru.sendRequest).toBeUndefined();
  });

  test('records null scope when no _currentScope is set', () => {
    const bru = makeBru();
    bru._recordScriptedRequest({ source: 'runRequest', request: { method: 'GET', url: 'https://example.com' } });
    expect(bru.scriptedRequestEntries[0].scope).toBeNull();
  });

  test('stamps the current scope onto each entry (snapshot, not reference)', () => {
    const bru = makeBru();
    const entry = { source: 'runRequest', request: { method: 'GET', url: 'https://example.com/a' } };

    bru._currentScope = { type: 'collection', sourceFile: 'collection.bru' };
    bru._recordScriptedRequest(entry);

    bru._currentScope = { type: 'request', sourceFile: 'auth/login.bru' };
    bru._recordScriptedRequest(entry);

    expect(bru.scriptedRequestEntries).toHaveLength(2);
    expect(bru.scriptedRequestEntries[0].scope).toEqual({ type: 'collection', sourceFile: 'collection.bru' });
    expect(bru.scriptedRequestEntries[1].scope).toEqual({ type: 'request', sourceFile: 'auth/login.bru' });
  });

  test('_recordScriptedRequest accepts entries from other sources (e.g. runRequest)', () => {
    const bru = makeBru();
    bru._currentScope = { type: 'folder', sourceFile: 'auth/folder.bru' };
    bru._recordScriptedRequest({
      source: 'runRequest',
      request: { method: 'GET', url: 'https://example.com/user' },
      response: { statusCode: 200, statusText: 'OK', headers: {}, data: 'x', dataBuffer: '', size: 0, duration: 1 },
      error: null,
      startedAt: 10,
      completedAt: 11
    });

    expect(bru.scriptedRequestEntries).toHaveLength(1);
    expect(bru.scriptedRequestEntries[0]).toEqual(
      expect.objectContaining({
        source: 'runRequest',
        scope: { type: 'folder', sourceFile: 'auth/folder.bru' }
      })
    );
  });
});
