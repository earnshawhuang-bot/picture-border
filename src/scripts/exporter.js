/**
 * Export Handler Module
 * Handles image export functionality
 */

import { createExportCanvas, renderHighQuality } from './renderer.js';
import { calculateLayout } from './borderManager.js';
import { generateOutputFilename } from './imageProcessor.js';

/**
 * Export image to file
 * @param {HTMLImageElement} originalImage - Original source image
 * @param {Object} options - Export options
 * @param {string} options.targetRatio - Target aspect ratio
 * @param {Object} options.borders - Border configuration
 * @param {string} options.borderColor - Border color
 * @param {string} options.filename - Original filename
 * @param {number} options.quality - JPEG quality (0-1)
 * @param {boolean} options.addShadow - Whether to add floating shadow
 * @returns {Promise<void>}
 */
export async function exportImage(originalImage, options) {
    const {
        targetRatio,
        borders,
        borderColor,
        filename = 'image.jpg',
        quality = 0.95,
        addShadow = true
    } = options;

    // Calculate full-size layout (not preview scale)
    const layout = calculateLayout(originalImage, {
        targetRatio,
        borders,
        borderColor
    });

    // Create export canvas
    const { canvas, ctx } = createExportCanvas(
        layout.canvasWidth,
        layout.canvasHeight
    );

    // Render at full quality with optional shadow
    renderHighQuality(ctx, originalImage, layout, { addShadow });

    // Convert to blob and download (PNG for lossless quality)
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('无法生成图片'));
                    return;
                }

                // Create download link
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = generateOutputFilename(filename).replace('.jpg', '.png');

                // Trigger download
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                // Cleanup - wait 10 seconds before revoking to ensure download completes
                setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 10000);

                resolve();
            },
            'image/png'  // PNG for lossless quality
        );
    });
}

/**
 * Export as PNG (for transparency support in future)
 * @param {HTMLImageElement} originalImage - Original source image
 * @param {Object} options - Export options
 * @returns {Promise<void>}
 */
export async function exportAsPng(originalImage, options) {
    const {
        targetRatio,
        borders,
        borderColor,
        filename = 'image.png'
    } = options;

    const layout = calculateLayout(originalImage, {
        targetRatio,
        borders,
        borderColor
    });

    const { canvas, ctx } = createExportCanvas(
        layout.canvasWidth,
        layout.canvasHeight
    );

    renderHighQuality(ctx, originalImage, layout);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('无法生成图片'));
                    return;
                }

                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename.replace(/\.[^/.]+$/, '') + '_bordered.png';

                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                setTimeout(() => URL.revokeObjectURL(url), 100);
                resolve();
            },
            'image/png'
        );
    });
}

/**
 * Get export preview data URL
 * @param {HTMLImageElement} originalImage - Original source image
 * @param {Object} options - Export options
 * @returns {string} Data URL
 */
export function getExportPreview(originalImage, options) {
    const {
        targetRatio,
        borders,
        borderColor
    } = options;

    const layout = calculateLayout(originalImage, {
        targetRatio,
        borders,
        borderColor
    });

    const { canvas, ctx } = createExportCanvas(
        layout.canvasWidth,
        layout.canvasHeight
    );

    renderHighQuality(ctx, originalImage, layout);

    return canvas.toDataURL('image/jpeg', 0.9);
}
