const tenMinutes = 10 * 60 * 1_000;
const day = 24 * 60 * 60 * 1_000;

// A single Next.js process owns the inference slot and fixed-window quotas.
const runtime = globalThis as typeof globalThis & {
  tokenHeadroomIntake?: {
    active: boolean;
    dailyWindow: number;
    dailyCount: number;
    clientWindow: number;
    clients: Map<string, number>;
  };
};

export function reserveIntake(client: string, now = Date.now()) {
  const state = runtime.tokenHeadroomIntake ??= {
    active: false,
    dailyWindow: -1,
    dailyCount: 0,
    clientWindow: -1,
    clients: new Map<string, number>(),
  };

  const dailyWindow = Math.floor(now / day);
  const clientWindow = Math.floor(now / tenMinutes);
  if (state.dailyWindow !== dailyWindow) {
    state.dailyWindow = dailyWindow;
    state.dailyCount = 0;
  }
  if (state.clientWindow !== clientWindow) {
    state.clientWindow = clientWindow;
    state.clients.clear();
  }

  const clientCount = state.clients.get(client) ?? 0;
  if (state.active || state.dailyCount >= 120 || clientCount >= 5) return null;

  state.active = true;
  state.dailyCount++;
  state.clients.set(client, clientCount + 1);
  return () => { state.active = false; };
}
