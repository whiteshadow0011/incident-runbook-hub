import { randomUUID } from "node:crypto";

const baseUrl = (process.env.API_BASE_URL || "http://localhost:5000").replace(
  /\/+$/,
  ""
);

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      accept: "application/json",
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  let data;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`${options.method || "GET"} ${path} returned invalid JSON`);
  }

  if (!response.ok) {
    throw new Error(
      `${options.method || "GET"} ${path} failed (${response.status}): ${
        data?.message || text || response.statusText
      }`
    );
  }

  return data;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  let incidentId;
  let testError;

  try {
    const health = await request("/api/health");
    assert(health?.status === "ok", "Health check did not return status 'ok'");
    console.log("PASS /api/health");

    const title = `API smoke test ${randomUUID()}`;
    const created = await request("/api/incidents", {
      method: "POST",
      body: JSON.stringify({
        title,
        service: "api-smoke-test",
        severity: "SEV-4",
        summary: "Temporary incident created by the API smoke test.",
        author: "API smoke test",
      }),
    });

    assert(created?.success === true, "Incident creation was not successful");
    incidentId = created.data?._id;
    assert(incidentId, "Incident creation response did not include an ID");
    console.log(`PASS created test incident ${incidentId}`);

    const note = "API smoke test marked this incident resolved.";
    const resolved = await request(`/api/incidents/${incidentId}/timeline`, {
      method: "POST",
      body: JSON.stringify({
        status: "RESOLVED",
        note,
        author: "API smoke test",
      }),
    });

    assert(resolved?.success === true, "Adding the resolution event failed");
    assert(resolved.data?.status === "RESOLVED", "Incident was not marked RESOLVED");
    assert(
      resolved.data.timeline?.some(
        (event) => event.status === "RESOLVED" && event.note === note
      ),
      "Resolution event was not present in the incident timeline"
    );
    assert(
      Number.isInteger(resolved.data.durationMinutes) &&
        resolved.data.durationMinutes >= 1,
      `Expected a positive integer durationMinutes, got ${resolved.data.durationMinutes}`
    );
    console.log(
      `PASS resolved timeline event; durationMinutes=${resolved.data.durationMinutes}`
    );
  } catch (error) {
    testError = error;
  }

  if (incidentId) {
    try {
      const deleted = await request(`/api/incidents/${incidentId}`, {
        method: "DELETE",
      });
      assert(deleted?.success === true, "Test incident deletion was not successful");
      console.log(`PASS deleted test incident ${incidentId}`);
    } catch (cleanupError) {
      if (testError) {
        throw new AggregateError(
          [testError, cleanupError],
          "API smoke test failed and test incident cleanup also failed"
        );
      }
      throw cleanupError;
    }
  }

  if (testError) throw testError;
}

main().catch((error) => {
  console.error(`FAIL ${error.stack || error}`);
  process.exitCode = 1;
});
