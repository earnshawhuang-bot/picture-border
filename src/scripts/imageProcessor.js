/**
 * Image Processor Module
 * Handles image upload, validation, and preprocessing
 */

import { formatFileSize, showToast } from './utils.js';

// Maximum file size (20MB)
const MAX_FILE_SIZE = 20 * 1024 * 1024;

// Maximum image dimension (to prevent memory issues)
const MAX_DIMENSION = 8000;

// Supported file types
const SUPPORTED_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic'
];

/**
 * Validate uploaded file
 * @param {File} file - File to validate
 * @throws {Error} If file is invalid
 */
export function validateFile(file) {
    // Check if file exists
    if (!file) {
        throw new Error('请选择一个文件');
    }

    // Check file type
    if (!SUPPORTED_TYPES.includes(file.type)) {
        throw new Error(`不支持的文件格式。请上传 JPG、PNG、WebP 或 HEIC 格式的图片。`);
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
        throw new Error(`文件过大（${formatFileSize(file.size)}）。请选择小于 20MB 的图片。`);
    }

    return true;
}

/**
 * Load image from file
 * @param {File} file - Image file
 * @returns {Promise<HTMLImageElement>} Loaded image element
 */
export function loadImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();

            img.onload = () => {
                // Validate image dimensions
                if (img.width > MAX_DIMENSION || img.height > MAX_DIMENSION) {
                    // We'll handle large images by scaling during render
                    console.warn(`Large image detected: ${img.width}x${img.height}`);
                }

                resolve(img);
            };

            img.onerror = () => {
                reject(new Error('无法加载图片，请确保文件未损坏'));
            };

            img.src = e.target.result;
        };

        reader.onerror = () => {
            reject(new Error('读取文件时出错'));
        };

        reader.readAsDataURL(file);
    });
}

/**
 * Get image metadata
 * @param {File} file - Image file
 * @param {HTMLImageElement} img - Loaded image
 * @returns {Object} Image metadata
 */
export function getImageMetadata(file, img) {
    return {
        name: file.name,
        size: file.size,
        type: file.type,
        width: img.width,
        height: img.height,
        aspectRatio: img.width / img.height
    };
}

/**
 * Create optimized image for rendering
 * If image is too large, scale it down for preview
 * @param {HTMLImageElement} img - Original image
 * @param {number} maxSize - Maximum dimension for preview
 * @returns {HTMLCanvasElement} Canvas with optimized image
 */
export function optimizeForPreview(img, maxSize = 2000) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const { width, height } = img;

    // Check if optimization is needed
    if (width <= maxSize && height <= maxSize) {
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0);
        return canvas;
    }

    // Calculate scaled dimensions
    const scale = maxSize / Math.max(width, height);
    const scaledWidth = Math.floor(width * scale);
    const scaledHeight = Math.floor(height * scale);

    canvas.width = scaledWidth;
    canvas.height = scaledHeight;

    // Use high quality scaling
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(img, 0, 0, scaledWidth, scaledHeight);

    return canvas;
}

/**
 * Extract file extension from filename
 * @param {string} filename - File name
 * @returns {string} File extension
 */
export function getFileExtension(filename) {
    return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2);
}

/**
 * Generate output filename
 * @param {string} originalName - Original file name
 * @param {string} suffix - Suffix to add
 * @returns {string} New filename
 */
export function generateOutputFilename(originalName, suffix = '_bordered') {
    // Extract base name, defaulting to 'image' if invalid
    let baseName = 'image';

    if (originalName && typeof originalName === 'string') {
        const lastDot = originalName.lastIndexOf('.');
        if (lastDot !== -1) {
            baseName = originalName.slice(0, lastDot);
        } else {
            baseName = originalName;
        }
    }

    // Sanitize filename (remove potentially problematic characters)
    // Keep alphanumeric, Chinese chars, dashes, underscores, and spaces
    baseName = baseName.replace(/[^\u4e00-\u9fa5a-zA-Z0-9\s\-_]/g, '');

    // Add timestamp to ensure uniqueness
    const timestamp = new Date().getTime().toString().slice(-4);

    return `${baseName}${suffix}_${timestamp}.png`;
}
