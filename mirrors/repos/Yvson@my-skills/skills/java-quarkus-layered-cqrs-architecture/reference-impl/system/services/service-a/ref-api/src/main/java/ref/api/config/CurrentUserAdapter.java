package ref.api.config;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import ref.domain.port.Ports;

import java.util.UUID;

/**
 * Current-user adapter (SKILL.md §4.5): SecurityIdentity → domain port (ids/roles only).
 * Uses SecurityIdentity (not JsonWebToken directly) so @TestSecurity principals work in tests.
 */
@ApplicationScoped
public class CurrentUserAdapter implements Ports.CurrentUserPort {

    @Inject SecurityIdentity identity;

    @Override public UUID userId() {
        var principal = identity.getPrincipal();
        if (principal == null) throw new IllegalStateException("No authenticated principal.");
        return UUID.fromString(principal.getName());
    }

    @Override public boolean hasRole(String role) {
        return identity.hasRole(role);
    }
}
