import type { Product, StaffRole, UnitTier } from "@/types/pharmacy";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Cannot reach the ViaCare API server. Make sure the backend is running."
    );
  }

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const errObj = payload?.error;
    throw new ApiError(
      res.status,
      errObj?.code ?? "REQUEST_FAILED",
      errObj?.message ?? `Request failed (${res.status})`,
      errObj?.details
    );
  }

  return payload as T;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: StaffRole;
}

export interface CreateProductPayload {
  sku: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: string;
  category: string;
  isRx: boolean;
  isVatable: boolean;
  reorderLevel: number;
  units: Array<{
    tier: UnitTier;
    label: string;
    conversionQty: number;
    price: number;
    barcode: string;
  }>;
}

export interface ReceiveBatchPayload {
  productId: string;
  lotNumber: string;
  mfgDate: string;
  expiryDate: string;
  supplier: string;
  unitCost: number;
  qtyInitial: number;
}

export interface DashboardSummary {
  todayRevenue: number;
  todayTransactions: number;
  todayVat: number;
  todayDiscounts: number;
  totalProducts: number;
  lowStockCount: number;
  expiryAlerts: {
    expired: number;
    critical: number;
    warning: number;
    quarantined: number;
  };
}

export const authApi = {
  login: (identifier: string, password: string) =>
    apiFetch<{ user: AuthUser; token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),

  pinLogin: (pin: string, email?: string) =>
    apiFetch<{ user: AuthUser; token: string }>("/api/v1/auth/pin-login", {
      method: "POST",
      body: JSON.stringify(email ? { pin, email } : { pin }),
    }),

  me: () => apiFetch<{ user: AuthUser }>("/api/v1/auth/me"),

  logout: () =>
    apiFetch<{ ok: boolean }>("/api/v1/auth/logout", { method: "POST" }),
};

export const productsApi = {
  list: (params?: { q?: string; category?: string }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set("q", params.q);
    if (params?.category && params.category !== "All") {
      search.set("category", params.category);
    }
    const qs = search.toString();
    return apiFetch<{ data: Product[] }>(
      `/api/v1/products${qs ? `?${qs}` : ""}`
    );
  },

  create: (payload: CreateProductPayload) =>
    apiFetch<{ data: Product }>("/api/v1/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const batchesApi = {
  receive: (payload: ReceiveBatchPayload) =>
    apiFetch<{ data: { id: string; lotNumber: string } }>("/api/v1/batches", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const reportsApi = {
  dashboard: () =>
    apiFetch<{ data: DashboardSummary }>("/api/v1/reports/dashboard"),
};
