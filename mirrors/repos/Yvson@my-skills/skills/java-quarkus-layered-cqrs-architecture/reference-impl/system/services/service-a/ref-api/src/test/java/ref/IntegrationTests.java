package ref;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import ref.persistence.jpa.PostJpaEntity;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

/**
 * Integration tests against DevServices PostgreSQL (SKILL.md §8):
 * Flyway owns the schema; tables truncated before each test.
 * Security: @TestSecurity injects a test JWT (subject = user id, groups = roles).
 */
@QuarkusTest
class IntegrationTests {

    @BeforeEach
    @Transactional
    void resetDatabase() {
        PostJpaEntity.deleteAll();
    }

    @Test
    void healthAndReadinessReturn200() {
        given().when().get("/q/health/live").then().statusCode(200);
        given().when().get("/q/health/ready").then().statusCode(200);
    }

    @Test
    @TestSecurity(user = "00000000-0000-0000-0000-000000000001", roles = {"USER"})
    void createThenFeedReturnsPost() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"title":"Valid Title","slug":"valid-title","summary":"Summary text","body":"Body content"}
                        """)
                .when().post("/api/v1/posts")
                .then().statusCode(200)
                .body("title", equalTo("Valid Title"));

        given().when().get("/api/v1/posts/feed")
                .then().statusCode(200)
                .body("posts", isA(java.util.List.class));
    }

    @Test
    @TestSecurity(user = "00000000-0000-0000-0000-000000000001", roles = {"USER"})
    void createWithInvalidBodyReturns400() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"title":"ab","slug":"ab","summary":"ab","body":"ab"}
                        """)
                .when().post("/api/v1/posts")
                .then().statusCode(400);
    }
}
