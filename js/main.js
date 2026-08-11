/* ==========================================================================
   PDF to Sheets Studio - High Performance Multi-File Logic & Engine
   ========================================================================== */

(function () {
    'use strict';

    // --------------------------------------------------------------------------
    // 1. Global Application State
    // --------------------------------------------------------------------------
    const state = {
        files: [], // Array of { id, name, size, totalPages, pages: [] }
        masterPages: [], // Combined array of all pages from all files
        pdfAspectRatio: 1.778, // Default 16:9 widescreen slides
        zoomLevel: 100,
        activeView: 'sheets', // 'sheets' | 'grid'
        hoverZoomEnabled: true,
        highContrastEnabled: false,
        config: {
            layoutMode: 'auto-fill', // 'auto-fill' | 'fixed-grid' | 'fixed-count'
            columns: 2,
            rows: 5,
            itemsPerSheet: 'auto',
            gap: 4, // px
            margin: 6, // mm
            paperSize: 'a4',
            orientation: 'portrait',
            borderStyle: 'thin',
            centerVertical: true,
            showPageNum: true
        }
    };

    let fileIdCounter = 0;
    let renderTimer = null;

    // --------------------------------------------------------------------------
    // 2. DOM Elements Cache
    // --------------------------------------------------------------------------
    const elements = {
        dropzone: document.getElementById('dropzone'),
        fileInput: document.getElementById('upload-pdf'),
        btnAddMoreFiles: document.getElementById('btn-add-more-files'),
        fileListContainer: document.getElementById('file-list-container'),
        fileList: document.getElementById('file-list'),
        fileCountBadge: document.getElementById('file-count-badge'),
        btnClearAllFiles: document.getElementById('btn-clear-all-files'),
        
        statusPill: document.getElementById('status-pill'),
        statusDot: document.querySelector('.status-dot'),
        statusText: document.getElementById('status-text'),
        themeToggle: document.getElementById('theme-toggle'),
        
        // Legibility Estimator
        legibilityCard: document.getElementById('legibility-card'),
        legibilityBadge: document.getElementById('legibility-badge'),
        legibilityBadgeText: document.getElementById('legibility-badge-text'),
        legibilityGaugeFill: document.getElementById('legibility-gauge-fill'),
        dimenSizeText: document.getElementById('dimen-size-text'),
        dimenPpiText: document.getElementById('dimen-ppi-text'),
        legibilityAdvice: document.getElementById('legibility-advice'),
        
        // Mobile Elements
        btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
        btnCloseSidebar: document.getElementById('btn-close-sidebar'),
        sidebarBackdrop: document.getElementById('sidebar-backdrop'),
        sidebar: document.getElementById('sidebar'),
        mobileBtnSettings: document.getElementById('mobile-btn-settings'),
        mobileBtnUpload: document.getElementById('mobile-btn-upload'),
        mobileBtnDownload: document.getElementById('mobile-btn-download'),
        mobileBtnPrint: document.getElementById('mobile-btn-print'),
        btnResetSettings: document.getElementById('btn-reset-settings'),
        
        // Control Inputs
        selectLayoutMode: document.getElementById('select-layout-mode'),
        inputColumns: document.getElementById('input-columns'),
        valColumns: document.getElementById('val-columns'),
        groupRows: document.getElementById('group-rows'),
        inputRows: document.getElementById('input-rows'),
        valRows: document.getElementById('val-rows'),
        groupItemsPerSheet: document.getElementById('group-items-per-sheet'),
        selectItemsPerSheet: document.getElementById('select-items-per-sheet'),
        
        inputGap: document.getElementById('input-gap'),
        valGap: document.getElementById('val-gap'),
        inputMargin: document.getElementById('input-margin'),
        valMargin: document.getElementById('val-margin'),
        selectPaperSize: document.getElementById('select-paper-size'),
        selectOrientation: document.getElementById('select-orientation'),
        selectBorderStyle: document.getElementById('select-border-style'),
        chkHighContrast: document.getElementById('chk-high-contrast'),
        chkHoverZoom: document.getElementById('chk-hover-zoom'),
        chkCenterVertical: document.getElementById('chk-center-vertical'),
        chkShowPageNum: document.getElementById('chk-show-pagenum'),
        presetBtns: document.querySelectorAll('.btn-preset'),
        
        // Toolbar & Workspace
        btnRealScale: document.getElementById('btn-real-scale'),
        tabSheetsView: document.getElementById('tab-sheets-view'),
        tabGridView: document.getElementById('tab-grid-view'),
        totalSheetsVal: document.getElementById('total-sheets-val'),
        itemsPerSheetInfo: document.getElementById('items-per-sheet-info'),
        btnZoomOut: document.getElementById('btn-zoom-out'),
        btnZoomIn: document.getElementById('btn-zoom-in'),
        zoomLevelText: document.getElementById('zoom-level'),
        btnDownloadPdf: document.getElementById('btn-download-pdf'),
        printBtn: document.getElementById('print-btn'),
        
        progressContainer: document.getElementById('progress-container'),
        progressStatusText: document.getElementById('progress-status-text'),
        progressPercentText: document.getElementById('progress-percent-text'),
        progressFill: document.getElementById('progress-fill'),
        
        emptyState: document.getElementById('empty-state'),
        displayContainer: document.getElementById('display-container'),
        pdfDisplay: document.getElementById('pdf-display'),
        
        // Magnifier & Modal
        magnifierLens: document.getElementById('magnifier-lens'),
        magnifierCanvas: document.getElementById('magnifier-canvas'),
        magnifierTag: document.getElementById('magnifier-tag'),
        
        modalRealScale: document.getElementById('modal-real-scale'),
        realScaleBox: document.getElementById('real-scale-box'),
        realScaleMeta: document.getElementById('real-scale-meta'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        btnModalCloseAction: document.getElementById('btn-modal-close-action')
    };

    // Storage Key for LocalStorage Persistence
    const STORAGE_KEY = 'pdf_to_sheets_config_v1';

    // Paper size dimensions in millimeters
    const PAPER_MM = {
        a4: { w: 210, h: 297 },
        letter: { w: 215.9, h: 279.4 },
        a3: { w: 297, h: 420 },
        legal: { w: 215.9, h: 355.6 }
    };

    // --------------------------------------------------------------------------
    // 3. Initialization
    // --------------------------------------------------------------------------
    function init() {
        loadSettings();
        bindEvents();
        updateThemeIcon();
        syncControlsVisibility();
    }

    // --------------------------------------------------------------------------
    // 4. Event Listeners
    // --------------------------------------------------------------------------
    function bindEvents() {
        // Mobile Sidebar Drawer Events
        if (elements.btnToggleSidebar) {
            elements.btnToggleSidebar.addEventListener('click', toggleSidebarDrawer);
        }
        if (elements.btnCloseSidebar) {
            elements.btnCloseSidebar.addEventListener('click', closeSidebarDrawer);
        }
        if (elements.sidebarBackdrop) {
            elements.sidebarBackdrop.addEventListener('click', closeSidebarDrawer);
        }

        // Keyboard ESC to close drawer
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeSidebarDrawer();
                closeRealScaleModal();
            }
        });

        // Mobile Floating Action Bar
        if (elements.mobileBtnSettings) {
            elements.mobileBtnSettings.addEventListener('click', toggleSidebarDrawer);
        }
        if (elements.mobileBtnUpload) {
            elements.mobileBtnUpload.addEventListener('click', () => {
                elements.fileInput.click();
            });
        }
        if (elements.mobileBtnDownload) {
            elements.mobileBtnDownload.addEventListener('click', downloadDirectPDF);
        }
        if (elements.mobileBtnPrint) {
            elements.mobileBtnPrint.addEventListener('click', handlePrint);
        }
        if (elements.btnResetSettings) {
            elements.btnResetSettings.addEventListener('click', resetSettings);
        }
        if (elements.btnDownloadPdf) {
            elements.btnDownloadPdf.addEventListener('click', downloadDirectPDF);
        }
        // File Upload Drag & Drop
        elements.fileInput.addEventListener('change', handleFileSelect);
        elements.btnAddMoreFiles.addEventListener('click', () => {
            elements.fileInput.click();
        });

        elements.dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            elements.dropzone.classList.add('dragover');
        });
        elements.dropzone.addEventListener('dragleave', () => {
            elements.dropzone.classList.remove('dragover');
        });
        elements.dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            elements.dropzone.classList.remove('dragover');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                processMultiplePDFs(Array.from(e.dataTransfer.files));
            }
        });

        elements.btnClearAllFiles.addEventListener('click', resetApp);

        // Theme Toggle
        elements.themeToggle.addEventListener('click', toggleTheme);

        // Layout Mode
        elements.selectLayoutMode.addEventListener('change', (e) => {
            state.config.layoutMode = e.target.value;
            syncControlsVisibility();
            queueRenderView();
        });

        // Control Inputs
        elements.inputColumns.addEventListener('input', (e) => {
            state.config.columns = parseInt(e.target.value, 10);
            elements.valColumns.textContent = state.config.columns;
            updateActivePresetBtn();
            queueRenderView();
        });

        elements.inputRows.addEventListener('input', (e) => {
            state.config.rows = parseInt(e.target.value, 10);
            elements.valRows.textContent = `${state.config.rows} แถว`;
            updateActivePresetBtn();
            queueRenderView();
        });

        elements.selectItemsPerSheet.addEventListener('change', (e) => {
            state.config.itemsPerSheet = e.target.value;
            queueRenderView();
        });

        elements.inputGap.addEventListener('input', (e) => {
            state.config.gap = parseInt(e.target.value, 10);
            elements.valGap.textContent = `${state.config.gap} px`;
            queueRenderView();
        });

        elements.inputMargin.addEventListener('input', (e) => {
            state.config.margin = parseInt(e.target.value, 10);
            elements.valMargin.textContent = `${state.config.margin} mm`;
            queueRenderView();
        });

        elements.selectPaperSize.addEventListener('change', (e) => {
            state.config.paperSize = e.target.value;
            queueRenderView();
        });

        elements.selectOrientation.addEventListener('change', (e) => {
            state.config.orientation = e.target.value;
            queueRenderView();
        });

        elements.selectBorderStyle.addEventListener('change', (e) => {
            state.config.borderStyle = e.target.value;
            queueRenderView();
        });

        elements.chkHighContrast.addEventListener('change', (e) => {
            state.highContrastEnabled = e.target.checked;
            elements.pdfDisplay.classList.toggle('high-contrast', state.highContrastEnabled);
        });

        elements.chkHoverZoom.addEventListener('change', (e) => {
            state.hoverZoomEnabled = e.target.checked;
        });

        elements.chkCenterVertical.addEventListener('change', (e) => {
            state.config.centerVertical = e.target.checked;
            queueRenderView();
        });

        elements.chkShowPageNum.addEventListener('change', (e) => {
            state.config.showPageNum = e.target.checked;
            queueRenderView();
        });

        // Presets
        elements.presetBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const preset = btn.getAttribute('data-preset');
                applyPreset(preset);
            });
        });

        // Tabs
        elements.tabSheetsView.addEventListener('click', () => {
            state.activeView = 'sheets';
            elements.tabSheetsView.classList.add('active');
            elements.tabGridView.classList.remove('active');
            elements.pdfDisplay.classList.remove('grid-view-mode');
            renderView();
        });

        elements.tabGridView.addEventListener('click', () => {
            state.activeView = 'grid';
            elements.tabGridView.classList.add('active');
            elements.tabSheetsView.classList.remove('active');
            elements.pdfDisplay.classList.add('grid-view-mode');
            renderView();
        });

        // Zoom
        elements.btnZoomIn.addEventListener('click', () => adjustZoom(10));
        elements.btnZoomOut.addEventListener('click', () => adjustZoom(-10));

        // Real Scale Modal
        elements.btnRealScale.addEventListener('click', openRealScaleModal);
        elements.btnCloseModal.addEventListener('click', closeRealScaleModal);
        elements.btnModalCloseAction.addEventListener('click', closeRealScaleModal);

        // Print
        elements.printBtn.addEventListener('click', handlePrint);
    }

    function syncControlsVisibility() {
        if (state.config.layoutMode === 'fixed-count') {
            elements.groupRows.classList.add('hidden');
            elements.groupItemsPerSheet.classList.remove('hidden');
        } else if (state.config.layoutMode === 'fixed-grid') {
            elements.groupRows.classList.remove('hidden');
            elements.groupItemsPerSheet.classList.add('hidden');
        } else {
            elements.groupRows.classList.remove('hidden');
            elements.groupItemsPerSheet.classList.add('hidden');
        }
    }

    // --------------------------------------------------------------------------
    // 5. Presets Handler
    // --------------------------------------------------------------------------
    function applyPreset(preset) {
        switch (preset) {
            case 'auto-max':
                state.config.layoutMode = 'auto-fill';
                state.config.columns = 2;
                break;
            case '2x4':
                state.config.layoutMode = 'fixed-grid';
                state.config.columns = 2;
                state.config.rows = 4;
                break;
            case '2x5':
                state.config.layoutMode = 'fixed-grid';
                state.config.columns = 2;
                state.config.rows = 5;
                break;
            case '3x5':
                state.config.layoutMode = 'fixed-grid';
                state.config.columns = 3;
                state.config.rows = 5;
                break;
            case '3x6':
                state.config.layoutMode = 'fixed-grid';
                state.config.columns = 3;
                state.config.rows = 6;
                break;
            case '3-col':
                state.config.layoutMode = 'auto-fill';
                state.config.columns = 3;
                break;
        }

        elements.selectLayoutMode.value = state.config.layoutMode;
        elements.inputColumns.value = state.config.columns;
        elements.valColumns.textContent = state.config.columns;
        elements.inputRows.value = state.config.rows;
        elements.valRows.textContent = `${state.config.rows} แถว`;

        elements.presetBtns.forEach((btn) => {
            if (btn.getAttribute('data-preset') === preset) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        syncControlsVisibility();
        renderView();
    }

    function updateActivePresetBtn() {
        elements.presetBtns.forEach((btn) => btn.classList.remove('active'));
    }

    // --------------------------------------------------------------------------
    // 6. PDF Multi-File Processing Engine
    // --------------------------------------------------------------------------
    function handleFileSelect(e) {
        if (e.target.files && e.target.files.length > 0) {
            processMultiplePDFs(Array.from(e.target.files));
        }
    }

    function processMultiplePDFs(fileList) {
        const validFiles = fileList.filter((f) => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
        if (validFiles.length === 0) {
            alert('กรุณาเลือกไฟล์ PDF ที่ถูกต้องเท่านั้น');
            return;
        }

        elements.emptyState.classList.add('hidden');
        elements.fileListContainer.classList.remove('hidden');
        elements.btnAddMoreFiles.classList.remove('hidden');

        updateStatus(true, `กำลังอ่าน ${validFiles.length} ไฟล์...`);
        showProgress(0, 'กำลังอ่านไฟล์ PDF...');

        let completedFiles = 0;

        function loadNextFile(index) {
            if (index >= validFiles.length) {
                // Done processing all files
                updateMasterPagesList();
                updateStatus(false, `พร้อมพิมพ์ (${state.masterPages.length} หน้าจาก ${state.files.length} ไฟล์)`);
                hideProgress();
                const isDisabled = state.masterPages.length === 0;
                elements.printBtn.disabled = isDisabled;
                if (elements.btnDownloadPdf) elements.btnDownloadPdf.disabled = isDisabled;
                if (elements.mobileBtnDownload) elements.mobileBtnDownload.disabled = isDisabled;
                if (elements.mobileBtnPrint) elements.mobileBtnPrint.disabled = isDisabled;
                renderFileList();
                renderView();
                return;
            }

            const file = validFiles[index];
            const fileId = ++fileIdCounter;
            const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2);

            const fileObj = {
                id: fileId,
                name: file.name,
                size: fileSizeMb,
                totalPages: 0,
                pages: []
            };

            const fileReader = new FileReader();
            fileReader.onload = function () {
                const arrayBufferCopy = this.result.slice(0);
                const typedArray = new Uint8Array(this.result);
                fileObj.arrayBuffer = arrayBufferCopy;

                pdfjsLib.getDocument(typedArray).promise.then((pdf) => {
                    fileObj.totalPages = pdf.numPages;
                    showProgress(
                        Math.round(((index + 0.5) / validFiles.length) * 100),
                        `กำลังเรนเดอร์ ${file.name} (${pdf.numPages} หน้า)...`
                    );

                    renderFilePages(pdf, fileObj).then(() => {
                        state.files.push(fileObj);
                        completedFiles++;
                        loadNextFile(index + 1);
                    });
                }).catch((err) => {
                    console.error('Error loading PDF file:', file.name, err);
                    loadNextFile(index + 1);
                });
            };
            fileReader.readAsArrayBuffer(file);
        }

        loadNextFile(0);
    }

    function renderFilePages(pdf, fileObj) {
        const total = pdf.numPages;
        let completed = 0;
        const CONCURRENCY_LIMIT = 4;
        let currentPageIndex = 1;

        return new Promise((resolve) => {
            function renderBatch() {
                if (completed >= total) {
                    resolve();
                    return;
                }

                const promises = [];
                while (promises.length < CONCURRENCY_LIMIT && currentPageIndex <= total) {
                    const pageNum = currentPageIndex;
                    currentPageIndex++;

                    const p = pdf.getPage(pageNum).then((page) => {
                        return renderSinglePageCanvas(page, pageNum, fileObj);
                    }).then((pageCanvasObj) => {
                        fileObj.pages[pageNum - 1] = pageCanvasObj;
                        completed++;
                    });

                    promises.push(p);
                }

                Promise.all(promises).then(() => {
                    renderBatch();
                });
            }

            renderBatch();
        });
    }

    function renderSinglePageCanvas(page, pageNum, fileObj) {
        // Render at 3.0 scale for Ultra-HD 300 DPI crisp text clarity
        const viewport = page.getViewport({ scale: 3.0 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';

        const renderContext = {
            canvasContext: context,
            viewport: viewport
        };

        return page.render(renderContext).promise.then(() => {
            return {
                fileId: fileObj.id,
                fileObj: fileObj,
                fileName: fileObj.name,
                pageNum: pageNum,
                canvas: canvas,
                width: viewport.width,
                height: viewport.height,
                aspectRatio: viewport.width / viewport.height,
                included: true
            };
        });
    }

    function updateMasterPagesList() {
        state.masterPages = [];
        let globalIndex = 1;

        state.files.forEach((file) => {
            file.pages.forEach((page) => {
                if (page) {
                    page.globalPageNum = globalIndex++;
                    state.masterPages.push(page);
                }
            });
        });

        if (state.masterPages[0]) {
            state.pdfAspectRatio = state.masterPages[0].aspectRatio;
        }
    }

    function renderFileList() {
        elements.fileList.innerHTML = '';
        elements.fileCountBadge.textContent = state.files.length;

        state.files.forEach((file, index) => {
            const item = document.createElement('div');
            item.className = 'file-list-item';

            item.innerHTML = `
                <div class="file-icon"><i class="fa-solid fa-file-pdf"></i></div>
                <div class="file-details">
                    <span class="file-name" title="${file.name}">${file.name}</span>
                    <span class="file-meta">${file.totalPages} หน้า • ${file.size} MB</span>
                </div>
                <div class="file-order-btns">
                    <button class="btn-mini btn-move-up" title="เลื่อนขึ้น"><i class="fa-solid fa-chevron-up"></i></button>
                    <button class="btn-mini btn-move-down" title="เลื่อนลง"><i class="fa-solid fa-chevron-down"></i></button>
                </div>
                <button class="btn-icon danger btn-delete-file" title="ลบไฟล์"><i class="fa-solid fa-xmark"></i></button>
            `;

            item.querySelector('.btn-move-up').addEventListener('click', () => moveFileOrder(index, -1));
            item.querySelector('.btn-move-down').addEventListener('click', () => moveFileOrder(index, 1));
            item.querySelector('.btn-delete-file').addEventListener('click', () => removeFile(index));

            elements.fileList.appendChild(item);
        });
    }

    function moveFileOrder(index, direction) {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= state.files.length) return;

        const temp = state.files[index];
        state.files[index] = state.files[targetIndex];
        state.files[targetIndex] = temp;

        updateMasterPagesList();
        renderFileList();
        renderView();
    }

    function removeFile(index) {
        state.files.splice(index, 1);
        updateMasterPagesList();
        renderFileList();

        if (state.files.length === 0) {
            resetApp();
        } else {
            renderView();
        }
    }

    // --------------------------------------------------------------------------
    // 7. Math & Auto-Fill Page Calculation
    // --------------------------------------------------------------------------
    function getLayoutMetrics(paperSize, orientation, marginMm, gapPx, cols, rows) {
        const paper = PAPER_MM[paperSize] || PAPER_MM.a4;
        const paperWidthMm = orientation === 'landscape' ? paper.h : paper.w;
        const paperHeightMm = orientation === 'landscape' ? paper.w : paper.h;
        const safeMarginMm = Math.max(0, Number(marginMm) || 0);
        // Gap is entered in CSS px; convert it to physical millimetres once,
        // then reuse that value for both the browser preview and PDF points.
        const gapMm = Math.max(0, Number(gapPx) || 0) * (25.4 / 96);
        const printableWidthMm = Math.max(1, paperWidthMm - (2 * safeMarginMm));
        const printableHeightMm = Math.max(1, paperHeightMm - (2 * safeMarginMm));
        const safeCols = Math.max(1, Number(cols) || 1);
        const safeRows = Math.max(1, Number(rows) || 1);
        const colWidthMm = Math.max(1, (printableWidthMm - ((safeCols - 1) * gapMm)) / safeCols);

        return {
            paper,
            paperWidthMm,
            paperHeightMm,
            marginMm: safeMarginMm,
            gapMm,
            printableWidthMm,
            printableHeightMm,
            colWidthMm,
            cellWidthMm: colWidthMm,
            cellHeightMm: Math.max(1, (printableHeightMm - ((safeRows - 1) * gapMm)) / safeRows)
        };
    }

    function calculateOptimalRows(aspectRatio, paperSize, orientation, marginMm, gapPx, cols) {
        const metrics = getLayoutMetrics(paperSize, orientation, marginMm, gapPx, cols, 1);
        const itemHeightMm = metrics.colWidthMm / (aspectRatio || 1.778);

        let rows = Math.floor((metrics.printableHeightMm + metrics.gapMm) / (itemHeightMm + metrics.gapMm));
        return Math.max(1, Math.min(10, rows));
    }

    function getTileMetrics(metrics, aspectRatio) {
        const safeAspectRatio = Math.max(0.1, Number(aspectRatio) || 1.778);
        const tileWidthMm = Math.min(metrics.cellWidthMm, metrics.cellHeightMm * safeAspectRatio);

        return {
            widthMm: tileWidthMm,
            heightMm: tileWidthMm / safeAspectRatio,
            aspectRatio: safeAspectRatio
        };
    }

    function evaluateLegibility(cols, rows, paperSize, orientation, marginMm, gapPx, aspectRatio) {
        const metrics = getLayoutMetrics(paperSize, orientation, marginMm, gapPx, cols, rows);
        const tileMetrics = getTileMetrics(metrics, aspectRatio);
        const widthMm = tileMetrics.widthMm;
        const heightMm = tileMetrics.heightMm;

        const widthCm = (widthMm / 10).toFixed(1);
        const heightCm = (heightMm / 10).toFixed(1);

        let rating = 'good';
        let badgeText = 'อ่านได้ชัดเจนสบายตา';
        let adviceText = '💡 ขนาดสไลด์กำลังดี ข้อความสไลด์เรียนทั่วไปอ่านได้สบายเมื่อปริ้นท์ออกกระดาษ';

        if (widthCm >= 9.0) {
            rating = 'good';
            badgeText = 'อ่านง่ายมาก (ขนาดสไลด์ใหญ่)';
            adviceText = '🟢 ขนาดสไลด์ใหญ่ ชัดเจน เหมาะมากสำหรับหน้าที่มีตัวหนังสือเยอะหรือโค้ดโปรแกรม';
        } else if (widthCm >= 7.0) {
            rating = 'good';
            badgeText = 'อ่านได้ชัดเจนสบายตา (ขนาดมาตรฐาน)';
            adviceText = '🟢 ขนาดสไลด์มาตรฐานทั่วไป อ่านได้ชัดเจนดีเมื่อใช้พิมพ์ลงกระดาษ A4';
        } else if (widthCm >= 5.5) {
            rating = 'warning';
            badgeText = 'ตัวหนังสือค่อนข้างเล็ก';
            adviceText = '🟡 ตัวหนังสือเริ่มเล็ก เหมาะสำหรับสไลด์ที่หัวข้อตัวใหญ่ หากสไลด์มีตัวหนังสือฝอยเยอะ แนะนำปรับลดเหลือ 2 คอลัมน์';
        } else {
            rating = 'danger';
            badgeText = 'ตัวหนังสือเล็กมาก (อาจอ่านยาก)';
            adviceText = '🔴 ตัวหนังสือเล็กมาก อาจมองไม่ออกเมื่อปริ้น แนะนำเลือกระดับ 2×4 หรือ 2×5 เพื่อให้อ่านออกชัดเจน';
        }

        return {
            widthCm,
            heightCm,
            rating,
            badgeText,
            adviceText
        };
    }

    function updateLegibilityDisplay(cols, rows) {
        const info = evaluateLegibility(
            cols,
            rows,
            state.config.paperSize,
            state.config.orientation,
            state.config.margin,
            state.config.gap,
            state.pdfAspectRatio
        );

        elements.dimenSizeText.textContent = `${info.widthCm} × ${info.heightCm} ซม.`;
        elements.legibilityBadgeText.textContent = info.badgeText;
        elements.legibilityAdvice.textContent = info.adviceText;

        elements.legibilityBadge.className = `legibility-badge badge-${info.rating}`;

        // Calculate Legibility Gauge Percentage (Scale widthCm 3cm = 15%, 10cm+ = 100%)
        const widthVal = parseFloat(info.widthCm);
        const gaugePercent = Math.max(15, Math.min(100, Math.round(((widthVal - 3) / 7.5) * 100)));
        if (elements.legibilityGaugeFill) {
            elements.legibilityGaugeFill.style.width = `${gaugePercent}%`;
        }
    }

    // --------------------------------------------------------------------------
    // Drawer & Sidebar Controls for Mobile/Tablet Viewports
    // --------------------------------------------------------------------------
    function openSidebarDrawer() {
        if (elements.sidebar) elements.sidebar.classList.add('open');
        if (elements.sidebarBackdrop) elements.sidebarBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeSidebarDrawer() {
        if (elements.sidebar) elements.sidebar.classList.remove('open');
        if (elements.sidebarBackdrop) elements.sidebarBackdrop.classList.remove('active');
        document.body.style.overflow = '';
    }

    function toggleSidebarDrawer() {
        if (elements.sidebar && elements.sidebar.classList.contains('open')) {
            closeSidebarDrawer();
        } else {
            openSidebarDrawer();
        }
    }

    // --------------------------------------------------------------------------
    // 8. View Dispatcher & Sheet Renderer
    // --------------------------------------------------------------------------
    // Coalesce rapid slider events so a drag cannot start a full canvas rebuild
    // for every single input event.
    function queueRenderView() {
        if (renderTimer !== null) {
            clearTimeout(renderTimer);
        }
        renderTimer = setTimeout(() => {
            renderTimer = null;
            renderView();
        }, 50);
    }

    function renderView() {
        saveSettings();
        if (!state.masterPages || state.masterPages.length === 0) return;

        if (state.activeView === 'sheets') {
            renderSheetsView();
        } else {
            renderGridView();
        }
    }

    function renderSheetsView() {
        elements.pdfDisplay.innerHTML = '';

        const activePages = state.masterPages.filter((p) => p && p.included !== false);
        if (activePages.length === 0) {
            elements.pdfDisplay.innerHTML = '<div class="empty-state"><h2>ไม่มีหน้าที่เลือกใช้งาน</h2></div>';
            elements.totalSheetsVal.textContent = '0';
            elements.itemsPerSheetInfo.textContent = '0 รูป/แผ่น';
            return;
        }

        const cols = state.config.columns;
        let rows = state.config.rows;
        let itemsPerSheet = 0;

        if (state.config.layoutMode === 'fixed-count') {
            if (state.config.itemsPerSheet === 'auto') {
                itemsPerSheet = cols * 4;
            } else {
                itemsPerSheet = parseInt(state.config.itemsPerSheet, 10);
            }
            rows = Math.ceil(itemsPerSheet / cols);
        } else if (state.config.layoutMode === 'auto-fill') {
            rows = calculateOptimalRows(
                state.pdfAspectRatio,
                state.config.paperSize,
                state.config.orientation,
                state.config.margin,
                state.config.gap,
                cols
            );
            itemsPerSheet = cols * rows;
            elements.valRows.textContent = `${rows} แถว (คุ้มสุด)`;
            elements.inputRows.value = rows;
        } else {
            // Fixed grid mode
            itemsPerSheet = cols * rows;
            elements.valRows.textContent = `${rows} แถว`;
        }

        // Update Legibility Estimator Card
        updateLegibilityDisplay(cols, rows);

        const totalSheets = Math.ceil(activePages.length / itemsPerSheet);
        elements.totalSheetsVal.textContent = totalSheets;
        elements.itemsPerSheetInfo.textContent = `${rows}×${cols} = ${itemsPerSheet} รูป/แผ่น`;

        // Group pages into sheet containers
        for (let s = 0; s < totalSheets; s++) {
            const sheetPages = activePages.slice(s * itemsPerSheet, (s + 1) * itemsPerSheet);

            const sheetContainer = document.createElement('div');
            sheetContainer.className = `sheet-container paper-${state.config.paperSize} ${state.config.orientation}`;
            const sheetMetrics = getLayoutMetrics(
                state.config.paperSize,
                state.config.orientation,
                state.config.margin,
                state.config.gap,
                cols,
                rows
            );
            // Set dimensions inline so every supported paper size has identical
            // preview and print geometry, including A3 and Legal.
            sheetContainer.style.width = `${sheetMetrics.paperWidthMm}mm`;
            sheetContainer.style.height = `${sheetMetrics.paperHeightMm}mm`;

            // Sheet Header Badge
            const badge = document.createElement('div');
            badge.className = 'sheet-header-badge';
            badge.textContent = `แผ่นที่ ${s + 1} จาก ${totalSheets} (${rows} แถว × ${cols} คอลัมน์)`;
            sheetContainer.appendChild(badge);

            // Sheet Grid
            const grid = document.createElement('div');
            grid.className = `sheet-grid ${state.config.centerVertical ? 'fit-vertical' : ''}`;
            grid.style.setProperty('--grid-cols', cols);
            grid.style.setProperty('--grid-rows', rows);
            grid.style.setProperty('--grid-gap', `${state.config.gap}px`);
            grid.style.setProperty('--sheet-margin', `${state.config.margin}mm`);

            sheetPages.forEach((pageObj) => {
                const tile = createTileElement(pageObj);
                grid.appendChild(tile);
            });

            sheetContainer.appendChild(grid);
            elements.pdfDisplay.appendChild(sheetContainer);
        }
    }

    function createTileElement(pageObj) {
        const tile = document.createElement('div');
        tile.className = `page-tile border-${state.config.borderStyle}`;

        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = pageObj.width;
        tileCanvas.height = pageObj.height;
        const ctx = tileCanvas.getContext('2d');
        ctx.drawImage(pageObj.canvas, 0, 0);

        tile.appendChild(tileCanvas);

        if (state.config.showPageNum) {
            const tag = document.createElement('span');
            tag.className = 'page-number-tag';
            tag.textContent = `หน้า ${pageObj.globalPageNum || pageObj.pageNum}`;
            tile.appendChild(tag);
        }

        // Hover Magnifier Binding
        tile.addEventListener('mouseenter', (e) => {
            if (state.hoverZoomEnabled) {
                showMagnifier(pageObj, e);
            }
        });

        tile.addEventListener('mousemove', (e) => {
            if (state.hoverZoomEnabled) {
                moveMagnifier(e);
            }
        });

        tile.addEventListener('mouseleave', () => {
            hideMagnifier();
        });

        return tile;
    }

    // Grid View (Page Management)
    function renderGridView() {
        elements.pdfDisplay.innerHTML = '';

        state.masterPages.forEach((pageObj) => {
            if (!pageObj) return;

            const tile = document.createElement('div');
            tile.className = `page-tile ${pageObj.included ? '' : 'excluded'}`;

            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'toggle-checkbox';
            chk.checked = pageObj.included;
            chk.addEventListener('change', (e) => {
                e.stopPropagation();
                pageObj.included = chk.checked;
                tile.classList.toggle('excluded', !pageObj.included);
            });

            tile.appendChild(chk);

            const tileCanvas = document.createElement('canvas');
            tileCanvas.width = pageObj.width;
            tileCanvas.height = pageObj.height;
            const ctx = tileCanvas.getContext('2d');
            ctx.drawImage(pageObj.canvas, 0, 0);

            tile.appendChild(tileCanvas);

            const tag = document.createElement('span');
            tag.className = 'page-number-tag';
            tag.textContent = `${pageObj.fileName} (หน้า ${pageObj.pageNum})`;
            tile.appendChild(tag);

            tile.addEventListener('click', () => {
                pageObj.included = !pageObj.included;
                chk.checked = pageObj.included;
                tile.classList.toggle('excluded', !pageObj.included);
            });

            elements.pdfDisplay.appendChild(tile);
        });
    }

    // --------------------------------------------------------------------------
    // 9. Magnifier & Real-Scale Modal Features
    // --------------------------------------------------------------------------
    function showMagnifier(pageObj, e) {
        elements.magnifierLens.classList.remove('hidden');
        elements.magnifierCanvas.width = pageObj.width;
        elements.magnifierCanvas.height = pageObj.height;

        const ctx = elements.magnifierCanvas.getContext('2d');
        ctx.drawImage(pageObj.canvas, 0, 0);

        elements.magnifierTag.textContent = `ขยายส่องข้อความ: ${pageObj.fileName} (หน้า ${pageObj.pageNum})`;
        moveMagnifier(e);
    }

    function moveMagnifier(e) {
        elements.magnifierLens.style.left = `${e.clientX}px`;
        elements.magnifierLens.style.top = `${e.clientY}px`;
    }

    function hideMagnifier() {
        elements.magnifierLens.classList.add('hidden');
    }

    function openRealScaleModal() {
        if (!state.masterPages || state.masterPages.length === 0) {
            alert('กรุณาเลือกไฟล์ PDF ก่อนเปิดดูขนาดจริง');
            return;
        }

        const samplePage = state.masterPages.find((p) => p && p.included) || state.masterPages[0];
        if (!samplePage) return;

        const cols = state.config.columns;
        const rows = state.config.rows || 5;

        const legibility = evaluateLegibility(
            cols,
            rows,
            state.config.paperSize,
            state.config.orientation,
            state.config.margin,
            state.config.gap,
            state.pdfAspectRatio
        );

        elements.realScaleBox.innerHTML = '';
        
        const boxWidthPx = Math.round(parseFloat(legibility.widthCm) * 37.8);
        const boxHeightPx = Math.round(parseFloat(legibility.heightCm) * 37.8);

        elements.realScaleBox.style.width = `${boxWidthPx}px`;
        elements.realScaleBox.style.height = `${boxHeightPx}px`;

        const canvas = document.createElement('canvas');
        canvas.width = samplePage.width;
        canvas.height = samplePage.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(samplePage.canvas, 0, 0);

        elements.realScaleBox.appendChild(canvas);
        elements.realScaleMeta.innerHTML = `ขนาดบนกระดาษ A4 จริง: <strong>${legibility.widthCm} ซม. × ${legibility.heightCm} ซม.</strong> (1:1 Scale Preview)`;

        elements.modalRealScale.classList.remove('hidden');
    }

    function closeRealScaleModal() {
        elements.modalRealScale.classList.add('hidden');
    }

    // --------------------------------------------------------------------------
    // 10. Utility & UI Helper Functions
    // --------------------------------------------------------------------------
    function adjustZoom(delta) {
        state.zoomLevel = Math.max(40, Math.min(200, state.zoomLevel + delta));
        elements.zoomLevelText.textContent = `${state.zoomLevel}%`;
        elements.pdfDisplay.style.transform = `scale(${state.zoomLevel / 100})`;
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        updateThemeIcon();
    }

    function updateThemeIcon() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        elements.themeToggle.innerHTML = currentTheme === 'dark'
            ? '<i class="fa-solid fa-sun"></i>'
            : '<i class="fa-solid fa-moon"></i>';
    }

    function updateStatus(loading, text) {
        elements.statusText.textContent = text;
        if (loading) {
            elements.statusDot.classList.add('loading');
        } else {
            elements.statusDot.classList.remove('loading');
        }
    }

    function showProgress(percent, statusText) {
        elements.progressContainer.classList.remove('hidden');
        elements.progressPercentText.textContent = `${percent}%`;
        elements.progressFill.style.width = `${percent}%`;
        if (statusText) elements.progressStatusText.textContent = statusText;
    }

    function hideProgress() {
        elements.progressContainer.classList.add('hidden');
    }

    function resetApp() {
        state.files = [];
        state.masterPages = [];

        elements.fileInput.value = '';
        elements.fileListContainer.classList.add('hidden');
        elements.btnAddMoreFiles.classList.add('hidden');
        elements.emptyState.classList.remove('hidden');
        elements.pdfDisplay.innerHTML = '';
        elements.printBtn.disabled = true;
        if (elements.btnDownloadPdf) elements.btnDownloadPdf.disabled = true;
        if (elements.mobileBtnDownload) elements.mobileBtnDownload.disabled = true;
        if (elements.mobileBtnPrint) elements.mobileBtnPrint.disabled = true;
        elements.totalSheetsVal.textContent = '0';
        elements.itemsPerSheetInfo.textContent = '0 รูป/แผ่น';
        updateStatus(false, 'พร้อมใช้งาน');
    }

    function openRealScaleModal() {
        const activePages = (state.masterPages || []).filter((p) => p && p.included !== false);
        if (activePages.length === 0) {
            alert('กรุณาเลือกไฟล์ PDF ก่อนส่องดูขนาดสไลด์จริง');
            return;
        }

        const box = document.getElementById('real-scale-box');
        const meta = document.getElementById('real-scale-meta');
        if (!box) return;

        box.innerHTML = '';
        const samplePage = activePages[0];
        const canvasClone = document.createElement('canvas');
        canvasClone.width = samplePage.canvas.width;
        canvasClone.height = samplePage.canvas.height;
        const ctx = canvasClone.getContext('2d');
        ctx.drawImage(samplePage.canvas, 0, 0);

        box.appendChild(canvasClone);

        // Calculate physical dimension in cm on paper
        const cols = state.config.columns;
        const metrics = getLayoutMetrics(
            state.config.paperSize,
            state.config.orientation,
            state.config.margin,
            state.config.gap,
            cols,
            state.config.rows
        );
        const tileMetrics = getTileMetrics(metrics, samplePage.aspectRatio || state.pdfAspectRatio);
        const tileW_cm = tileMetrics.widthMm / 10;
        const tileH_cm = tileMetrics.heightMm / 10;

        if (meta) {
            meta.innerHTML = `ขนาดจริงบนกระดาษพิมพ์: <strong>${tileW_cm.toFixed(1)} ซม. × ${tileH_cm.toFixed(1)} ซม.</strong> (ความละเอียด 300 DPI เวกเตอร์แท้)`;
        }

        if (elements.modalRealScale) {
            elements.modalRealScale.classList.remove('hidden');
        }
    }

    function closeRealScaleModal() {
        if (elements.modalRealScale) {
            elements.modalRealScale.classList.add('hidden');
        }
    }

    function handlePrint() {
        if (!state.masterPages || state.masterPages.length === 0) return;

        if (state.activeView !== 'sheets') {
            renderSheetsView();
        }

        window.print();
    }

    // --------------------------------------------------------------------------
    // 11. LocalStorage Settings Persistence
    // --------------------------------------------------------------------------
    function saveSettings() {
        try {
            const settingsToSave = {
                config: state.config,
                hoverZoomEnabled: state.hoverZoomEnabled,
                highContrastEnabled: state.highContrastEnabled,
                theme: document.documentElement.getAttribute('data-theme') || 'dark'
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsToSave));
        } catch (e) {
            console.warn('Unable to save settings to localStorage:', e);
        }
    }

    function loadSettings() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) return;
            const parsed = JSON.parse(saved);
            if (parsed.config) {
                Object.assign(state.config, parsed.config);
            }
            if (typeof parsed.hoverZoomEnabled === 'boolean') {
                state.hoverZoomEnabled = parsed.hoverZoomEnabled;
            }
            if (typeof parsed.highContrastEnabled === 'boolean') {
                state.highContrastEnabled = parsed.highContrastEnabled;
            }
            if (parsed.theme) {
                document.documentElement.setAttribute('data-theme', parsed.theme);
            }

            // Restore Form Controls UI State
            if (elements.selectLayoutMode) elements.selectLayoutMode.value = state.config.layoutMode;
            if (elements.inputColumns) {
                elements.inputColumns.value = state.config.columns;
                elements.valColumns.textContent = state.config.columns;
            }
            if (elements.inputRows) {
                elements.inputRows.value = state.config.rows;
                elements.valRows.textContent = `${state.config.rows} แถว`;
            }
            if (elements.selectItemsPerSheet) elements.selectItemsPerSheet.value = state.config.itemsPerSheet;
            if (elements.inputGap) {
                elements.inputGap.value = state.config.gap;
                elements.valGap.textContent = `${state.config.gap} px`;
            }
            if (elements.inputMargin) {
                elements.inputMargin.value = state.config.margin;
                elements.valMargin.textContent = `${state.config.margin} mm`;
            }
            if (elements.selectPaperSize) elements.selectPaperSize.value = state.config.paperSize;
            if (elements.selectOrientation) elements.selectOrientation.value = state.config.orientation;
            if (elements.selectBorderStyle) elements.selectBorderStyle.value = state.config.borderStyle;
            if (elements.chkHighContrast) elements.chkHighContrast.checked = state.highContrastEnabled;
            if (elements.chkHoverZoom) elements.chkHoverZoom.checked = state.hoverZoomEnabled;
            if (elements.chkCenterVertical) elements.chkCenterVertical.checked = state.config.centerVertical;
            if (elements.chkShowPageNum) elements.chkShowPageNum.checked = state.config.showPageNum;
            updateActivePresetBtn();
        } catch (e) {
            console.warn('Unable to load settings from localStorage:', e);
        }
    }

    function resetSettings() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}
        state.config = {
            layoutMode: 'auto-fill',
            columns: 2,
            rows: 5,
            itemsPerSheet: 'auto',
            gap: 4,
            margin: 6,
            paperSize: 'a4',
            orientation: 'portrait',
            borderStyle: 'thin',
            centerVertical: true,
            showPageNum: true
        };
        state.hoverZoomEnabled = true;
        state.highContrastEnabled = false;
        document.documentElement.setAttribute('data-theme', 'dark');

        loadSettings();
        updateThemeIcon();
        syncControlsVisibility();
        renderView();
        alert('รีเซ็ตการตั้งค่าเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
    }

    // --------------------------------------------------------------------------
    // 12. Pure Native Vector PDF Download Engine (pdf-lib)
    // --------------------------------------------------------------------------
    async function downloadDirectPDF() {
        if (!state.masterPages || state.masterPages.length === 0) {
            alert('กรุณาเลือกไฟล์ PDF ก่อนดาวน์โหลด');
            return;
        }

        const PDFLib = window.PDFLib;
        if (!PDFLib) {
            alert('ไม่สามารถโหลดไลบรารี pdf-lib ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
            return;
        }

        if (state.activeView !== 'sheets') {
            state.activeView = 'sheets';
            elements.tabSheetsView.classList.add('active');
            elements.tabGridView.classList.remove('active');
            elements.pdfDisplay.classList.remove('grid-view-mode');
            renderSheetsView();
        }

        updateStatus(true, 'กำลังสร้างไฟล์ PDF เวกเตอร์แท้...');
        showProgress(5, 'เริ่มการประมวลผล PDF Vector...');

        try {
            const { PDFDocument, rgb, StandardFonts } = PDFLib;

            const activePages = state.masterPages.filter((p) => p && p.included !== false);
            const cols = state.config.columns;
            let rows = state.config.rows;
            let itemsPerSheet = 0;

            if (state.config.layoutMode === 'fixed-count') {
                itemsPerSheet = state.config.itemsPerSheet === 'auto' ? cols * 4 : parseInt(state.config.itemsPerSheet, 10);
                rows = Math.ceil(itemsPerSheet / cols);
            } else if (state.config.layoutMode === 'auto-fill') {
                rows = calculateOptimalRows(
                    state.pdfAspectRatio,
                    state.config.paperSize,
                    state.config.orientation,
                    state.config.margin,
                    state.config.gap,
                    cols
                );
                itemsPerSheet = cols * rows;
            } else {
                itemsPerSheet = cols * rows;
            }

            const totalSheets = Math.ceil(activePages.length / itemsPerSheet);
            const orientation = state.config.orientation;

            // Dimensions in PDF Points (1mm = 2.834645669 pt)
            const mmToPt = 2.834645669;
            const metrics = getLayoutMetrics(
                state.config.paperSize,
                orientation,
                state.config.margin,
                state.config.gap,
                cols,
                rows
            );
            const paperW_pt = metrics.paperWidthMm * mmToPt;
            const paperH_pt = metrics.paperHeightMm * mmToPt;
            const margin_pt = metrics.marginMm * mmToPt;
            const gap_pt = metrics.gapMm * mmToPt;
            const cellW_pt = metrics.cellWidthMm * mmToPt;
            const cellH_pt = metrics.cellHeightMm * mmToPt;
            const startX_pt = margin_pt;
            const startY_pt = margin_pt;

            // 1. Create target vector PDF document
            const targetPdfDoc = await PDFDocument.create();
            const font = await targetPdfDoc.embedFont(StandardFonts.HelveticaBold);

            // 2. Parse and cache source PDF documents
            showProgress(15, 'กำลังโหลดหน้าเวกเตอร์จาก PDF ต้นฉบับ...');
            const loadedSrcDocs = new Map(); // fileId -> { doc, embeddedPages }

            for (const fileObj of state.files) {
                if (fileObj.arrayBuffer) {
                    try {
                        const srcDoc = await PDFDocument.load(fileObj.arrayBuffer.slice(0));
                        loadedSrcDocs.set(fileObj.id, { doc: srcDoc, embeddedPages: new Map() });
                    } catch (e) {
                        console.error('Failed to parse PDF document:', fileObj.name, e);
                    }
                }
            }

            // 3. Assemble sheets by embedding native vector pages
            for (let s = 0; s < totalSheets; s++) {
                const progress = 20 + Math.round(((s + 1) / totalSheets) * 75);
                showProgress(progress, `กำลังจัดวางเวกเตอร์แผ่นที่ ${s + 1} จาก ${totalSheets}...`);

                const sheetPage = targetPdfDoc.addPage([paperW_pt, paperH_pt]);
                const sheetPages = activePages.slice(s * itemsPerSheet, (s + 1) * itemsPerSheet);

                for (let i = 0; i < sheetPages.length; i++) {
                    const pageObj = sheetPages[i];
                    const c = i % cols;
                    const r = Math.floor(i / cols);

                    const fileData = loadedSrcDocs.get(pageObj.fileId || (pageObj.fileObj && pageObj.fileObj.id));
                    if (!fileData) continue;

                    const pageIndex = (pageObj.pageNum - 1);
                    if (!fileData.embeddedPages.has(pageIndex)) {
                        const [emp] = await targetPdfDoc.embedPdf(fileData.doc, [pageIndex]);
                        fileData.embeddedPages.set(pageIndex, emp);
                    }
                    const embeddedPage = fileData.embeddedPages.get(pageIndex);
                    if (!embeddedPage) continue;

                    // Calculate vector tile size (contain scaling)
                    const srcW = embeddedPage.width;
                    const srcH = embeddedPage.height;
                    const pageAR = (srcW && srcH) ? (srcW / srcH) : (state.pdfAspectRatio || 1.778);

                    let curTileW_pt = cellW_pt;
                    let curTileH_pt = curTileW_pt / pageAR;
                    if (curTileH_pt > cellH_pt) {
                        curTileH_pt = cellH_pt;
                        curTileW_pt = curTileH_pt * pageAR;
                    }

                    const cellLeft_pt = startX_pt + c * (cellW_pt + gap_pt);
                    // In PDF coordinate space, (0,0) is bottom-left
                    const cellTop_pt = paperH_pt - startY_pt - (r + 1) * cellH_pt - r * gap_pt;

                    const tileX_pt = cellLeft_pt + (cellW_pt - curTileW_pt) / 2;
                    const tileY_pt = cellTop_pt + (cellH_pt - curTileH_pt) / 2;

                    // Draw native vector PDF page!
                    sheetPage.drawPage(embeddedPage, {
                        x: tileX_pt,
                        y: tileY_pt,
                        width: curTileW_pt,
                        height: curTileH_pt
                    });

                    // Border Style (Vector Rectangle)
                    if (state.config.borderStyle === 'thin') {
                        sheetPage.drawRectangle({
                            // The web preview borders the full grid cell, not
                            // only the contained source page.
                            x: cellLeft_pt,
                            y: cellTop_pt,
                            width: cellW_pt,
                            height: cellH_pt,
                            borderColor: rgb(0.82, 0.84, 0.86),
                            borderWidth: 0.75
                        });
                    }

                    // Vector Page Number Tag
                    if (state.config.showPageNum) {
                        const tagText = `Page ${pageObj.globalPageNum || pageObj.pageNum}`;
                        const fontSize = 8;
                        const textWidth = font.widthOfTextAtSize(tagText, fontSize);
                        const tagW = textWidth + 10;
                        const tagH = fontSize + 6;
                        const tagX = cellLeft_pt + cellW_pt - tagW - 4;
                        const tagY = cellTop_pt + 4;

                        sheetPage.drawRectangle({
                            x: tagX,
                            y: tagY,
                            width: tagW,
                            height: tagH,
                            color: rgb(0.06, 0.09, 0.16),
                            opacity: 0.75
                        });

                        sheetPage.drawText(tagText, {
                            x: tagX + 5,
                            y: tagY + 3,
                            size: fontSize,
                            font: font,
                            color: rgb(1, 1, 1)
                        });
                    }
                }
            }

            showProgress(98, 'กำลังเซฟไฟล์ PDF Vector แท้...');
            const pdfBytes = await targetPdfDoc.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const link = document.createElement('a');
            const dateStr = new Date().toISOString().slice(0, 10);
            link.href = URL.createObjectURL(blob);
            link.download = `PDF-Sheets-Studio-Vector-${dateStr}.pdf`;
            link.click();

            showProgress(100, 'ดาวน์โหลดสำเร็จ!');
            setTimeout(hideProgress, 1200);
            updateStatus(false, `ดาวน์โหลด PDF เวกเตอร์แท้สำเร็จ (${totalSheets} แผ่น)`);

        } catch (err) {
            console.error('Pure Vector PDF Generation Error:', err);
            hideProgress();
            updateStatus(false, 'เกิดข้อผิดพลาดในการสร้าง PDF Vector');
            alert('เกิดข้อผิดพลาดในการดาวน์โหลด PDF เวกเตอร์: ' + err.message);
        }
    }

    // Run on DOM ready
    document.addEventListener('DOMContentLoaded', init);

})();
