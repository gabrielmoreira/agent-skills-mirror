package ref.persistence

import org.springframework.context.annotation.Configuration
import org.springframework.data.jpa.repository.config.EnableJpaRepositories

/**
 * Persistence wiring (SKILL.md §4.5): EntityManagerFactory + Flyway migrations
 * are auto-configured by Spring Boot; this class only enables repositories.
 */
@Configuration
@EnableJpaRepositories(basePackages = ["ref.persistence"])
class PersistenceConfig
