/**
 * Border Manager Module
 * Handles layout calculations for bordered images
 * 
 * V1.2.1: Reverted to full auto-fit logic
 * - Filling edges (where image naturally fits) = 0 initial border
 * - Adaptation edges = calculated border (mathematical fit)
 * - Removed 5% cap to avoid "ugly" narrow borders on large aspect ratio differences
 * - Breathing room adds equally to all sides
 * - Polaroid style: bottom = top × 1.3 (only when top/bottom are adaptation edges)
 */

import { parseRatio, clamp } from './utils.js';

// Output canvas base size (for social media)
const BASE_OUTPUT_SIZE = 1200;

// Polaroid style: bottom border is 1.3x of top
const POLAROID_BOTTOM_RATIO = 1.3;

/**
 * Calculate smart borders that auto-fit image to target ratio
 * V1.2.1 logic:
 * 1. Determine adaptation edges vs filling edges
 * 2. Adaptation edges gets FULL calculated border (mathematical fit)
 * 3. Breathing room adds equally to all sides
 * 4. Polaroid style applies to adaptation edges (top/bottom)
 * 
 * @param {HTMLImageElement} image - Source image
 * @param {string} targetRatio - Target aspect ratio (e.g., "4:5")
 * @param {number} breathingRoom - Additional padding on all sides (0-100)
 * @returns {Object} Calculated border values {top, right, bottom, left, adaptationAxis}
 */
export function calculateSmartBorders(image, targetRatio, breathingRoom = 0) {
    const ratio = parseRatio(targetRatio);

    // Image dimensions
    const imgWidth = image.width || image.naturalWidth;
    const imgHeight = image.height || image.naturalHeight;
    const imgRatio = imgWidth / imgHeight;

    // For original ratio, just add breathing room equally
    if (ratio.isOriginal) {
        return {
            top: breathingRoom,
            right: breathingRoom,
            bottom: Math.round(breathingRoom * POLAROID_BOTTOM_RATIO),
            left: breathingRoom,
            adaptationAxis: 'none'
        };
    }

    const targetRatioValue = ratio.width / ratio.height;

    // Determine canvas size
    let canvasWidth, canvasHeight;
    if (targetRatioValue >= 1) {
        canvasWidth = BASE_OUTPUT_SIZE;
        canvasHeight = Math.round(BASE_OUTPUT_SIZE / targetRatioValue);
    } else {
        canvasHeight = BASE_OUTPUT_SIZE;
        canvasWidth = Math.round(BASE_OUTPUT_SIZE * targetRatioValue);
    }

    // Determine which axis needs adaptation (padding)
    const isVerticalAdaptation = imgRatio > targetRatioValue;

    let fitWidth, fitHeight;
    let baseHorizontal, baseVertical;

    if (isVerticalAdaptation) {
        // Image is wider than target - fills width, needs top/bottom padding
        fitWidth = canvasWidth;
        fitHeight = canvasWidth / imgRatio;

        baseHorizontal = 0;  // Filling edge = 0
        baseVertical = (canvasHeight - fitHeight) / 2;  // Adaptation edge (full mathematical fit)
    } else {
        // Image is taller than target - fills height, needs left/right padding
        fitHeight = canvasHeight;
        fitWidth = canvasHeight * imgRatio;

        baseHorizontal = (canvasWidth - fitWidth) / 2;  // Adaptation edge (full mathematical fit)
        baseVertical = 0;  // Filling edge = 0
    }

    // Calculate final borders
    let topBorder, bottomBorder, leftBorder, rightBorder;

    if (isVerticalAdaptation) {
        // Top/Bottom are adaptation edges - apply polaroid style
        const totalVertical = baseVertical * 2;
        const polaroidTop = totalVertical / (1 + POLAROID_BOTTOM_RATIO);
        const polaroidBottom = totalVertical - polaroidTop;

        topBorder = Math.round(polaroidTop + breathingRoom);
        bottomBorder = Math.round(polaroidBottom + breathingRoom * POLAROID_BOTTOM_RATIO);
        leftBorder = breathingRoom;  // Filling edge: only breathing room
        rightBorder = breathingRoom;  // Filling edge: only breathing room
    } else {
        // Left/Right are adaptation edges - no polaroid style for horizontal
        leftBorder = Math.round(baseHorizontal + breathingRoom);
        rightBorder = Math.round(baseHorizontal + breathingRoom);
        topBorder = breathingRoom;  // Filling edge: only breathing room
        bottomBorder = Math.round(breathingRoom * POLAROID_BOTTOM_RATIO);  // Still apply slight polaroid feel
    }

    return {
        top: Math.max(0, topBorder),
        right: Math.max(0, rightBorder),
        bottom: Math.max(0, bottomBorder),
        left: Math.max(0, leftBorder),
        adaptationAxis: isVerticalAdaptation ? 'vertical' : 'horizontal'
    };
}

/**
 * Calculate the complete layout for rendering
 * @param {HTMLImageElement} image - Source image
 * @param {Object} options - Layout options
 * @param {string} options.targetRatio - Target aspect ratio (e.g., "4:5")
 * @param {Object} options.borders - Border sizes {top, right, bottom, left}
 * @param {string} options.borderColor - Border color
 * @returns {Object} Complete layout parameters
 */
export function calculateLayout(image, options) {
    const { targetRatio, borders, borderColor } = options;
    const ratio = parseRatio(targetRatio);

    // Image dimensions
    const imgWidth = image.width || image.naturalWidth;
    const imgHeight = image.height || image.naturalHeight;
    const imgRatio = imgWidth / imgHeight;

    let canvasWidth, canvasHeight;
    let imageX, imageY, imageWidth, imageHeight;

    if (ratio.isOriginal) {
        // Original ratio: just add borders to the image
        canvasWidth = imgWidth + borders.left + borders.right;
        canvasHeight = imgHeight + borders.top + borders.bottom;
        imageWidth = imgWidth;
        imageHeight = imgHeight;
        imageX = borders.left;
        imageY = borders.top;
    } else {
        // Target ratio mode
        const targetRatioValue = ratio.width / ratio.height;

        // Determine base size (use a reasonable output size)
        // We want the final image to be a practical size for social media
        const baseSize = 1200; // Base dimension

        if (targetRatioValue >= 1) {
            // Landscape or square
            canvasWidth = baseSize;
            canvasHeight = Math.round(baseSize / targetRatioValue);
        } else {
            // Portrait
            canvasHeight = baseSize;
            canvasWidth = Math.round(baseSize * targetRatioValue);
        }

        // Calculate available space for the image
        const availableWidth = canvasWidth - borders.left - borders.right;
        const availableHeight = canvasHeight - borders.top - borders.bottom;

        // Ensure we have positive space
        if (availableWidth <= 0 || availableHeight <= 0) {
            // Border too large, reduce proportionally
            const minSpace = 100; // Minimum image size
            const scaleW = (canvasWidth - minSpace) / (borders.left + borders.right);
            const scaleH = (canvasHeight - minSpace) / (borders.top + borders.bottom);
            const scale = Math.min(scaleW, scaleH, 1);

            const adjustedBorders = {
                top: Math.round(borders.top * scale),
                right: Math.round(borders.right * scale),
                bottom: Math.round(borders.bottom * scale),
                left: Math.round(borders.left * scale)
            };

            return calculateLayout(image, {
                targetRatio,
                borders: adjustedBorders,
                borderColor
            });
        }

        // Calculate image size to fit in available space while maintaining aspect ratio
        const fit = fitImageToSpace(
            imgWidth,
            imgHeight,
            availableWidth,
            availableHeight
        );

        imageWidth = fit.width;
        imageHeight = fit.height;

        // Center the image in the available space
        imageX = borders.left + (availableWidth - imageWidth) / 2;
        imageY = borders.top + (availableHeight - imageHeight) / 2;
    }

    return {
        canvasWidth: Math.round(canvasWidth),
        canvasHeight: Math.round(canvasHeight),
        imageX: Math.round(imageX),
        imageY: Math.round(imageY),
        imageWidth: Math.round(imageWidth),
        imageHeight: Math.round(imageHeight),
        borderColor
    };
}

/**
 * Fit image dimensions to available space while maintaining aspect ratio
 * @param {number} imgWidth - Original image width
 * @param {number} imgHeight - Original image height
 * @param {number} maxWidth - Available width
 * @param {number} maxHeight - Available height
 * @returns {Object} Fitted dimensions {width, height}
 */
function fitImageToSpace(imgWidth, imgHeight, maxWidth, maxHeight) {
    const imgRatio = imgWidth / imgHeight;
    const spaceRatio = maxWidth / maxHeight;

    let width, height;

    if (imgRatio > spaceRatio) {
        // Image is wider than space - fit to width
        width = maxWidth;
        height = maxWidth / imgRatio;
    } else {
        // Image is taller than space - fit to height
        height = maxHeight;
        width = maxHeight * imgRatio;
    }

    return { width, height };
}

/**
 * Calculate preview layout (scaled for display)
 * @param {Object} layout - Full size layout
 * @param {number} maxPreviewSize - Maximum preview dimension
 * @returns {Object} Scaled layout for preview
 */
export function calculatePreviewLayout(layout, maxPreviewSize = 600) {
    const scale = Math.min(
        maxPreviewSize / layout.canvasWidth,
        maxPreviewSize / layout.canvasHeight,
        1 // Don't scale up
    );

    return {
        canvasWidth: Math.round(layout.canvasWidth * scale),
        canvasHeight: Math.round(layout.canvasHeight * scale),
        imageX: Math.round(layout.imageX * scale),
        imageY: Math.round(layout.imageY * scale),
        imageWidth: Math.round(layout.imageWidth * scale),
        imageHeight: Math.round(layout.imageHeight * scale),
        borderColor: layout.borderColor,
        scale
    };
}

/**
 * Validate border values
 * @param {Object} borders - Border values to validate
 * @returns {Object} Validated border values
 */
export function validateBorders(borders) {
    return {
        top: clamp(parseInt(borders.top) || 0, 0, 500),
        right: clamp(parseInt(borders.right) || 0, 0, 500),
        bottom: clamp(parseInt(borders.bottom) || 0, 0, 500),
        left: clamp(parseInt(borders.left) || 0, 0, 500)
    };
}

/**
 * Check if border configuration is valid for given canvas size
 * @param {Object} borders - Border configuration
 * @param {number} canvasWidth - Canvas width
 * @param {number} canvasHeight - Canvas height
 * @returns {boolean} True if valid
 */
export function isBorderValid(borders, canvasWidth, canvasHeight) {
    const minImageSize = 50;
    const availableWidth = canvasWidth - borders.left - borders.right;
    const availableHeight = canvasHeight - borders.top - borders.bottom;

    return availableWidth >= minImageSize && availableHeight >= minImageSize;
}
