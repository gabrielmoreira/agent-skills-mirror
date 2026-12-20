"""Rich aggregate base (SKILL.md §3.1): private-setter identity, audit stamps, collected events."""

from datetime import datetime, timezone
from uuid import UUID


class AggregateRoot:
    def __init__(self) -> None:
        self._id: UUID | None = None
        self._created_at: datetime | None = None
        self._updated_at: datetime | None = None
        self._deleted_at: datetime | None = None
        self._domain_events: list = []

    @property
    def id(self) -> UUID:
        assert self._id is not None
        return self._id

    @property
    def created_at(self) -> datetime | None:
        return self._created_at

    @property
    def updated_at(self) -> datetime | None:
        return self._updated_at

    @property
    def deleted_at(self) -> datetime | None:
        return self._deleted_at

    @property
    def domain_events(self) -> list:
        return list(self._domain_events)

    def register_event(self, event) -> None:
        self._domain_events.append(event)

    def clear_domain_events(self) -> None:
        self._domain_events.clear()

    def _stamp_created(self) -> None:
        self._created_at = datetime.now(timezone.utc)

    def _stamp_updated(self) -> None:
        self._updated_at = datetime.now(timezone.utc)
