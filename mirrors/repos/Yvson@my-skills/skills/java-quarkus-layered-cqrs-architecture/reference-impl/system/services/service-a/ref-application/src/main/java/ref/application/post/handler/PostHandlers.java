package ref.application.post.handler;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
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
 * Load-or-create aggregate → invoke behavior → save (transaction commits) → fire CDI events.
 */
@ApplicationScoped
public class PostHandlers {

    private final Ports.PostRepository postRepository;
    private final Ports.CurrentUserPort currentUser;
    private final PostMapper mapper;
    private final Event<Object> events;

    @Inject
    public PostHandlers(Ports.PostRepository postRepository, Ports.CurrentUserPort currentUser,
                        PostMapper mapper, Event<Object> events) {
        this.postRepository = postRepository;
        this.currentUser = currentUser;
        this.mapper = mapper;
        this.events = events;
    }

    @Transactional
    public PostResponses.PostResponse create(PostCommands.CreatePostCommand cmd) {
        var post = Post.create(cmd.title(), Slug.of(cmd.slug()), cmd.summary(), cmd.body(), currentUser.userId());
        postRepository.save(post);
        post.domainEvents().forEach(events::fire);
        post.clearDomainEvents();
        return mapper.toResponse(post);
    }

    @Transactional
    public PostResponses.PostResponse publish(PostCommands.PublishPostCommand cmd) {
        var post = postRepository.findById(cmd.id())
                .orElseThrow(() -> new Errors.EntityNotFoundException("Post " + cmd.id() + " was not found."));
        post.publish(Instant.now()); // invariant enforced by the aggregate
        postRepository.save(post);
        post.domainEvents().forEach(events::fire);
        post.clearDomainEvents();
        return mapper.toResponse(post);
    }

    @Transactional
    public PostResponses.GetAllPostsResponse getAll(PostCommands.GetAllPostsQuery query) {
        // Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
        List<Post> posts;
        if (currentUser.hasRole("ADMIN")) {
            posts = postRepository.findAll();
        } else {
            posts = postRepository.findAll().stream()
                    .filter(p -> p.authorId().equals(currentUser.userId()))
                    .toList();
        }
        return new PostResponses.GetAllPostsResponse(posts.stream().map(mapper::toResponse).toList());
    }

    @Transactional
    public PostResponses.GetAllPostsResponse getFeed(PostCommands.GetFeedQuery query) {
        var posts = postRepository.findByStatus(Post.Status.PUBLISHED);
        return new PostResponses.GetAllPostsResponse(posts.stream().map(mapper::toResponse).toList());
    }
}
