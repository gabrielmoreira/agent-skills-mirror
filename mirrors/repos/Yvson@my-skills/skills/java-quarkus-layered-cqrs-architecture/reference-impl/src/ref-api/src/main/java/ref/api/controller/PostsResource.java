package ref.api.controller;

import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponses;
import ref.application.post.command.PostCommands;
import ref.application.post.handler.PostHandlers;
import ref.application.post.response.PostResponses;

import java.util.UUID;

/** Thin resource (SKILL.md §4.4): authorize → delegate → Response. No logic. */
@Path("/api/v1/posts")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PostsResource {

    @Inject PostHandlers handlers;

    @Operation(summary = "List posts visible to the caller")
    @APIResponses({
            @APIResponse(responseCode = "200"),
            @APIResponse(responseCode = "400"),
            @APIResponse(responseCode = "500")
    })
    @GET
    @RolesAllowed({"USER", "ADMIN"})
    public PostResponses.GetAllPostsResponse getAll() {
        return handlers.getAll(new PostCommands.GetAllPostsQuery());
    }

    @Operation(summary = "Public feed of published posts")
    @GET
    @Path("/feed")
    @PermitAll
    public PostResponses.GetAllPostsResponse getFeed() {
        return handlers.getFeed(new PostCommands.GetFeedQuery());
    }

    @Operation(summary = "Create a post")
    @APIResponses({
            @APIResponse(responseCode = "200"),
            @APIResponse(responseCode = "400"),
            @APIResponse(responseCode = "401"),
            @APIResponse(responseCode = "403"),
            @APIResponse(responseCode = "500")
    })
    @POST
    @RolesAllowed({"USER", "ADMIN"})
    public PostResponses.PostResponse create(@Valid PostCommands.CreatePostCommand command) {
        return handlers.create(command);
    }

    @Operation(summary = "Publish a post")
    @APIResponses({
            @APIResponse(responseCode = "200"),
            @APIResponse(responseCode = "400"),
            @APIResponse(responseCode = "404"),
            @APIResponse(responseCode = "500")
    })
    @POST
    @Path("/{id}/publish")
    @RolesAllowed({"USER", "ADMIN"})
    public PostResponses.PostResponse publish(@PathParam("id") UUID id) {
        return handlers.publish(new PostCommands.PublishPostCommand(id));
    }
}
