"""
Pose Estimation Module
MediaPipe-based pose landmark extraction
"""

import cv2
import numpy as np
import pandas as pd
import mediapipe as mp
from typing import List, Dict
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# -----------------------------------------------------------------------------
# Compatibility shim for MediaPipe 0.10+ (Tasks API only – mp.solutions.pose
# was removed in 0.10).
#
# Exposes the same interface the rest of the code expects:
#     pose = mp_pose.Pose(...)
#     results = pose.process(frame_rgb)          # frame_rgb is a NumPy RGB array
#     results.pose_landmarks.landmark            # list of landmark objects
#
# Bugs fixed vs. the original adapter
# ────────────────────────────────────
# 1. mp.Image.ImageFormat.SRGB  →  mp.ImageFormat.SRGB
#    `ImageFormat` lives on the `mp` namespace, NOT on `mp.Image`.
#
# 2. Fixed-increment timestamp (self._ts_ms += 33) replaced with
#    frame-index × frame_duration so VIDEO-mode tracking gets accurate
#    monotonic timestamps even when frames are processed in batches.
#    The caller passes frame_index= via process(); default stays 0 for
#    single-shot usage.
#
# 3. PoseLandmarkerOptions does NOT accept `min_detection_confidence`.
#    The correct parameter names in 0.10+ are:
#      - min_pose_detection_confidence
#      - min_pose_presence_confidence
#      - min_tracking_confidence
#
# 4. NormalizedLandmark uses `presence` not `visibility` for the 0-1
#    confidence score in the Tasks API; `visibility` IS present too but
#    means occlusion. We expose both so downstream code still works.
# -----------------------------------------------------------------------------

try:
    mp_pose = mp.solutions.pose          # type: ignore[attr-defined]
    mp_drawing = mp.solutions.drawing_utils
    _USING_LEGACY = True
except AttributeError:
    _USING_LEGACY = False

if not _USING_LEGACY:
    from types import SimpleNamespace
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision

    # _MODEL_PATH = "models/pose_landmarker_full.task"   # update path if needed
    
    _MODEL_PATH = str(
        Path(__file__).resolve().parents[1] / "models" / "pose_landmarker_full.task"
    )


    # FPS assumed for VIDEO-mode timestamp generation when the caller does
    # not supply real timestamps.  Override by passing fps= to Pose().
    _DEFAULT_FPS = 30.0

    class _PoseAdapter:
        """
        Thin adapter that makes the Tasks-API PoseLandmarker look like
        the legacy mp.solutions.pose.Pose interface.
        """

        def __init__(
            self,
            static_image_mode: bool = False,
            model_complexity: int = 1,
            min_detection_confidence: float = 0.5,
            min_tracking_confidence: float = 0.5,
            fps: float = _DEFAULT_FPS,
        ):
            base_options = mp_python.BaseOptions(model_asset_path=_MODEL_PATH)

            # Choose running mode based on static_image_mode flag
            running_mode = (
                vision.RunningMode.IMAGE
                if static_image_mode
                else vision.RunningMode.VIDEO
            )

            # BUG FIX 3: use correct 0.10+ parameter names
            self._options = vision.PoseLandmarkerOptions(
                base_options=base_options,
                running_mode=running_mode,
                num_poses=1,
                min_pose_detection_confidence=min_detection_confidence,
                min_pose_presence_confidence=min_detection_confidence,
                min_tracking_confidence=min_tracking_confidence,
                output_segmentation_masks=False,
            )
            self._landmarker = vision.PoseLandmarker.create_from_options(
                self._options
            )
            self._static = static_image_mode
            self._frame_duration_ms = 1000.0 / fps   # e.g. 33.333 ms @ 30 fps

        def process(self, image_rgb: np.ndarray, frame_index: int = 0):
            """
            Args:
                image_rgb:   H×W×3 NumPy array, dtype uint8, RGB colour order.
                frame_index: Zero-based frame number.  Used to compute an
                             accurate monotonic timestamp for VIDEO mode.
            """
            # BUG FIX 1: mp.ImageFormat.SRGB, NOT mp.Image.ImageFormat.SRGB
            mp_image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=np.ascontiguousarray(image_rgb),   # must be contiguous
            )

            if self._static:
                res = self._landmarker.detect(mp_image)
            else:
                # BUG FIX 2: derive timestamp from frame index × frame duration
                timestamp_ms = int(frame_index * self._frame_duration_ms)
                res = self._landmarker.detect_for_video(mp_image, timestamp_ms)

            if not res.pose_landmarks:
                return SimpleNamespace(pose_landmarks=None)

            lm_list = res.pose_landmarks[0]   # num_poses=1

            # BUG FIX 4: Tasks API landmark has `presence` AND `visibility`;
            # expose visibility (occlusion score) as the primary field so the
            # rest of the pipeline (which filters on visibility > 0.5) works.
            landmarks = [
                SimpleNamespace(
                    x=lm.x,
                    y=lm.y,
                    z=lm.z,
                    visibility=getattr(lm, "visibility", 0.0),
                    presence=getattr(lm, "presence", 0.0),
                )
                for lm in lm_list
            ]
            return SimpleNamespace(
                pose_landmarks=SimpleNamespace(landmark=landmarks)
            )

        def close(self):
            try:
                self._landmarker.close()
            except Exception:
                pass

    mp_pose = SimpleNamespace(Pose=_PoseAdapter)

    class _DummyDrawingUtils:
        pass

    mp_drawing = _DummyDrawingUtils()


# ---------------------------------------------------------------------------
# Landmark index → name mapping (33 landmarks, MediaPipe BlazePose)
# ---------------------------------------------------------------------------
LANDMARK_NAMES = [
    'nose', 'left_eye_inner', 'left_eye', 'left_eye_outer',
    'right_eye_inner', 'right_eye', 'right_eye_outer',
    'left_ear', 'right_ear', 'mouth_left', 'mouth_right',
    'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
    'left_wrist', 'right_wrist', 'left_pinky', 'right_pinky',
    'left_index', 'right_index', 'left_thumb', 'right_thumb',
    'left_hip', 'right_hip', 'left_knee', 'right_knee',
    'left_ankle', 'right_ankle', 'left_heel', 'right_heel',
    'left_foot_index', 'right_foot_index'
]


def extract_pose(
    frames: List[np.ndarray],
    min_detection_confidence: float = 0.5,
    min_tracking_confidence: float = 0.5,
    fps: float = 30.0,
    step: int = 1,
) -> pd.DataFrame:
    """
    Extract pose landmarks from video frames using MediaPipe.

    Args:
        frames:                    List of video frames in BGR format.
        min_detection_confidence:  Minimum confidence for pose detection.
        min_tracking_confidence:   Minimum confidence for pose tracking.
        fps:                       Frame-rate of the source video.  Used to
                                   generate accurate VIDEO-mode timestamps.
        step:                      Step size for frame sampling (1 = every frame, 5 = every 5th frame).

    Returns:
        DataFrame with columns:
            frame_idx, landmark_idx, landmark_name, x, y, z, visibility
        x/y are in pixels; z is depth relative to hip mid-point (pixels).
    """
    if not frames:
        raise ValueError("extract_pose(frames=...): 'frames' is empty.")

    logger.info(f"Extracting pose from {len(frames)} frames at {fps} fps...")

    pose_kwargs = dict(
        static_image_mode=False,
        model_complexity=1,
        min_detection_confidence=min_detection_confidence,
        min_tracking_confidence=min_tracking_confidence,
    )
    # Pass fps to the adapter (ignored by legacy API which doesn't accept it)
    if not _USING_LEGACY:
        pose_kwargs["fps"] = fps

    pose = mp_pose.Pose(**pose_kwargs)

    results_data = []
    height, width = frames[0].shape[:2]

    for frame_idx, frame in enumerate(frames):
        actual_frame_idx = frame_idx * step
        # Ensure frame is contiguous and uint8 before colour conversion
        frame = np.ascontiguousarray(frame)
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        # Pass frame_index so the adapter can compute correct timestamps
        if _USING_LEGACY:
            results = pose.process(frame_rgb)
        else:
            results = pose.process(frame_rgb, frame_index=actual_frame_idx)

        if results.pose_landmarks:
            for lm_idx, lm in enumerate(results.pose_landmarks.landmark):
                results_data.append({
                    'frame_idx': actual_frame_idx,
                    'landmark_idx': lm_idx,
                    'landmark_name': LANDMARK_NAMES[lm_idx],
                    'x': lm.x * width,
                    'y': lm.y * height,
                    'z': lm.z * width,       # depth, same scale as x
                    'visibility': float(getattr(lm, "visibility", 0.0)),
                })
        else:
            logger.warning(f"No pose detected in frame {actual_frame_idx}")
            for lm_idx, name in enumerate(LANDMARK_NAMES):
                results_data.append({
                    'frame_idx': actual_frame_idx,
                    'landmark_idx': lm_idx,
                    'landmark_name': name,
                    'x': np.nan,
                    'y': np.nan,
                    'z': np.nan,
                    'visibility': 0.0,
                })

    try:
        pose.close()
    except Exception:
        pass

    df = pd.DataFrame(results_data)
    df.attrs['width'] = width
    df.attrs['height'] = height
    df.attrs['num_frames'] = len(frames) * step
    df.attrs['fps'] = fps

    logger.info(f"Extracted {len(df)} landmark points")
    return df


# ---------------------------------------------------------------------------
# Helper utilities (unchanged logic, kept for API compatibility)
# ---------------------------------------------------------------------------

def get_landmark_by_name(
    pose_df: pd.DataFrame,
    frame_idx: int,
    landmark_name: str,
) -> Dict[str, float]:
    """Return coordinate dict for a single landmark in one frame."""
    row = pose_df[
        (pose_df['frame_idx'] == frame_idx) &
        (pose_df['landmark_name'] == landmark_name)
    ]
    if row.empty:
        return {'x': np.nan, 'y': np.nan, 'z': np.nan, 'visibility': 0.0}
    return row.iloc[0][['x', 'y', 'z', 'visibility']].to_dict()


def get_all_landmarks_for_frame(
    pose_df: pd.DataFrame,
    frame_idx: int,
) -> Dict[str, Dict[str, float]]:
    """Return all landmarks for a frame as {name: {x, y, z, visibility}}."""
    frame_data = pose_df[pose_df['frame_idx'] == frame_idx]
    return {
        row['landmark_name']: {
            'x': row['x'], 'y': row['y'],
            'z': row['z'], 'visibility': row['visibility'],
        }
        for _, row in frame_data.iterrows()
    }


def draw_pose_landmarks(
    frame: np.ndarray,
    pose_df: pd.DataFrame,
    frame_idx: int,
    thickness: int = 2,
    color: tuple = (0, 255, 0),
) -> np.ndarray:
    """Overlay the pose skeleton on *frame* and return the annotated copy."""
    frame_copy = frame.copy()
    landmarks = get_all_landmarks_for_frame(pose_df, frame_idx)

    connections = [
        ('left_eye', 'right_eye'),
        ('left_ear', 'left_eye'), ('right_ear', 'right_eye'),
        ('left_shoulder', 'right_shoulder'),
        ('left_shoulder', 'left_hip'), ('right_shoulder', 'right_hip'),
        ('left_hip', 'right_hip'),
        ('left_shoulder', 'left_elbow'), ('left_elbow', 'left_wrist'),
        ('right_shoulder', 'right_elbow'), ('right_elbow', 'right_wrist'),
        ('left_hip', 'left_knee'), ('left_knee', 'left_ankle'),
        ('right_hip', 'right_knee'), ('right_knee', 'right_ankle'),
    ]

    for start, end in connections:
        if start in landmarks and end in landmarks:
            s, e = landmarks[start], landmarks[end]
            if (
                s['visibility'] > 0.5 and e['visibility'] > 0.5
                and not np.isnan(s['x']) and not np.isnan(e['x'])
            ):
                cv2.line(
                    frame_copy,
                    (int(s['x']), int(s['y'])),
                    (int(e['x']), int(e['y'])),
                    color, thickness,
                )

    for coords in landmarks.values():
        if coords['visibility'] > 0.5 and not np.isnan(coords['x']):
            cv2.circle(
                frame_copy,
                (int(coords['x']), int(coords['y'])),
                4, color, -1,
            )

    return frame_copy


def calculate_pose_confidence(pose_df: pd.DataFrame, frame_idx: int) -> float:
    """Average visibility score for all landmarks in *frame_idx* (0–1)."""
    frame_data = pose_df[pose_df['frame_idx'] == frame_idx]
    return float(frame_data['visibility'].mean()) if not frame_data.empty else 0.0


if __name__ == "__main__":
    print("Pose Estimation Module - Test Mode")
    print("Usage:")
    print("  from core.pose import extract_pose")
    print("  pose_df = extract_pose(frames, fps=30.0)")
    print("  pose_df.to_csv('pose_landmarks.csv', index=False)")