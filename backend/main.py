"""
Golf Swing AI Analyzer — FastAPI Backend
"""

import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel
from typing import Dict, List, Optional
import uuid
import json
import asyncio
from pathlib import Path
import sys
import logging
import pandas as pd
import numpy as np

# Add backend directory to path
backend_root = Path(__file__).parent
sys.path.insert(0, str(backend_root))

from core.video_io import read_video, write_video, get_video_info
from core.pose import extract_pose, draw_pose_landmarks
from core.smoothing import smooth_pose_dataframe
from core.angles import compute_metrics_for_video
from core.coaching import (
    compute_phase_metrics,
    generate_pro_coaching,
    calculate_tempo_from_events,
)
from golfdb.swing_detector import (
    load_golfdb_model,
    detect_events_ml,
    detect_events_heuristic,
    events_to_simple,
    GOLFDB_EVENTS,
    PHASE_COACHING,
)
from core.h264_converter import ensure_h264_faststart
from core.report import build_report, _clean_nan_values

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Golf Swing AI Analyzer API",
    description="AI-powered golf swing analysis using MediaPipe and GolfDB ML",
    version="1.0.0"
)

allowed_origins = os.environ.get("ALLOWED_ORIGINS", "*")
if allowed_origins.strip() == "*":
    cors_origins = ["*"]
    cors_credentials = False
else:
    cors_origins = [origin.strip() for origin in allowed_origins.split(",") if origin.strip()]
    cors_credentials = True

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=cors_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model cache
model_cache = {}

class AnalysisRequest(BaseModel):
    role: str = "Student"  # "Student" or "Coach / Pro"
    use_ml: bool = True
    smoothing_window: int = 5

class AnalysisResponse(BaseModel):
    video_id: str
    status: str
    message: str

def validate_video_file(video_path: Path) -> Dict[str, any]:
    """Validate saved video file metadata such as size."""
    try:
        file_size_mb = video_path.stat().st_size / (1024 * 1024)
    except Exception as e:
        return {
            'is_valid': False,
            'message': f'Unable to determine uploaded file size: {e}'
        }

    if file_size_mb < 1:
        return {
            'is_valid': False,
            'message': 'Video file is too small to contain a golf swing. Please upload a full clip.'
        }
    if file_size_mb > 500:
        return {
            'is_valid': False,
            'message': f'Video file size ({file_size_mb:.1f}MB) is too large. Please upload a video under 500MB.'
        }
    return {'is_valid': True, 'message': ''}


def validate_video_content(
    video_path: Path,
    model,
    use_ml: bool = True,
    handedness: str = 'right'
) -> Dict[str, any]:
    """Validate the uploaded video by inspecting actual video content."""
    try:
        frames, fps = read_video(str(video_path))
    except Exception as e:
        return {
            'is_valid': False,
            'message': f'Unable to read video content: {str(e)}'
        }

    if len(frames) < 10:
        return {
            'is_valid': False,
            'message': 'Video is too short. Please upload a longer golf swing clip.'
        }

    step = max(1, len(frames) // 30)
    pose_df = extract_pose(frames[::step], fps=fps, step=step)
    if pose_df.empty:
        return {
            'is_valid': False,
            'message': 'No human pose landmarks were detected in the video. Please upload a clear golf swing clip.'
        }

    # Require basic visibility for key landmarks
    key_landmarks = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip', 'left_knee', 'right_knee']
    visibility = (
        pose_df[pose_df['landmark_name'].isin(key_landmarks)]
        .groupby('landmark_name')['visibility']
        .mean()
    )
    if visibility.empty:
        return {
            'is_valid': False,
            'message': 'No key pose landmarks were detected for a reliable golf swing analysis.'
        }
    good_landmarks = visibility[visibility >= 0.15]
    if len(good_landmarks) < 4:
        return {
            'is_valid': False,
            'message': 'Pose detection confidence is too low for a reliable golf swing analysis.'
        }

    if use_ml and model is not None:
        try:
            events = detect_events_ml(str(video_path), model)
            confidences = [event['confidence'] for event in events.values()]
            avg_confidence = float(np.mean(confidences))
            if avg_confidence < 0.2:
                return {
                    'is_valid': False,
                    'message': 'The video does not appear to contain a clear golf swing. ML event confidence is too low.'
                }
        except Exception as e:
            logger.warning(f'Golf swing validation ML check failed: {e}')

    return {'is_valid': True, 'message': ''}

@app.on_event("startup")
async def startup_event():
    """Load ML model on startup"""
    try:
        logger.info("Loading GolfDB ML model...")
        model_cache['golfdb'] = load_golfdb_model(backend_root / "models")
        logger.info("Model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        model_cache['golfdb'] = None

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_swing(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    role: str = Form("Student"),
    use_ml: bool = Form(True),
    smoothing_window: int = Form(5),
    handedness: str = Form("right"),
    confidence_threshold: float = Form(0.5)
):
    """Upload and analyze a golf swing video"""

    # Validate file type
    if not file.filename.lower().endswith(('.mp4', '.avi', '.mov', '.mkv')):
        raise HTTPException(status_code=400, detail="Unsupported file type. Use MP4, AVI, MOV, or MKV.")

    # Generate unique video ID
    video_id = str(uuid.uuid4())

    # Create directories
    upload_dir = backend_root / "data" / "uploads"
    processed_dir = backend_root / "data" / "processed"
    reports_dir = backend_root / "data" / "reports"
    upload_dir.mkdir(parents=True, exist_ok=True)
    processed_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    # Save uploaded file
    video_path = upload_dir / f"{video_id}.mp4"
    try:
        with open(video_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save video: {str(e)}")

    # Basic upload metadata validation using saved file size
    upload_validation = validate_video_file(video_path)
    if not upload_validation['is_valid']:
        try:
            video_path.unlink()
        except Exception:
            pass
        raise HTTPException(status_code=400, detail=upload_validation['message'])

    # Validate video content after saving
    content_validation = validate_video_content(
        video_path,
        model_cache.get('golfdb'),
        use_ml=use_ml,
        handedness=handedness
    )
    if not content_validation['is_valid']:
        logger.warning(f"Video validation failed for {video_id}: {content_validation['message']}")
        try:
            video_path.unlink()
        except Exception:
            pass
        raise HTTPException(status_code=400, detail=content_validation['message'])

    # Start background analysis
    background_tasks.add_task(
        process_video_analysis,
        video_id=video_id,
        video_path=video_path,
        role=role,
        use_ml=use_ml,
        smoothing_window=smoothing_window,
        handedness=handedness,
        confidence_threshold=confidence_threshold
    )

    return AnalysisResponse(
        video_id=video_id,
        status="processing",
        message="Video uploaded successfully. Analysis in progress."
    )

@app.get("/api/analysis/{video_id}")
async def get_analysis_status(video_id: str):
    """Get analysis status and results"""

    reports_dir = backend_root / "data" / "reports"
    report_path = reports_dir / f"{video_id}.json"

    if not report_path.exists():
        # Check if video exists (still processing)
        upload_dir = backend_root / "data" / "uploads"
        video_path = upload_dir / f"{video_id}.mp4"
        if video_path.exists():
            return {"status": "processing", "video_id": video_id, "message": "Analysis in progress"}
        else:
            raise HTTPException(status_code=404, detail="Analysis not found")

    # Load and return report
    try:
        with open(report_path, "r") as f:
            report = json.load(f)
        report = _clean_nan_values(report)
        return {"status": "completed", "video_id": video_id, "report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load report: {str(e)}")

@app.api_route("/api/video/{video_id}", methods=["GET", "HEAD"])
async def get_processed_video(request: Request, video_id: str):
    """Get processed video with pose overlays"""

    processed_dir = backend_root / "data" / "processed"
    video_path = processed_dir / f"{video_id}_processed.mp4"

    def _ensure_playable(path: Path) -> Path:
        if not path.exists():
            return path
        converted_path = path.with_name(path.stem + "_h264.mp4")
        playable = ensure_h264_faststart(path, output_path=converted_path, fps=None, keep_audio=False)
        return playable if playable.exists() else path

    if not video_path.exists():
        original_path = backend_root / "data" / "uploads" / f"{video_id}.mp4"
        if original_path.exists():
            logger.info(f"Serving original video for {video_id}: {original_path}")
            playable = _ensure_playable(original_path)
            if request.method == "HEAD":
                return Response(
                    status_code=200,
                    headers={
                        "Content-Type": "video/mp4",
                        "Accept-Ranges": "bytes",
                        "Access-Control-Allow-Origin": "*",
                        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                        "Access-Control-Allow-Headers": "*"
                    }
                )
            return FileResponse(
                path=playable,
                media_type="video/mp4",
                filename=f"{video_id}.mp4",
                headers={
                    "Accept-Ranges": "bytes",
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                    "Access-Control-Allow-Headers": "*"
                }
            )
        logger.warning(f"No video found for {video_id}")
        raise HTTPException(status_code=404, detail="Processed video not found")

    logger.info(f"Serving processed video for {video_id}: {video_path}")
    playable = _ensure_playable(video_path)
    if request.method == "HEAD":
        return Response(
            status_code=200,
            headers={
                "Content-Type": "video/mp4",
                "Accept-Ranges": "bytes",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                "Access-Control-Allow-Headers": "*"
            }
        )
    return FileResponse(
        path=playable,
        media_type="video/mp4",
        filename=f"{video_id}_analysis.mp4",
        headers={
            "Accept-Ranges": "bytes",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "*"
        }
    )

async def process_video_analysis(
    video_id: str,
    video_path: Path,
    role: str,
    use_ml: bool,
    smoothing_window: int,
    handedness: str,
    confidence_threshold: float
):
    """Background task to process video analysis"""

    try:
        logger.info(f"Starting analysis for video {video_id}")

        # Ensure video is H.264 faststart
        video_path = ensure_h264_faststart(video_path)

        # Get video info
        video_meta = get_video_info(video_path)
        logger.info(f"Video info: {video_meta}")

        # Extract pose landmarks
        logger.info("Extracting pose landmarks...")
        frames, _ = read_video(str(video_path))
        step = 5  # Process every 5th frame for speed
        pose_df = extract_pose(frames[::step], fps=video_meta['fps'], step=step)
        if pose_df.empty:
            raise Exception("No pose landmarks detected")

        # Smooth pose data
        logger.info("Smoothing pose data...")
        pose_df_smooth = smooth_pose_dataframe(pose_df, window_length=smoothing_window)

        # Detect swing events
        logger.info("Detecting swing events...")
        if use_ml and model_cache.get('golfdb'):
            events = detect_events_ml(str(video_path), model_cache['golfdb'])
        else:
            events = detect_events_heuristic(frames, fps=video_meta['fps'])

        # Convert to simple format
        events_simple = events_to_simple(events)

        # Compute biomechanical metrics
        logger.info("Computing biomechanical metrics...")
        metrics_df = compute_metrics_for_video(pose_df_smooth, handedness=handedness)

        # Calculate tempo
        tempo = calculate_tempo_from_events(events, video_meta['fps'])

        # Generate coaching feedback
        logger.info("Generating coaching feedback...")
        phase_metrics = compute_phase_metrics(metrics_df, events)
        coaching = generate_pro_coaching(phase_metrics, events, tempo, 'coach' if 'coach' in role.lower() or 'pro' in role.lower() else 'student')

        # Build report
        config = {
            'role': role,
            'use_ml': use_ml,
            'smoothing_window': smoothing_window,
            'handedness': handedness,
            'confidence_threshold': confidence_threshold
        }

        report = build_report(
            video_id=video_id,
            video_meta=video_meta,
            events=events_simple,
            metrics_df=metrics_df,
            tempo=tempo,
            config=config
        )

        # Add coaching to report
        report['coaching'] = coaching

        # Ensure report is fully JSON-safe before saving
        report = _clean_nan_values(report)

        # Save report
        reports_dir = backend_root / "data" / "reports"
        report_path = reports_dir / f"{video_id}.json"
        with open(report_path, "w") as f:
            json.dump(report, f, indent=2, default=str)

        # Generate processed video overlay file
        try:
            logger.info("Generating processed video overlay...")
            processed_path = backend_root / "data" / "processed" / f"{video_id}_processed.mp4"
            processed_frames = []
            for frame_idx, frame in enumerate(frames):
                processed_frames.append(draw_pose_landmarks(frame, pose_df_smooth, frame_idx))
            write_video(str(processed_path), processed_frames, video_meta['fps'], codec='avc1')
            logger.info(f"Video written to {processed_path}, size: {processed_path.stat().st_size if processed_path.exists() else 0} bytes")

            # Try to convert to H.264 if ffmpeg is available
            try:
                h264_processed = ensure_h264_faststart(processed_path, replace=True, fps=video_meta['fps'], keep_audio=False)
                logger.info(f"Processed video generated at {h264_processed}, size: {h264_processed.stat().st_size if h264_processed.exists() else 0} bytes")
            except Exception as conv_e:
                logger.warning(f"H.264 conversion failed ({conv_e}), using original processed video")
                h264_processed = processed_path

        except Exception as e:
            logger.warning(f"Processed video generation failed for {video_id}: {e}")
            # Don't fail the entire analysis if video processing fails
            pass

        logger.info(f"Analysis completed for video {video_id}")

    except Exception as e:
        logger.error(f"Analysis failed for video {video_id}: {str(e)}")
        # Save error report
        reports_dir = backend_root / "data" / "reports"
        report_path = reports_dir / f"{video_id}.json"
        error_report = {
            'video_id': video_id,
            'status': 'error',
            'error': str(e),
            'timestamp': str(pd.Timestamp.now())
        }
        with open(report_path, "w") as f:
            json.dump(error_report, f, indent=2)

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "model_loaded": model_cache.get('golfdb') is not None}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)