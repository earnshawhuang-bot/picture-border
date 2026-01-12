/**
 * Main Application Entry Point
 * Picture Border App
 * 
 * V1.1: Smart border logic + Simplified UI
 */

import { validateFile, loadImage, getImageMetadata } from './imageProcessor.js';
import { calculateLayout, calculatePreviewLayout, validateBorders, calculateSmartBorders } from './borderManager.js';
import { initCanvas, render, scheduleRender } from './renderer.js';
import { exportImage } from './exporter.js';
import { debounce, showToast, COLOR_PRESETS, formatFileSize } from './utils.js';

// ============================================
// Application State
// ============================================

const state = {
    // Image data
    originalImage: null,
    imageMetadata: null,

    // V1.1: Smart border mode
    smartMode: true,  // Use smart border calculation
    breathingRoom: 30, // 0-100 breathing room value

    // Border configuration (for advanced manual mode)
    borders: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0
    },

    // Other settings
    borderColor: '#ffffff',
    targetRatio: '1:1',

    // UI state
    isProcessing: false,
    advancedOpen: false,
    moreRatiosOpen: false
};

// Canvas context
let ctx = null;

// ============================================
// DOM Elements
// ============================================

const elements = {
    // Upload
    uploadZone: null,
    fileInput: null,

    // Canvas
    previewCanvas: null,
    previewPlaceholder: null,

    // Controls
    ratioBtns: null,
    showMoreRatios: null,
    moreRatios: null,

    // V1.1: Breathing slider
    breathingSlider: null,
    breathingValue: null,

    // Advanced
    toggleAdvanced: null,
    advancedOptions: null,
    colorBtns: null,
    customColorInput: null,
    borderInputTop: null,
    borderInputRight: null,
    borderInputBottom: null,
    borderInputLeft: null,

    // Export
    exportBtn: null
};

// ============================================
// Breathing Room Labels
// ============================================

const BREATHING_LABELS = {
    0: '无',
    10: '微小',
    30: '适中',
    50: '舒适',
    70: '宽松',
    100: '极大'
};

function getBreathingLabel(value) {
    const keys = Object.keys(BREATHING_LABELS).map(Number).sort((a, b) => a - b);
    let closest = keys[0];
    for (const key of keys) {
        if (Math.abs(value - key) < Math.abs(value - closest)) {
            closest = key;
        }
    }
    return BREATHING_LABELS[closest];
}

// ============================================
// Initialization
// ============================================

function init() {
    // Cache DOM elements
    cacheElements();

    // Initialize canvas
    ctx = initCanvas(elements.previewCanvas);

    // Attach event listeners
    attachEventListeners();

    console.log('Picture Border App v1.1 initialized');
}

function cacheElements() {
    elements.uploadZone = document.getElementById('upload-zone');
    elements.fileInput = document.getElementById('file-input');
    elements.previewCanvas = document.getElementById('preview-canvas');
    elements.previewPlaceholder = document.getElementById('preview-placeholder');

    elements.ratioBtns = document.querySelectorAll('.ratio-btn[data-ratio]');
    elements.showMoreRatios = document.getElementById('show-more-ratios');
    elements.moreRatios = document.getElementById('more-ratios');

    // V1.1: Breathing slider
    elements.breathingSlider = document.getElementById('breathing-slider');
    elements.breathingValue = document.getElementById('breathing-value');

    // Advanced
    elements.toggleAdvanced = document.getElementById('toggle-advanced');
    elements.advancedOptions = document.getElementById('advanced-options');
    elements.colorBtns = document.querySelectorAll('.color-btn');
    elements.customColorInput = document.getElementById('custom-color');
    elements.borderInputTop = document.getElementById('border-top');
    elements.borderInputRight = document.getElementById('border-right');
    elements.borderInputBottom = document.getElementById('border-bottom');
    elements.borderInputLeft = document.getElementById('border-left');

    elements.exportBtn = document.getElementById('export-btn');
}

function attachEventListeners() {
    // File upload
    elements.fileInput.addEventListener('change', handleFileSelect);
    elements.uploadZone.addEventListener('click', () => elements.fileInput.click());

    // Note: previewPlaceholder click is handled via onclick in HTML

    // Drag and drop
    elements.uploadZone.addEventListener('dragover', handleDragOver);
    elements.uploadZone.addEventListener('dragleave', handleDragLeave);
    elements.uploadZone.addEventListener('drop', handleDrop);

    // Ratio selection
    elements.ratioBtns.forEach(btn => {
        btn.addEventListener('click', () => handleRatioChange(btn));
    });

    // Show more ratios
    if (elements.showMoreRatios) {
        elements.showMoreRatios.addEventListener('click', handleToggleMoreRatios);
    }

    // V1.1: Breathing slider
    if (elements.breathingSlider) {
        elements.breathingSlider.addEventListener('input', handleBreathingChange);
    }

    // Advanced toggle
    if (elements.toggleAdvanced) {
        elements.toggleAdvanced.addEventListener('click', handleToggleAdvanced);
    }

    // Color selection
    elements.colorBtns.forEach(btn => {
        btn.addEventListener('click', () => handleColorChange(btn));
    });
    if (elements.customColorInput) {
        elements.customColorInput.addEventListener('input', handleCustomColorChange);
    }

    // Manual border inputs (advanced)
    const borderInputs = [
        elements.borderInputTop,
        elements.borderInputRight,
        elements.borderInputBottom,
        elements.borderInputLeft
    ].filter(Boolean);
    borderInputs.forEach(input => {
        input.addEventListener('input', debounce(handleBorderInputChange, 100));
    });

    // Shadow toggle button (mobile)
    const shadowBtn = document.getElementById('shadow-btn');
    if (shadowBtn) {
        shadowBtn.addEventListener('click', () => {
            shadowBtn.classList.toggle('active');
            // Sync with the checkbox in advanced options
            const shadowToggle = document.getElementById('shadow-toggle');
            if (shadowToggle) {
                shadowToggle.checked = shadowBtn.classList.contains('active');
            }
        });
    }

    // Export
    elements.exportBtn.addEventListener('click', handleExport);
}

// ============================================
// File Upload Handlers
// ============================================

async function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        await processFile(file);
    }
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.uploadZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.uploadZone.classList.remove('drag-over');
}

async function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.uploadZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        await processFile(files[0]);
    }
}

async function processFile(file) {
    try {
        // Validate file
        validateFile(file);

        // Show loading state
        showToast('正在加载图片...', 'info');

        // Load image
        const img = await loadImage(file);

        // Store image and metadata
        state.originalImage = img;
        state.imageMetadata = getImageMetadata(file, img);

        // Update UI
        updateUploadZone(file);
        showPreview();
        enableExport();

        // V1.1: Magic moment - auto apply smart border
        applySmartBorder();

        // Render preview
        renderPreview();

        showToast('✨ 边框已自动添加', 'success');
    } catch (error) {
        showToast(error.message, 'error');
        console.error('File processing error:', error);
    }
}

function updateUploadZone(file) {
    const zone = elements.uploadZone;
    zone.classList.add('has-image');

    // Create thumbnail preview
    const reader = new FileReader();
    reader.onload = (e) => {
        zone.innerHTML = `
      <div class="thumbnail-container">
        <img src="${e.target.result}" alt="预览" class="thumbnail">
        <div class="file-info">
          <div class="file-name">${file.name}</div>
          <div class="file-size">${formatFileSize(file.size)} · ${state.originalImage.width}×${state.originalImage.height}</div>
        </div>
        <button class="change-image-btn">更换</button>
      </div>
    `;

        // Re-attach click handler for change button
        zone.querySelector('.change-image-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            elements.fileInput.click();
        });
    };
    reader.readAsDataURL(file);
}

function showPreview() {
    elements.previewPlaceholder.style.display = 'none';
    elements.previewCanvas.style.display = 'block';
}

function enableExport() {
    elements.exportBtn.disabled = false;
}

// ============================================
// V1.1: Smart Border Logic
// ============================================

function applySmartBorder() {
    if (!state.originalImage) return;

    // Calculate smart borders
    const smartBorders = calculateSmartBorders(
        state.originalImage,
        state.targetRatio,
        state.breathingRoom
    );

    // Update state
    state.borders = {
        top: smartBorders.top,
        right: smartBorders.right,
        bottom: smartBorders.bottom,
        left: smartBorders.left
    };

    // Update advanced inputs to reflect calculated values
    if (elements.borderInputTop) elements.borderInputTop.value = smartBorders.top;
    if (elements.borderInputRight) elements.borderInputRight.value = smartBorders.right;
    if (elements.borderInputBottom) elements.borderInputBottom.value = smartBorders.bottom;
    if (elements.borderInputLeft) elements.borderInputLeft.value = smartBorders.left;
}

// ============================================
// Ratio Handlers
// ============================================

function handleRatioChange(btn) {
    const ratio = btn.dataset.ratio;
    if (!ratio) return;

    // Update active state
    elements.ratioBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update state
    state.targetRatio = ratio;

    // Re-apply smart border with new ratio
    if (state.smartMode && state.originalImage) {
        applySmartBorder();
    }

    // Re-render
    renderPreview();
}

function handleToggleMoreRatios() {
    state.moreRatiosOpen = !state.moreRatiosOpen;

    if (elements.moreRatios) {
        elements.moreRatios.style.display = state.moreRatiosOpen ? 'grid' : 'none';
    }

    // Update button text
    const btn = elements.showMoreRatios;
    const label = btn.querySelector('.ratio-label');
    if (label) {
        label.textContent = state.moreRatiosOpen ? '收起' : '更多';
    }
}

// ============================================
// V1.1: Breathing Slider Handler
// ============================================

function handleBreathingChange(e) {
    const value = parseInt(e.target.value);
    state.breathingRoom = value;

    // Update label
    if (elements.breathingValue) {
        elements.breathingValue.textContent = getBreathingLabel(value);
    }

    // Re-apply smart border
    if (state.smartMode && state.originalImage) {
        applySmartBorder();
    }

    // Re-render
    scheduleRender(() => renderPreview());
}

// ============================================
// Advanced Section Handlers
// ============================================

function handleToggleAdvanced() {
    state.advancedOpen = !state.advancedOpen;

    if (elements.advancedOptions) {
        elements.advancedOptions.style.display = state.advancedOpen ? 'block' : 'none';
    }

    if (elements.toggleAdvanced) {
        elements.toggleAdvanced.classList.toggle('open', state.advancedOpen);
    }
}

function handleColorChange(btn) {
    // Update active state
    elements.colorBtns.forEach(b => b.classList.remove('active'));
    document.querySelector('.color-picker-btn')?.classList.remove('active');
    btn.classList.add('active');

    // Update state
    const colorName = btn.dataset.color;
    state.borderColor = COLOR_PRESETS[colorName];

    // Re-render
    renderPreview();
}

function handleCustomColorChange(e) {
    // Deselect preset buttons
    elements.colorBtns.forEach(b => b.classList.remove('active'));
    document.querySelector('.color-picker-btn').classList.add('active');

    // Update state
    state.borderColor = e.target.value;

    // Re-render
    scheduleRender(() => renderPreview());
}

function handleBorderInputChange(e) {
    const side = e.target.id.replace('border-', '');
    const value = parseInt(e.target.value) || 0;

    state.borders[side] = Math.max(0, Math.min(500, value));

    // Switch to manual mode when user manually adjusts
    state.smartMode = false;

    renderPreview();
}

// ============================================
// Render
// ============================================

function renderPreview() {
    if (!state.originalImage) return;

    // Validate borders
    const validBorders = validateBorders(state.borders);

    // Calculate layout
    const fullLayout = calculateLayout(state.originalImage, {
        targetRatio: state.targetRatio,
        borders: validBorders,
        borderColor: state.borderColor
    });

    // Calculate preview layout (scaled for display)
    const previewArea = elements.previewCanvas.parentElement;
    const maxPreviewSize = Math.min(
        previewArea.clientWidth - 40,
        previewArea.clientHeight - 40,
        800
    );

    const previewLayout = calculatePreviewLayout(fullLayout, maxPreviewSize);

    // Render
    render(ctx, state.originalImage, previewLayout);
}

// ============================================
// Export Handler
// ============================================

async function handleExport() {
    if (!state.originalImage) {
        showToast('请先上传图片', 'error');
        return;
    }

    if (state.isProcessing) return;

    try {
        state.isProcessing = true;

        // Update button state
        const btn = elements.exportBtn;
        const originalContent = btn.innerHTML;
        btn.innerHTML = '<div class="spinner"></div><span>处理中...</span>';
        btn.disabled = true;

        // Validate borders
        const validBorders = validateBorders(state.borders);

        // Check shadow toggle (checkbox or mobile button)
        const shadowToggle = document.getElementById('shadow-toggle');
        const shadowBtn = document.getElementById('shadow-btn');
        const addShadow = shadowToggle ? shadowToggle.checked :
            (shadowBtn ? shadowBtn.classList.contains('active') : true);

        // Export
        await exportImage(state.originalImage, {
            targetRatio: state.targetRatio,
            borders: validBorders,
            borderColor: state.borderColor,
            filename: state.imageMetadata?.name || 'image.jpg',
            quality: 0.95,
            addShadow: addShadow
        });

        showToast('图片已保存到下载文件夹', 'success');

        // Restore button
        btn.innerHTML = originalContent;
        btn.disabled = false;
    } catch (error) {
        showToast('导出失败: ' + error.message, 'error');
        console.error('Export error:', error);

        // Restore button on error
        elements.exportBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      <span>导出图片</span>
    `;
        elements.exportBtn.disabled = false;
    } finally {
        state.isProcessing = false;
    }
}

// ============================================
// Window Resize Handler
// ============================================

window.addEventListener('resize', debounce(() => {
    if (state.originalImage) {
        renderPreview();
    }
}, 200));

// ============================================
// Start Application
// ============================================

document.addEventListener('DOMContentLoaded', init);
