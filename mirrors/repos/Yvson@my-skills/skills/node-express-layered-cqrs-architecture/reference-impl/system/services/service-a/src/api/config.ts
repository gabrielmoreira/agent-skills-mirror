/** API config (SKILL.md §4.2/§4.3): env config, secrets via env only (§13.5). */
export interface Config {
  port: number;
  jwtSecret: string;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 8080),
    jwtSecret: process.env.JWT_SECRET_KEY ?? process.env.ISSUER_SIGNING_KEY ?? "dev-only-change-me",
  };
}
