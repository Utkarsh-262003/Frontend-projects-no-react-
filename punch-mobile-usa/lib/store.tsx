"use client";

/**
 * Client-side store for the preview build.
 * Everything persists to localStorage so the demo survives reloads, and so an
 * order placed with an Agent ID shows up in that agent's portal.
 * Replace the action bodies with API calls when the backend exists.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { linePrice, phoneById, planById, type PlanId } from "./data";
import { makeId } from "./validate";

export type LineDevice =
  | { kind: "byod"; imei?: string }
  | { kind: "phone"; phoneId: string; color: string; storage: string };

export type LineNumber =
  | { kind: "new"; areaCode?: string }
  | { kind: "port"; phone: string; carrier?: string; account?: string; pin?: string };

export type CartLine = {
  id: string;
  planId: PlanId;
  device: LineDevice;
  sim: "esim" | "psim";
  number: LineNumber;
};

export type Customer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
};

export type Totals = {
  lines: number;
  monthly: number;
  discount: number;
  devices: number;
  shipping: number;
  dueToday: number;
};

export type Order = {
  id: string;
  createdAt: string;
  lines: CartLine[];
  totals: Totals;
  customer: Customer;
  agentId: string;
  status: "Received" | "Shipped" | "Active";
};

export type Activation = {
  id: string;
  createdAt: string;
  planId: PlanId;
  sim: "esim" | "psim";
  iccid?: string;
  /** The line's phone number, digits only. */
  phone: string;
  ported: boolean;
  agentId: string;
};

export type Refill = {
  id: string;
  createdAt: string;
  phone: string;
  items: { label: string; amount: number }[];
  total: number;
  agentId: string;
};

export type AgentApplication = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  business?: string;
  state: string;
  /** How they sell: retail, door-to-door, events, online… */
  channels?: string[];
  /** Demo Agent ID issued on approval. */
  agentId?: string;
};

type State = {
  cart: CartLine[];
  /** Agent attributed to this browser, from ?agent= links or typed at checkout. */
  agentId: string | null;
  /** Last IMEI that passed the compatibility check — prefilled for BYOD lines. */
  byodImei: string | null;
  orders: Order[];
  activations: Activation[];
  refills: Refill[];
  applications: AgentApplication[];
  /** Customer account session (digits-only phone). */
  session: { phone: string; name: string } | null;
  /** Agent portal session. */
  agentSession: { agentId: string; name: string } | null;
};

const EMPTY: State = {
  cart: [],
  agentId: null,
  byodImei: null,
  orders: [],
  activations: [],
  refills: [],
  applications: [],
  session: null,
  agentSession: null,
};

const KEY = "punch:v1";
/** Orders with no agent are credited to the website. */
export const WEB_AGENT = "WEB";

export function normalizeAgentId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 16);
}

export function cartTotals(lines: CartLine[]): Totals {
  const n = lines.length;
  let monthly = 0;
  let full = 0;
  let devices = 0;
  for (const l of lines) {
    const plan = planById(l.planId);
    if (plan) {
      monthly += linePrice(plan, n);
      full += plan.price;
    }
    if (l.device.kind === "phone") devices += phoneById(l.device.phoneId)?.price ?? 0;
  }
  const shipping = 0;
  return { lines: n, monthly, discount: full - monthly, devices, shipping, dueToday: monthly + devices + shipping };
}

export const newLine = (planId: PlanId, device?: LineDevice): CartLine => ({
  id: makeId("LN"),
  planId,
  device: device ?? { kind: "byod" },
  sim: device?.kind === "phone" ? "psim" : "esim",
  number: { kind: "new" },
});

type Actions = {
  hydrated: boolean;
  addLine: (planId: PlanId, device?: LineDevice) => CartLine | null;
  updateLine: (id: string, patch: Partial<Omit<CartLine, "id">>) => void;
  removeLine: (id: string) => void;
  clearCart: () => void;
  setAgentId: (id: string | null) => void;
  setByodImei: (imei: string | null) => void;
  placeOrder: (customer: Customer) => Order;
  recordActivation: (a: Omit<Activation, "id" | "createdAt" | "agentId">) => Activation;
  recordRefill: (r: Omit<Refill, "id" | "createdAt" | "agentId">) => Refill;
  submitApplication: (a: Omit<AgentApplication, "id" | "createdAt">) => AgentApplication;
  signIn: (phone: string, name?: string) => void;
  signOut: () => void;
  agentSignIn: (agentId: string, name?: string) => void;
  agentSignOut: () => void;
  resetDemo: () => void;
};

type Store = State & Actions & { totals: Totals };

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load once, then capture ?agent= / ?ref= from the URL.
  useEffect(() => {
    let next = EMPTY;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) next = { ...EMPTY, ...(JSON.parse(raw) as Partial<State>) };
    } catch {
      /* corrupted storage — start fresh */
    }
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("agent") ?? params.get("ref");
    if (fromUrl) {
      const id = normalizeAgentId(fromUrl);
      if (id) next = { ...next, agentId: id };
    }
    setState(next);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked — the demo still works in memory */
    }
  }, [state, hydrated]);

  const addLine = useCallback<Actions["addLine"]>((planId, device) => {
    if (stateRef.current.cart.length >= 5) return null;
    const line = newLine(planId, device);
    if (line.device.kind === "byod" && stateRef.current.byodImei) {
      line.device = { kind: "byod", imei: stateRef.current.byodImei };
    }
    setState((s) => ({ ...s, cart: [...s.cart, line] }));
    return line;
  }, []);

  const updateLine = useCallback<Actions["updateLine"]>((id, patch) => {
    setState((s) => ({ ...s, cart: s.cart.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  }, []);

  const removeLine = useCallback<Actions["removeLine"]>((id) => {
    setState((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== id) }));
  }, []);

  const clearCart = useCallback(() => setState((s) => ({ ...s, cart: [] })), []);

  const setAgentId = useCallback<Actions["setAgentId"]>((id) => {
    setState((s) => ({ ...s, agentId: id ? normalizeAgentId(id) || null : null }));
  }, []);

  const setByodImei = useCallback<Actions["setByodImei"]>((imei) => {
    setState((s) => ({ ...s, byodImei: imei }));
  }, []);

  const placeOrder = useCallback<Actions["placeOrder"]>((customer) => {
    const s = stateRef.current;
    const order: Order = {
      id: makeId("PM"),
      createdAt: new Date().toISOString(),
      lines: s.cart,
      totals: cartTotals(s.cart),
      customer,
      agentId: s.agentId ?? WEB_AGENT,
      status: "Received",
    };
    setState((prev) => ({ ...prev, orders: [order, ...prev.orders], cart: [] }));
    return order;
  }, []);

  const recordActivation = useCallback<Actions["recordActivation"]>((a) => {
    const rec: Activation = {
      ...a,
      id: makeId("AC"),
      createdAt: new Date().toISOString(),
      agentId: stateRef.current.agentId ?? WEB_AGENT,
    };
    setState((s) => ({ ...s, activations: [rec, ...s.activations] }));
    return rec;
  }, []);

  const recordRefill = useCallback<Actions["recordRefill"]>((r) => {
    const rec: Refill = {
      ...r,
      id: makeId("RF"),
      createdAt: new Date().toISOString(),
      agentId: stateRef.current.agentId ?? WEB_AGENT,
    };
    setState((s) => ({ ...s, refills: [rec, ...s.refills] }));
    return rec;
  }, []);

  const submitApplication = useCallback<Actions["submitApplication"]>((a) => {
    const rec: AgentApplication = { ...a, id: makeId("AP"), createdAt: new Date().toISOString() };
    setState((s) => ({ ...s, applications: [rec, ...s.applications] }));
    return rec;
  }, []);

  const signIn = useCallback<Actions["signIn"]>((phone, name) => {
    setState((s) => ({ ...s, session: { phone, name: name ?? "" } }));
  }, []);
  const signOut = useCallback(() => setState((s) => ({ ...s, session: null })), []);

  const agentSignIn = useCallback<Actions["agentSignIn"]>((agentId, name) => {
    const id = normalizeAgentId(agentId);
    setState((s) => ({ ...s, agentSession: { agentId: id, name: name ?? "" } }));
  }, []);
  const agentSignOut = useCallback(() => setState((s) => ({ ...s, agentSession: null })), []);

  const resetDemo = useCallback(() => {
    // Also clear the per-feature keys pages keep on their own (auto-refill, support messages…), but keep the theme.
    try {
      for (const k of Object.keys(window.localStorage)) {
        if (k.startsWith("punch:") && k !== KEY && k !== "punch:theme") window.localStorage.removeItem(k);
      }
    } catch {
      /* storage blocked */
    }
    setState(EMPTY);
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
      totals: cartTotals(state.cart),
      addLine,
      updateLine,
      removeLine,
      clearCart,
      setAgentId,
      setByodImei,
      placeOrder,
      recordActivation,
      recordRefill,
      submitApplication,
      signIn,
      signOut,
      agentSignIn,
      agentSignOut,
      resetDemo,
    }),
    [
      state,
      hydrated,
      addLine,
      updateLine,
      removeLine,
      clearCart,
      setAgentId,
      setByodImei,
      placeOrder,
      recordActivation,
      recordRefill,
      submitApplication,
      signIn,
      signOut,
      agentSignIn,
      agentSignOut,
      resetDemo,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside <StoreProvider>");
  return v;
}

/** $25 or $25.50 */
export function money(n: number): string {
  return Number.isInteger(n)
    ? `$${n.toLocaleString("en-US")}`
    : `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
