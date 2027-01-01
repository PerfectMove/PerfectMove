import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { AnalysisError, type Frame } from "./types";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const SAMPLE_FPS = 15;
const MAX_SECONDS = 60;

async function createLandmarker(): Promise<PoseLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe");
  const create = (delegate: "GPU" | "CPU") =>
    PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    });
  return create("GPU").catch(() => create("CPU"));
}

function once(video: HTMLVideoElement, event: string, start: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = new AbortController();
    const { signal } = cleanup;
    video.addEventListener(event, () => (cleanup.abort(), resolve()), { signal });
    video.addEventListener("error", () => (cleanup.abort(), reject(new AnalysisError("unreadable_video"))), { signal });
    start();
  });
}

/** Steps through the video on this device and returns body landmarks for each sampled frame. */
export async function extractPose(
  url: string,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
): Promise<Frame[]> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  await once(video, "loadeddata", () => (video.src = url));
  const { duration, videoWidth: width, videoHeight: height } = video;
  if (!Number.isFinite(duration) || !width) throw new AnalysisError("unreadable_video");
  if (duration > MAX_SECONDS + 1) throw new AnalysisError("too_long");

  const landmarker = await createLandmarker();
  try {
    const frames: Frame[] = [];
    const count = Math.floor(duration * SAMPLE_FPS);
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted();
      // Aim at the middle of the interval: seeking to the current position fires no event.
      const time = (i + 0.5) / SAMPLE_FPS;
      await once(video, "seeked", () => (video.currentTime = time));
      const [person] = landmarker.detectForVideo(video, Math.round(time * 1000)).landmarks;
      frames.push({
        time,
        landmarks: person?.map((p) => ({ x: p.x * width, y: p.y * height, visibility: p.visibility ?? 0 })) ?? null,
      });
      onProgress((i + 1) / count);
    }
    return frames;
  } finally {
    landmarker.close();
    video.removeAttribute("src");
    video.load();
  }
}
