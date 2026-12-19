using Asp.Versioning;
using FluentResults;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Ref.Api.Application.Requests.Post;
using Ref.Api.Application.Responses.Post;
using Ref.Api.Application.Shared.Errors;

namespace Ref.Api.API.Controllers;

/// <summary>Result → HTTP mapping lives once, here (SKILL.md §4.4).</summary>
[ApiVersion(1)]
[ApiController]
public abstract class BaseController : ControllerBase
{
    protected IActionResult HandleResult<T>(Result<T> result)
    {
        if (result.IsSuccess) return Ok(result.Value);
        if (result.HasError<EntityNotFoundError>() || result.HasError<ServiceNotFoundError>()) return NotFound();
        return BadRequest(result.Errors);
    }
}

/// <summary>Thin controller (SKILL.md §4.4): authorize → Send → HandleResult. No logic.</summary>
[ApiController]
[Route("api/v{version:ApiVersion}/[controller]")]
public class PostsController(IMediator mediator, ILogger<PostsController> logger) : BaseController
{
    [HttpGet]
    [Authorize(Roles = "User,Admin")]
    [ProducesResponseType(typeof(GetAllPostResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
    {
        var response = await mediator.Send(new GetAllPostRequest(), cancellationToken);
        logger.LogInformation("Posts are being retrieved");
        return HandleResult(response);
    }

    [HttpGet("feed")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(GetAllPostResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetFeed(CancellationToken cancellationToken)
    {
        var response = await mediator.Send(new GetFeedPostRequest(), cancellationToken);
        logger.LogInformation("Feed posts are being retrieved");
        return HandleResult(response);
    }

    [HttpPost]
    [Authorize(Roles = "User,Admin")]
    [ProducesResponseType(typeof(CreatePostResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Create(CreatePostRequest request, CancellationToken cancellationToken)
    {
        var response = await mediator.Send(request, cancellationToken);
        logger.LogInformation("A Post was created");
        return HandleResult(response);
    }

    [HttpPost("{id:guid}/publish")]
    [Authorize(Roles = "User,Admin")]
    [ProducesResponseType(typeof(PublishPostResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Publish(Guid id, CancellationToken cancellationToken)
    {
        var response = await mediator.Send(new PublishPostRequest(id), cancellationToken);
        logger.LogInformation("Post {PostId} publish requested", id);
        return HandleResult(response);
    }
}
