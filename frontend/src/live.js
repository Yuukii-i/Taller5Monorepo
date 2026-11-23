const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 15000;

/**
 * Manages a live WebSocket feed with exponential backoff reconnect and HTTP polling fallback.
 *
 * @param {Object} options
 * @param {string} options.url
 * @param {Function} [options.WebSocketImpl=WebSocket]
 * @param {Function} [options.onMessage]
 * @param {Function} [options.onStatus]
 * @param {Function} [options.onReconnect]
 * @param {Function} [options.poll]
 * @param {number} [options.pollMs=5000]
 * @param {Function} [options.setTimer=setTimeout]
 * @param {Function} [options.clearTimer=clearTimeout]
 * @returns {{ stop: Function }}
 */
export function createLiveFeed({
  url,
  WebSocketImpl = WebSocket,
  onMessage,
  onStatus,
  onReconnect,
  poll,
  pollMs = 5000,
  setTimer = setTimeout,
  clearTimer = clearTimeout
} = {}) {
  let ws = null;
  let stopped = false;
  let attempt = 0;
  let reconnectTimer = null;
  let pollTimer = null;
  let reconnectScheduled = false;
  let isFirstConnect = true;
  let hasDisconnected = false;

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      clearTimer(reconnectTimer);
      reconnectTimer = null;
    }
    reconnectScheduled = false;
  }

  function clearPollTimer() {
    if (pollTimer !== null) {
      clearTimer(pollTimer);
      pollTimer = null;
    }
  }

  async function runPoll() {
    if (stopped || !poll) {
      return;
    }
    try {
      await poll();
      if (!stopped && (!ws || ws.readyState !== 1)) {
        onStatus?.('consultando');
      }
    } catch {
      if (!stopped && (!ws || ws.readyState !== 1)) {
        onStatus?.('sin_conexion');
      }
    }
    if (!stopped && (!ws || ws.readyState !== 1)) {
      pollTimer = setTimer(runPoll, pollMs);
    }
  }

  function startPolling() {
    if (stopped || !poll || pollTimer !== null) {
      return;
    }
    pollTimer = setTimer(runPoll, pollMs);
  }

  function scheduleReconnect() {
    if (stopped || reconnectScheduled) {
      return;
    }
    reconnectScheduled = true;
    const delay = Math.min(INITIAL_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
    attempt += 1;
    reconnectTimer = setTimer(() => {
      reconnectTimer = null;
      reconnectScheduled = false;
      connect();
    }, delay);
  }

  function handleDisconnect() {
    if (stopped) {
      return;
    }
    hasDisconnected = true;
    if (!poll) {
      onStatus?.('sin_conexion');
    } else if (pollTimer === null) {
      onStatus?.('consultando');
    }
    startPolling();
    scheduleReconnect();
  }

  function connect() {
    if (stopped) {
      return;
    }
    if (isFirstConnect) {
      isFirstConnect = false;
      onStatus?.('conectando');
    }
    const socket = new WebSocketImpl(url);
    ws = socket;

    socket.onopen = () => {
      if (stopped || ws !== socket) {
        return;
      }
      const reconnected = hasDisconnected;
      hasDisconnected = false;
      attempt = 0;
      clearReconnectTimer();
      clearPollTimer();
      onStatus?.('en_vivo');
      if (reconnected) {
        onReconnect?.();
      }
    };

    socket.onmessage = (event) => {
      if (stopped || ws !== socket) {
        return;
      }
      try {
        const data = JSON.parse(event.data);
        onMessage?.(data);
      } catch {
        // Ignore invalid JSON payloads
      }
    };

    socket.onerror = () => {
      if (stopped || ws !== socket) {
        return;
      }
      handleDisconnect();
    };

    socket.onclose = () => {
      if (stopped || ws !== socket) {
        return;
      }
      handleDisconnect();
    };
  }

  connect();

  return {
    stop() {
      stopped = true;
      clearReconnectTimer();
      clearPollTimer();
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        if (typeof ws.close === 'function') {
          ws.close();
        }
        ws = null;
      }
    }
  };
}
