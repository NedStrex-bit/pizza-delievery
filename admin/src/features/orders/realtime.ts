import { QueryClient } from "@tanstack/react-query";
import { tokenStorage } from "../../api/client";

let source: EventSource | null = null;
let reconnectTimer: number | null = null;
let attempts = 0;
let subscribers = 0;

function getBackoffDelay() {
  const base = Math.min(1000 * 2 ** attempts, 30000);
  const jitter = Math.random() * 300;
  return base + jitter;
}

function playBeep() {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    oscillator.connect(ctx.destination);
    oscillator.start();
    setTimeout(() => {
      oscillator.stop();
      ctx.close();
    }, 120);
  } catch {
    // no-op
  }
}

export function setupOrdersRealtime(queryClient: QueryClient, onCreated?: () => void) {
  subscribers += 1;
  const token = tokenStorage.getAccess();
  if (!token) return () => {};

  if (source) return () => {};

  const connect = () => {
    source = new EventSource(`/api/admin/orders/stream?token=${token}`);

    source.addEventListener("order_created", () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      if (onCreated) onCreated();
    });

    source.addEventListener("order_updated", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data);
        if (payload?.id) {
          queryClient.invalidateQueries({ queryKey: ["admin-order", payload.id] });
        }
      } catch {
        // ignore
      }
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    });

    source.onerror = () => {
      if (source) {
        source.close();
        source = null;
      }
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
      }
      attempts += 1;
      reconnectTimer = window.setTimeout(connect, getBackoffDelay());
    };
  };

  connect();

  return () => {
    subscribers -= 1;
    if (subscribers <= 0 && source) {
      source.close();
      source = null;
    }
  };
}

export function shouldPlaySound() {
  return localStorage.getItem("admin_sound_enabled") === "true";
}

export function triggerNewOrderSound() {
  if (shouldPlaySound()) {
    playBeep();
  }
}
