using Ref.Api.Domain.Entities.Post;

namespace Ref.Api.Domain.Interfaces;

/// <summary>Repository port (SKILL.md §3): writes tracked/sync, reads async AsNoTracking.</summary>
public interface IBaseRepository<T> where T : AggregateRoot
{
    void Create(T entity);
    void Update(T entity);
    void Delete(T entity);
    Task<T?> Get(Guid id, CancellationToken cancellationToken);
    Task<List<T>> GetAll(CancellationToken cancellationToken);
}

public interface IPostRepository : IBaseRepository<Post>
{
    Task<List<Post>> GetAllPosts(Guid? authorId, bool publishedOnly, CancellationToken cancellationToken);
}

/// <summary>Transactional boundary (SKILL.md §1.5): one Commit per handler.</summary>
public interface IUnitOfWork
{
    Task Commit(CancellationToken cancellationToken);
}

/// <summary>Current-user port. Prefer UserId/IsInRole only — exposing ClaimsPrincipal is a known leak (SKILL.md §9).</summary>
public interface ICurrentUserService
{
    Guid GetCurrentUserId();
    bool IsInRole(string role);
}
