package ref.api;

import io.quarkus.runtime.Quarkus;
import io.quarkus.runtime.QuarkusApplication;
import io.quarkus.runtime.annotations.QuarkusMain;

/**
 * Process bootstrap ONLY (SKILL.md §4.1): no business beans, no pipeline ordering.
 * All wiring lives in per-module CDI producers/config (§4.2/§4.5).
 * Pure HTTP services may omit this class entirely and let Quarkus generate main.
 */
@QuarkusMain
public class RefApplication implements QuarkusApplication {

    @Override
    public int run(String... args) {
        Quarkus.waitForExit();
        return 0;
    }

    public static void main(String[] args) {
        Quarkus.run(RefApplication.class, args);
    }
}
