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
        dimenSizeText: document.getElementById('dimen-size-text'),
        dimenPpiText: document.getElementById('dimen-ppi-text'),
        legibilityAdvice: document.getElementById('legibility-advice'),
        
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
        bindEvents();
        updateThemeIcon();
        syncControlsVisibility();
    }

    // --------------------------------------------------------------------------
    // 4. Event Listeners
    // --------------------------------------------------------------------------
    function bindEvents() {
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
            renderView();
        });

        // Control Inputs
        elements.inputColumns.addEventListener('input', (e) => {
            state.config.columns = parseInt(e.target.value, 10);
            elements.valColumns.textContent = state.config.columns;
            updateActivePresetBtn();
            renderView();
        });

        elements.inputRows.addEventListener('input', (e) => {
            state.config.rows = parseInt(e.target.value, 10);
            elements.valRows.textContent = `${state.config.rows} แถว`;
            updateActivePresetBtn();
            renderView();
        });

        elements.selectItemsPerSheet.addEventListener('change', (e) => {
            state.config.itemsPerSheet = e.target.value;
            renderView();
        });

        elements.inputGap.addEventListener('input', (e) => {
            state.config.gap = parseInt(e.target.value, 10);
            elements.valGap.textContent = `${state.config.gap} px`;
            renderView();
        });

        elements.inputMargin.addEventListener('input', (e) => {
            state.config.margin = parseInt(e.target.value, 10);
            elements.valMargin.textContent = `${state.config.margin} mm`;
            renderView();
        });

        elements.selectPaperSize.addEventListener('change', (e) => {
            state.config.paperSize = e.target.value;
            renderView();
        });

        elements.selectOrientation.addEventListener('change', (e) => {
            state.config.orientation = e.target.value;
            renderView();
        });

        elements.selectBorderStyle.addEventListener('change', (e) => {
            state.config.borderStyle = e.target.value;
            renderView();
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
            renderView();
        });

        elements.chkShowPageNum.addEventListener('change', (e) => {
            state.config.showPageNum = e.target.checked;
            renderView();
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
                elements.printBtn.disabled = state.masterPages.length === 0;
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
                const typedArray = new Uint8Array(this.result);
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
                        return renderSinglePageCanvas(page, pageNum, fileObj.name);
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

    function renderSinglePageCanvas(page, pageNum, fileName) {
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = {
            canvasContext: context,
            viewport: viewport
        };

        return page.render(renderContext).promise.then(() => {
            return {
                fileName: fileName,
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
    function calculateOptimalRows(aspectRatio, paperSize, orientation, marginMm, gapPx, cols) {
        const paper = PAPER_MM[paperSize] || PAPER_MM.a4;
        const wMm = orientation === 'landscape' ? paper.h : paper.w;
        const hMm = orientation === 'landscape' ? paper.w : paper.h;

        const printableWidthMm = wMm - (2 * marginMm);
        const printableHeightMm = hMm - (2 * marginMm);
        
        const gapMm = gapPx * 0.264583;
        const colWidthMm = (printableWidthMm - ((cols - 1) * gapMm)) / cols;
        const itemHeightMm = colWidthMm / (aspectRatio || 1.778);
        
        let rows = Math.floor((printableHeightMm + gapMm) / (itemHeightMm + gapMm));
        return Math.max(1, Math.min(10, rows));
    }

    function evaluateLegibility(cols, rows, paperSize, orientation, marginMm, gapPx, aspectRatio) {
        const paper = PAPER_MM[paperSize] || PAPER_MM.a4;
        const wMm = orientation === 'landscape' ? paper.h : paper.w;
        const hMm = orientation === 'landscape' ? paper.w : paper.h;

        const printableWidthMm = wMm - (2 * marginMm);
        const printableHeightMm = hMm - (2 * marginMm);
        const gapMm = gapPx * 0.264583;

        const widthMm = (printableWidthMm - ((cols - 1) * gapMm)) / cols;
        const heightMm = widthMm / (aspectRatio || 1.778);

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
    }

    // --------------------------------------------------------------------------
    // 8. View Dispatcher & Sheet Renderer
    // --------------------------------------------------------------------------
    function renderView() {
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
        elements.totalSheetsVal.textContent = '0';
        elements.itemsPerSheetInfo.textContent = '0 รูป/แผ่น';
        updateStatus(false, 'พร้อมใช้งาน');
    }

    function handlePrint() {
        if (!state.masterPages || state.masterPages.length === 0) return;

        if (state.activeView !== 'sheets') {
            renderSheetsView();
        }

        window.print();
    }

    // Run on DOM ready
    document.addEventListener('DOMContentLoaded', init);

})();