package ref.application.post

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.util.UUID

/** Commands (SKILL.md §6): immutable data classes with Bean Validation. */
data class CreatePostCommand(
    @field:NotBlank @field:Size(min = 3, max = 255) val title: String,
    @field:NotBlank @field:Size(min = 3, max = 255) val slug: String,
    @field:NotBlank @field:Size(min = 3) val summary: String,
    @field:NotBlank @field:Size(min = 3) val body: String,
)

data class PublishPostCommand(val id: UUID)
