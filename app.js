// ===== STATE MANAGEMENT =====
const state = {
    files: [],
    processedData: [],
    isProcessing: false,
    startTime: null
};

// ===== DOM ELEMENTS =====
const elements = {
    uploadSection: document.getElementById('uploadSection'),
    processingSection: document.getElementById('processingSection'),
    previewSection: document.getElementById('previewSection'),
    fileInput: document.getElementById('fileInput'),
    uploadZone: document.getElementById('uploadZone'),
    selectFilesBtn: document.getElementById('selectFilesBtn'),
    fileInfo: document.getElementById('fileInfo'),
    fileCount: document.getElementById('fileCount'),
    totalSize: document.getElementById('totalSize'),
    progressFill: document.getElementById('progressFill'),
    progressText: document.getElementById('progressText'),
    progressPercent: document.getElementById('progressPercent'),
    processedFiles: document.getElementById('processedFiles'),
    totalRows: document.getElementById('totalRows'),
    processingSpeed: document.getElementById('processingSpeed'),
    previewTable: document.getElementById('previewTable'),
    previewTableHead: document.getElementById('previewTableHead'),
    previewTableBody: document.getElementById('previewTableBody'),
    totalRowsPreview: document.getElementById('totalRowsPreview'),
    backBtn: document.getElementById('backBtn'),
    exportBtn: document.getElementById('exportBtn'),
    toastContainer: document.getElementById('toastContainer')
};

// ===== EXTRACTION CONFIG =====
const TARGET_ROW_1_INDEXED = 12;
const TARGET_ROW_0_INDEXED = 11;
const START_COL_INDEX = 23;  // Column X (0-indexed = 23)
const END_COL_INDEX = 38;    // Column AM (0-indexed = 38)

const FREQUENCY_HEADERS = [
    "100", "125", "160", "200", "250", "315",
    "400", "500", "630", "800", "1000", "1250",
    "1600", "2000", "2500", "3150"
];

// ===== INITIALIZATION =====
function init() {
    setupEventListeners();
    showToast('¡Bienvenido!', 'Selecciona la carpeta para extraer datos de la Fila 12 (X a AM)', 'success');
}

function setupEventListeners() {
    elements.fileInput.addEventListener('change', (e) => processFiles(Array.from(e.target.files)));

    elements.uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadZone.style.borderColor = 'var(--color-primary)';
        elements.uploadZone.style.background = 'rgba(124, 58, 237, 0.1)';
    });

    elements.uploadZone.addEventListener('dragleave', () => {
        elements.uploadZone.style.borderColor = '';
        elements.uploadZone.style.background = '';
    });

    elements.uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadZone.style.borderColor = '';
        elements.uploadZone.style.background = '';
        processFiles(Array.from(e.dataTransfer.files));
    });

    elements.selectFilesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        elements.fileInput.click();
    });

    elements.backBtn.addEventListener('click', resetApp);
    elements.exportBtn.addEventListener('click', exportToExcel);
}

function processFiles(files) {
    const csvFiles = files.filter(f => f.name.toLowerCase().endsWith('.csv') && !f.name.startsWith('~$'));

    if (csvFiles.length === 0) {
        showToast('Error', 'No se encontraron archivos CSV válidos', 'error');
        return;
    }

    state.files = csvFiles;
    elements.fileCount.textContent = csvFiles.length;
    elements.totalSize.textContent = formatBytes(csvFiles.reduce((s, f) => s + f.size, 0));
    elements.fileInfo.style.display = 'flex';
    showToast('Carpeta lista', `${csvFiles.length} archivos detectados`, 'success');

    setTimeout(() => startProcessing(), 800);
}

async function startProcessing() {
    state.isProcessing = true;
    state.startTime = Date.now();
    state.processedData = [];

    elements.uploadSection.style.display = 'none';
    elements.processingSection.style.display = 'block';

    for (let i = 0; i < state.files.length; i++) {
        const file = state.files[i];
        elements.progressText.textContent = `Procesando punto ${i + 1}: ${file.name}...`;

        try {
            const rowData = await processCSVWithSheetJS(file, i + 1);
            if (rowData) state.processedData.push(rowData);
        } catch (err) {
            console.error(`Error en ${file.name}:`, err);
        }

        const progress = ((i + 1) / state.files.length) * 100;
        elements.progressFill.style.width = `${progress}%`;
        elements.progressPercent.textContent = `${Math.round(progress)}%`;
        elements.processedFiles.textContent = i + 1;
        elements.totalRows.textContent = state.processedData.length;

        await sleep(state.files.length > 50 ? 5 : 20);
    }

    showPreview();
    showToast('¡Completado!', 'Análisis finalizado correctamente', 'success');
}

// ===== EXPERT PROCESSING: USE SHEETJS FOR CSV TO ENSURE CORRECT COLUMNS =====
function processCSVWithSheetJS(file, index) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                // Use SheetJS to read CSV - much more robust than text splitting
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array', raw: true });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

                // Convert to array of arrays targeting literal row index
                const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });

                if (rows.length <= TARGET_ROW_0_INDEXED) {
                    resolve(null);
                    return;
                }

                const targetRow = rows[TARGET_ROW_0_INDEXED]; // Literal row 12

                const dataObj = {
                    'Frecuencia Hz': `Medida ${index}`,
                    'Carpeta': getParentFolder(file),
                    'Archivo': file.name
                };

                // Extract from Col X (23) to Col AM (38)
                for (let j = 0; j < FREQUENCY_HEADERS.length; j++) {
                    const colIdx = START_COL_INDEX + j;
                    dataObj[FREQUENCY_HEADERS[j]] = targetRow[colIdx] !== undefined ? targetRow[colIdx] : "";
                }

                resolve(dataObj);
            } catch (err) {
                console.error("Error parsing with SheetJS:", err);
                resolve(null);
            }
        };
        reader.onerror = () => resolve(null);
        reader.readAsArrayBuffer(file);
    });
}

function getParentFolder(file) {
    if (file.webkitRelativePath) {
        const p = file.webkitRelativePath.split('/');
        return p.length > 1 ? p[p.length - 2] : 'Raíz';
    }
    return 'Raíz';
}

function showPreview() {
    elements.processingSection.style.display = 'none';
    elements.previewSection.style.display = 'block';

    const headers = ['Frecuencia Hz', ...FREQUENCY_HEADERS, 'Carpeta', 'Archivo'];

    elements.previewTableHead.innerHTML = "";
    const trH = document.createElement('tr');
    headers.forEach(h => {
        const th = document.createElement('th');
        th.textContent = h;
        trH.appendChild(th);
    });
    elements.previewTableHead.appendChild(trH);

    elements.previewTableBody.innerHTML = "";
    state.processedData.slice(0, 100).forEach(row => {
        const tr = document.createElement('tr');
        headers.forEach(h => {
            const td = document.createElement('td');
            const val = row[h] || "";
            td.textContent = val;
            if (FREQUENCY_HEADERS.includes(h) && val !== "") {
                td.style.backgroundColor = 'rgba(74, 222, 128, 0.2)';
            }
            tr.appendChild(td);
        });
        elements.previewTableBody.appendChild(tr);
    });

    elements.totalRowsPreview.textContent = state.processedData.length;
}

function exportToExcel() {
    if (state.processedData.length === 0) return;

    try {
        showToast('Exportando...', 'Generando reporte de medida', 'success');

        const headers = ['Frecuencia Hz', ...FREQUENCY_HEADERS, 'Carpeta', 'Archivo'];
        const aoaData = [headers];

        state.processedData.forEach(item => {
            const row = headers.map(h => {
                let val = item[h] || "";
                if (FREQUENCY_HEADERS.includes(h) && val !== "") {
                    // Normalize to number if possible
                    let cleaned = val.toString().replace(',', '.').trim();
                    let num = parseFloat(cleaned);
                    return isNaN(num) ? val : num;
                }
                return val;
            });
            aoaData.push(row);
        });

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(aoaData);

        // Column widths
        ws['!cols'] = headers.map((h, i) => ({
            wch: i === 0 ? 15 : (i >= 17 ? 25 : 10)
        }));

        XLSX.utils.book_append_sheet(wb, ws, "Reporte Acústico");

        const now = new Date();
        const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        XLSX.writeFile(wb, `Reporte_Medida_Acustica_${stamp}.xlsx`);

        showToast('¡Éxito!', 'Reporte descargado correctamente', 'success');
    } catch (e) {
        console.error(e);
        showToast('Error', 'Error al generar el Excel', 'error');
    }
}

function resetApp() {
    state.files = [];
    state.processedData = [];
    elements.fileInput.value = "";
    elements.fileInfo.style.display = 'none';
    elements.uploadSection.style.display = 'block';
    elements.processingSection.style.display = 'none';
    elements.previewSection.style.display = 'none';
    showToast('Listo', 'Puede cargar una nueva carpeta', 'warning');
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
}

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function showToast(title, msg, type) {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `
        <div class="toast-icon">${type === 'success' ? '✓' : '⚠'}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${msg}</div>
        </div>
    `;
    elements.toastContainer.appendChild(t);
    setTimeout(() => {
        t.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => t.remove(), 300);
    }, 4000);
}

document.addEventListener('DOMContentLoaded', init);
