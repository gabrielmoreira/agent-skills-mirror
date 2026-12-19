package ref.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/**
 * Process bootstrap ONLY (SKILL.md §4.1): no business beans, no pipeline ordering.
 * All wiring lives in per-module @Configuration classes (§4.2/§4.5).
 */
@SpringBootApplication(scanBasePackages = "ref")
@EnableJpaRepositories(basePackages = "ref.persistence.jpa")
@EntityScan(basePackages = "ref.persistence.jpa")
public class RefApplication {

    public static void main(String[] args) {
        SpringApplication.run(RefApplication.class, args);
    }
}
