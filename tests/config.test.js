import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

const valid = {
  UPSTREAM_WS_URL: "ws://127.0.0.1:10000/revendeur1",
  INBOUND_PATH: "/revendeur1",
};

test("loads valid configuration and defaults", () => {
  const config = loadConfig(valid);
  assert.equal(config.port, 8080);
  assert.equal(config.inboundPath, "/revendeur1");
  assert.equal(config.upstreamTlsRejectUnauthorized, true);
});

test("requires an upstream URL", () => {
  assert.throws(() => loadConfig({ INBOUND_PATH: "/x" }), /UPSTREAM_WS_URL/);
});

test("rejects a path mismatch", () => {
  assert.throws(() => loadConfig({
    UPSTREAM_WS_URL: "ws://127.0.0.1:10000/other",
    INBOUND_PATH: "/revendeur1",
  }), /path must exactly match/);
});

test("rejects unsafe inbound paths", () => {
  assert.throws(() => loadConfig({
    UPSTREAM_WS_URL: "ws://127.0.0.1:10000/../admin",
    INBOUND_PATH: "/../admin",
  }), /INBOUND_PATH/);
});

test("rejects unsupported upstream schemes and credentials", () => {
  assert.throws(() => loadConfig({
    UPSTREAM_WS_URL: "https://127.0.0.1:10000/x",
    INBOUND_PATH: "/x",
  }), /ws:\/\//);
  assert.throws(() => loadConfig({
    UPSTREAM_WS_URL: "ws://user:pass@127.0.0.1:10000/x",
    INBOUND_PATH: "/x",
  }), /without credentials/);
});
