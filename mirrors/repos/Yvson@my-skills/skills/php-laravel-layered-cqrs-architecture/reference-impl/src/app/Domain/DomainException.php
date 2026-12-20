<?php

declare(strict_types=1);

namespace App\Domain;

/** Domain errors (SKILL.md §3.1/§7): mapped to 400 Problem JSON by the handler. */
final class DomainException extends \RuntimeException
{
}
