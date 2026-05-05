"""
GolfDB Swing Event Detector
Wraps the EventDetector ML model for CPU inference.

8 swing events detected by the model:
  0: Address
  1: Toe-up
  2: Mid-backswing (arm parallel)
  3: Top
  4: Mid-downswing (arm parallel)
  5: Impact
  6: Mid-follow-through (shaft parallel)
  7: Finish
"""

import os
import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import transforms
from torch.utils.data import Dataset, DataLoader
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

# GolfDB event names (8 events, class 8 = no-event)
GOLFDB_EVENTS = {
    0: 'Address',
    1: 'Toe-up',
    2: 'Mid-backswing',
    3: 'Top',
    4: 'Mid-downswing',
    5: 'Impact',
    6: 'Mid-follow-through',
    7: 'Finish',
}

# Map GolfDB events to our simplified 4-event names
GOLFDB_TO_SIMPLE = {
    0: 'address',
    3: 'top',
    5: 'impact',
    7: 'finish',
}

# Coaching thresholds per phase (GolfDB event index → coaching tips)
PHASE_COACHING = {
    'Address': {
        'description': 'Setup position before the swing begins',
        'checkpoints': ['Balanced weight distribution', 'Slight knee flex', 'Spine angle maintained'],
    },
    'Toe-up': {
        'description': 'Early backswing – club shaft parallel to ground',
        'checkpoints': ['Lead arm straight', 'Wrist hinge beginning', 'Weight shifting to trail side'],
    },
    'Mid-backswing': {
        'description': 'Lead arm parallel to ground',
        'checkpoints': ['Shoulder rotation beginning', 'Hip rotation minimal', 'Lead knee pointing inward'],
    },
    'Top': {
        'description': 'Top of backswing',
        'checkpoints': ['Maximum X-factor', 'Wrist fully hinged', 'Weight loaded on trail side'],
    },
    'Mid-downswing': {
        'description': 'Transition – arm parallel on the way down',
        'checkpoints': ['Hips leading downswing', 'Lag maintained', 'Weight shifting to lead side'],
    },
    'Impact': {
        'description': 'Moment of club-ball contact',
        'checkpoints': ['Hips open to target', 'Head behind ball', 'Lead arm straight'],
    },
    'Mid-follow-through': {
        'description': 'Early follow-through – shaft parallel',
        'checkpoints': ['Extension through ball', 'Weight on lead side', 'Trail heel lifted'],
    },
    'Finish': {
        'description': 'Full finish position',
        'checkpoints': ['Full rotation', 'Balanced finish', 'Facing target'],
    },
}


class SampleVideo(Dataset):
    """Load and preprocess video frames for GolfDB inference."""

    def __init__(self, path, input_size=160, transform=None):
        self.path = path
        self.input_size = input_size
        self.transform = transform

    def __len__(self):
        return 1

    def __getitem__(self, idx):
        cap = cv2.VideoCapture(self.path)
        frame_size = [cap.get(cv2.CAP_PROP_FRAME_HEIGHT), cap.get(cv2.CAP_PROP_FRAME_WIDTH)]
        ratio = self.input_size / max(frame_size)
        new_size = tuple([int(x * ratio) for x in frame_size])
        delta_w = self.input_size - new_size[1]
        delta_h = self.input_size - new_size[0]
        top, bottom = delta_h // 2, delta_h - (delta_h // 2)
        left, right = delta_w // 2, delta_w - (delta_w // 2)

        images = []
        for _ in range(int(cap.get(cv2.CAP_PROP_FRAME_COUNT))):
            ret, img = cap.read()
            if not ret or img is None:
                break
            resized = cv2.resize(img, (new_size[1], new_size[0]))
            b_img = cv2.copyMakeBorder(
                resized, top, bottom, left, right,
                cv2.BORDER_CONSTANT,
                value=[0.406 * 255, 0.456 * 255, 0.485 * 255]
            )
            b_img_rgb = cv2.cvtColor(b_img, cv2.COLOR_BGR2RGB)
            images.append(b_img_rgb)
        cap.release()

        labels = np.zeros(len(images))
        sample = {'images': np.asarray(images), 'labels': np.asarray(labels)}
        if self.transform:
            sample = self.transform(sample)
        return sample


class ToTensor:
    def __call__(self, sample):
        images, labels = sample['images'], sample['labels']
        images = images.transpose((0, 3, 1, 2))
        return {
            'images': torch.from_numpy(images).float().div(255.),
            'labels': torch.from_numpy(labels).long()
        }


class Normalize:
    def __init__(self, mean, std):
        self.mean = torch.tensor(mean, dtype=torch.float32)
        self.std = torch.tensor(std, dtype=torch.float32)

    def __call__(self, sample):
        images = sample['images']
        images.sub_(self.mean[None, :, None, None]).div_(self.std[None, :, None, None])
        return {'images': images, 'labels': sample['labels']}


def load_golfdb_model(model_path: str, device: str = 'cpu'):
    """
    Load GolfDB EventDetector model from checkpoint.

    Args:
        model_path: Path to .pth.tar checkpoint file or a directory containing the checkpoint
        device: 'cpu' or 'cuda'

    Returns:
        Loaded model in eval mode, or None if unavailable
    """
    try:
        model_path = Path(model_path)
        if model_path.is_dir():
            candidates = sorted(model_path.glob('*.pth.tar')) + sorted(model_path.glob('*.pt')) + sorted(model_path.glob('*.pth'))
            if not candidates:
                raise FileNotFoundError(f"No model checkpoint found inside {model_path}")
            model_path = candidates[0]

        # Import from our golfdb package
        import sys
        sys.path.insert(0, str(Path(__file__).parent))
        from model import EventDetector

        model = EventDetector(
            pretrain=False,
            width_mult=1.0,
            lstm_layers=1,
            lstm_hidden=256,
            bidirectional=True,
            dropout=False
        )

        checkpoint = torch.load(model_path, map_location=device)
        model.load_state_dict(checkpoint['model_state_dict'])
        model.to(device)
        model.eval()
        logger.info(f"GolfDB model loaded from {model_path} on {device}")
        return model

    except FileNotFoundError:
        logger.warning(f"Model checkpoint not found at {model_path}. Will use heuristic fallback.")
        return None
    except Exception as e:
        logger.warning(f"Could not load GolfDB model: {e}. Will use heuristic fallback.")
        return None


def detect_events_ml(
    video_path: str,
    model,
    seq_length: int = 64,
    device: str = 'cpu'
) -> dict:
    """
    Run GolfDB EventDetector on a video and return per-event frame indices.

    Args:
        video_path: Path to video file
        model: Loaded EventDetector model
        seq_length: Frames per forward pass
        device: torch device string

    Returns:
        dict with keys from GOLFDB_EVENTS and values as frame indices + confidence
    """
    transform = transforms.Compose([
        ToTensor(),
        Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    ds = SampleVideo(video_path, transform=transform)
    dl = DataLoader(ds, batch_size=1, shuffle=False, drop_last=False)

    all_probs = None
    for sample in dl:
        images = sample['images']
        batch = 0
        while batch * seq_length < images.shape[1]:
            end = min((batch + 1) * seq_length, images.shape[1])
            image_batch = images[:, batch * seq_length:end, :, :, :]
            with torch.no_grad():
                logits = model(image_batch.to(device))
            probs = F.softmax(logits.data, dim=1).cpu().numpy()
            all_probs = probs if all_probs is None else np.append(all_probs, probs, axis=0)
            batch += 1

    # probs shape: (num_frames, 9) — 8 events + background
    events_frames = np.argmax(all_probs, axis=0)[:-1]  # exclude background class
    confidences = [all_probs[events_frames[i], i] for i in range(len(events_frames))]

    result = {}
    for event_idx, (frame, conf) in enumerate(zip(events_frames, confidences)):
        event_name = GOLFDB_EVENTS[event_idx]
        result[event_name] = {
            'frame': int(frame),
            'confidence': float(conf),
            'event_idx': event_idx,
        }

    logger.info(f"ML events: { {k: v['frame'] for k, v in result.items()} }")
    return result


def detect_events_heuristic(frames: list, fps: float = None) -> dict:
    """
    Fallback heuristic when ML model weights are unavailable.
    Uses frame count proportions to approximate event positions.
    Returns same structure as detect_events_ml().
    """
    n = len(frames)
    proportions = {
        'Address':             0.05,
        'Toe-up':              0.18,
        'Mid-backswing':       0.30,
        'Top':                 0.42,
        'Mid-downswing':       0.54,
        'Impact':              0.65,
        'Mid-follow-through':  0.80,
        'Finish':              0.95,
    }
    result = {}
    for name, prop in proportions.items():
        result[name] = {
            'frame': int(prop * n),
            'confidence': 0.0,  # no ML confidence for heuristic
            'event_idx': list(GOLFDB_EVENTS.values()).index(name),
        }
    return result


def events_to_simple(ml_events: dict) -> dict:
    """Map 8 GolfDB events to the 4 simplified events used in reporting."""
    mapping = {
        'Address': 'address',
        'Top': 'top',
        'Impact': 'impact',
        'Finish': 'finish',
    }
    simple = {}
    for golfdb_name, simple_name in mapping.items():
        if golfdb_name in ml_events:
            simple[simple_name] = ml_events[golfdb_name]['frame']
    return simple
