import { describe, it, expect } from "vitest";
import request from "supertest";
const API = process.env.TEST_API_URL || "http://localhost:4000/api/v1";

describe("Marketplace Security Verification", () => {
  it("Blocks non-admin creative approval attempts", async () => {
    for (const token of [process.env.VENDOR_TOKEN, process.env.CUSTOMER_TOKEN, process.env.AI_AGENT_SERVICE_TOKEN]) {
      const res = await request(API).post(`/admin/creatives/${process.env.TEST_CREATIVE_ID}/decision`)
        .set("Authorization", `Bearer ${token}`)
        .send({ versionId: process.env.TEST_VERSION_ID, decision: "APPROVED", customerFeedback: "Test" });
      expect(res.status).toBe(403);
    }
  });
});
