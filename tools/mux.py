"""Join the entrant's own voice, or webcam recording, with the screen recording.

    python tools/mux.py my-voice.m4a
    python tools/mux.py my-webcam.mp4 --camera          (small picture in the corner)

Writes submission/video-final.mp4 and stops when the result is not under 2:00.
Needs the Python package imageio-ffmpeg, or ffmpeg on the PATH.
"""
import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIMIT = 119.0  # seconds; the event asks for less than two minutes


def ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        found = shutil.which("ffmpeg")
        if not found:
            sys.exit("ffmpeg was not found. Run: pip install imageio-ffmpeg")
        return found


def seconds(exe, path):
    text = subprocess.run([exe, "-hide_banner", "-i", str(path)], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    match = re.search(r"Duration: (\d+):(\d+):([\d.]+)", text)
    if not match:
        sys.exit(f"{path} is not a video or sound file that ffmpeg can read.")
    if "Audio:" not in text and path != ROOT / "submission/video-screen.mp4":
        sys.exit(f"{path} has no sound.")
    return int(match[1]) * 3600 + int(match[2]) * 60 + float(match[3])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("voice", type=Path, help="your sound or webcam recording")
    parser.add_argument("--screen", type=Path, default=ROOT / "submission/video-screen.mp4")
    parser.add_argument("--camera", action="store_true", help="show the webcam picture in the corner")
    parser.add_argument("--delay", type=float, default=0.0, help="seconds before your voice starts")
    parser.add_argument("--out", type=Path, default=ROOT / "submission/video-final.mp4")
    args = parser.parse_args()
    exe = ffmpeg()
    screen, voice = seconds(exe, args.screen), seconds(exe, args.voice) + args.delay
    total = max(screen, voice)
    print(f"screen {screen:.1f} s, voice {voice:.1f} s, result {total:.1f} s")
    if total >= LIMIT:
        sys.exit(f"The result would be {total:.1f} s. It must be under 2:00. Record the voice again, a little faster.")
    # Hold the last picture when the voice is longer than the screen recording.
    picture = f"[0:v]tpad=stop_mode=clone:stop_duration={max(0.0, voice - screen):.2f}[screen]"
    if args.camera:
        picture += ";[1:v]scale=400:-2,setsar=1[camera];[screen][camera]overlay=W-w-32:H-h-32:eof_action=pass[picture]"
    else:
        picture += ";[screen]null[picture]"
    delay = int(args.delay * 1000)
    sound = f"[1:a]adelay={delay}:all=1,loudnorm=I=-16:TP=-1.5,apad[sound]"
    subprocess.run([exe, "-y", "-loglevel", "error", "-i", str(args.screen), "-i", str(args.voice), "-filter_complex", f"{picture};{sound}", "-map", "[picture]", "-map", "[sound]", "-t", f"{total:.2f}", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", str(args.out)], check=True)
    result = seconds(exe, args.out)
    if result >= 120:
        sys.exit(f"{args.out} is {result:.1f} s long, which is too long.")
    print(f"Saved {args.out}, {result:.1f} s, under 2:00.")


main()
