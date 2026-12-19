package ref.api.config;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import org.eclipse.microprofile.jwt.JsonWebToken;
import ref.application.shared.Errors;
import ref.domain.DomainException;
import ref.domain.port.Ports;

import java.util.UUID;

/** API-module wiring ONLY (SKILL.md §4.2/§4.5): current-user adapter + Problem mappers. */
@ApplicationScoped
public class ApiConfig {


    /** RFC 7807 Problem record (SKILL.md §7). */
    public record Problem(String title, int status, String detail) {}

    @Provider
    @jakarta.ws.rs.Produces(MediaType.APPLICATION_JSON)
    public static class NotFoundMapper implements ExceptionMapper<Errors.EntityNotFoundException> {
        @Override public jakarta.ws.rs.core.Response toResponse(Errors.EntityNotFoundException ex) {
            return jakarta.ws.rs.core.Response.status(404)
                    .entity(new Problem("Not Found", 404, ex.getMessage())).build();
        }
    }

    @Provider
    @jakarta.ws.rs.Produces(MediaType.APPLICATION_JSON)
    public static class DomainMapper implements ExceptionMapper<DomainException> {
        @Override public jakarta.ws.rs.core.Response toResponse(DomainException ex) {
            return jakarta.ws.rs.core.Response.status(400)
                    .entity(new Problem("Bad Request", 400, ex.getMessage())).build();
        }
    }
}
