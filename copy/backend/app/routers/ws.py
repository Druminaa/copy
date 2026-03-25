from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from app.database import get_db
from typing import Dict
import json

router = APIRouter(tags=["WebSocket"])

# Connection manager
class ConnectionManager:
    def __init__(self):
        self.active: Dict[str, WebSocket] = {}

    async def connect(self, session_id: str, ws: WebSocket):
        await ws.accept()
        self.active[session_id] = ws

    def disconnect(self, session_id: str):
        self.active.pop(session_id, None)

    async def send(self, session_id: str, data: dict):
        ws = self.active.get(session_id)
        if ws:
            await ws.send_text(json.dumps(data))

    async def broadcast_admin(self, data: dict):
        for ws in self.active.values():
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                pass


manager = ConnectionManager()


@router.websocket("/ws/interview/{session_id}")
async def interview_ws(session_id: str, ws: WebSocket, db=Depends(get_db)):
    await manager.connect(session_id, ws)
    try:
        while True:
            raw = await ws.receive_text()
            data = json.loads(raw)
            event = data.get("event")

            if event == "ping":
                await manager.send(session_id, {"event": "pong"})

            elif event == "answer_submitted":
                await manager.send(session_id, {
                    "event": "answer_ack",
                    "question_id": data.get("question_id"),
                    "message": "Answer received"
                })

            elif event == "tab_switch":
                # Already handled via REST; just echo back
                await manager.send(session_id, {
                    "event": "warning",
                    "message": "Tab switch detected. Multiple violations will auto-submit.",
                })

            elif event == "interview_complete":
                await manager.send(session_id, {
                    "event": "session_ended",
                    "message": "Interview completed. View your results.",
                })

    except WebSocketDisconnect:
        manager.disconnect(session_id)
