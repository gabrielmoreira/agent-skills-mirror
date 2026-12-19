FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["Ref.Api.Application/Ref.Api.Application.csproj", "Ref.Api.Application/"]
COPY ["Ref.Api.Domain/Ref.Api.Domain.csproj", "Ref.Api.Domain/"]
COPY ["Ref.Api.Persistence/Ref.Api.Persistence.csproj", "Ref.Api.Persistence/"]
COPY ["Ref.Api.API/Ref.Api.API.csproj", "Ref.Api.API/"]
RUN dotnet restore "Ref.Api.API/Ref.Api.API.csproj"
COPY . .
WORKDIR "/src/Ref.Api.API"
RUN dotnet build "Ref.Api.API.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "Ref.Api.API.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Ref.Api.API.dll"]
