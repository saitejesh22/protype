"""
WebSocket Connection Manager for RADAR-AI.
Broadcasting real-time incident insertions, audio detection events, and status updates.
"""

from typing import List, Dict, Any
import json
from fastapi import WebSocket

class WebSocketManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        # Send initial connection confirmation
        await websocket.send_json({
            "type": "SYSTEM_CONNECTED",
            "message": "Connected to RADAR-AI live intelligence stream",
            "timestamp": "now"
        })

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: Dict[str, Any]):
        """Broadcast JSON message to all connected clients."""
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)

manager = WebSocketManager()
