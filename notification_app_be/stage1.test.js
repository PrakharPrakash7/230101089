"use strict";

const { rankNotifications } = require("./stage1");

const SAMPLE = [
  {
    ID: "1",
    Type: "Result",
    Message: "project-review",
    Timestamp: "2026-04-22 17:50:42",
  },
  {
    ID: "2",
    Type: "Event",
    Message: "tech-fest",
    Timestamp: "2026-04-22 17:50:06",
  },
  {
    ID: "3",
    Type: "Placement",
    Message: "AMD hiring",
    Timestamp: "2026-04-22 17:49:42",
  },
  {
    ID: "4",
    Type: "Placement",
    Message: "CSX hiring",
    Timestamp: "2026-04-22 17:51:18",
  },
  {
    ID: "5",
    Type: "Result",
    Message: "mid-sem",
    Timestamp: "2026-04-22 17:51:30",
  },
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const top3 = rankNotifications(SAMPLE, 3);

assert(top3.length === 3, "expected top 3");
assert(top3[0].ID === "4", "placement recency should win");
assert(top3[1].ID === "3", "placement older should be second");
assert(top3[2].ID === "5", "result should beat event");

console.log("stage1 ranking tests passed");
