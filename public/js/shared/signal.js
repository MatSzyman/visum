// Połączenie sygnalizacyjne (WebSocket) z serwerem, z automatycznym wznawianiem.
// onStatus dostaje: 'connecting' | 'open' | 'closed' | 'replaced' | 'error'.

export class Signal {
  constructor(role, onMessage, onStatus) {
    this.role = role;
    this.onMessage = onMessage;
    this.onStatus = onStatus || (() => {});
    this.ws = null;
    this.retry = 0;
    this.connect();
  }

  connect() {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    let ws;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      this.onStatus('error', String(e));
      return this.scheduleReconnect();
    }
    this.ws = ws;
    this.onStatus('connecting');

    ws.onopen = () => {
      this.retry = 0;
      this.onStatus('open');
      ws.send(JSON.stringify({ type: 'hello', role: this.role }));
    };
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'replaced') {
        this.replaced = true;
        this.onStatus('replaced');
        return;
      }
      this.onMessage(msg);
    };
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.onStatus('closed', ev.code);
      if (!this.replaced && ev.code !== 1008) this.scheduleReconnect();
    };
    ws.onerror = () => {};
  }

  scheduleReconnect() {
    const delay = Math.min(5000, 500 * 2 ** this.retry++);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.connect(), delay);
  }

  send(msg) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  get open() {
    return !!this.ws && this.ws.readyState === 1;
  }
}
