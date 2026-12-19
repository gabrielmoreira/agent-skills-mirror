package ref;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import ref.application.post.command.PostCommands;
import ref.application.post.handler.PostHandlers;
import ref.application.post.handler.PostMapper;
import ref.domain.aggregate.Post;
import ref.domain.port.Ports;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Handler tests mock ports and assert orchestration (SKILL.md §8). */
@ExtendWith(MockitoExtension.class)
class HandlerTests {

    @Mock Ports.PostRepository posts;
    @Mock Ports.CurrentUserPort currentUser;
    @Mock PostMapper mapper;
    @Mock ApplicationEventPublisher events;

    @InjectMocks PostHandlers handlers;

    @Test
    void createSavesAndPublishesEvents() {
        var authorId = UUID.randomUUID();
        when(currentUser.userId()).thenReturn(authorId);
        when(mapper.toResponse(any(Post.class)))
                .thenReturn(new ref.application.post.response.PostResponses.PostResponse(
                        UUID.randomUUID(), "Valid Title", "valid-title", "DRAFT"));

        var result = handlers.create(new PostCommands.CreatePostCommand(
                "Valid Title", "valid-title", "Summary text", "Body content"));

        assertThat(result.title()).isEqualTo("Valid Title");
        verify(posts).save(argThat(p -> p.authorId().equals(authorId) && p.slug().value().equals("valid-title")));
        verify(events, atLeastOnce()).publishEvent(any(Object.class));
    }

    @Test
    void publishReturnsNotFoundWhenMissing() {
        when(posts.findById(any(UUID.class))).thenReturn(Optional.empty());

        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> handlers.publish(new PostCommands.PublishPostCommand(UUID.randomUUID())))
                .isInstanceOf(ref.application.shared.Errors.EntityNotFoundException.class);
        verify(posts, never()).save(any());
    }
}
