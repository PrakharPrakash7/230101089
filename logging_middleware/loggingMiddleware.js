"use strict";

const DEFAULT_BASE_URL = "http://4.224.186.213/evaluation-service/logs";

const ALLOWED = {
  stack: ["backend", "frontend"],
  level: ["debug", "info", "warn", "error", "fatal"],
  backendPackages: [
    "cache",
    "controller",
    "cron_job",
    "db",
    "domain",
    "handler",
    "repository",
    "route",
    "service",
  ],
  frontendPackages: ["api", "component", "hook", "page", "state", "style"],
  sharedPackages: ["auth", "config", "middleware", "utils"],
};

const ALLOWED_SETS = {
  stack: new Set(ALLOWED.stack),
  level: new Set(ALLOWED.level),
  package: new Set([
    ...ALLOWED.backendPackages,
    ...ALLOWED.frontendPackages,
    ...ALLOWED.sharedPackages,
  ]),
};

function assertLowerCase(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} must be a non-empty string`);
  }
  if (value !== value.toLowerCase()) {
    throw new Error(`${label} must be lower case`);
  }
}

function validateEnum(value, label, allowedSet) {
  if (!allowedSet.has(value)) {
    const allowed = Array.from(allowedSet).join(", ");
    throw new Error(`${label} must be one of: ${allowed}`);
  }
}

function validateInputs(stack, level, packageName, message) {
  assertLowerCase(stack, "stack");
  assertLowerCase(level, "level");
  assertLowerCase(packageName, "package");
  if (typeof message !== "string" || message.trim().length === 0) {
    throw new Error("message must be a non-empty string");
  }

  validateEnum(stack, "stack", ALLOWED_SETS.stack);
  validateEnum(level, "level", ALLOWED_SETS.level);
  validateEnum(packageName, "package", ALLOWED_SETS.package);
}

async function Log(stack, level, packageName, message, options = {}) {
  validateInputs(stack, level, packageName, message);

  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new Error("fetch is not available; pass options.fetch in Node < 18");
  }

  const baseUrl = options.baseUrl || DEFAULT_BASE_URL;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (options.authToken) {
    const headerName = options.authHeader || "Authorization";
    const scheme = options.authScheme || "Bearer";
    headers[headerName] = `${scheme} ${options.authToken}`;
  }

  const payload = {
    stack,
    level,
    package: packageName,
    message,
  };

  const response = await fetchImpl(baseUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Log API failed (${response.status}): ${text}`);
  }

  return response.json();
}

function createLogger(config) {
  const fixed = {
    stack: config.stack,
    packageName: config.packageName,
    baseUrl: config.baseUrl,
    authToken: config.authToken,
    authHeader: config.authHeader,
    authScheme: config.authScheme,
    fetch: config.fetch,
  };

  return (level, message, options = {}) =>
    Log(fixed.stack, level, fixed.packageName, message, {
      ...fixed,
      ...options,
    });
}

module.exports = {
  Log,
  createLogger,
  ALLOWED_VALUES: ALLOWED,
};
