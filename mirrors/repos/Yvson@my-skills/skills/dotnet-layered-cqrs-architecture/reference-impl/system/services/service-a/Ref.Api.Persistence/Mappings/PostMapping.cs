using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Ref.Api.Domain.Entities.Post;

namespace Ref.Api.Persistence.Mappings;

/// <summary>Explicit mapping (SKILL.md §3.1 EF consequences): value object via converter, private setters via fields.</summary>
public sealed class PostMapping : IEntityTypeConfiguration<Post>
{
    public void Configure(EntityTypeBuilder<Post> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.Title).IsRequired().HasMaxLength(255).HasColumnType("varchar(255)");
        builder.Property(x => x.Slug)
            .HasConversion(s => s.Value, v => Domain.ValueObjects.Slug.FromExisting(v))
            .IsRequired().HasMaxLength(255).HasColumnType("varchar(255)");
        builder.Property(x => x.Summary).IsRequired().HasColumnType("varchar");
        builder.Property(x => x.Body).IsRequired().HasColumnType("varchar");
        builder.Property(x => x.Status).IsRequired();
        builder.Property(x => x.AuthorId).IsRequired();
        builder.Property(x => x.DateCreated).HasColumnType("timestamptz");
        builder.Property(x => x.DateUpdated).HasColumnType("timestamptz");
        builder.Property(x => x.DateDeleted).HasColumnType("timestamptz");
    }
}
