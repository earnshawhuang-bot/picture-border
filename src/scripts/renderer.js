/**
 * Canvas Renderer Module
 * Handles drawing operations for preview and export
 */

/**
 * Initialize canvas context with optimal settings
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @returns {CanvasRenderingContext2D} Canvas context
 */
export function initCanvas(canvas) {
    const ctx = canvas.getContext('2d');

    // Enable image smoothing for better quality
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    return ctx;
}

/**
 * Render image with border on canvas
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {HTMLImageElement|HTMLCanvasElement} image - Source image
 * @param {Object} layout - Layout parameters from borderManager
 */
export function render(ctx, image, layout) {
    const canvas = ctx.canvas;

    // Set canvas size
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;

    // Clear and fill background (border color)
    ctx.fillStyle = layout.borderColor;
    ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

    // Draw image
    ctx.drawImage(
        image,
        layout.imageX,
        layout.imageY,
        layout.imageWidth,
        layout.imageHeight
    );
}

/**
 * Render with high quality settings for export
 * Includes floating frame shadow effect
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {HTMLImageElement} image - Source image
 * @param {Object} layout - Layout parameters
 * @param {Object} options - Additional options
 * @param {boolean} options.addShadow - Whether to add floating shadow (default: true)
 */
export function renderHighQuality(ctx, image, layout, options = {}) {
    const { addShadow = true } = options;
    const canvas = ctx.canvas;

    // For export, we need extra space for shadow if enabled
    const shadowOffset = addShadow ? 30 : 0;
    const shadowBlur = addShadow ? 40 : 0;
    const extraPadding = addShadow ? shadowBlur + shadowOffset : 0;

    // Canvas size includes extra space for shadow
    canvas.width = layout.canvasWidth + extraPadding * 2;
    canvas.height = layout.canvasHeight + extraPadding * 2;

    // Maximum quality settings
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Fill outer background (light gray for shadow visibility)
    if (addShadow) {
        ctx.fillStyle = '#f5f5f5';  // Light background
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw shadow if enabled
    if (addShadow) {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetX = shadowOffset / 2;
        ctx.shadowOffsetY = shadowOffset / 2;

        // Draw a rect to create shadow
        ctx.fillStyle = layout.borderColor;
        ctx.fillRect(
            extraPadding,
            extraPadding,
            layout.canvasWidth,
            layout.canvasHeight
        );
        ctx.restore();
    } else {
        // Fill background without shadow
        ctx.fillStyle = layout.borderColor;
        ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);
    }

    // Draw image with high quality
    const offsetX = addShadow ? extraPadding : 0;
    const offsetY = addShadow ? extraPadding : 0;

    ctx.drawImage(
        image,
        layout.imageX + offsetX,
        layout.imageY + offsetY,
        layout.imageWidth,
        layout.imageHeight
    );
}

/**
 * Schedule render using requestAnimationFrame for smooth updates
 */
let rafId = null;
let pendingRender = null;

/**
 * Schedule a render operation
 * @param {Function} renderFn - Function to execute
 */
export function scheduleRender(renderFn) {
    pendingRender = renderFn;

    if (rafId) return;

    rafId = requestAnimationFrame(() => {
        if (pendingRender) {
            pendingRender();
            pendingRender = null;
        }
        rafId = null;
    });
}

/**
 * Cancel pending render
 */
export function cancelPendingRender() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
    pendingRender = null;
}

/**
 * Clear canvas
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 */
export function clearCanvas(ctx) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/**
 * Create a temporary canvas for export
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 * @returns {Object} Object with canvas and context
 */
export function createExportCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    return { canvas, ctx };
}
