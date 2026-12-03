// CMS/ERP-Agnostic Connector Registry (Primary: https://spotx.in/)
export interface CmsErpAdapter {
  name: string;
  syncInventoryIn(): Promise<unknown[]>;
  pushApprovedCreative(orderPayload: Record<string, unknown>): Promise<{ externalId: string }>;
  updateStockOrSlot(sku: string, delta: number): Promise<void>;
  ingestProofOfPlay(webhookPayload: Record<string, unknown>): Promise<void>;
}

class SpotXAdapter implements CmsErpAdapter {
  name = "spotx";
  private baseUrl = process.env.SPOTX_API_URL || "https://spotx.in/api/v1";
  private apiKey = process.env.SPOTX_API_KEY || "";

  async syncInventoryIn() {
    if (!this.apiKey) return [];
    const res = await fetch(`${this.baseUrl}/inventory`, { headers: { Authorization: `Bearer ${this.apiKey}` } });
    return res.ok ? ((await res.json()) as unknown[]) : [];
  }

  async pushApprovedCreative(orderPayload: Record<string, unknown>) {
    if (!this.apiKey) return { externalId: "spotx_pending_credentials" };
    const res = await fetch(`${this.baseUrl}/campaigns/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify(orderPayload),
    });
    const data = (await res.json()) as { id?: string };
    return { externalId: data.id || "spotx_scheduled" };
  }

  async updateStockOrSlot(sku: string, delta: number) {
    if (!this.apiKey) return;
    await fetch(`${this.baseUrl}/inventory/${encodeURIComponent(sku)}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ delta }),
    });
  }

  async ingestProofOfPlay(_webhookPayload: Record<string, unknown>) {
    // Map SpotX proof-of-play webhook to campaigns.status = 'LIVE' | 'COMPLETED'
  }
}

const adapters: Record<string, CmsErpAdapter> = {
  spotx: new SpotXAdapter(),
};

export function getActiveCmsAdapter(): CmsErpAdapter {
  const key = (process.env.ACTIVE_CMS_ADAPTER || "spotx").toLowerCase();
  return adapters[key] || adapters.spotx;
}
