"""
Biomechanics Angles Module
Calculate golf-specific biomechanics metrics
"""

import numpy as np
import pandas as pd
from typing import Dict
import logging
logger = logging.getLogger(__name__)


def calculate_angle(p1: np.ndarray, p2: np.ndarray, p3: np.ndarray) -> float:
    """
    Calculate angle between three points (p1-p2-p3)
    
    Args:
        p1, p2, p3: Points as [x, y] arrays
        
    Returns:
        Angle in degrees
    """
    v1 = p1 - p2
    v2 = p3 - p2
    
    cos_angle = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-6)
    angle = np.arccos(np.clip(cos_angle, -1.0, 1.0))
    
    return np.degrees(angle)


def calculate_line_angle(p1: np.ndarray, p2: np.ndarray) -> float:
    """
    Calculate angle of line relative to horizontal
    
    Args:
        p1, p2: Points as [x, y] arrays
        
    Returns:
        Angle in degrees (-180 to 180)
    """
    dx = p2[0] - p1[0]
    dy = p2[1] - p1[1]
    return np.degrees(np.arctan2(dy, dx))


def get_point(landmarks: Dict, name: str) -> np.ndarray:
    """Helper to extract point from landmarks dict"""
    if name in landmarks:
        return np.array([landmarks[name]['x'], landmarks[name]['y']])
    return np.array([np.nan, np.nan])


def compute_shoulder_rotation(landmarks: Dict) -> float:
    """Calculate shoulder line angle"""
    left_shoulder = get_point(landmarks, 'left_shoulder')
    right_shoulder = get_point(landmarks, 'right_shoulder')
    return calculate_line_angle(left_shoulder, right_shoulder)


def compute_hip_rotation(landmarks: Dict) -> float:
    """Calculate hip line angle"""
    left_hip = get_point(landmarks, 'left_hip')
    right_hip = get_point(landmarks, 'right_hip')
    return calculate_line_angle(left_hip, right_hip)


def compute_knee_angle(landmarks: Dict, side: str = 'left') -> float:
    """Calculate knee flexion angle"""
    hip = get_point(landmarks, f'{side}_hip')
    knee = get_point(landmarks, f'{side}_knee')
    ankle = get_point(landmarks, f'{side}_ankle')
    return calculate_angle(hip, knee, ankle)


def compute_spine_tilt(landmarks: Dict) -> float:
    """Calculate spine tilt angle from vertical"""
    nose = get_point(landmarks, 'nose')
    left_hip = get_point(landmarks, 'left_hip')
    right_hip = get_point(landmarks, 'right_hip')
    mid_hip = (left_hip + right_hip) / 2
    
    # Angle from vertical (0 degrees)
    spine_angle = calculate_line_angle(mid_hip, nose)
    return 90 - abs(spine_angle)  # Convert to tilt from vertical


def compute_xfactor(shoulder_angle: float, hip_angle: float) -> float:
    """Calculate X-Factor (shoulder-hip separation)"""
    return abs(shoulder_angle - hip_angle)


def compute_all_metrics(landmarks: Dict, handedness: str = 'right') -> Dict[str, float]:
    """
    Compute all biomechanics metrics for a frame
    
    Args:
        landmarks: Dictionary of landmark coordinates
        handedness: 'right' or 'left'
        
    Returns:
        Dictionary of metric values
    """
    # Determine lead/trail sides
    lead_side = 'left' if handedness == 'right' else 'right'
    trail_side = 'right' if handedness == 'right' else 'left'
    
    shoulder_rot = compute_shoulder_rotation(landmarks)
    hip_rot = compute_hip_rotation(landmarks)
    
    metrics = {
        'shoulder_rotation': shoulder_rot,
        'hip_rotation': hip_rot,
        'xfactor': compute_xfactor(shoulder_rot, hip_rot),
        'lead_knee_flex': compute_knee_angle(landmarks, lead_side),
        'trail_knee_flex': compute_knee_angle(landmarks, trail_side),
        'spine_tilt': compute_spine_tilt(landmarks),
    }
    
    return metrics


def compute_metrics_for_video(
    pose_df: pd.DataFrame,
    handedness: str = 'right'
) -> pd.DataFrame:
    """
    Compute metrics for all frames in video
    
    Args:
        pose_df: Pose DataFrame
        handedness: Golfer handedness
        
    Returns:
        DataFrame with metrics per frame
    """
    from .pose import get_all_landmarks_for_frame
    
    logger.info("Computing biomechanics metrics...")
    
    num_frames = pose_df['frame_idx'].max() + 1
    metrics_list = []
    
    for frame_idx in range(num_frames):
        landmarks = get_all_landmarks_for_frame(pose_df, frame_idx)
        metrics = compute_all_metrics(landmarks, handedness)
        metrics['frame_idx'] = frame_idx
        metrics_list.append(metrics)
    
    metrics_df = pd.DataFrame(metrics_list)
    logger.info(f"Computed metrics for {len(metrics_df)} frames")
    
    return metrics_df


if __name__ == "__main__":
    print("Biomechanics Angles Module")
    print("Calculates X-factor, rotations, knee flexion, spine tilt")
