"""
ML Coaching Engine
Integrates GolfDB event detection with pose metrics to generate
pro-level coaching feedback for each phase of the swing.
"""

from typing import Dict, List, Optional
import numpy as np
import pandas as pd
import logging

logger = logging.getLogger(__name__)

# Optimal ranges for key biomechanics metrics (evidence-based)
OPTIMAL_RANGES = {
    'xfactor_at_top': (35.0, 50.0, 'degrees'),
    'tempo_ratio':     (2.5,  3.5,  ':1 ratio'),
    'hip_rotation_at_impact': (35.0, 55.0, 'degrees'),
    'spine_tilt':      (25.0, 45.0, 'degrees'),
    'lead_knee_flex_at_address': (140.0, 165.0, 'degrees'),
}

# Per-phase metric targets (GolfDB phase name → metric expectations)
PHASE_METRIC_TARGETS = {
    'Address': {
        'lead_knee_flex':  (140, 165, 'Good knee flex at address'),
        'trail_knee_flex': (140, 165, 'Good knee flex at address'),
        'spine_tilt':      (25, 45,   'Correct spine tilt at address'),
    },
    'Top': {
        'xfactor':         (35, 50,   'Optimal X-factor at top'),
        'lead_knee_flex':  (110, 145, 'Lead knee flexion at top'),
        'spine_tilt':      (20, 45,   'Spine tilt maintained'),
    },
    'Impact': {
        'hip_rotation':    (35, 60,   'Hip open to target at impact'),
        'lead_knee_flex':  (150, 175, 'Lead leg extension at impact'),
        'spine_tilt':      (20, 45,   'Spine tilt maintained through impact'),
    },
    'Finish': {
        'hip_rotation':    (50, 90,   'Full hip rotation to finish'),
        'shoulder_rotation': (60, 100, 'Full shoulder turn to finish'),
    },
}

# Coaching message templates
def generate_metric_feedback(metric_name: str, value: float, lo: float, hi: float, unit: str) -> Dict[str, any]:
    """Generate dynamic feedback for a specific metric based on its value."""
    if value is None:
        return None
    
    mid = (lo + hi) / 2
    deviation = abs(value - mid) / ((hi - lo) / 2)  # normalized deviation from center
    
    if lo <= value <= hi:
        severity = 'success'
        message = f"✅ {metric_name}: {value:.1f}{unit} (optimal: {lo}–{hi}{unit})"
        tips = [f"Excellent {metric_name.lower()} - maintain this for consistent performance."]
    elif value < lo:
        severity = 'warning' if deviation > 0.3 else 'info'
        shortfall = lo - value
        message = f"⬇️ {metric_name}: {value:.1f}{unit} ({shortfall:.1f}{unit} below optimal range {lo}–{hi}{unit})"
        tips = get_dynamic_tips(metric_name, 'low', deviation)
    else:
        severity = 'warning' if deviation > 0.3 else 'info'
        excess = value - hi
        message = f"⬆️ {metric_name}: {value:.1f}{unit} ({excess:.1f}{unit} above optimal range {lo}–{hi}{unit})"
        tips = get_dynamic_tips(metric_name, 'high', deviation)
    
    return {
        'category': metric_name,
        'severity': severity,
        'message': message,
        'tips': tips
    }

def get_dynamic_tips(metric: str, direction: str, deviation: float) -> List[str]:
    """Get personalized tips based on metric, direction, and severity of deviation."""
    tips = []
    
    if metric == 'X-Factor':
        if direction == 'low':
            tips.append("Increase shoulder rotation while keeping hips stable during backswing.")
            if deviation > 0.5:
                tips.append("Try placing a club across your shoulders and practice turning until the grip points left of the target.")
            else:
                tips.append("Focus on rotating your lead shoulder under your chin at the top.")
        elif direction == 'high':
            tips.append("Reduce shoulder turn to prevent lower back strain.")
            tips.append("Keep your lower body stable and limit hip sway during the backswing.")
    
    elif metric == 'Tempo':
        if direction == 'fast':
            tips.append("Slow down your transition from backswing to downswing.")
            if deviation > 0.5:
                tips.append("Count '1-2' on backswing, pause briefly at top, then '3' through impact.")
            else:
                tips.append("Practice with a metronome to develop smoother rhythm.")
        elif direction == 'slow':
            tips.append("Accelerate your downswing to maintain stored energy.")
            tips.append("Trust your swing and commit to the forward motion without hesitation.")
    
    elif metric == 'Hip Rotation at Impact':
        if direction == 'low':
            tips.append("Drive your hips toward the target to create more rotational power.")
            tips.append("Imagine stepping on a bug with your trail foot to trigger hip clearing.")
        # For high, it's usually good, but if excessive
        elif direction == 'high':
            tips.append("Ensure your hips don't over-rotate, which can cause inconsistency.")
            tips.append("Maintain balance and control through impact.")
    
    # Default tips if no specific ones
    if not tips:
        tips.append(f"Work on improving your {metric.lower()} through targeted practice drills.")
        tips.append("Consider consulting a PGA professional for personalized instruction.")
    
    return tips[:2]


def compute_phase_metrics(
    metrics_df: pd.DataFrame,
    ml_events: Dict[str, dict],
) -> Dict[str, Dict[str, float]]:
    """
    Extract biomechanics metrics at each GolfDB event phase.

    Args:
        metrics_df: Per-frame metrics DataFrame
        ml_events: GolfDB event dict {event_name: {frame, confidence}}

    Returns:
        Dict mapping phase name → metrics dict
    """
    phase_metrics = {}
    total_frames = len(metrics_df)

    for event_name, event_info in ml_events.items():
        frame_idx = min(int(event_info['frame']), total_frames - 1)
        if frame_idx >= 0 and len(metrics_df) > frame_idx:
            row = metrics_df.iloc[frame_idx]
            phase_metrics[event_name] = row.to_dict()
        else:
            phase_metrics[event_name] = {}

    return phase_metrics


def generate_pro_coaching(
    phase_metrics: Dict[str, Dict],
    ml_events: Dict[str, dict],
    tempo: Dict[str, float],
    role: str = 'coach',  # 'coach', 'pro' or 'student'
) -> Dict[str, any]:
    """
    Generate ML-powered coaching output.

    Args:
        phase_metrics: Metrics at each detected phase
        ml_events: GolfDB events with frame + confidence
        tempo: Tempo metrics dict
        role: 'coach' shows improvement tips; 'pro' adds advanced guidance; 'student' shows all measurements

    Returns:
        Coaching report dict
    """
    feedback_by_phase = {}
    summary_metrics = {}

    # Normalize role flags for coaching logic
    normalized_role = 'student'
    if 'pro' in role.lower():
        normalized_role = 'pro'
    elif 'coach' in role.lower():
        normalized_role = 'coach'

    is_coach_mode = normalized_role in {'coach', 'pro'}
    is_pro_mode = normalized_role == 'pro'

    # Initialize coaching messages
    coaching_messages = []

    if is_coach_mode:
        coaching_messages.append({
            'category': 'General',
            'severity': 'info',
            'message': 'Coaching feedback is ready. Review the metrics and tips below.',
            'tips': ['Focus on consistency and technique.']
        })

    if is_pro_mode:
        coaching_messages.append({
            'category': 'Pro Level',
            'severity': 'info',
            'message': 'Pro-mode feedback is enabled. You will receive advanced sequencing, power, and control cues.',
            'tips': [
                'Fine-tune transition timing by leading with your lower body and minimizing upper-body sway.',
                'Prioritize stable axis and impact efficiency rather than just increasing range of motion.'
            ]
        })

    # --- X-Factor at Top ---
    top_metrics = phase_metrics.get('Top', {})
    xfactor = top_metrics.get('xfactor')
    if xfactor is not None:
        summary_metrics['xfactor_at_top'] = round(xfactor, 1)

    # --- Tempo ---
    tempo_ratio = tempo.get('tempo_ratio')
    if tempo_ratio is not None:
        summary_metrics['tempo_ratio'] = round(tempo_ratio, 2)

    # --- Hip Rotation at Impact ---
    impact_metrics = phase_metrics.get('Impact', {})
    hip_rot_impact = impact_metrics.get('hip_rotation')
    if hip_rot_impact is not None:
        summary_metrics['hip_rotation_at_impact'] = round(abs(hip_rot_impact), 1)

    # --- Per-phase feedback ---
    for phase_name, targets in PHASE_METRIC_TARGETS.items():
        phase_fb = []
        p_metrics = phase_metrics.get(phase_name, {})

        for metric_key, (lo, hi, label) in targets.items():
            val = p_metrics.get(metric_key)
            if val is None:
                continue
            val = abs(val)
            status = '✅' if lo <= val <= hi else ('⬇️' if val < lo else '⬆️')
            phase_fb.append({
                'metric': metric_key.replace('_', ' ').title(),
                'value': round(val, 1),
                'optimal_range': f"{lo}–{hi}",
                'status': status,
                'label': label,
            })

        if p_metrics:
            feedback_by_phase[phase_name] = {
                'frame': ml_events.get(phase_name, {}).get('frame', 0),
                'confidence': ml_events.get(phase_name, {}).get('confidence', 0.0),
                'metrics': phase_fb,
            }

    # --- Build coaching messages ---
    # coaching_messages already initialized

    if is_coach_mode:
        # Generate dynamic feedback for key metrics
        key_metrics = [
            ('X-Factor', summary_metrics.get('xfactor_at_top'), OPTIMAL_RANGES['xfactor_at_top']),
            ('Tempo', summary_metrics.get('tempo_ratio'), OPTIMAL_RANGES['tempo_ratio']),
            ('Hip Rotation at Impact', summary_metrics.get('hip_rotation_at_impact'), OPTIMAL_RANGES['hip_rotation_at_impact']),
        ]
        
        for metric_name, value, (lo, hi, unit) in key_metrics:
            feedback = generate_metric_feedback(metric_name, value, lo, hi, unit)
            if feedback:
                coaching_messages.append(feedback)

        # Add additional pro-level guidance if this is pro mode
        if is_pro_mode:
            coaching_messages.append({
                'category': 'Advanced Insight',
                'severity': 'info',
                'message': 'Pro-level insight: balance power with precision to reduce inconsistency.',
                'tips': [
                    'Work on maintaining a centered rotation axis through transition and impact.',
                    'Use a slower practice swing to train the sequence of lower body, torso, then arms.'
                ]
            })

        # Add general feedback if no specific metrics were analyzed
        if len(coaching_messages) <= (2 if is_pro_mode else 1):
            coaching_messages.append({
                'category': 'General',
                'severity': 'info',
                'message': 'Biomechanical analysis complete. Focus on consistency and proper sequencing.',
                'tips': ['Practice with a mirror to monitor your swing path.', 'Record multiple swings to track improvement over time.'],
            })

    return {
        'role': role,
        'summary_metrics': summary_metrics,
        'feedback_by_phase': feedback_by_phase,
        'coaching_messages': coaching_messages,
        'model_used': 'GolfDB EventDetector (ML)',
    }


def calculate_tempo_from_events(ml_events: Dict[str, dict], fps: float) -> Dict[str, float]:
    """Calculate tempo metrics from GolfDB events."""
    address_frame = ml_events.get('Address', {}).get('frame', 0)
    top_frame = ml_events.get('Top', {}).get('frame', 0)
    impact_frame = ml_events.get('Impact', {}).get('frame', 0)
    finish_frame = ml_events.get('Finish', {}).get('frame', 0)

    backswing_frames = max(top_frame - address_frame, 1)
    downswing_frames = max(impact_frame - top_frame, 1)

    backswing_time = backswing_frames / fps
    downswing_time = downswing_frames / fps
    total_time = (finish_frame - address_frame) / max(fps, 1)
    tempo_ratio = backswing_time / max(downswing_time, 0.01)

    return {
        'backswing_time': round(backswing_time, 3),
        'downswing_time': round(downswing_time, 3),
        'total_swing_time': round(total_time, 3),
        'tempo_ratio': round(tempo_ratio, 2),
    }
