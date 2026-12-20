package ref.api.posts

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.responses.ApiResponses
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import ref.application.post.CreatePostCommand
import ref.application.post.GetAllPostsQuery
import ref.application.post.GetAllPostsResponse
import ref.application.post.GetFeedQuery
import ref.application.post.PostHandlers
import ref.application.post.PostResponse
import ref.application.post.PublishPostCommand
import java.util.UUID

/** Thin controller (SKILL.md §4.4): authorize → delegate → ResponseEntity. No logic. */
@RestController
@RequestMapping("/api/v1/posts")
class PostsController(
    private val handlers: PostHandlers,
) {

    @Operation(summary = "List posts visible to the caller")
    @ApiResponses(
        ApiResponse(responseCode = "200"),
        ApiResponse(responseCode = "400"),
        ApiResponse(responseCode = "500"),
    )
    @GetMapping
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    fun getAll(): ResponseEntity<GetAllPostsResponse> =
        ResponseEntity.ok(handlers.getAll(GetAllPostsQuery()))

    @Operation(summary = "Public feed of published posts")
    @GetMapping("/feed")
    fun getFeed(): ResponseEntity<GetAllPostsResponse> =
        ResponseEntity.ok(handlers.getFeed(GetFeedQuery()))

    @Operation(summary = "Create a post")
    @ApiResponses(
        ApiResponse(responseCode = "200"),
        ApiResponse(responseCode = "400"),
        ApiResponse(responseCode = "401"),
        ApiResponse(responseCode = "403"),
        ApiResponse(responseCode = "500"),
    )
    @PostMapping
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    fun create(@Valid @RequestBody command: CreatePostCommand): ResponseEntity<PostResponse> =
        ResponseEntity.ok(handlers.create(command))

    @Operation(summary = "Publish a post")
    @ApiResponses(
        ApiResponse(responseCode = "200"),
        ApiResponse(responseCode = "400"),
        ApiResponse(responseCode = "404"),
        ApiResponse(responseCode = "500"),
    )
    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    fun publish(@PathVariable id: UUID): ResponseEntity<PostResponse> =
        ResponseEntity.ok(handlers.publish(PublishPostCommand(id)))
}
