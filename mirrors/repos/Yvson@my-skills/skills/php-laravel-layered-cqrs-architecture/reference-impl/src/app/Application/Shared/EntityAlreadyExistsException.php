<?php

declare(strict_types=1);

namespace App\Application\Shared;

/** Typed application error (SKILL.md §7): mapped once by the exception handler. */
final class EntityAlreadyExistsException extends \RuntimeException
{
}
