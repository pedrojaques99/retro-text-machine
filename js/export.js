import { canvas } from './core.js';

const captureButton = document.getElementById('captureButton');
const exportGifButton = document.getElementById('exportGifButton');
const exportMp4Button = document.getElementById('exportMp4Button');

const DURATION_MS = 3000;
const GIF_FPS = 15;
const GIF_MAX_WIDTH = 960;
const GIF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js';

let busy = false;

function download(href, name) {
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    link.click();
    if (href.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(href), 10000);
}

// Runs one export at a time and shows its progress on the button itself.
async function withButton(button, task) {
    if (busy) return;
    busy = true;
    const label = button.textContent;
    button.disabled = true;
    try {
        await task((text) => { button.textContent = text; });
        button.textContent = label;
    } catch (error) {
        console.error(error);
        button.textContent = 'EXPORT FAILED';
        await new Promise((resolve) => setTimeout(resolve, 2500));
        button.textContent = label;
    } finally {
        button.disabled = false;
        busy = false;
    }
}

function captureFrames() {
    const scale = Math.min(1, GIF_MAX_WIDTH / canvas.width);
    const width = Math.round(canvas.width * scale);
    const height = Math.round(canvas.height * scale);
    const total = Math.round((DURATION_MS / 1000) * GIF_FPS);
    const frames = [];

    return new Promise((resolve) => {
        const timer = setInterval(() => {
            const frame = document.createElement('canvas');
            frame.width = width;
            frame.height = height;
            const ctx = frame.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(canvas, 0, 0, width, height);
            frames.push(ctx);
            if (frames.length >= total) {
                clearInterval(timer);
                resolve({ frames, width, height });
            }
        }, 1000 / GIF_FPS);
    });
}

async function exportGif(status) {
    status('RECORDING...');
    // Browsers refuse a worker from another origin, so it is loaded as a local blob.
    const response = await fetch(GIF_WORKER);
    if (!response.ok) throw new Error(`gif worker: ${response.status}`);
    const workerScript = URL.createObjectURL(await response.blob());

    const { frames, width, height } = await captureFrames();
    const gif = new GIF({ workers: 2, quality: 10, width, height, workerScript });
    frames.forEach((ctx) => gif.addFrame(ctx, { delay: 1000 / GIF_FPS }));

    const blob = await new Promise((resolve) => {
        gif.on('progress', (p) => status(`ENCODING ${Math.round(p * 100)}%`));
        gif.on('finished', resolve);
        gif.render();
    });
    URL.revokeObjectURL(workerScript);
    download(URL.createObjectURL(blob), 'text-animation.gif');
}

// MP4 where the browser can record it (Chrome, Edge, Safari), WebM elsewhere (Firefox).
const videoType = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
    .find((type) => window.MediaRecorder?.isTypeSupported(type));
const videoExtension = videoType?.startsWith('video/mp4') ? 'mp4' : 'webm';

async function exportVideo(status) {
    if (!videoType) throw new Error('This browser cannot record video');
    status('RECORDING...');
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: videoType, videoBitsPerSecond: 12_000_000 });
    const chunks = [];

    const blob = await new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = (event) => reject(event.error);
        recorder.onstop = () => resolve(new Blob(chunks, { type: videoType }));
        recorder.start();
        setTimeout(() => recorder.stop(), DURATION_MS);
    });
    stream.getTracks().forEach((track) => track.stop());
    if (!blob.size) throw new Error('Empty recording');
    download(URL.createObjectURL(blob), `text-animation.${videoExtension}`);
}

captureButton.addEventListener('click', () => download(canvas.toDataURL('image/png'), 'text-animation.png'));
exportGifButton.addEventListener('click', () => withButton(exportGifButton, exportGif));
exportMp4Button.addEventListener('click', () => withButton(exportMp4Button, exportVideo));
if (videoExtension === 'webm') exportMp4Button.textContent = 'EXPORT WEBM';
