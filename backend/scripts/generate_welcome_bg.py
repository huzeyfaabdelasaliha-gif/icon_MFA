"""One-off script: generates the post-login welcome background and writes it
to /app/frontend/public/welcome-bg.jpg.
Re-runnable; intentionally not exposed as an HTTP endpoint."""
import asyncio
import os
import base64
from pathlib import Path
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage

load_dotenv(Path(__file__).parent / ".env")

OUT_PATH = Path("/app/frontend/public/welcome-bg.jpg")


async def main():
    api_key = os.environ["EMERGENT_LLM_KEY"]
    chat = LlmChat(
        api_key=api_key,
        session_id="welcome-bg-1",
        system_message="You are a senior concept artist.",
    )
    chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(
        modalities=["image", "text"]
    )

    prompt = (
        "Cinematic widescreen 16:9 illustration. A 1990s West Coast city block at sunset: "
        "low-rider parked on the curb, palm trees, telephone wires, smog haze over distant "
        "downtown skyscrapers, warm orange-and-magenta sky, tagged walls, a chain link fence. "
        "A single hooded silhouette stands with their back to camera in the foreground. "
        "Hyper-stylized, painterly, slightly grainy film look. NO text, NO logos, NO faces. "
        "Mood: 'ah, here we go again'."
    )
    msg = UserMessage(text=prompt)
    text, images = await chat.send_message_multimodal_response(msg)
    print("Text:", (text or "")[:120])
    if not images:
        raise SystemExit("No image returned")
    img = images[0]
    print("Got image mime:", img["mime_type"])
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_bytes(base64.b64decode(img["data"]))
    print(f"Saved → {OUT_PATH} ({OUT_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    asyncio.run(main())
