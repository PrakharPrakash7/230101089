"use strict";

const { Log } = require("../logging_middleware");

const DEFAULT_BASE_URL = "http://4.224.186.213/evaluation-service/notifications";

const TYPE_WEIGHT = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

function parseArgs(argv) {
  const result = {
    top: 10,
    baseUrl: DEFAULT_BASE_URL,
  };

  for (const arg of argv) {
    if (arg.startsWith("--top=")) {
      result.top = Number(arg.split("=")[1]);
    }
    if (arg.startsWith("--baseUrl=")) {
      result.baseUrl = arg.split("=")[1];
    }
  }

  if (!Number.isFinite(result.top) || result.top <= 0) {
    throw new Error("--top must be a positive number");
  }

  return result;
}

function comparePriority(a, b) {
  if (a.weight !== b.weight) {
    return a.weight - b.weight;
  }
  return a.timestamp - b.timestamp;
}

function heapifyUp(heap, index) {
  let i = index;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (comparePriority(heap[parent], heap[i]) <= 0) {
      break;
    }
    const temp = heap[parent];
    heap[parent] = heap[i];
    heap[i] = temp;
    i = parent;
  }
}

function heapifyDown(heap, index) {
  let i = index;
  while (true) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    let smallest = i;

    if (left < heap.length && comparePriority(heap[left], heap[smallest]) < 0) {
      smallest = left;
    }
    if (right < heap.length && comparePriority(heap[right], heap[smallest]) < 0) {
      smallest = right;
    }
    if (smallest === i) {
      break;
    }
    const temp = heap[i];
    heap[i] = heap[smallest];
    heap[smallest] = temp;
    i = smallest;
  }
}

function pushBounded(heap, item, limit) {
  if (heap.length < limit) {
    heap.push(item);
    heapifyUp(heap, heap.length - 1);
    return;
  }

  if (comparePriority(item, heap[0]) <= 0) {
    return;
  }

  heap[0] = item;
  heapifyDown(heap, 0);
}

function rankNotifications(notifications, topN) {
  const heap = [];

  for (const notification of notifications) {
    const weight = TYPE_WEIGHT[notification.Type] || 0;
    const timestamp = Date.parse(notification.Timestamp);
    const item = {
      ...notification,
      weight,
      timestamp,
    };

    pushBounded(heap, item, topN);
  }

  return heap
    .slice()
    .sort((a, b) => {
      if (b.weight !== a.weight) {
        return b.weight - a.weight;
      }
      return b.timestamp - a.timestamp;
    })
    .map(({ weight, timestamp, ...rest }) => rest);
}

async function fetchNotifications({ baseUrl, authToken }) {
  await Log("backend", "info", "service", `fetching notifications from ${baseUrl}`, {
    authToken,
  });

  const response = await fetch(baseUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    await Log("backend", "error", "service", `notification fetch failed: ${text}`, {
      authToken,
    });
    throw new Error(`Notification API failed (${response.status}): ${text}`);
  }

  const data = await response.json();
  await Log(
    "backend",
    "info",
    "service",
    `received ${data.notifications.length} notifications`,
    { authToken }
  );
  return data.notifications;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const authToken = process.env.NOTIFICATION_API_TOKEN;

  if (!authToken) {
    throw new Error("NOTIFICATION_API_TOKEN is required for the protected API");
  }

  await Log(
    "backend",
    "info",
    "handler",
    `selecting top ${args.top} notifications`,
    { authToken }
  );

  const notifications = await fetchNotifications({
    baseUrl: args.baseUrl,
    authToken,
  });

  const ranked = rankNotifications(notifications, args.top);
  await Log(
    "backend",
    "info",
    "handler",
    `ranked ${ranked.length} notifications`,
    { authToken }
  );

  console.log(JSON.stringify({ top: ranked }, null, 2));
}

if (require.main === module) {
  main().catch(async (error) => {
    try {
      await Log("backend", "fatal", "handler", error.message, {
        authToken: process.env.NOTIFICATION_API_TOKEN,
      });
    } catch (logError) {
      console.error(logError);
    }
    console.error(error);
    process.exit(1);
  });
}

module.exports = {
  rankNotifications,
};
