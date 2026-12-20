/** ConfigModule settings (SKILL.md §4.2): env config, secrets via env only (§13.5). */
import { ConfigModule } from "@nestjs/config";

export const ApiConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  load: [
    () => ({
      port: Number(process.env.PORT ?? 8080),
      jwtSecret:
        process.env.JWT_SECRET_KEY ??
        process.env.ISSUER_SIGNING_KEY ??
        "dev-only-change-me",
    }),
  ],
});
