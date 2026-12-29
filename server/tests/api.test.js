import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import app from "../index.js";
import User from "../models/User.js";

describe("Kudumba-Vault Backend API Integration", () => {
  const ts = Date.now();
  const ownerEmail = `api.owner.${ts}@example.com`;
  const memberEmail = `api.member.${ts}@example.com`;
  let ownerToken = "";
  let docId = "";
  let memberId = "";

  before(async () => {
    // Trigger DB connection via middleware and wait until connected
    await request(app).get("/api/auth/check");
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      await User.deleteMany({ email: { $in: [ownerEmail, memberEmail] } });
      await mongoose.connection.close();
    }
  });

  it("GET /api/health returns ok and connected db", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
  });

  it("GET /api/auth/check returns hasUsers boolean", async () => {
    const res = await request(app).get("/api/auth/check");
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.hasUsers, "boolean");
  });

  it("POST /api/auth/register & login flow works", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "API Test Owner",
      email: ownerEmail,
      password: "TestPassword123!",
      familyName: "ApiTestFamily",
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.ok(reg.body.user.familyId);
    ownerToken = reg.body.token;

    const login = await request(app).post("/api/auth/login").send({
      email: ownerEmail,
      password: "TestPassword123!",
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
  });

  it("Document create, version upload, share, revoke, and delete flow works", async () => {
    const create = await request(app)
      .post("/api/documents")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "API Test Deed",
        category: "property",
        privacy: "private",
        hash: "0x" + "1".repeat(64),
        fileType: "PDF",
        size: "12 KB",
      });
    assert.equal(create.status, 201);
    docId = create.body.id;

    const ver = await request(app)
      .post(`/api/documents/${docId}/version`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        hash: "0x" + "2".repeat(64),
        size: "15 KB",
        fileType: "PDF",
      });
    assert.equal(ver.status, 200);
    assert.equal(ver.body.version, 2);
    assert.equal(ver.body.versions.length, 1);
    assert.equal(ver.body.versions[0].hash, "0x" + "1".repeat(64));

    const mem = await request(app)
      .post("/api/members")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "API Member",
        email: memberEmail,
        relationship: "Spouse",
        password: "MemberPass123!",
      });
    assert.equal(mem.status, 201);
    memberId = mem.body.id;

    const share = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ memberId, permission: "view-only", memberName: "API Member" });
    assert.equal(share.status, 200);
    assert.equal(share.body.privacy, "shared");

    const revoke = await request(app)
      .post(`/api/documents/${docId}/revoke`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ memberId });
    assert.equal(revoke.status, 200);
    assert.equal(revoke.body.privacy, "private");

    const delDoc = await request(app)
      .delete(`/api/documents/${docId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    assert.equal(delDoc.status, 200);

    const delMem = await request(app)
      .delete(`/api/members/${memberId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    assert.equal(delMem.status, 200);
  });

  it("Verification PIN & biometric challenge endpoints work", async () => {
    const pinHash = "a".repeat(64);
    const setup = await request(app)
      .post("/api/verification/pin/setup")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ pinHash });
    assert.equal(setup.status, 200);

    const verify = await request(app)
      .post("/api/verification/pin/verify")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ pinHash });
    assert.equal(verify.status, 200);
    assert.equal(verify.body.verified, true);

    const challenge = await request(app)
      .get("/api/verification/biometric/challenge")
      .set("Authorization", `Bearer ${ownerToken}`);
    assert.equal(challenge.status, 200);
    assert.ok(challenge.body.challenge);

    const removePin = await request(app)
      .delete("/api/verification/pin")
      .set("Authorization", `Bearer ${ownerToken}`);
    assert.equal(removePin.status, 200);
  });

  it("GET /api/events rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/events");
    assert.equal(res.status, 401);
  });
});
