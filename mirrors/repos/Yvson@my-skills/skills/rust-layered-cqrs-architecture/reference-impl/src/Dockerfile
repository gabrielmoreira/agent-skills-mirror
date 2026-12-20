FROM rust:1-alpine AS build
WORKDIR /src
COPY Cargo.toml Cargo.lock* ./
COPY crates ./crates
RUN cargo build --release --bin ref-api

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /src/target/release/ref-api /api
EXPOSE 8080
ENTRYPOINT ["/api"]
