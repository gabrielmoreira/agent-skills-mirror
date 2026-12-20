package ref.application

import org.springframework.context.annotation.Configuration

/**
 * Application wiring (SKILL.md §4.5): handlers are @Service beans;
 * event bus is Spring's ApplicationEventPublisher (Modulith-style events, §10.1).
 */
@Configuration
class ApplicationConfig
