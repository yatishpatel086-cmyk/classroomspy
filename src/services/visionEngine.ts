import {
  FilesetResolver,
  ObjectDetector,
  PoseLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type {
  LiveObservationMetrics,
  MovementPattern,
  VisionEngineStatus,
} from '../types/classroom';

export interface VisionStateCallback {
  onStatusChange: (status: VisionEngineStatus, errorMessage?: string) => void;
}

interface PreviousPoseCentroid {
  x: number;
  y: number;
  timestamp: number;
}

const OBJECT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite';
const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export class ClassroomVisionEngine {
  private objectDetector: ObjectDetector | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private status: VisionEngineStatus = 'idle';
  private errorMessage = '';
  private prevMotionFrame: Uint8ClampedArray | null = null;
  private motionCanvas: HTMLCanvasElement;
  private motionCtx: CanvasRenderingContext2D | null;
  private prevCentroids: PreviousPoseCentroid[] = [];
  private patternHistory: MovementPattern[] = [];
  private motionHistory: number[] = [];
  private lastTimestamp = 0;

  constructor() {
    this.motionCanvas = document.createElement('canvas');
    this.motionCanvas.width = 96;
    this.motionCanvas.height = 54;
    this.motionCtx = this.motionCanvas.getContext('2d', { willReadFrequently: true });
  }

  getStatus(): { status: VisionEngineStatus; errorMessage: string } {
    return { status: this.status, errorMessage: this.errorMessage };
  }

  async initialize(cb?: VisionStateCallback): Promise<boolean> {
    if (this.status === 'ready' && this.objectDetector && this.poseLandmarker) {
      return true;
    }
    if (this.status === 'loading') {
      return false;
    }

    this.status = 'loading';
    this.errorMessage = '';
    cb?.onStatusChange('loading');

    try {
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks('/mediapipe-wasm');
      } catch {
        vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm'
        );
      }

      const [objDetector, poseDetector] = await Promise.all([
        ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: OBJECT_MODEL_URL,
            delegate: 'GPU',
          },
          scoreThreshold: 0.32,
          maxResults: 25,
          categoryAllowlist: ['person'],
          runningMode: 'VIDEO',
        }).catch(() =>
          ObjectDetector.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: OBJECT_MODEL_URL,
              delegate: 'CPU',
            },
            scoreThreshold: 0.32,
            maxResults: 25,
            categoryAllowlist: ['person'],
            runningMode: 'VIDEO',
          })
        ),
        PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 6,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        }).catch(() =>
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: POSE_MODEL_URL,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numPoses: 6,
            minPoseDetectionConfidence: 0.45,
            minPosePresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          })
        ),
      ]);

      this.objectDetector = objDetector;
      this.poseLandmarker = poseDetector;
      this.status = 'ready';
      this.errorMessage = '';
      cb?.onStatusChange('ready');
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to load MediaPipe computer vision models.';
      this.status = 'unavailable';
      this.errorMessage = msg;
      cb?.onStatusChange('unavailable', msg);
      return false;
    }
  }

  private computeFrameMotion(video: HTMLVideoElement): number {
    if (!this.motionCtx || video.videoWidth === 0 || video.videoHeight === 0) {
      return 0;
    }
    this.motionCtx.drawImage(video, 0, 0, 96, 54);
    const frame = this.motionCtx.getImageData(0, 0, 96, 54).data;
    if (!this.prevMotionFrame) {
      this.prevMotionFrame = new Uint8ClampedArray(frame);
      return 0;
    }

    let changedPixels = 0;
    const totalPixels = 96 * 54;
    for (let i = 0; i < frame.length; i += 4) {
      const lumCurr = (frame[i] * 3 + frame[i + 1] * 6 + frame[i + 2]) / 10;
      const lumPrev =
        (this.prevMotionFrame[i] * 3 +
          this.prevMotionFrame[i + 1] * 6 +
          this.prevMotionFrame[i + 2]) /
        10;
      if (Math.abs(lumCurr - lumPrev) > 22) {
        changedPixels++;
      }
    }

    this.prevMotionFrame.set(frame);
    const ratio = (changedPixels / totalPixels) * 100;
    return Math.min(100, Math.round(ratio * 2.4));
  }

  analyzeFrame(
    video: HTMLVideoElement,
    overlayCanvas: HTMLCanvasElement | null
  ): LiveObservationMetrics | null {
    if (
      this.status !== 'ready' ||
      !this.objectDetector ||
      !this.poseLandmarker ||
      video.readyState < 2 ||
      video.videoWidth === 0
    ) {
      return null;
    }

    const nowMs = Math.max(performance.now(), this.lastTimestamp + 1);
    this.lastTimestamp = nowMs;

    const motionScore = this.computeFrameMotion(video);
    const objectResult = this.objectDetector.detectForVideo(video, nowMs);
    const poseResult = this.poseLandmarker.detectForVideo(video, nowMs);

    const personDetections = objectResult.detections.filter((d) =>
      d.categories.some((c) => c.categoryName === 'person')
    );

    const poses = poseResult.landmarks || [];
    const approximateParticipants = Math.max(personDetections.length, poses.length);

    let handsRaisedCount = 0;
    let standingOrMovingCount = 0;
    let appearingDistractedCount = 0;
    let seatedParticipating = 0;

    const currentCentroids: PreviousPoseCentroid[] = [];
    let avgPoseVelocity = 0;

    poses.forEach((landmarks: NormalizedLandmark[]) => {
      const nose = landmarks[0];
      const leftShoulder = landmarks[11];
      const rightShoulder = landmarks[12];
      const leftWrist = landmarks[15];
      const rightWrist = landmarks[16];
      const leftHip = landmarks[23];
      const rightHip = landmarks[24];
      const leftKnee = landmarks[25];
      const rightKnee = landmarks[26];

      if (!leftShoulder || !rightShoulder) return;

      const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
      const shoulderX = (leftShoulder.x + rightShoulder.x) / 2;
      const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);

      currentCentroids.push({ x: shoulderX, y: shoulderY, timestamp: nowMs });

      // Hand raised heuristic: wrist raised distinctly above shoulder level
      const leftHandUp =
        (leftWrist?.visibility ?? 0) > 0.45 && leftWrist.y < shoulderY - 0.08;
      const rightHandUp =
        (rightWrist?.visibility ?? 0) > 0.45 && rightWrist.y < shoulderY - 0.08;
      if (leftHandUp || rightHandUp) {
        handsRaisedCount++;
      }

      // Standing vs seated heuristic: hip & knee vertical stretch + high frame position
      const hipsVisible =
        (leftHip?.visibility ?? 0) > 0.45 && (rightHip?.visibility ?? 0) > 0.45;
      const kneesVisible =
        (leftKnee?.visibility ?? 0) > 0.4 || (rightKnee?.visibility ?? 0) > 0.4;
      const hipY = hipsVisible ? (leftHip.y + rightHip.y) / 2 : shoulderY + 0.25;
      const torsoSpan = Math.abs(hipY - shoulderY);
      const isStanding =
        (kneesVisible && torsoSpan > 0.22 && hipY < 0.72) || shoulderY < 0.24;

      if (isStanding) {
        standingOrMovingCount++;
      } else {
        seatedParticipating++;
      }

      // Appearing distracted heuristic (looking sharply sideways relative to shoulders)
      if (nose && shoulderWidth > 0.04) {
        const noseOffset = Math.abs(nose.x - shoulderX) / shoulderWidth;
        if (noseOffset > 0.42 && !leftHandUp && !rightHandUp) {
          appearingDistractedCount++;
        }
      }
    });

    // Compute pose centroid velocity relative to previous frame
    if (this.prevCentroids.length > 0 && currentCentroids.length > 0) {
      let totalDist = 0;
      const pairs = Math.min(this.prevCentroids.length, currentCentroids.length);
      for (let i = 0; i < pairs; i++) {
        const dx = currentCentroids[i].x - this.prevCentroids[i].x;
        const dy = currentCentroids[i].y - this.prevCentroids[i].y;
        totalDist += Math.hypot(dx, dy);
      }
      avgPoseVelocity = (totalDist / pairs) * 100;
    }
    this.prevCentroids = currentCentroids;

    // Fallback seated count from object detector boxes beyond pose limit (6 poses)
    if (personDetections.length > poses.length) {
      seatedParticipating += personDetections.length - poses.length;
    }

    // Group activity: >= 2 participants positioned near one another horizontally with calm motion
    let groupActivityDetected = false;
    if (personDetections.length >= 2) {
      const centers = personDetections
        .map((d) =>
          d.boundingBox
            ? (d.boundingBox.originX + d.boundingBox.width / 2) / video.videoWidth
            : 0.5
        )
        .sort((a, b) => a - b);
      for (let i = 1; i < centers.length; i++) {
        if (Math.abs(centers[i] - centers[i - 1]) < 0.24 && motionScore < 48) {
          groupActivityDetected = true;
          break;
        }
      }
    }

    // Crowding / rapid movement & possible safety check
    let overlappingPairs = 0;
    for (let i = 0; i < personDetections.length; i++) {
      for (let j = i + 1; j < personDetections.length; j++) {
        const a = personDetections[i].boundingBox;
        const b = personDetections[j].boundingBox;
        if (!a || !b) continue;
        const xOverlap = Math.max(
          0,
          Math.min(a.originX + a.width, b.originX + b.width) - Math.max(a.originX, b.originX)
        );
        const yOverlap = Math.max(
          0,
          Math.min(a.originY + a.height, b.originY + b.height) - Math.max(a.originY, b.originY)
        );
        const overlapArea = xOverlap * yOverlap;
        const minArea = Math.min(a.width * a.height, b.width * b.height);
        if (minArea > 0 && overlapArea / minArea > 0.48) {
          overlappingPairs++;
        }
      }
    }

    const crowdingOrUnusualMotion =
      motionScore > 46 || avgPoseVelocity > 7.5 || overlappingPairs >= 3;
    const possibleSafetyConcern =
      (motionScore > 66 && standingOrMovingCount >= 2) || overlappingPairs >= 4;
    const busynessEstimate = Math.min(
      100,
      Math.round(motionScore * 0.65 + standingOrMovingCount * 12 + avgPoseVelocity * 2.5)
    );

    const avgConfidence =
      personDetections.length > 0
        ? personDetections.reduce(
            (sum, d) => sum + (d.categories[0]?.score ?? 0.5),
            0
          ) / personDetections.length
        : 0.5;

    // Draw non-identifying bounding boxes & posture vectors on overlay canvas
    if (overlayCanvas) {
      this.drawPrivacySafeOverlay(
        overlayCanvas,
        video.videoWidth,
        video.videoHeight,
        personDetections,
        poses
      );
    }

    this.motionHistory.push(motionScore);
    if (this.motionHistory.length > 4) {
      this.motionHistory.shift();
    }
    const smoothedMotionScore = Math.round(
      this.motionHistory.reduce((sum, v) => sum + v, 0) / this.motionHistory.length
    );

    const totalDetected = Math.max(
      approximateParticipants,
      seatedParticipating + standingOrMovingCount
    );
    const majorityThreshold = totalDetected <= 1 ? 1 : Math.floor(totalDetected / 2) + 1;
    const seatedMajority = totalDetected > 0 && seatedParticipating >= majorityThreshold;
    const movingMajority = totalDetected > 0 && standingOrMovingCount >= majorityThreshold;
    const distractedMajority =
      totalDetected > 0 && appearingDistractedCount >= majorityThreshold;
    const handsMajority = totalDetected > 0 && handsRaisedCount >= majorityThreshold;

    let observationNoteKey = 'nominal';
    if (possibleSafetyConcern) observationNoteKey = 'safetyConcern';
    else if (movingMajority || crowdingOrUnusualMotion) observationNoteKey = 'movingAround';
    else if (handsRaisedCount > 0 && seatedMajority) observationNoteKey = 'handRaised';
    else if (groupActivityDetected && seatedMajority) observationNoteKey = 'groupActivity';
    else if (distractedMajority) observationNoteKey = 'needsAttention';

    // Per-frame classification strictly respecting the MAJORITY (bahumati) of children
    let framePattern: MovementPattern = 'calm_learning';
    if (possibleSafetyConcern) {
      framePattern = 'safety_rush';
    } else if (
      (movingMajority && smoothedMotionScore >= 34) ||
      (smoothedMotionScore >= 52 && standingOrMovingCount >= 2)
    ) {
      framePattern = 'high_movement_running';
    } else if (
      handsMajority ||
      (handsRaisedCount > 0 && !movingMajority && smoothedMotionScore < 38)
    ) {
      framePattern = 'hand_raised_question';
    } else if (
      movingMajority ||
      (standingOrMovingCount >= 2 &&
        standingOrMovingCount >= seatedParticipating &&
        smoothedMotionScore >= 22)
    ) {
      framePattern = 'standing_walking';
    } else if (
      distractedMajority ||
      (appearingDistractedCount >= 2 &&
        appearingDistractedCount >= Math.ceil(totalDetected * 0.5) &&
        smoothedMotionScore >= 14)
    ) {
      framePattern = 'gentle_fidgeting';
    } else if (groupActivityDetected && seatedParticipating >= standingOrMovingCount && smoothedMotionScore < 38) {
      framePattern = 'active_group_work';
    } else {
      framePattern = 'calm_learning';
    }

    // Temporal Majority Consensus across last 8 frames (~2 seconds) so 1-frame noise never misleads
    this.patternHistory.push(framePattern);
    if (this.patternHistory.length > 8) {
      this.patternHistory.shift();
    }

    const voteCounts = new Map<MovementPattern, number>();
    for (const p of this.patternHistory) {
      voteCounts.set(p, (voteCounts.get(p) || 0) + 1);
    }

    let movementPattern: MovementPattern = framePattern;
    let topVotes = voteCounts.get(framePattern) || 1;
    const safetyVotes = voteCounts.get('safety_rush') || 0;

    if (safetyVotes >= 3) {
      movementPattern = 'safety_rush';
      topVotes = safetyVotes;
    } else {
      for (const [pat, count] of voteCounts.entries()) {
        if (count > topVotes) {
          movementPattern = pat;
          topVotes = count;
        }
      }
    }

    const consensusConfidence = Math.round(
      (topVotes / Math.max(1, this.patternHistory.length)) * 100
    );

    let majorityRatio = 100;
    let majorityStateLabel = 'majority_seated';
    if (totalDetected > 0) {
      if (movementPattern === 'standing_walking' || movementPattern === 'high_movement_running') {
        majorityRatio = Math.round((standingOrMovingCount / totalDetected) * 100);
        majorityStateLabel = 'majority_moving';
      } else if (movementPattern === 'safety_rush') {
        majorityRatio = Math.max(
          Math.round((standingOrMovingCount / totalDetected) * 100),
          smoothedMotionScore
        );
        majorityStateLabel = 'safety_priority';
      } else if (movementPattern === 'gentle_fidgeting') {
        majorityRatio = Math.round((appearingDistractedCount / totalDetected) * 100);
        majorityStateLabel = 'majority_distracted';
      } else if (movementPattern === 'hand_raised_question') {
        majorityRatio = Math.round(
          ((handsRaisedCount || seatedParticipating) / totalDetected) * 100
        );
        majorityStateLabel = 'majority_hands_raised';
      } else if (movementPattern === 'active_group_work') {
        majorityRatio = Math.round((seatedParticipating / totalDetected) * 100);
        majorityStateLabel = 'majority_group';
      } else {
        majorityRatio = Math.round((seatedParticipating / totalDetected) * 100);
        majorityStateLabel = 'majority_seated';
      }
    } else {
      majorityRatio = 0;
    }

    return {
      timestamp: Date.now(),
      approximateParticipants,
      seatedParticipating,
      handsRaisedCount,
      standingOrMovingCount,
      appearingDistractedCount,
      groupActivityDetected,
      crowdingOrUnusualMotion,
      possibleSafetyConcern,
      motionScore: smoothedMotionScore,
      busynessEstimate,
      confidence: Number(avgConfidence.toFixed(2)),
      requiresTeacherVerification:
        possibleSafetyConcern ||
        crowdingOrUnusualMotion ||
        distractedMajority ||
        handsRaisedCount > 0,
      observationNoteKey,
      movementPattern,
      majorityRatio: Math.max(0, Math.min(100, majorityRatio)),
      majorityStateLabel,
      consensusConfidence: Math.max(0, Math.min(100, consensusConfidence)),
    };
  }

  private drawPrivacySafeOverlay(
    canvas: HTMLCanvasElement,
    videoWidth: number,
    videoHeight: number,
    detections: ReturnType<ObjectDetector['detectForVideo']>['detections'],
    poses: NormalizedLandmark[][]
  ) {
    if (canvas.width !== videoWidth || canvas.height !== videoHeight) {
      canvas.width = videoWidth;
      canvas.height = videoHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Non-identifying anonymous participant boxes (never face boxes or names)
    detections.forEach((det, idx) => {
      const box = det.boundingBox;
      if (!box) return;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 2;
      ctx.strokeRect(box.originX, box.originY, box.width, box.height);

      const label = `#${idx + 1}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(box.originX, Math.max(0, box.originY - 22), 36, 20);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(label, box.originX + 6, Math.max(14, box.originY - 7));
    });

    // Subtle upper-body posture lines (shoulders + raised arms only, no face mesh)
    poses.forEach((landmarks) => {
      const ls = landmarks[11];
      const rs = landmarks[12];
      const lw = landmarks[15];
      const rw = landmarks[16];
      if (!ls || !rs) return;

      ctx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ls.x * canvas.width, ls.y * canvas.height);
      ctx.lineTo(rs.x * canvas.width, rs.y * canvas.height);
      if (lw && (lw.visibility ?? 0) > 0.45) {
        ctx.moveTo(ls.x * canvas.width, ls.y * canvas.height);
        ctx.lineTo(lw.x * canvas.width, lw.y * canvas.height);
      }
      if (rw && (rw.visibility ?? 0) > 0.45) {
        ctx.moveTo(rs.x * canvas.width, rs.y * canvas.height);
        ctx.lineTo(rw.x * canvas.width, rw.y * canvas.height);
      }
      ctx.stroke();
    });
  }

  dispose() {
    this.objectDetector?.close();
    this.poseLandmarker?.close();
    this.objectDetector = null;
    this.poseLandmarker = null;
    this.prevMotionFrame = null;
    this.prevCentroids = [];
    this.patternHistory = [];
    this.motionHistory = [];
    this.status = 'idle';
  }
}
