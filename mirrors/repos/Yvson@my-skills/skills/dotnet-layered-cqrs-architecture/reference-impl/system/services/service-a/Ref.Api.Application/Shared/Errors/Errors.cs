using FluentResults;

namespace Ref.Api.Application.Shared.Errors;

public sealed class EntityNotFoundError(string message) : Error(message);
public sealed class EntityAlreadyExistsError(string message) : Error(message);
public sealed class ServiceNotFoundError(string message) : Error(message);
