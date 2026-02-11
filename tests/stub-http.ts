import type { HttpRequest, HttpResponse, HttpClient } from "../src/http/client.js";

export interface StubResponse {
  status: number;
  body: string;
  headers?: Record<string, string>;
}

export function createStubHttp(responses: StubResponse[]): HttpClient & { requests: HttpRequest[] } {
  const requests: HttpRequest[] = [];
  const queue = [...responses];

  return {
    requests,
    async send(request: HttpRequest): Promise<HttpResponse> {
      requests.push(request);
      const next = queue.shift();
      if (!next) {
        return { status: 500, headers: {}, body: JSON.stringify({ error: "No stub response" }) };
      }
      return {
        status: next.status,
        headers: next.headers ?? {},
        body: next.body,
      };
    },
  };
}
