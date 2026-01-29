import json
import time
from typing import Generator, Optional

from django.conf import settings
from django.http import StreamingHttpResponse
from django.utils import timezone
from redis import Redis
from rest_framework_simplejwt.tokens import AccessToken

from apps.users.models import User

CHANNEL_NAME = "orders_events"


def _get_redis() -> Optional[Redis]:
    redis_url = getattr(settings, "REDIS_URL", "")
    if not redis_url or redis_url.startswith("locmem://"):
        return None
    return Redis.from_url(redis_url)


def publish_event(event_type: str, payload: dict) -> None:
    client = _get_redis()
    if not client:
        return
    message = {
        "type": event_type,
        "data": payload,
    }
    client.publish(CHANNEL_NAME, json.dumps(message))


def _serialize_event(event_type: str, payload: dict) -> str:
    return f"event: {event_type}\ndata: {json.dumps(payload)}\n\n"


def _stream_events(client: Redis) -> Generator[str, None, None]:
    pubsub = client.pubsub()
    pubsub.subscribe(CHANNEL_NAME)
    last_ping = time.time()
    try:
        for message in pubsub.listen():
            if message["type"] == "message":
                raw = message["data"]
                try:
                    data = json.loads(raw)
                    yield _serialize_event(data.get("type", "message"), data.get("data", {}))
                except json.JSONDecodeError:
                    continue
            if time.time() - last_ping > 15:
                yield ": ping\n\n"
                last_ping = time.time()
    finally:
        pubsub.close()


def stream_orders_events(token: str | None) -> StreamingHttpResponse:
    client = _get_redis()
    if not client:
        response = StreamingHttpResponse("Redis not configured", status=503)
        return response

    response = StreamingHttpResponse(_stream_events(client), content_type="text/event-stream")
    response["Cache-Control"] = "no-cache"
    response["X-Accel-Buffering"] = "no"
    return response


def authenticate_admin_token(token: str) -> Optional[User]:
    try:
        access = AccessToken(token)
        user_id = access.get("user_id")
        return User.objects.filter(id=user_id).first()
    except Exception:
        return None
