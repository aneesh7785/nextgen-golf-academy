"""
Video I/O Module
Handles reading and writing video files
"""

import cv2
import numpy as np
from pathlib import Path
from typing import Tuple, List
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def read_video(video_path: str) -> Tuple[List[np.ndarray], float]:
    """
    Read video file and extract frames
    
    Args:
        video_path: Path to video file
        
    Returns:
        Tuple of (frames list, fps)
        
    Raises:
        FileNotFoundError: If video file doesn't exist
        ValueError: If video cannot be read
    """
    video_path = Path(video_path)
    
    if not video_path.exists():
        raise FileNotFoundError(f"Video file not found: {video_path}")
    
    cap = cv2.VideoCapture(str(video_path))
    
    if not cap.isOpened():
        raise ValueError(f"Cannot open video file: {video_path}")
    
    # Get video properties
    fps = cap.get(cv2.CAP_PROP_FPS)
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    logger.info(f"Reading video: {video_path.name}")
    logger.info(f"Properties: {width}x{height} @ {fps} fps, {frame_count} frames")
    
    frames = []
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frames.append(frame)
    
    cap.release()
    
    logger.info(f"Successfully read {len(frames)} frames")
    
    return frames, fps


def write_video(
    output_path: str,
    frames: List[np.ndarray],
    fps: float,
    codec: str = 'mp4v'
) -> None:
    """
    Write frames to video file
    
    Args:
        output_path: Path to output video file
        frames: List of frames (BGR format)
        fps: Frames per second
        codec: Video codec (default: 'mp4v')
        
    Raises:
        ValueError: If frames list is empty or codec is invalid
    """
    if not frames:
        raise ValueError("Frames list is empty")
    
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Get frame dimensions from first frame
    height, width = frames[0].shape[:2]
    
    # Initialize video writer
    fourcc = cv2.VideoWriter_fourcc(*codec)
    out = cv2.VideoWriter(
        str(output_path),
        fourcc,
        fps,
        (width, height)
    )
    
    if not out.isOpened():
        raise ValueError(f"Cannot create video writer with codec: {codec}")
    
    logger.info(f"Writing video: {output_path.name}")
    logger.info(f"Output: {width}x{height} @ {fps} fps, {len(frames)} frames")
    
    for frame in frames:
        out.write(frame)
    
    out.release()
    logger.info(f"Successfully wrote video to {output_path}")


def get_video_info(video_path: str) -> dict:
    """
    Get video metadata without loading all frames
    
    Args:
        video_path: Path to video file
        
    Returns:
        Dictionary with video metadata
    """
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {video_path}")
    
    info = {
        'fps': cap.get(cv2.CAP_PROP_FPS),
        'frame_count': int(cap.get(cv2.CAP_PROP_FRAME_COUNT)),
        'width': int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
        'height': int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
        'duration': cap.get(cv2.CAP_PROP_FRAME_COUNT) / cap.get(cv2.CAP_PROP_FPS)
    }
    
    cap.release()
    return info


def resize_frames(
    frames: List[np.ndarray],
    target_width: int = None,
    target_height: int = None,
    scale: float = None
) -> List[np.ndarray]:
    """
    Resize video frames
    
    Args:
        frames: List of frames
        target_width: Target width (optional)
        target_height: Target height (optional)
        scale: Scale factor (optional, alternative to width/height)
        
    Returns:
        List of resized frames
    """
    if not frames:
        return frames
    
    if scale is not None:
        h, w = frames[0].shape[:2]
        target_width = int(w * scale)
        target_height = int(h * scale)
    
    if target_width is None and target_height is None:
        return frames
    
    resized = []
    for frame in frames:
        resized_frame = cv2.resize(
            frame,
            (target_width, target_height),
            interpolation=cv2.INTER_AREA
        )
        resized.append(resized_frame)
    
    logger.info(f"Resized {len(frames)} frames to {target_width}x{target_height}")
    return resized


if __name__ == "__main__":
    # Test module
    print("Video I/O Module - Test Mode")
    print("This module provides video reading/writing functionality")
    print("\nUsage:")
    print("  from core.video_io import read_video, write_video")
    print("  frames, fps = read_video('input.mp4')")
    print("  write_video('output.mp4', frames, fps)")
