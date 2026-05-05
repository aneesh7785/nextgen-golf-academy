from __future__ import annotations

import subprocess
import shutil
from pathlib import Path
from typing import Optional, Union

PathLike = Union[str, Path]

def _find_ffmpeg() -> Optional[str]:
    """
    Try to find a usable ffmpeg binary without admin rights.
    1) Prefer imageio-ffmpeg portable binary (user cache)
    2) Fall back to system PATH (if available)
    """
    # 1) imageio-ffmpeg (no admin; downloads a portable binary into user cache)
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass

    # 2) System PATH
    exe = shutil.which("ffmpeg")
    return exe

def ensure_h264_faststart(
    input_path: PathLike,
    output_path: Optional[PathLike] = None,
    fps: Optional[float] = None,
    crf: int = 22,
    replace: bool = False,
    keep_audio: bool = False,
) -> Path:
    """
    Re-encode a video to browser-friendly MP4:
      - H.264 video (libx264)
      - yuv420p pixel format
      - +faststart (moov atom at the beginning for streaming)
      - optional: force output FPS (useful if source FPS is 0/unknown)
    Works without admin rights when imageio-ffmpeg is installed in user site.

    Args:
        input_path: Path to the source video (e.g., data/processed/<vid>_overlay.mp4)
        output_path: Optional destination. If None -> <stem>_h264.mp4 beside input.
        fps: If provided, forces output FPS (e.g., 30).
        crf: Quality factor for libx264 (18 better/bigger, 23 default, 28 smaller/worse).
        replace: If True, swaps the output into the original filename (backs up original).
        keep_audio: If True, encodes audio to AAC; otherwise video-only (-an).

    Returns:
        Path to the playable MP4. If conversion fails or ffmpeg not found,
        returns the original input path.
    """
    src = Path(input_path).resolve()
    if not src.exists() or src.stat().st_size == 0:
        # Nothing to do or broken source; return original
        return src

    ffmpeg = _find_ffmpeg()
    if not ffmpeg:
        # No ffmpeg available; return original
        return src

    dst = Path(output_path).resolve() if output_path else src.with_name(src.stem + "_h264.mp4")
    dst.parent.mkdir(parents=True, exist_ok=True)

    cmd = [ffmpeg, "-y", "-i", str(src)]
    if fps:
        # Prefer setting output fps (safer if source is already encoded)
        cmd += ["-r", str(int(round(fps)))]
    cmd += [
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", str(crf),
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
    ]
    if keep_audio:
        cmd += ["-c:a", "aac", "-b:a", "128k"]
    else:
        cmd += ["-an"]  # video-only (fine for overlays)
    cmd += [str(dst)]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0 or not dst.exists() or dst.stat().st_size == 0:
        # Conversion failed; fall back to original
        return src

    if replace:
        # Try to atomically swap the new file into the original name
        try:
            backup = src.with_name(src.stem + "_orig" + src.suffix)
            src.replace(backup)       # original -> *_orig.ext
            dst.replace(src)          # new h264 -> original name
            return src
        except Exception:
            # If swap fails (e.g., permissions), just return the h264 path
            return dst

    return dst