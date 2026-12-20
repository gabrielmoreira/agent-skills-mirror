package ref.api

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import org.springframework.boot.autoconfigure.domain.EntityScan

/**
 * Process bootstrap ONLY (SKILL.md §4.1): no business beans, no pipeline ordering.
 * All wiring lives in per-module @Configuration classes (§4.2/§4.5).
 */
@SpringBootApplication(scanBasePackages = ["ref"])
@EntityScan(basePackages = ["ref.persistence"])
class Application

fun main(args: Array<String>) {
    runApplication<Application>(*args)
}
