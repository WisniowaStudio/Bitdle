let n = 0;

/** JSONP: jedyny sposób na API bez CORS na statycznej stronie. `url` musi już mieć parametry (z „?”). */
export function jsonp<T>(url: string, timeoutMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const cb = `__bitdle_${Date.now().toString(36)}${n++}`;
    const el = document.createElement('script');
    const w = window as unknown as Record<string, unknown>;
    const done = () => {
      clearTimeout(timer);
      delete w[cb];
      el.remove();
    };
    const timer = setTimeout(() => {
      done();
      reject(new Error('timeout'));
    }, timeoutMs);
    w[cb] = (data: T) => {
      done();
      resolve(data);
    };
    el.onerror = () => {
      done();
      reject(new Error('network'));
    };
    el.src = `${url}&callback=${cb}`;
    document.head.appendChild(el);
  });
}
