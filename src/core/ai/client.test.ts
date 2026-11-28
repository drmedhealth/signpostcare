import { afterEach, describe, expect, it, vi } from "vitest";
import { callRelay, RelayClientError, toBandedDemographics } from "./client";
import { PROTOCOL_VERSION, type RelayRequest } from "./protocol";

const RELAY = "https://relay.example.org";

const localizeReq: Extract<RelayRequest, { task: "localize-question" }> = {
  v: PROTOCOL_VERSION,
  task: "localize-question",
  locale: "es",
  question: {
    prompt: "Where is the pain?",
    options: [
      { id: "head", label: "Head" },
      { id: "chest", label: "Chest" },
    ],
  },
};

const narrativeReq: Extract<RelayRequest, { task: "clinician-narrative" }> = {
  v: PROTOCOL_VERSION,
  task: "clinician-narrative",
  packTitle: "Headache",
  demographics: { ageBand: "30-44", sex: "female" },
  answered: [{ prompt: "How long?", answers: ["2 days"] }],
  redFlagsPositive: [],
  redFlagsScreenedNegative: ["Worst headache of life"],
  suggestion: { specialty: "Neurology", urgency: "within-days" },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function mockFetch(impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(RelayClientError);
    return (e as RelayClientError).code;
  }
  throw new Error("expected rejection");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("callRelay", () => {
  it("POSTs the validated request with privacy-preserving fetch options", async () => {
    const fetchMock = mockFetch(async () =>
      jsonResponse({
        prompt: "¿Dónde está el dolor?",
        options: [
          { id: "head", label: "Cabeza" },
          { id: "chest", label: "Pecho" },
        ],
      }),
    );
    const out = await callRelay(`${RELAY}/`, localizeReq);
    expect(out.prompt).toBe("¿Dónde está el dolor?");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${RELAY}/v1/task`);
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("omit");
    expect(init?.referrerPolicy).toBe("no-referrer");
    expect(init?.cache).toBe("no-store");
    expect(JSON.parse(String(init?.body))).toEqual(localizeReq);
  });

  it("refuses to send anything outside the protocol", async () => {
    const fetchMock = mockFetch(async () => jsonResponse({}));
    const bad = { ...narrativeReq, name: "Jane Doe" } as unknown as typeof narrativeReq;
    expect(await codeOf(callRelay(RELAY, bad))).toBe("bad_request");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects non-https relay URLs except localhost", async () => {
    mockFetch(async () => jsonResponse({ narrative: "ok" }));
    expect(await codeOf(callRelay("http://relay.example.org", narrativeReq))).toBe("bad_request");
    expect(await codeOf(callRelay("not a url", narrativeReq))).toBe("bad_request");
    await expect(callRelay("http://localhost:8787", narrativeReq)).resolves.toEqual({
      narrative: "ok",
    });
  });

  it("maps relay error bodies to their code", async () => {
    mockFetch(async () => jsonResponse({ error: "rate_limited", message: "Slow down." }, 429));
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("rate_limited");
  });

  it("flags malformed success and error bodies as invalid_response", async () => {
    mockFetch(async () => jsonResponse({ narrative: 42 }));
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("invalid_response");
    mockFetch(async () => jsonResponse({ oops: true }, 500));
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("invalid_response");
    mockFetch(async () => new Response("not json", { status: 200 }));
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("invalid_response");
  });

  it("rejects extra keys in the response (strict schema)", async () => {
    mockFetch(async () => jsonResponse({ narrative: "x", diagnosis: "y" }));
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("invalid_response");
  });

  it("reports network failures", async () => {
    mockFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await codeOf(callRelay(RELAY, narrativeReq))).toBe("network");
  });

  function hangingFetch() {
    return mockFetch(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
  }

  it("times out", async () => {
    hangingFetch();
    expect(await codeOf(callRelay(RELAY, narrativeReq, { timeoutMs: 10 }))).toBe("timeout");
  });

  it("honours the caller's abort signal", async () => {
    hangingFetch();
    const ac = new AbortController();
    const p = callRelay(RELAY, narrativeReq, { signal: ac.signal, timeoutMs: 5000 });
    ac.abort();
    expect(await codeOf(p)).toBe("aborted");

    const pre = new AbortController();
    pre.abort();
    expect(await codeOf(callRelay(RELAY, narrativeReq, { signal: pre.signal }))).toBe("aborted");
  });
});

describe("toBandedDemographics", () => {
  it("bands age, keeps sex, never passes exact values", () => {
    const out = toBandedDemographics({ age: 37, sex: "male", heightCm: 180, weightKg: 81 });
    expect(out).toEqual({ ageBand: "30-44", sex: "male", bmiBand: "25-29.9" });
  });

  it.each([
    [0, "0-1"],
    [1, "1-4"],
    [4, "1-4"],
    [5, "5-12"],
    [12, "5-12"],
    [13, "13-17"],
    [17, "13-17"],
    [18, "18-29"],
    [44, "30-44"],
    [45, "45-64"],
    [64, "45-64"],
    [65, "65-89"],
    [89, "65-89"],
    [90, "90+"],
  ] as const)("age %i → %s", (age, band) => {
    expect(toBandedDemographics({ age }).ageBand).toBe(band);
  });

  it.each([
    [50, "<18.5"],
    [60, "18.5-24.9"],
    [80, "25-29.9"],
    [100, "30-34.9"],
    [115, "35-39.9"],
    [140, "40+"],
  ] as const)("weight %i kg at 175 cm → BMI %s", (weightKg, band) => {
    expect(toBandedDemographics({ age: 40, heightCm: 175, weightKg }).bmiBand).toBe(band);
  });

  it("omits BMI without both measurements or for minors", () => {
    expect(toBandedDemographics({ heightCm: 170 })).toEqual({});
    expect(toBandedDemographics({ age: 10, heightCm: 140, weightKg: 40 })).toEqual({
      ageBand: "5-12",
    });
    expect(toBandedDemographics({}).bmiBand).toBeUndefined();
  });
});
