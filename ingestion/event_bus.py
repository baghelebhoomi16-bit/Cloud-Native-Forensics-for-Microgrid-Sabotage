"""
Asynchronous Event Bus
======================
Decouples high-throughput telemetry ingestion from persistence, attribution,
and forensic evidence bundle sealing.
Implements an in-memory async fan-out queue with pluggable interface for AWS EventBridge.
"""

from typing import Callable, Awaitable, List, Dict, Any
import asyncio
import json
import logging

logger = logging.getLogger("event_bus")


class LocalAsyncEventBus:
    """
    In-memory async fan-out event bus using asyncio.Queue.
    Subscribers receive all published telemetry events concurrently.
    """
    def __init__(self, maxsize: int = 10000):
        self.queue: asyncio.Queue = asyncio.Queue(maxsize=maxsize)
        self.subscribers: List[Callable[[Dict[str, Any]], Awaitable[None]]] = []
        self._running = False
        self._worker_task: asyncio.Task = None

    def subscribe(self, handler: Callable[[Dict[str, Any]], Awaitable[None]]):
        """Registers an async event subscriber."""
        self.subscribers.append(handler)

    async def publish(self, event_data: Dict[str, Any]):
        """Pushes an event to the queue for fan-out processing."""
        await self.queue.put(event_data)

    async def start(self):
        """Starts background dispatcher worker."""
        if self._running:
            return
        self._running = True
        self._worker_task = asyncio.create_task(self._dispatcher())

    async def stop(self):
        """Gracefully drains the queue and stops worker."""
        self._running = False
        if self._worker_task:
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass

    async def _dispatcher(self):
        """Dispatches queued events to all subscribers concurrently."""
        while self._running:
            try:
                event = await self.queue.get()
                if self.subscribers:
                    tasks = [asyncio.create_task(sub(event)) for sub in self.subscribers]
                    await asyncio.gather(*tasks, return_exceptions=True)
                self.queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in event bus dispatch: {e}")


class EventBridgeAdapter:
    """
    Mock adapter representing AWS EventBridge for cloud deployment parity.
    """
    def __init__(self, event_bus_name: str = "MicrogridForensicsBus"):
        self.event_bus_name = event_bus_name
        self.sent_events: List[Dict[str, Any]] = []

    async def put_events(self, entries: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Simulates boto3 eventbridge.put_events()."""
        for entry in entries:
            self.sent_events.append({
                "EventBusName": self.event_bus_name,
                "Source": entry.get("Source", "microgrid.inverter"),
                "DetailType": entry.get("DetailType", "TelemetryIngested"),
                "Detail": entry.get("Detail", {}),
                "Time": entry.get("Time")
            })
        return {"FailedEntryCount": 0, "Entries": [{"EventId": f"eb_{len(self.sent_events)}"}]}
