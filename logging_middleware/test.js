"use strict";

const { Log } = require("./index");

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function fakeFetch(url, options) {
  const parsed = JSON.parse(options.body);
  return {
    ok: true,
    status: 200,
    async json() {
      return {
        logID: "test-log-id",
        message: "ok",
        received: parsed,
        url,
        auth: options.headers.Authorization || null,
      };
    },
    async text() {
      return "ok";
    },
  };
}

async function run() {
  const result = await Log(
    "backend",
    "error",
    "handler",
    "received string, expected bool",
    {
      fetch: fakeFetch,
      baseUrl: "http://example.com/logs",
      authToken: "token-123",
    }
  );

  assert(result.received.stack === "backend", "stack mismatch");
  assert(result.received.level === "error", "level mismatch");
  assert(result.received.package === "handler", "package mismatch");
  assert(result.received.message.includes("expected bool"), "message mismatch");
  assert(result.auth === "Bearer token-123", "auth header mismatch");

  let caught = false;
  try {
    await Log("backend", "info", "invalid_pkg", "test", {
      fetch: fakeFetch,
    });
  } catch (error) {
    caught = true;
    assert(
      String(error.message).includes("package must be one of"),
      "expected validation error"
    );
  }

  assert(caught, "expected invalid package to throw");
  console.log("logging middleware tests passed");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
