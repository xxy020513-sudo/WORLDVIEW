"""Local-only schedule contracts. The collector runs only the global index."""

from typing import Protocol, Literal
from dataclasses import dataclass
import datetime as dt

BJ = dt.timezone(dt.timedelta(hours=8))
Kind = Literal["全球简报", "行业日报", "认知周报", "行业周报", "事件追踪"]


@dataclass(frozen=True)
class Job:
    kind: Kind
    hour: str
    weekday: int | None = None
    enabled: bool = False

    def due(self, now: dt.datetime, last: str) -> bool:
        local = now.astimezone(BJ)
        return (
            self.enabled
            and (self.weekday is None or local.weekday() == self.weekday)
            and local.strftime("%H:%M") >= self.hour
            and local.date().isoformat() != last
        )


class Handler(Protocol):
    def run(self, job: Job, article_ids: list[str], local_date: str) -> str: ...


pending = [
    Job("行业日报", "08:00"),
    Job("认知周报", "20:00", 6),
    Job("行业周报", "08:00", 4),
    Job("事件追踪", "09:00"),
]
