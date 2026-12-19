# JVM mode (default). For native: build with -Dquarkus.native.enabled=true and use the native binary stage.
FROM eclipse-temurin:21-jre
WORKDIR /work
RUN groupadd -r app && useradd -r -g app app
USER app
COPY target/quarkus-app/lib/ /work/lib/
COPY target/quarkus-app/*.jar /work/
COPY target/quarkus-app/app/ /work/app/
COPY target/quarkus-app/quarkus-run.jar /work/
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "quarkus-run.jar"]
