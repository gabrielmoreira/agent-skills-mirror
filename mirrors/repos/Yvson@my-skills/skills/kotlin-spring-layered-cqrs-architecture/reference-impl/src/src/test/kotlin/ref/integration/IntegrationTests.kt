package ref.integration

import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.test.context.support.WithMockUser
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import ref.api.Application

/**
 * Integration tests against a real PostgreSQL container (SKILL.md §8):
 * Flyway owns the schema; tables truncated before each test.
 */
@SpringBootTest(classes = [Application::class])
@AutoConfigureMockMvc
@Testcontainers
class IntegrationTests {

    @Autowired
    lateinit var mockMvc: MockMvc

    @Autowired
    lateinit var jdbc: JdbcTemplate

    @BeforeEach
    fun resetDatabase() {
        jdbc.execute("TRUNCATE TABLE posts")
    }

    @Test
    fun healthAndReadinessReturn200() {
        mockMvc.perform(get("/actuator/health/liveness")).andExpect(status().isOk())
        mockMvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk())
    }

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001", roles = ["USER"])
    fun createThenFeedReturnsPost() {
        mockMvc.perform(
            post("/api/v1/posts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"title":"Valid Title","slug":"valid-title","summary":"Summary text","body":"Body content"}"""),
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Valid Title"))

        mockMvc.perform(get("/api/v1/posts/feed"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.posts").isArray())
    }

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001", roles = ["USER"])
    fun createWithInvalidBodyReturns400() {
        mockMvc.perform(
            post("/api/v1/posts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"title":"ab","slug":"ab","summary":"ab","body":"ab"}"""),
        )
            .andExpect(status().isBadRequest())
    }

    companion object {
        @Container
        @JvmField
        val POSTGRES = PostgreSQLContainer("postgres:16-alpine")
            .withDatabaseName("refdb")
            .withUsername("ref")
            .withPassword("ref")

        @DynamicPropertySource
        @JvmStatic
        fun datasourceProps(registry: DynamicPropertyRegistry) {
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl)
            registry.add("spring.datasource.username", POSTGRES::getUsername)
            registry.add("spring.datasource.password", POSTGRES::getPassword)
        }
    }
}
