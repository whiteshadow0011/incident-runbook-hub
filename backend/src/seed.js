import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import Incident from "./models/Incident.js";
import Runbook from "./models/Runbook.js";

const seedData = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB for seeding...");

  await Incident.deleteMany({});
  await Runbook.deleteMany({});

  const runbooks = await Runbook.insertMany([
    {
      title: "Redis OOM / High Memory Eviction",
      service: "redis-cache",
      description: "Steps to diagnose and stabilize Redis when memory hits maxmemory.",
      tags: ["redis", "oom", "memory", "cache"],
      steps: [
        {
          order: 1,
          instruction: "Check current memory usage and eviction stats.",
          command: "redis-cli INFO memory",
        },
        {
          order: 2,
          instruction: "Inspect the largest keys causing memory spikes.",
          command: "redis-cli --bigkeys",
        },
        {
          order: 3,
          instruction: "Temporarily raise maxmemory or flush expired session keys.",
          command: "redis-cli CONFIG SET maxmemory-policy allkeys-lru",
        },
      ],
    },
    {
      title: "NGINX 502 Bad Gateway Recovery",
      service: "api-gateway",
      description: "Troubleshoot upstream Node.js crashes or socket timeouts behind NGINX.",
      tags: ["nginx", "502", "gateway", "timeout"],
      steps: [
        {
          order: 1,
          instruction: "Check NGINX error logs for upstream connection refused messages.",
          command: "tail -n 50 /var/log/nginx/error.log",
        },
        {
          order: 2,
          instruction: "Verify backend container health and restart if unhealthy.",
          command: "docker ps --filter name=api && docker restart api-service",
        },
        {
          order: 3,
          instruction: "Validate NGINX config and reload.",
          command: "nginx -t && systemctl reload nginx",
        },
      ],
    },
  ]);

  const now = Date.now();
  await Incident.insertMany([
    {
      title: "Elevated 502 errors on Checkout API",
      service: "api-gateway",
      severity: "SEV-1",
      status: "INVESTIGATING",
      summary: "Users seeing intermittent 502 Bad Gateway responses after the v2.4 release.",
      linkedRunbook: runbooks[1]._id,
      timeline: [
        {
          status: "INVESTIGATING",
          note: "Alertmanager triggered high 5xx rate (>8%) on /api/checkout.",
          author: "Om",
          timestamp: new Date(now - 20 * 60000),
        },
      ],
      createdAt: new Date(now - 20 * 60000),
    },
    {
      title: "Redis cache eviction spike slowing Auth",
      service: "redis-cache",
      severity: "SEV-2",
      status: "RESOLVED",
      summary: "Login latency climbed from 80ms to 1.4s due to aggressive key evictions.",
      rootCause: "Session keys were written without a TTL after a middleware refactor.",
      actionItems: [
        "Enforce mandatory TTL validation in Redis wrapper helper",
        "Add alert for evicted_keys > 100/sec",
      ],
      linkedRunbook: runbooks[0]._id,
      timeline: [
        {
          status: "INVESTIGATING",
          note: "Latency alert fired on auth-service p95.",
          author: "Om",
          timestamp: new Date(now - 120 * 60000),
        },
        {
          status: "IDENTIFIED",
          note: "Found unbounded session keys with TTL = -1 via redis-cli --bigkeys.",
          author: "Om",
          timestamp: new Date(now - 95 * 60000),
        },
        {
          status: "RESOLVED",
          note: "Switched policy to allkeys-lru and rolled out TTL hotfix.",
          author: "Om",
          timestamp: new Date(now - 75 * 60000),
        },
      ],
      createdAt: new Date(now - 120 * 60000),
      resolvedAt: new Date(now - 75 * 60000),
      durationMinutes: 45,
    },
  ]);

  console.log("Seeded 2 runbooks and 2 incidents.");
  process.exit(0);
};

seedData().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});