/** Bootstrap (SKILL.md §4.1): process bootstrap ONLY — NestFactory + global wiring. */
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { ProblemExceptionFilter } from "./errors";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new ProblemExceptionFilter());
  const port = Number(process.env.PORT ?? 8080);
  await app.listen(port);
  console.log(`listening on ${port}`);
}

void bootstrap();
