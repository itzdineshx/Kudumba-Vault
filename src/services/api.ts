// ─── Frontend API Service ─────────────────────────────────────────────────
// Replaces localStorage/IndexedDB with real backend API calls to MongoDB
import type { BlockchainRecord, FamilyMember, SecurityAlert, VaultDocument } from "@/types/vault";

export interface EncryptedWalletData {
  encryptedKey: string;
  salt: string;
  address: string;
  version: number;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function getToken(): string | null {
  return localStorage.getItem("kv_token");
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// ─── Auth ──────────────────────────────────────────────────────────────────

export interface AuthResponse {
  token: string;
  user: { id: string; name: string; email: string; familyName: string; role: string; familyId?: string };
  /** Present for member-role users — encrypted wallet data for client-side decryption */
  encryptedWallet?: {
    encryptedKey: string;
    salt: string;
    address: string;
    version: number;
  };
}

export interface JoinResponse {
  message: string;
  pending: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  familyName: string;
  role: string;
  walletAddress?: string;
  familyId?: string;
}

export interface PendingMember {
  id: string;
  name: string;
  email: string;
  relationship: string;
  createdAt: string;
}

export const authApi = {
  register(data: { name: string; email: string; password: string; familyName: string }): Promise<AuthResponse> {
    return request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  login(data: { email: string; password: string }): Promise<AuthResponse> {
    return request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  join(data: { name: string; email: string; password: string; familyId: string; relationship: string }): Promise<JoinResponse> {
    return request("/auth/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  me(): Promise<UserProfile> {
    return request("/auth/me");
  },

  check(): Promise<{ hasUsers: boolean }> {
    return request("/auth/check");
  },

  saveToken(token: string) {
    localStorage.setItem("kv_token", token);
  },

  clearToken() {
    localStorage.removeItem("kv_token");
  },

  hasToken(): boolean {
    return !!localStorage.getItem("kv_token");
  },
};

// ─── Documents ──────────────────────────────────────────────────────────────

export const documentsApi = {
  list(): Promise<VaultDocument[]> {
    return request("/documents");
  },

  get(id: string): Promise<VaultDocument> {
    return request(`/documents/${id}`);
  },

  create(data: {
    name: string;
    category: string;
    privacy: string;
    hash: string;
    fileType: string;
    size: string;
    encryptionKey?: string;
    blockchain?: BlockchainRecord;
    userName?: string;
    fileData?: string; // base64 encoded encrypted data
    originalName?: string;
    mimeType?: string;
  }): Promise<VaultDocument> {
    return request("/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  async downloadFile(id: string): Promise<ArrayBuffer> {
    const res = await fetch(`${API_BASE}/documents/${id}/file`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("File download failed");
    return res.arrayBuffer();
  },

  update(id: string, data: Partial<VaultDocument>): Promise<VaultDocument> {
    return request(`/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  share(id: string, data: { memberId: string; permission: string; expiresAt?: string; memberName?: string; userName?: string }): Promise<VaultDocument> {
    return request(`/documents/${id}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  revoke(id: string, memberId: string): Promise<VaultDocument> {
    return request(`/documents/${id}/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
  },

  delete(id: string): Promise<{ message: string }> {
    return request(`/documents/${id}`, { method: "DELETE" });
  },

  uploadVersion(id: string, data: {
    hash: string;
    fileType?: string;
    size?: string;
    encryptionKey?: string;
    blockchain?: BlockchainRecord;
    userName?: string;
    fileData?: string;
    originalName?: string;
    mimeType?: string;
  }): Promise<VaultDocument> {
    return request(`/documents/${id}/version`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },
};

// ─── Members ────────────────────────────────────────────────────────────────

export const membersApi = {
  list(): Promise<FamilyMember[]> {
    return request("/members");
  },

  create(data: {
    name: string;
    email: string;
    relationship: string;
    password: string;
    encryptedWallet?: EncryptedWalletData;
  }): Promise<FamilyMember> {
    return request("/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  delete(id: string): Promise<{ message: string }> {
    return request(`/members/${id}`, { method: "DELETE" });
  },

  pending(): Promise<PendingMember[]> {
    return request("/members/pending");
  },

  approve(id: string, data?: { encryptedWallet?: EncryptedWalletData }): Promise<FamilyMember> {
    return request(`/members/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data || {}),
    });
  },

  reject(id: string): Promise<{ message: string }> {
    return request(`/members/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
  },
};

// ─── Alerts ─────────────────────────────────────────────────────────────────

export const alertsApi = {
  list(): Promise<SecurityAlert[]> {
    return request("/alerts");
  },

  create(data: { type: string; description: string; status?: string; ip?: string; details?: string }): Promise<SecurityAlert> {
    return request("/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },
};

// ─── Verification (PIN + Biometric) ─────────────────────────────────────────

export interface VerificationStatusResponse {
  hasPin: boolean;
  hasBiometric: boolean;
  biometricDevices: { credentialId: string; deviceName: string; registeredAt: string }[];
}

export const verificationApi = {
  /** Get current verification setup status */
  status(): Promise<VerificationStatusResponse> {
    return request("/verification/status");
  },

  /** Setup or update PIN (send SHA-256 hash) */
  setupPin(pinHash: string): Promise<{ success: boolean }> {
    return request("/verification/pin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinHash }),
    });
  },

  /** Verify PIN */
  verifyPin(pinHash: string): Promise<{ success: boolean; verified: boolean }> {
    return request("/verification/pin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinHash }),
    });
  },

  /** Remove PIN */
  removePin(): Promise<{ success: boolean }> {
    return request("/verification/pin", { method: "DELETE" });
  },

  /** Get biometric challenge */
  getBiometricChallenge(): Promise<{ challenge: string }> {
    return request("/verification/biometric/challenge");
  },

  /** Register biometric credential */
  registerBiometric(data: {
    credentialId: string;
    publicKey: string;
    deviceName?: string;
    attestation?: string;
    clientDataJSON?: string;
  }): Promise<{ success: boolean }> {
    return request("/verification/biometric/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  /** Verify biometric */
  verifyBiometric(data: {
    credentialId: string;
    signature?: string;
    authenticatorData?: string;
    clientDataJSON?: string;
  }): Promise<{ success: boolean; verified: boolean }> {
    return request("/verification/biometric/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  /** Remove biometric credential */
  removeBiometric(credentialId: string): Promise<{ success: boolean }> {
    return request(`/verification/biometric/${encodeURIComponent(credentialId)}`, { method: "DELETE" });
  },
};
