'use client';

import { useState, useRef, useEffect, type ChangeEvent } from 'react';
import { Upload, Cpu, MessageSquare, ArrowRight, Play, Download, Loader2 } from 'lucide-react';

interface AnalysisResult {
  video_id: string;
  status: string;
  report?: any;
  message?: string;
  error?: string;
}

const steps = [
  { icon: Upload, step: '01', title: 'Upload Video', desc: 'Upload a video of your golf swing (MP4, AVI, MOV, MKV).' },
  { icon: Cpu, step: '02', title: 'AI Processing', desc: 'The system extracts pose keypoints and runs swing classification.' },
  { icon: MessageSquare, step: '03', title: 'Get Feedback', desc: 'Receive prioritized correction tips with visual overlays.' },
];

export default function TryAppPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingVideoId, setProcessingVideoId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [golfVideoWarning, setGolfVideoWarning] = useState<string | null>(null);
  const [role, setRole] = useState('coach');
  const [useML, setUseML] = useState(true);
  const [handedness, setHandedness] = useState('right');
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.5);
  const [smoothingWindow, setSmoothingWindow] = useState(5);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLoadAttempted, setVideoLoadAttempted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (analysisResult?.status === 'completed' && analysisResult.video_id) {
      setVideoSrc(null);
      setVideoError(null);
      setVideoLoadAttempted(false);
      // Try to load processed video, but also show original immediately if available
      retryLoadProcessedVideo(analysisResult.video_id);
    } else if (analysisResult?.status === 'processing' && analysisResult.video_id && !videoSrc) {
      // While processing, try to show the original uploaded video
      loadOriginalVideo(analysisResult.video_id);
    }
  }, [analysisResult?.status, analysisResult?.video_id]);

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check if it's likely a golf video
      const golfCheck = checkGolfVideo(file);

      if (!golfCheck.isGolfVideo) {
        setError(golfCheck.message);
        setSelectedFile(null);
        setGolfVideoWarning(null);
        return;
      }

      if (golfCheck.message) {
        setGolfVideoWarning(golfCheck.message);
      } else {
        setGolfVideoWarning(null);
      }

      setSelectedFile(file);
      setError(null);
      setAnalysisResult(null);
    }
  };

  const checkGolfVideo = (file: File): { isGolfVideo: boolean; message: string } => {
    const fileName = file.name.toLowerCase();
    const fileType = file.type.toLowerCase();

    // Check file type (must be video)
    if (!fileType.startsWith('video/')) {
      return {
        isGolfVideo: false,
        message: 'Please select a video file (MP4, AVI, MOV, MKV, etc.)'
      };
    }

    // Check filename for golf-related keywords
    const golfKeywords = [
      'golf', 'swing', 'putt', 'drive', 'iron', 'wedge', 'chip', 'pitch',
      'bunker', 'fairway', 'green', 'tee', 'club', 'golfer', 'pga', 'lpga'
    ];

    const hasGolfKeyword = golfKeywords.some(keyword => fileName.includes(keyword));

    if (hasGolfKeyword) {
      return { isGolfVideo: true, message: '' };
    }

    // If no golf keywords but it's a video, show warning but allow
    return {
      isGolfVideo: true, // Allow analysis but show warning
      message: 'This doesn\'t appear to be a golf video. Analysis may not work properly for non-golf content.'
    };
  };

  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001';

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('role', role);
      formData.append('use_ml', useML.toString());
      formData.append('handedness', handedness);
      formData.append('confidence_threshold', confidenceThreshold.toString());
      formData.append('smoothing_window', smoothingWindow.toString());

      const response = await fetch(`${apiBase}/api/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const result: AnalysisResult = await response.json();
      setProcessingVideoId(result.video_id);

      // Poll for results
      pollAnalysisStatus(result.video_id);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
      setIsAnalyzing(false);
    }
  };

  const pollAnalysisStatus = async (videoId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`${apiBase}/api/analysis/${videoId}`);
        const result: AnalysisResult = await response.json();
        const normalizedResult = {
          ...result,
          video_id: result.video_id || videoId,
        };

        if (normalizedResult.status === 'completed') {
          setAnalysisResult(normalizedResult);
          setProcessingVideoId(null);
          setIsAnalyzing(false);
          clearInterval(pollInterval);
        } else if (normalizedResult.status === 'error') {
          setAnalysisResult(normalizedResult);
          setProcessingVideoId(null);
          setError(`Analysis failed: ${normalizedResult.error || 'Unknown error'}`);
          setIsAnalyzing(false);
          clearInterval(pollInterval);
        } else {
          setAnalysisResult(prev => prev ? { ...prev, status: normalizedResult.status } : normalizedResult);
        }
      } catch (err) {
        console.error('Polling error:', err);
        setError(`Failed to check analysis status: ${err instanceof Error ? err.message : 'Network error'}`);
        setIsAnalyzing(false);
        clearInterval(pollInterval);
      }
    }, 2000); // Poll every 2 seconds

    // Stop polling after 5 minutes
    setTimeout(() => {
      clearInterval(pollInterval);
      if (isAnalyzing) {
        setError('Analysis timed out');
        setIsAnalyzing(false);
      }
    }, 300000);
  };

  const loadOriginalVideo = async (videoId: string): Promise<boolean> => {
    try {
      const response = await fetch(`${apiBase}/api/video/${videoId}`, { method: 'HEAD' });
      if (response.ok) {
        setVideoSrc(`${apiBase}/api/video/${videoId}`);
        console.log('Showing original uploaded video');
        return true;
      }
    } catch (err) {
      console.log('Original video not yet available');
    }
    return false;
  };

  const loadProcessedVideo = async (videoId: string): Promise<boolean> => {
    setIsVideoLoading(true);
    setVideoError(null);
    setVideoLoadAttempted(true);

    try {
      // First check if the video exists
      const headResponse = await fetch(`${apiBase}/api/video/${videoId}`, { method: 'HEAD' });
      if (!headResponse.ok) {
        throw new Error(`Video not available (status: ${headResponse.status})`);
      }

      // Set the video source - the browser will handle loading
      const videoUrl = `${apiBase}/api/video/${videoId}`;
      console.log('Setting video source:', videoUrl);
      setVideoSrc(videoUrl);

      return true;
    } catch (err) {
      console.warn('Could not load processed video yet:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setVideoError(`Processed video is still being prepared. ${errorMessage}`);
      return false;
    } finally {
      setIsVideoLoading(false);
    }
  };

  const retryLoadProcessedVideo = async (videoId: string) => {
    const maxAttempts = 6;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      console.log(`Attempting to load video (attempt ${attempt}/${maxAttempts})`);
      const loaded = await loadProcessedVideo(videoId);
      if (loaded) {
        console.log('Video loaded successfully');
        return;
      }
      if (attempt < maxAttempts) {
        console.log(`Video not ready, waiting before retry...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    console.log('Failed to load video after all attempts');
  };

  const downloadProcessedVideo = async () => {
    if (!analysisResult?.video_id) return;

    try {
      // Try to download the processed video first
      const processedUrl = `${apiBase}/api/video/${analysisResult.video_id}`;
      const response = await fetch(processedUrl);

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${analysisResult.video_id}_analysis.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        throw new Error('Processed video not available');
      }
    } catch (error) {
      console.error('Download failed:', error);
      // Fallback: try to download original uploaded video
      try {
        const originalUrl = `${apiBase}/api/video/${analysisResult.video_id}`;
        const response = await fetch(originalUrl);
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${analysisResult.video_id}.mp4`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
        }
      } catch (fallbackError) {
        console.error('Fallback download also failed:', fallbackError);
        setError('Failed to download video. Please try again later.');
      }
    }
  };

  const coachingMessages = analysisResult?.report?.coaching?.coaching_messages ?? [];
  const reportRole = analysisResult?.report?.configuration?.role?.toString().toLowerCase() ?? '';
  const coachingRole = analysisResult?.report?.coaching?.role?.toString().toLowerCase() ?? '';
  const hasCoachingMessages = Array.isArray(coachingMessages) && coachingMessages.length > 0;
  const isCoachMode = coachingRole === 'coach' || coachingRole === 'pro' || reportRole.includes('coach') || reportRole.includes('pro') || hasCoachingMessages;
  const reportRoleLabel = (reportRole.includes('coach') || reportRole.includes('pro')) ? 'Coach / Pro' : reportRole.includes('student') ? 'Student' : analysisResult?.report?.configuration?.role;

  return (
    <>
      {/* Header */}
      <section className="grass-gradient pt-32 pb-20 px-4 sm:px-8 lg:px-16">
        <div className="container-max">
          <span className="tag bg-green-400/20 text-green-400 border-0 mb-6">Live Demo</span>
          <h1 className="font-display text-5xl lg:text-6xl font-bold text-cream leading-tight mb-6">
            Try Golf Swing AI
          </h1>
          <p className="text-cream/70 text-xl max-w-2xl leading-relaxed mb-10">
            Get instant, professional-grade analysis of your golf swing — powered by computer vision and machine learning. Free to try.
          </p>
        </div>
      </section>

      {/* Upload Section */}
      <section className="section-pad bg-cream">
        <div className="container-max max-w-4xl">
          <div className="card mb-8">
            <h2 className="font-display text-2xl font-bold text-fairway mb-6">Upload Your Swing</h2>

            {/* Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-fairway mb-2">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="student">Student - Show all measurements</option>
                  <option value="coach">Coach - Show improvement tips</option>
                  <option value="pro">Pro - Show improvement tips</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-fairway mb-2">Handedness</label>
                <select
                  value={handedness}
                  onChange={(e) => setHandedness(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="right">Right-handed</option>
                  <option value="left">Left-handed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-fairway mb-2">ML Confidence Threshold</label>
                <input
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.1"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="text-xs text-gray-600 mt-1">{confidenceThreshold}</div>
              </div>

              <div>
                <label className="block text-sm font-medium text-fairway mb-2">Smoothing Window</label>
                <select
                  value={smoothingWindow}
                  onChange={(e) => setSmoothingWindow(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="3">3 frames (fast)</option>
                  <option value="5">5 frames (balanced)</option>
                  <option value="7">7 frames (smooth)</option>
                  <option value="9">9 frames (very smooth)</option>
                </select>
              </div>

              <div className="flex items-center md:col-span-2 lg:col-span-1">
                <input
                  type="checkbox"
                  id="useML"
                  checked={useML}
                  onChange={(e) => setUseML(e.target.checked)}
                  className="mr-2"
                />
                <label htmlFor="useML" className="text-sm font-medium text-fairway">
                  Use ML Event Detection (recommended)
                </label>
              </div>
            </div>

            {/* File Upload */}
            <div className="border-2 border-dashed border-green-200 rounded-lg p-8 text-center mb-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp4,.avi,.mov,.mkv"
                onChange={handleFileSelect}
                className="hidden"
              />
              {selectedFile ? (
                <div>
                  <p className="text-fairway font-medium mb-2">Selected: {selectedFile.name}</p>
                  <p className="text-fairway/60 text-sm mb-4">
                    Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-green-600 hover:text-green-700 text-sm underline"
                  >
                    Choose different file
                  </button>
                </div>
              ) : (
                <div>
                  <Upload size={48} className="mx-auto text-green-400 mb-4" />
                  <p className="text-fairway font-medium mb-2">Drop your golf swing video here</p>
                  <p className="text-fairway/60 text-sm mb-4">Supports MP4, AVI, MOV, MKV files</p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-green"
                  >
                    Choose File
                  </button>
                </div>
              )}
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={!selectedFile || isAnalyzing}
              className="btn-gold w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={18} className="animate-spin mr-2" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Cpu size={18} className="mr-2" />
                  Analyze Swing
                </>
              )}
            </button>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {golfVideoWarning && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    ⚠️
                  </div>
                  <div className="ml-3">
                    <p className="text-yellow-800 text-sm">{golfVideoWarning}</p>
                    <p className="text-yellow-700 text-xs mt-1">
                      You can still proceed with analysis, but results may not be accurate for non-golf videos.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          {analysisResult && analysisResult.status === 'completed' && analysisResult.report && (
            <div className="card">
              <h2 className="font-display text-2xl font-bold text-fairway mb-6">Analysis Results</h2>

              {/* Video Information */}
              {analysisResult.report.video_metadata && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Video Information</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Duration:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.video_metadata.duration?.toFixed(2)}s</div>
                      </div>
                      <div>
                        <span className="text-gray-600">FPS:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.video_metadata.fps?.toFixed(1)}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Resolution:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.video_metadata.width} × {analysisResult.report.video_metadata.height}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Frames:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.video_metadata.frame_count}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Analysis Configuration */}
              {analysisResult.report.configuration && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Analysis Configuration</h3>
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Role:</span>
                        <div className="font-medium text-fairway">{reportRoleLabel || analysisResult.report.configuration.role}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Handedness:</span>
                        <div className="font-medium text-fairway capitalize">{analysisResult.report.configuration.handedness}-handed</div>
                      </div>
                      <div>
                        <span className="text-gray-600">ML Detection:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.configuration.use_ml ? 'Enabled' : 'Disabled'}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Confidence:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.configuration.confidence_threshold}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Smoothing:</span>
                        <div className="font-medium text-fairway">{analysisResult.report.configuration.smoothing_window} frames</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Processed Video */}
              <div className="mb-6">
                <h3 className="font-semibold text-fairway mb-3">Processed Swing Video</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                      <div className="inline-flex items-center gap-2 text-sm text-fairway/80">
                        {isVideoLoading ? (
                          <>
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-yellow-500 animate-pulse" />
                            Preparing video for playback...
                          </>
                        ) : videoSrc ? (
                          <>
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
                            Video ready to play
                          </>
                        ) : videoLoadAttempted ? (
                          <>
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                            Video processing failed - try reloading
                          </>
                        ) : (
                          <>
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-gray-300" />
                            Waiting for processed video
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => downloadProcessedVideo()}
                          className="btn-green inline-flex items-center"
                          disabled={!analysisResult.video_id}
                        >
                          <Download size={18} className="mr-2" />
                          Download Video
                        </button>
                        <button
                          onClick={() => analysisResult.video_id && loadProcessedVideo(analysisResult.video_id)}
                          className="btn-gold inline-flex items-center"
                          disabled={isVideoLoading || !analysisResult.video_id}
                        >
                          <Play size={18} className="mr-2" />
                          {isVideoLoading ? 'Refreshing...' : 'Reload Video'}
                        </button>
                      </div>
                    </div>
                    {videoSrc ? (
                      <div className="space-y-4">
                        <video
                          controls
                          className="w-full max-w-2xl mx-auto rounded-lg shadow-lg"
                          src={videoSrc}
                          onError={(e) => {
                            console.error('Video loading error:', e);
                            setVideoError('Failed to load video. The video may still be processing.');
                            setVideoSrc(null);
                          }}
                          onLoadStart={() => setIsVideoLoading(true)}
                          onCanPlay={() => setIsVideoLoading(false)}
                          onLoadedData={() => setIsVideoLoading(false)}
                          preload="metadata"
                        >
                          Your browser does not support the video tag.
                        </video>
                        {isVideoLoading && (
                          <div className="text-center">
                            <Loader2 size={20} className="animate-spin text-green-600 mx-auto" />
                            <p className="text-sm text-gray-600 mt-2">Loading video...</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-sm text-gray-600">
                          The processed video is being prepared. If it does not appear automatically, click the button to retry.
                        </p>
                        {videoError && (
                          <p className="text-sm text-red-600 mt-2">{videoError}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Events Detected */}
              <div className="mb-6">
                <h3 className="font-semibold text-fairway mb-3">Swing Events Detected</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(analysisResult.report.events.frames).map(([event, frame]) => (
                    <div key={event} className="bg-green-50 p-3 rounded-lg">
                      <div className="font-medium text-fairway text-sm">{event.replace('_', ' ')}</div>
                      <div className="text-green-600 text-xs">Frame {frame as number}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ML Events with Confidence */}
              {analysisResult.report.ml_events && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">ML Event Detection</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Object.entries(analysisResult.report.ml_events).map(([event, data]: [string, any]) => (
                      <div key={event} className="bg-blue-50 p-3 rounded-lg">
                        <div className="font-medium text-fairway text-sm">{event}</div>
                        <div className="text-blue-600 text-xs">Frame {data.frame}</div>
                        <div className="text-blue-500 text-xs">Conf: {(data.confidence * 100).toFixed(1)}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tempo */}
              {analysisResult.report.tempo && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Swing Tempo</h3>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-fairway">
                      {analysisResult.report.tempo.backswing_time?.toFixed(2)}s / {analysisResult.report.tempo.downswing_time?.toFixed(2)}s
                    </div>
                    <div className="text-fairway/60 text-sm">Backswing / Downswing (Ratio: {analysisResult.report.tempo.tempo_ratio?.toFixed(1)}:1)</div>
                    <div className="text-fairway/60 text-xs mt-1">Total: {analysisResult.report.tempo.total_swing_time?.toFixed(2)}s</div>
                  </div>
                </div>
              )}

              {/* Summary Metrics */}
              {analysisResult.report.summary && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Summary Metrics</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(analysisResult.report.summary).map(([key, value]: [string, any]) => (
                      <div key={key} className="bg-purple-50 p-4 rounded-lg">
                        <div className="text-sm text-fairway/70 uppercase tracking-wide">{key.replace('_', ' ')}</div>
                        <div className="text-2xl font-bold text-fairway">
                          {typeof value === 'number' ? value?.toFixed(1) : value}
                          {key.includes('xfactor') || key.includes('hip_rotation') ? '°' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metrics at Key Events */}
              {analysisResult.report.metrics_at_events && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Metrics at Key Events</h3>
                  <div className="space-y-4">
                    {Object.entries(analysisResult.report.metrics_at_events).map(([event, metrics]: [string, any]) => (
                      <div key={event} className="bg-yellow-50 p-4 rounded-lg">
                        <h4 className="font-medium text-fairway mb-2 capitalize">{event} Event</h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {Object.entries(metrics).map(([metric, value]: [string, any]) => (
                            <div key={metric} className="bg-white p-2 rounded border text-center">
                              <div className="text-xs text-gray-600 uppercase">{metric.replace('_', ' ')}</div>
                              <div className="text-sm font-bold text-fairway">
                                {typeof value === 'number' ? value.toFixed(1) : value}°
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Phase Metrics */}
              {analysisResult.report.phase_metrics && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Raw ML Measurements</h3>
                  <div className="space-y-4">
                    {Object.entries(analysisResult.report.phase_metrics).map(([phase, metrics]: [string, any]) => (
                      <div key={phase} className="bg-indigo-50 p-4 rounded-lg">
                        <h4 className="font-medium text-fairway mb-2">{phase} Phase</h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {Object.entries(metrics).filter(([key]) => key !== 'frame_idx').map(([metric, value]: [string, any]) => (
                            <div key={metric} className="bg-white p-2 rounded border text-center">
                              <div className="text-xs text-gray-600 uppercase">{metric.replace('_', ' ')}</div>
                              <div className="text-sm font-bold text-fairway">
                                {typeof value === 'number' ? value.toFixed(1) : value}
                                {metric.includes('rotation') || metric.includes('flex') || metric.includes('tilt') || metric.includes('xfactor') ? '°' : ''}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Metrics Summary */}
              {analysisResult.report.coaching?.summary_metrics && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Key Performance Metrics</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(analysisResult.report.coaching.summary_metrics).map(([key, value]: [string, any]) => (
                      <div key={key} className="bg-blue-50 p-4 rounded-lg">
                        <div className="text-sm text-fairway/70 uppercase tracking-wide">{key.replace('_', ' ')}</div>
                        <div className="text-2xl font-bold text-fairway">
                          {typeof value === 'number' ? value.toFixed(1) : value}
                          {key.includes('ratio') ? ':1' : key.includes('rotation') || key.includes('xfactor') ? '°' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Biomechanics Metrics */}
              {analysisResult.report.coaching?.feedback_by_phase && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Swing Biomechanics Analysis</h3>
                  <div className="space-y-4">
                    {Object.entries(analysisResult.report.coaching.feedback_by_phase).map(([phase, data]: [string, any]) => (
                      <div key={phase} className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-fairway">{phase} Phase</h4>
                          <div className="text-xs text-gray-500">
                            Frame {data.frame} | Conf: {(data.confidence * 100).toFixed(1)}%
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {data.metrics?.map((metric: any, index: number) => (
                            <div key={index} className="bg-white p-3 rounded border">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-fairway">{metric.metric}</span>
                                <span className={`text-xs px-2 py-1 rounded ${
                                  metric.status === '✅' ? 'bg-green-100 text-green-700' :
                                  metric.status === '⬇️' ? 'bg-red-100 text-red-700' :
                                  metric.status === '⬆️' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {metric.status}
                                </span>
                              </div>
                              <div className="text-lg font-bold text-fairway mt-1">{metric.value}°</div>
                              <div className="text-xs text-gray-600">Optimal: {metric.optimal_range}°</div>
                              <div className="text-xs text-gray-500 mt-1">{metric.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Coaching Feedback */}
              {isCoachMode && (
                <div className="mb-6">
                  <h3 className="font-semibold text-fairway mb-3">Coaching Feedback</h3>
                  <div className="space-y-3">
                    {coachingMessages.length > 0 ? (
                      coachingMessages.map((item: any, index: number) => (
                        <div key={index} className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-fairway text-sm font-medium">{item.message}</p>
                          {item.tips && item.tips.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {item.tips.map((tip: string, tipIndex: number) => (
                                <li key={tipIndex} className="text-fairway text-xs">• {tip}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="text-fairway text-sm">
                          Coach feedback is ready, but no specific corrective messages were generated for this swing.
                        </p>
                        <p className="text-fairway text-xs mt-2">
                          Review the summary metrics and try another swing for more insights.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Processing Status */}
          {isAnalyzing && (
            <div className="card">
              <div className="flex items-center justify-center py-8">
                <Loader2 size={24} className="animate-spin text-green-600 mr-3" />
                <span className="text-fairway">Processing your swing video...</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="section-pad bg-white">
        <div className="container-max">
          <div className="text-center mb-14">
            <span className="tag mb-4">How it Works</span>
            <h2 className="font-display text-4xl font-bold text-fairway">3 simple steps</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map(({ icon: Icon, step, title, desc }) => (
              <div key={title} className="card relative">
                <div className="absolute top-6 right-6 font-display text-5xl font-bold text-green-100">{step}</div>
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mb-4">
                  <Icon size={22} className="text-fairway-light" />
                </div>
                <h3 className="font-semibold text-fairway mb-2">{title}</h3>
                <p className="text-fairway/60 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-pad bg-cream text-center">
        <div className="container-max max-w-2xl">
          <h2 className="font-display text-4xl font-bold text-fairway mb-4">Want a deeper session?</h2>
          <p className="text-fairway/60 mb-8">Book a 1-on-1 coaching session with Aneesh for personalized guidance beyond what the app provides.</p>
          <a href="/book" className="btn-primary text-base px-8 py-4 inline-flex">
            Book a Session <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </>
  );
}
