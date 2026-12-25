const imageInput = document.getElementById("imageInput");
const previewCanvas = document.getElementById("previewCanvas");
const ctx = previewCanvas.getContext("2d");
const phoneFrame = document.getElementById("phoneFrame");
const infoBox = document.getElementById("infoBox");
const downloadBtn = document.getElementById("downloadBtn");

const posYInput = document.getElementById("posY");
const zoomInput = document.getElementById("zoom");
const blurInput = document.getElementById("blur");
const fadeInput = document.getElementById("fade");

const posYVal = document.getElementById("posYVal");
const zoomVal = document.getElementById("zoomVal");
const blurVal = document.getElementById("blurVal");
const fadeVal = document.getElementById("fadeVal");

const toggleClock = document.getElementById("toggleClock");
const toggleGuide = document.getElementById("toggleGuide");
const clockOverlay = document.getElementById("clockOverlay");
const safeZoneGuide = document.getElementById("safeZoneGuide");

let sourceImg = null;
let edgeColor = { r: 0, g: 0, b: 0 };
let mode = "clock-safe";
let bgStyle = "merge";
let ratioW = 9;
let ratioH = 20;

function detectEdgeColor(img) {
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = 32;
  sampleCanvas.height = 32;
  const sCtx = sampleCanvas.getContext("2d");
  sCtx.drawImage(img, 0, 0, 32, 32);

  const data = sCtx.getImageData(0, 0, 32, 32).data;
  let r = 0, g = 0, b = 0, count = 0;

  for (let i = 0; i < 32; i++) {
    const coords = [
      [i, 0],
      [i, 31],
      [0, i],
      [31, i],
    ];
    for (const [x, y] of coords) {
      const idx = (y * 32 + x) * 4;
      r += data[idx];
      g += data[idx + 1];
      b += data[idx + 2];
      count++;
    }
  }

  r = Math.round(r / count);
  g = Math.round(g / count);
  b = Math.round(b / count);

  const brightness = (r + g + b) / 3;
  edgeColor = brightness < 28 ? { r: 0, g: 0, b: 0 } : { r, g, b };
}

document.querySelectorAll(".mode-grid .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-grid .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    mode = btn.dataset.mode;
    renderPreview();
  });
});

document.querySelectorAll(".ratio-grid .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".ratio-grid .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const [w, h] = btn.dataset.ratio.split("/").map(Number);
    ratioW = w;
    ratioH = h;
    phoneFrame.style.aspectRatio = `${w} / ${h}`;
    updateOutputInfo();
    renderPreview();
  });
});

document.querySelectorAll(".bg-grid .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".bg-grid .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    bgStyle = btn.dataset.bg;
    updateOutputInfo();
    renderPreview();
  });
});

[posYInput, zoomInput, blurInput, fadeInput].forEach((input) => {
  input.addEventListener("input", () => {
    posYVal.textContent = `${posYInput.value}%`;
    zoomVal.textContent = `${Number(zoomInput.value).toFixed(2)}x`;
    blurVal.textContent = `${blurInput.value}px`;
    fadeVal.textContent = `${fadeInput.value}%`;
    renderPreview();
  });
});

toggleClock.addEventListener("change", () => {
  clockOverlay.classList.toggle("hidden", !toggleClock.checked);
});

toggleGuide.addEventListener("change", () => {
  safeZoneGuide.classList.toggle("visible", toggleGuide.checked);
});

imageInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      sourceImg = img;
      detectEdgeColor(img);
      downloadBtn.disabled = false;
      updateOutputInfo();
      renderPreview();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

function getOutputDimensions() {
  const targetWidth = sourceImg
    ? Math.max(1440, Math.min(2160, sourceImg.naturalWidth))
    : 1440;
  const targetHeight = Math.round((targetWidth * ratioH) / ratioW);
  return { targetWidth, targetHeight };
}

function updateOutputInfo() {
  if (!sourceImg) return;
  const { targetWidth, targetHeight } = getOutputDimensions();
  infoBox.innerHTML = `
    <strong>Original:</strong> ${sourceImg.naturalWidth} × ${sourceImg.naturalHeight} px<br/>
    <strong>Export PNG:</strong> ${targetWidth} × ${targetHeight} px (${bgStyle.toUpperCase()})
  `;
}

function drawFeatheredSubject(targetCtx, img, x, y, w, h) {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(w));
  off.height = Math.max(1, Math.round(h));
  const oCtx = off.getContext("2d");

  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = "high";
  oCtx.drawImage(img, 0, 0, off.width, off.height);

  const padY = off.height * 0.16;
  const padX = off.width * 0.08;

  oCtx.globalCompositeOperation = "destination-in";

  const vGrad = oCtx.createLinearGradient(0, 0, 0, off.height);
  vGrad.addColorStop(0, "rgba(0,0,0,0)");
  vGrad.addColorStop(Math.min(0.45, padY / off.height), "rgba(0,0,0,1)");
  vGrad.addColorStop(Math.max(0.55, 1 - padY / off.height), "rgba(0,0,0,1)");
  vGrad.addColorStop(1, "rgba(0,0,0,0)");
  oCtx.fillStyle = vGrad;
  oCtx.fillRect(0, 0, off.width, off.height);

  const hGrad = oCtx.createLinearGradient(0, 0, off.width, 0);
  hGrad.addColorStop(0, "rgba(0,0,0,0)");
  hGrad.addColorStop(Math.min(0.35, padX / off.width), "rgba(0,0,0,1)");
  hGrad.addColorStop(Math.max(0.65, 1 - padX / off.width), "rgba(0,0,0,1)");
  hGrad.addColorStop(1, "rgba(0,0,0,0)");
  oCtx.fillStyle = hGrad;
  oCtx.fillRect(0, 0, off.width, off.height);

  targetCtx.drawImage(off, x, y, w, h);
}

function drawWallpaper(targetCtx, W, H, isExport = false) {
  if (!sourceImg) {
    targetCtx.fillStyle = bgStyle === "white" ? "#ffffff" : "#000000";
    targetCtx.fillRect(0, 0, W, H);
    targetCtx.fillStyle = bgStyle === "white" ? "#6b7280" : "#52525b";
    targetCtx.font = "600 18px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText("Upload a PC Wallpaper", W / 2, H / 2);
    return;
  }

  targetCtx.clearRect(0, 0, W, H);
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.imageSmoothingQuality = "high";

  const imgW = sourceImg.naturalWidth;
  const imgH = sourceImg.naturalHeight;
  const zoom = Number(zoomInput.value);
  const posYPercent = Number(posYInput.value) / 100;
  const blurPx = Number(blurInput.value) * (isExport ? W / 360 : 1);
  const fadeAlpha = Number(fadeInput.value) / 100;

  let activeBg = edgeColor;
  if (bgStyle === "black") activeBg = { r: 0, g: 0, b: 0 };
  if (bgStyle === "white") activeBg = { r: 255, g: 255, b: 255 };

  targetCtx.fillStyle = `rgb(${activeBg.r}, ${activeBg.g}, ${activeBg.b})`;
  targetCtx.fillRect(0, 0, W, H);

  if (bgStyle === "merge" && (mode === "clock-safe" || mode === "blur-fit")) {
    const bgScale = Math.max(W / imgW, H / imgH);
    const bgW = imgW * bgScale;
    const bgH = imgH * bgScale;
    const bgX = (W - bgW) / 2;
    const bgY = (H - bgH) / 2;

    targetCtx.save();
    targetCtx.filter = `blur(${Math.max(24, blurPx)}px) brightness(0.5)`;
    targetCtx.drawImage(sourceImg, bgX - 30, bgY - 30, bgW + 60, bgH + 60);
    targetCtx.restore();
  }

  if (mode === "crop") {
    const scale = Math.max(W / imgW, H / imgH) * zoom;
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (W - drawW) / 2;
    const drawY = (H - drawH) * posYPercent;
    targetCtx.drawImage(sourceImg, drawX, drawY, drawW, drawH);
  } else {
    const scale = (W / imgW) * zoom;
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (W - drawW) / 2;

    let drawY;
    if (mode === "clock-safe") {
      const minSafeY = H * 0.28;
      const maxSafeY = H - drawH;
      drawY = minSafeY + (Math.max(minSafeY, maxSafeY) - minSafeY) * posYPercent;
    } else {
      drawY = (H - drawH) * posYPercent;
    }

    drawFeatheredSubject(targetCtx, sourceImg, drawX, drawY, drawW, drawH);
  }

  if (bgStyle !== "white" || fadeAlpha > 0) {
    const topGrad = targetCtx.createLinearGradient(0, 0, 0, H * 0.38);
    topGrad.addColorStop(0, `rgba(${activeBg.r}, ${activeBg.g}, ${activeBg.b}, ${Math.max(0.65, fadeAlpha)})`);
    topGrad.addColorStop(1, `rgba(${activeBg.r}, ${activeBg.g}, ${activeBg.b}, 0)`);
    targetCtx.fillStyle = topGrad;
    targetCtx.fillRect(0, 0, W, H * 0.38);
  }

  clockOverlay.style.color = bgStyle === "white" ? "rgba(17, 24, 39, 0.92)" : "rgba(255, 255, 255, 0.94)";
  clockOverlay.style.textShadow = bgStyle === "white" ? "none" : "0 2px 12px rgba(0, 0, 0, 0.45)";
}

function renderPreview() {
  const previewW = 360;
  const previewH = Math.round((previewW * ratioH) / ratioW);
  previewCanvas.width = previewW;
  previewCanvas.height = previewH;
  drawWallpaper(ctx, previewW, previewH, false);
}

downloadBtn.addEventListener("click", () => {
  if (!sourceImg) return;
  const { targetWidth, targetHeight } = getOutputDimensions();
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = targetWidth;
  exportCanvas.height = targetHeight;
  const exportCtx = exportCanvas.getContext("2d");

  drawWallpaper(exportCtx, targetWidth, targetHeight, true);

  exportCanvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `phone-wallpaper-${bgStyle}-${targetWidth}x${targetHeight}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }, "image/png");
});

renderPreview();