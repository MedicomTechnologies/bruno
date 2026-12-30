const {
  invokeChannels,
  sendChannels,
  isAllowedEventChannel,
  assertAllowedChannel
} = require('./ipc-allowlist');

describe('ipc allowlist', () => {
  it('allows the channels the renderer uses and blocks everything else', () => {
    expect(invokeChannels.has('send-http-request')).toBe(true);
    expect(invokeChannels.has('renderer:save-file')).toBe(true);
    expect(sendChannels.has('terminal:input')).toBe(true);

    expect(invokeChannels.has('renderer:eval')).toBe(false);
    expect(sendChannels.has('main:load-preferences')).toBe(false);
    expect(() => assertAllowedChannel('not-a-channel', invokeChannels)).toThrow(/Blocked IPC channel/);
    expect(() => assertAllowedChannel(undefined, invokeChannels)).toThrow(/Blocked IPC channel/);
  });

  it('allows main-process events, including per-session terminal channels', () => {
    expect(isAllowedEventChannel('main:run-request-event')).toBe(true);
    expect(isAllowedEventChannel('main:request-logs-changed')).toBe(true);
    expect(isAllowedEventChannel('terminal:data:session-1')).toBe(true);
    expect(isAllowedEventChannel('terminal:exit:session-1')).toBe(true);

    expect(isAllowedEventChannel('main:request-logs-changed-extra')).toBe(false);
    expect(isAllowedEventChannel('terminal:data')).toBe(false);
    expect(isAllowedEventChannel('renderer:save-file')).toBe(false);
  });
});
