"""
Data Smoothing Module
Applies filters to reduce noise in pose landmarks
"""

import numpy as np
import pandas as pd
from scipy.signal import savgol_filter
import logging

logger = logging.getLogger(__name__)


def smooth_series(
    arr: np.ndarray,
    window_length: int = 11,
    polyorder: int = 3,
    method: str = "savgol"
) -> np.ndarray:
    """
    Smooth 1D array using Savitzky-Golay filter
    
    Args:
        arr: Input array
        window_length: Length of smoothing window (must be odd)
        polyorder: Polynomial order for fitting
        method: Smoothing method ("savgol")
        
    Returns:
        Smoothed array
    """
    # Handle NaN values
    mask = ~np.isnan(arr)
    if not mask.any():
        return arr
    
    # Ensure window length is valid
    valid_length = min(window_length, mask.sum())
    if valid_length < polyorder + 2:
        return arr
    
    if valid_length % 2 == 0:
        valid_length -= 1
    
    if method == "savgol":
        try:
            smoothed = savgol_filter(arr[mask], valid_length, polyorder)
            result = arr.copy()
            result[mask] = smoothed
            return result
        except Exception as e:
            logger.warning(f"Smoothing failed: {e}")
            return arr
    
    return arr


def smooth_pose_dataframe(
    pose_df: pd.DataFrame,
    window_length: int = 11,
    coords: list = ['x', 'y', 'z']
) -> pd.DataFrame:
    """
    Smooth all landmark coordinates in pose DataFrame
    
    Args:
        pose_df: Pose DataFrame
        window_length: Smoothing window length
        coords: Coordinates to smooth
        
    Returns:
        Smoothed DataFrame
    """
    logger.info(f"Smoothing pose data with window={window_length}")
    
    df_smoothed = pose_df.copy()
    
    for landmark_name in pose_df['landmark_name'].unique():
        mask = df_smoothed['landmark_name'] == landmark_name
        
        for coord in coords:
            values = df_smoothed.loc[mask, coord].values
            smoothed = smooth_series(values, window_length)
            df_smoothed.loc[mask, coord] = smoothed
    
    return df_smoothed


if __name__ == "__main__":
    print("Smoothing Module")
    print("Applies Savitzky-Golay filter to reduce pose noise")
