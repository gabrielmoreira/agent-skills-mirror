package ref.persistence.jpa;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/** Spring Data repository (SKILL.md §3 Persistence). Top-level so component scanning registers it. */
public interface PostJpaRepository extends JpaRepository<PostJpaEntity, UUID> {
    List<PostJpaEntity> findByAuthorIdAndStatus(UUID authorId, String status);
    List<PostJpaEntity> findByStatus(String status);
}
