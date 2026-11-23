import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createLiveFeed } from '../src/live.js';

class FakeWebSocket {
  static instances = [];

  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.closed = false;
    FakeWebSocket.instances.push(this);
  }

  emitOpen() {
    this.readyState = 1;
    this.onopen?.();
  }

  emitMessage(raw) {
    this.onmessage?.({ data: raw });
  }

  emitError() {
    this.onerror?.();
  }

  emitClose() {
    this.readyState = 3;
    this.onclose?.();
  }

  close() {
    this.closed = true;
    this.readyState = 3;
  }
}

describe('createLiveFeed', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('transitions status on open, ignores invalid JSON, and delivers valid messages', () => {
    const statuses = [];
    const messages = [];

    const feed = createLiveFeed({
      url: 'ws://localhost:3000/live',
      WebSocketImpl: FakeWebSocket,
      onStatus: (s) => statuses.push(s),
      onMessage: (m) => messages.push(m)
    });

    expect(statuses).toEqual(['conectando']);
    const ws = FakeWebSocket.instances[0];
    ws.emitOpen();
    expect(statuses).toEqual(['conectando', 'en_vivo']);

    ws.emitMessage('{invalid json');
    ws.emitMessage(JSON.stringify({ type: 'reading', data: { temperatura: 24 } }));

    expect(messages).toEqual([{ type: 'reading', data: { temperatura: 24 } }]);
    feed.stop();
  });

  it('uses exponential backoff (1s, 2s, 4s, ... max 15s) and polls while disconnected', async () => {
    const statuses = [];
    const poll = vi.fn().mockResolvedValue(undefined);

    const feed = createLiveFeed({
      url: 'ws://localhost:3000/live',
      WebSocketImpl: FakeWebSocket,
      onStatus: (s) => statuses.push(s),
      poll,
      pollMs: 5000
    });

    // First socket closes -> schedules reconnect in 1000ms and polling every 5000ms
    FakeWebSocket.instances[0].emitClose();
    expect(statuses).toContain('consultando');

    await vi.advanceTimersByTimeAsync(1000);
    expect(FakeWebSocket.instances).toHaveLength(2);

    // Second socket fails -> reconnect in 2000ms
    FakeWebSocket.instances[1].emitClose();
    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeWebSocket.instances).toHaveLength(3);

    // Third socket fails -> reconnect in 4000ms; poll fires at 5000ms total
    FakeWebSocket.instances[2].emitClose();
    await vi.advanceTimersByTimeAsync(2000);
    expect(poll).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeWebSocket.instances).toHaveLength(4);

    // Fourth socket opens -> stops polling and resets backoff
    FakeWebSocket.instances[3].emitOpen();
    expect(statuses[statuses.length - 1]).toBe('en_vivo');

    const pollCountAtOpen = poll.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10000);
    expect(poll).toHaveBeenCalledTimes(pollCountAtOpen);

    feed.stop();
  });

  it('sets sin_conexion when poll throws and cleans up on stop()', async () => {
    const statuses = [];
    const poll = vi.fn().mockRejectedValue(new Error('network down'));

    const feed = createLiveFeed({
      url: 'ws://localhost:3000/live',
      WebSocketImpl: FakeWebSocket,
      onStatus: (s) => statuses.push(s),
      poll,
      pollMs: 1000
    });

    FakeWebSocket.instances[0].emitClose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(statuses).toContain('sin_conexion');

    feed.stop();
    const countAfterStop = FakeWebSocket.instances.length;
    await vi.advanceTimersByTimeAsync(20000);
    expect(FakeWebSocket.instances).toHaveLength(countAfterStop);
  });

  it('emits conectando only on the first connect and keeps consultando/sin_conexion during reconnects', async () => {
    const statuses = [];
    const poll = vi.fn().mockResolvedValue(undefined);

    const feed = createLiveFeed({
      url: 'ws://localhost:3000/live',
      WebSocketImpl: FakeWebSocket,
      onStatus: (s) => statuses.push(s),
      poll,
      pollMs: 5000
    });

    expect(statuses).toEqual(['conectando']);

    FakeWebSocket.instances[0].emitClose();
    expect(statuses).toEqual(['conectando', 'consultando']);

    await vi.advanceTimersByTimeAsync(1000);
    expect(FakeWebSocket.instances).toHaveLength(2);
    expect(statuses.filter((s) => s === 'conectando')).toHaveLength(1);

    FakeWebSocket.instances[1].emitClose();
    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeWebSocket.instances).toHaveLength(3);
    expect(statuses.filter((s) => s === 'conectando')).toHaveLength(1);

    feed.stop();
  });

  it('calls onReconnect only when opening after a prior disconnect', async () => {
    const onReconnect = vi.fn();

    const feed = createLiveFeed({
      url: 'ws://localhost:3000/live',
      WebSocketImpl: FakeWebSocket,
      onReconnect,
      poll: vi.fn().mockResolvedValue(undefined),
      pollMs: 5000
    });

    FakeWebSocket.instances[0].emitOpen();
    expect(onReconnect).not.toHaveBeenCalled();

    FakeWebSocket.instances[0].emitClose();
    await vi.advanceTimersByTimeAsync(1000);
    FakeWebSocket.instances[1].emitOpen();
    expect(onReconnect).toHaveBeenCalledTimes(1);

    feed.stop();
  });
});
