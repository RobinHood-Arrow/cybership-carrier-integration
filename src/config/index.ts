import { z } from "zod";

const configSchema = z.object({
  UPS_BASE_URL: z.string().url().default("https://wwwcie.ups.com"),
  UPS_OAUTH_URL: z.string().url().default("https://wwwcie.ups.com/security/v1/oauth/token"),
  UPS_CLIENT_ID: z.string().min(1),
  UPS_CLIENT_SECRET: z.string().min(1),
  UPS_RATING_VERSION: z.string().min(1).max(10).default("v2409"),
  CARRIER_HTTP_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  UPS_TOKEN_REFRESH_BUFFER_SEC: z.coerce.number().int().min(0).default(60),
});

export type Config = z.infer<typeof configSchema>;

function loadEnv(): Record<string, string> {
  const raw = process.env as Record<string, string | undefined>;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v !== undefined && v !== "") out[k] = v;
  }
  return out;
}

export function loadConfig(env: Record<string, string> = loadEnv()): Config {
  const parsed = configSchema.safeParse(env);
  if (!parsed.success) {
    const msg = parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
    throw new Error(`Invalid configuration: ${msg}`);
  }
  return parsed.data;
}
