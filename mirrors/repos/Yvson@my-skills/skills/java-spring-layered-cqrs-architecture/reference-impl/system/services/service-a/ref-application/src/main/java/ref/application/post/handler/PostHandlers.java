package ref.application.post.handler;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ref.application.post.command.PostCommands;
import ref.application.post.response.PostResponses;
import ref.application.shared.Errors;
import ref.domain.aggregate.Post;
import ref.domain.port.Ports;
import ref.domain.valueobject.Slug;

import java.time.Instant;
import java.util.List;

/**
 * Application services (SKILL.md §3/§6): orchestration only.
 * Load-or-create aggregate → invoke behavior → save (transaction commits) → publish events.
 */
@Service
public class PostHandlers {

    private final Ports.PostRepository postRepository;
    private final Ports.CurrentUserPort currentUser;
    private final PostMapper mapper;
    private final ApplicationEventPublisher events;

    public PostHandlers(Ports.PostRepository postRepository, Ports.CurrentUserPort currentUser,
                        PostMapper mapper, ApplicationEventPublisher events) {
        this.postRepository = postRepository;
        this.currentUser = currentUser;
        this.mapper = mapper;
        this.events = events;
    }

    @Transactional
    public PostResponses.PostResponse create(PostCommands.CreatePostCommand cmd) {
        var post = Post.create(cmd.title(), Slug.of(cmd.slug()), cmd.summary(), cmd.body(), currentUser.userId());
        postRepository.save(post);
        post.domainEvents().forEach(events::publishEvent);
        post.clearDomainEvents();
        return mapper.toResponse(post);
    }

    @Transactional
    public PostResponses.PostResponse publish(PostCommands.PublishPostCommand cmd) {
        var post = postRepository.findById(cmd.id())
                .orElseThrow(() -> new Errors.EntityNotFoundException("Post " + cmd.id() + " was not found."));
        post.publish(Instant.now()); // invariant enforced by the aggregate
        postRepository.save(post);
        post.domainEvents().forEach(events::publishEvent);
        post.clearDomainEvents();
        return mapper.toResponse(post);
    }

    @Transactional(readOnly = true)
    public PostResponses.GetAllPostsResponse getAll(PostCommands.GetAllPostsQuery query) {
        // Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
        var posts = currentUser.hasRole("ADMIN")
                ? postRepository.findAll()
                : postRepository.findByAuthorIdAndStatus(currentUser.userId(), Post.Status.DRAFT);
        // Note: own posts include drafts + published; simplified here — production filters by author only.
        if (!currentUser.hasRole("ADMIN")) {
            posts = postRepository.findAll().stream()
                    .filter(p -> p.authorId().equals(currentUser.userId()))
                    .toList();
        }
        return new PostResponses.GetAllPostsResponse(posts.stream().map(mapper::toResponse).toList());
    }

    @Transactional(readOnly = true)
    public PostResponses.GetAllPostsResponse getFeed(PostCommands.GetFeedQuery query) {
        var posts = postRepository.findByStatus(Post.Status.PUBLISHED);
        return new PostResponses.GetAllPostsResponse(posts.stream().map(mapper::toResponse).toList());
    }
}
