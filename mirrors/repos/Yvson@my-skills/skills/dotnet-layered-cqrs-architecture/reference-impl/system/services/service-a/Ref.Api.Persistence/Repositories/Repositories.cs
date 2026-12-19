using Microsoft.EntityFrameworkCore;
using Ref.Api.Domain;
using Ref.Api.Domain.Entities.Post;
using Ref.Api.Domain.Interfaces;
using Ref.Api.Persistence.Context;

namespace Ref.Api.Persistence.Repositories;

public class BaseRepository<T>(AppDbContext context) : IBaseRepository<T> where T : AggregateRoot
{
    protected AppDbContext Context { get; } = context;

    public void Create(T entity) => Context.Add(entity);
    public void Update(T entity) => Context.Update(entity);
    public void Delete(T entity) => Context.Remove(entity);

    public async Task<T?> Get(Guid id, CancellationToken cancellationToken) =>
        await Context.Set<T>().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<List<T>> GetAll(CancellationToken cancellationToken) =>
        await Context.Set<T>().AsNoTracking().ToListAsync(cancellationToken);
}

public sealed class PostRepository(AppDbContext context) : BaseRepository<Post>(context), IPostRepository
{
    public async Task<List<Post>> GetAllPosts(Guid? authorId, bool publishedOnly, CancellationToken cancellationToken)
    {
        var query = Context.Set<Post>().AsNoTracking().AsQueryable();
        if (authorId.HasValue) query = query.Where(p => p.AuthorId == authorId.Value);
        if (publishedOnly) query = query.Where(p => p.Status == PostStatus.Published);
        return await query.ToListAsync(cancellationToken);
    }
}

public sealed class UnitOfWork(AppDbContext context) : IUnitOfWork
{
    public Task Commit(CancellationToken cancellationToken) => context.SaveChangesAsync(cancellationToken);
}
