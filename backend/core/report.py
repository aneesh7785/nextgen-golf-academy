"""
Report Generation Module
Creates JSON reports and coaching feedback
"""

import json
import numpy as np
import pandas as pd
from pathlib import Path
from typing import Dict, List
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


def _clean_nan_values(obj):
    """Recursively replace NaN/NA values with None for JSON serialization"""
    if isinstance(obj, dict):
        return {k: _clean_nan_values(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_clean_nan_values(item) for item in obj]
    elif isinstance(obj, tuple):
        return tuple(_clean_nan_values(item) for item in obj)
    elif isinstance(obj, (np.ndarray, pd.Series, pd.Index)):
        return [_clean_nan_values(item) for item in obj.tolist()]
    elif pd.isna(obj):
        return None
    elif isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    elif isinstance(obj, (np.integer, int)):
        return int(obj)
    elif isinstance(obj, (np.floating, float)):
        if np.isnan(obj):
            return None
        return float(obj)
    elif isinstance(obj, (datetime, np.datetime64, pd.Timestamp)):
        try:
            return obj.isoformat()
        except Exception:
            return str(obj)
    else:
        return obj


def build_report(
    video_id: str,
    video_meta: Dict,
    events: Dict[str, int],
    metrics_df: pd.DataFrame,
    tempo: Dict[str, float],
    config: Dict = None
) -> Dict:
    """
    Build comprehensive swing analysis report
    
    Args:
        video_id: Unique video identifier
        video_meta: Video metadata (fps, dimensions, etc.)
        events: Detected events
        metrics_df: Biomechanics metrics DataFrame
        tempo: Tempo analysis
        config: Configuration dictionary
        
    Returns:
        Report dictionary
    """
    # Get metrics at key events
    metrics_at_events = {}
    for event_name, frame_idx in events.items():
        if frame_idx < len(metrics_df):
            metrics_at_events[event_name] = _clean_nan_values(metrics_df.iloc[frame_idx].to_dict())
    
    report = {
        'video_id': video_id,
        'timestamp': datetime.now().isoformat(),
        'video_metadata': video_meta,
        'configuration': config or {},
        'events': {
            'frames': events,
            'times': {k: v / video_meta['fps'] for k, v in events.items()}
        },
        'tempo': tempo,
        'metrics_at_events': metrics_at_events,
        'summary': {
            'xfactor_at_top': metrics_at_events.get('top', {}).get('xfactor', None),
            'hip_rotation_at_impact': metrics_at_events.get('impact', {}).get('hip_rotation', None),
            'tempo_ratio': tempo.get('tempo_ratio', None)
        }
    }
    
    # Clean NaN values for JSON serialization
    return _clean_nan_values(report)


def save_report(report: Dict, output_path: str) -> None:
    """Save report as JSON file"""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Clean NaN values before saving
    clean_report = _clean_nan_values(report)
    
    with open(output_path, 'w') as f:
        json.dump(clean_report, f, indent=2)
    
    logger.info(f"Saved report to {output_path}")


def load_report(report_path: str) -> Dict:
    """Load report from JSON file"""
    with open(report_path, 'r') as f:
        return json.load(f)


def generate_feedback(
    summary_metrics: Dict,
    baseline_metrics: Dict = None,
    config: Dict = None
) -> List[str]:
    """
    Generate coaching feedback based on metrics
    
    Args:
        summary_metrics: Current swing metrics
        baseline_metrics: Baseline/previous metrics for comparison
        config: Configuration with optimal ranges
        
    Returns:
        List of feedback strings
    """
    feedback = []
    
    # X-Factor feedback
    xfactor = summary_metrics.get('xfactor_at_top')
    if xfactor is not None:
        if 35 <= xfactor <= 45:
            feedback.append(f"✅ X-factor at top ({xfactor:.1f}°) is in optimal range (35-45°)")
        elif xfactor < 35:
            feedback.append(f"⚠️ X-factor at top ({xfactor:.1f}°) is below optimal. Try creating more shoulder-hip separation")
        else:
            feedback.append(f"⚠️ X-factor at top ({xfactor:.1f}°) is high. Ensure you're not over-rotating")
    
    # Tempo feedback
    tempo = summary_metrics.get('tempo_ratio')
    if tempo is not None:
        if 2.5 <= tempo <= 3.5:
            feedback.append(f"✅ Tempo ratio ({tempo:.1f}:1) shows good rhythm")
        elif tempo > 4.0:
            feedback.append(f"⚠️ Tempo ratio ({tempo:.1f}:1) indicates very fast downswing. Try smoother transition")
        else:
            feedback.append(f"💡 Tempo ratio ({tempo:.1f}:1). Consider slightly faster downswing for more power")
    
    # Hip rotation feedback
    hip_rot = summary_metrics.get('hip_rotation_at_impact')
    if hip_rot is not None and hip_rot < 40:
        feedback.append(f"💡 Hip rotation at impact ({hip_rot:.1f}°) could increase for more power (target: 40-50°)")
    
    # Comparison to baseline
    if baseline_metrics:
        xfactor_baseline = baseline_metrics.get('xfactor_at_top')
        if xfactor_baseline and xfactor:
            diff = xfactor - xfactor_baseline
            if abs(diff) > 2:
                trend = "increased" if diff > 0 else "decreased"
                feedback.append(f"📊 X-factor {trend} by {abs(diff):.1f}° compared to baseline")
    
    if not feedback:
        feedback.append("📈 Keep practicing! Record more swings to track progress")
    
    return feedback


if __name__ == "__main__":
    print("Report Generation Module")
    print("Creates JSON reports and coaching feedback")
