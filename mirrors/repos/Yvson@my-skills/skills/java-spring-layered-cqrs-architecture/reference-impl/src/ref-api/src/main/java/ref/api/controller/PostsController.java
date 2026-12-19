package ref.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ref.application.post.command.PostCommands;
import ref.application.post.handler.PostHandlers;
import ref.application.post.response.PostResponses;

import java.util.UUID;

/** Thin controller (SKILL.md §4.4): authorize → delegate → ResponseEntity. No logic. */
@RestController
@RequestMapping("/api/v1/posts")
public class PostsController {

    private final PostHandlers handlers;

    public PostsController(PostHandlers handlers) {
        this.handlers = handlers;
    }

    @Operation(summary = "List posts visible to the caller")
    @ApiResponses({
            @ApiResponse(responseCode = "200"),
            @ApiResponse(responseCode = "400"),
            @ApiResponse(responseCode = "500")
    })
    @GetMapping
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public ResponseEntity<PostResponses.GetAllPostsResponse> getAll() {
        return ResponseEntity.ok(handlers.getAll(new PostCommands.GetAllPostsQuery()));
    }

    @Operation(summary = "Public feed of published posts")
    @GetMapping("/feed")
    public ResponseEntity<PostResponses.GetAllPostsResponse> getFeed() {
        return ResponseEntity.ok(handlers.getFeed(new PostCommands.GetFeedQuery()));
    }

    @Operation(summary = "Create a post")
    @ApiResponses({
            @ApiResponse(responseCode = "200"),
            @ApiResponse(responseCode = "400"),
            @ApiResponse(responseCode = "401"),
            @ApiResponse(responseCode = "403"),
            @ApiResponse(responseCode = "500")
    })
    @PostMapping
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public ResponseEntity<PostResponses.PostResponse> create(@Valid @RequestBody PostCommands.CreatePostCommand command) {
        return ResponseEntity.ok(handlers.create(command));
    }

    @Operation(summary = "Publish a post")
    @ApiResponses({
            @ApiResponse(responseCode = "200"),
            @ApiResponse(responseCode = "400"),
            @ApiResponse(responseCode = "404"),
            @ApiResponse(responseCode = "500")
    })
    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public ResponseEntity<PostResponses.PostResponse> publish(@PathVariable UUID id) {
        return ResponseEntity.ok(handlers.publish(new PostCommands.PublishPostCommand(id)));
    }
}
