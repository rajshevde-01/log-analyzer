// State Management
let logs = [];
let filteredLogs = [];
let chartInstance = null;
let currentPage = 1;
const itemsPerPage = 50;

// DOM Elements
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const loadSampleBtn = document.getElementById('load-sample-btn');
const logsTableBody = document.getElementById('logs-table-body');
const levelFilter = document.getElementById('level-filter');
const globalSearch = document.getElementById('global-search');
const timeRangeSelect = document.getElementById('time-range-select');

// Metrics Elements
const statTotal = document.getElementById('stat-total');
const statError = document.getElementById('stat-error');
const statWarning = document.getElementById('stat-warning');
const statInfo = document.getElementById('stat-info');
const navErrorBadge = document.getElementById('nav-error-badge');

// Pagination Elements
const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const currentPageSpan = document.getElementById('current-page');
const pageInfoSpan = document.getElementById('page-info');

// Modal Elements
const modal = document.getElementById('details-modal');
const closeModalBtn = document.getElementById('close-modal');
const modalBody = document.getElementById('modal-body');
const copyLogBtn = document.getElementById('copy-log-btn');

// Initialize Chart.js with dark theme defaults
Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
Chart.defaults.font.family = "'Inter', sans-serif";

// RegEx for parsing standard log formats
// Matches: [Timestamp] [Level] [Component]: Message
const logRegex = /^\[?(?<timestamp>\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+Z?)?)\]?\s*(?:\[?(?<level>ERROR|WARN|INFO|DEBUG)\]?)?\s*(?:\[?(?<component>[\w\-\.]+)\]?)?:?\s*(?<message>.*)$/i;
// Fallback match to just extract level if timestamp fails
const levelRegex = /\b(ERROR|WARN|INFO|DEBUG|WARNING|CRITICAL|FATAL|TRACE)\b/i;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initDragAndDrop();
    
    fileInput.addEventListener('change', handleFileUpload);
    loadSampleBtn.addEventListener('click', generateSampleData);
    
    levelFilter.addEventListener('change', filterLogs);
    globalSearch.addEventListener('input', debounce(filterLogs, 300));
    timeRangeSelect.addEventListener('change', updateChart);
    
    prevPageBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderTable(); } });
    nextPageBtn.addEventListener('click', () => { if (currentPage < Math.ceil(filteredLogs.length / itemsPerPage)) { currentPage++; renderTable(); } });
    
    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
});

// Drag & Drop Handling
function initDragAndDrop() {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.remove('dragover'), false);
    });

    uploadZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length) {
        fileInput.files = files;
        handleFileUpload({ target: { files } });
    }
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const text = event.target.result;
        processLogs(text);
    };
    reader.readAsText(file);
}

// Log Processing
function processLogs(text) {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    
    logs = lines.map((line, index) => {
        let entry = {
            id: index,
            raw: line,
            timestamp: new Date().toISOString(), // Default
            level: 'INFO',
            component: 'System',
            message: line
        };

        const match = logRegex.exec(line);
        if (match && match.groups) {
            if (match.groups.timestamp) {
                // Try to parse timestamp, if invalid use current
                const parsedDate = new Date(match.groups.timestamp);
                if (!isNaN(parsedDate.getTime())) {
                    entry.timestamp = parsedDate.toISOString();
                }
            }
            if (match.groups.level) {
                let lvl = match.groups.level.toUpperCase();
                if (lvl === 'WARNING') lvl = 'WARN';
                if (['ERROR', 'WARN', 'INFO', 'DEBUG'].includes(lvl)) {
                    entry.level = lvl;
                }
            }
            if (match.groups.component) entry.component = match.groups.component;
            if (match.groups.message) entry.message = match.groups.message;
        } else {
            // Fallback parsing for just Level
            const lvlMatch = levelRegex.exec(line);
            if (lvlMatch) {
                let lvl = lvlMatch[1].toUpperCase();
                if (lvl === 'WARNING') lvl = 'WARN';
                if (lvl === 'CRITICAL' || lvl === 'FATAL') lvl = 'ERROR';
                if (lvl === 'TRACE') lvl = 'DEBUG';
                if (['ERROR', 'WARN', 'INFO', 'DEBUG'].includes(lvl)) {
                    entry.level = lvl;
                }
            }
        }
        
        return entry;
    });

    filteredLogs = [...logs];
    currentPage = 1;
    
    updateUI();
}

// Data Generation (Sample)
function generateSampleData() {
    const components = ['AuthService', 'DbConnector', 'PaymentGateway', 'API-Gateway', 'WorkerNode'];
    const messages = {
        ERROR: ['Connection timeout reached', 'Failed to authenticate user', 'Database deadlock detected', 'Null reference exception', 'Invalid API key provided'],
        WARN: ['High memory usage detected', 'Slow query execution: 540ms', 'Rate limit approaching for IP', 'Deprecated API endpoint called'],
        INFO: ['Service started successfully', 'User mapped to session', 'Cache warmed up', 'Batch job completed in 2.1s'],
        DEBUG: ['Parsing incoming JSON payload', 'Trace: Executing query SELECT * FROM users', 'Pinging worker node 3', 'Allocating memory buffer']
    };
    
    logs = [];
    const now = new Date();
    
    for (let i = 0; i < 1500; i++) {
        // Randomize time within last 24h
        const timeOffset = Math.random() * 24 * 60 * 60 * 1000;
        const timestamp = new Date(now.getTime() - timeOffset);
        
        // Weighted random level (more info, less errors)
        const rand = Math.random();
        let level = 'INFO';
        if (rand < 0.05) level = 'ERROR';
        else if (rand < 0.15) level = 'WARN';
        else if (rand < 0.3) level = 'DEBUG';
        
        const component = components[Math.floor(Math.random() * components.length)];
        const msgs = messages[level];
        let message = msgs[Math.floor(Math.random() * msgs.length)];
        
        if (level === 'ERROR' && Math.random() > 0.5) {
            message += `\n  at Object.execute (/app/src/${component}.js:42:15)\n  at processTicksAndRejections (node:internal/process/task_queues:95:5)`;
        }

        const raw = `[${timestamp.toISOString()}] [${level}] [${component}] ${message}`;
        
        logs.push({
            id: i,
            raw: raw,
            timestamp: timestamp.toISOString(),
            level: level,
            component: component,
            message: message
        });
    }
    
    // Sort chronologically
    logs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    filteredLogs = [...logs];
    currentPage = 1;
    
    updateUI();
}

// UI Updating
function updateUI() {
    updateMetrics();
    renderTable();
    updateChart();
    
    // Hide upload zone if logs exist
    if (logs.length > 0) {
        uploadZone.style.display = 'none';
    } else {
        uploadZone.style.display = 'block';
    }
}

function updateMetrics() {
    const metrics = {
        total: filteredLogs.length,
        error: 0,
        warn: 0,
        info: 0
    };

    filteredLogs.forEach(log => {
        if (log.level === 'ERROR') metrics.error++;
        else if (log.level === 'WARN') metrics.warn++;
        else if (log.level === 'INFO') metrics.info++;
    });

    animateValue(statTotal, parseInt(statTotal.innerText.replace(/,/g, '')), metrics.total, 500);
    animateValue(statError, parseInt(statError.innerText.replace(/,/g, '')), metrics.error, 500);
    animateValue(statWarning, parseInt(statWarning.innerText.replace(/,/g, '')), metrics.warn, 500);
    animateValue(statInfo, parseInt(statInfo.innerText.replace(/,/g, '')), metrics.info, 500);
    
    navErrorBadge.innerText = metrics.error;
    if (metrics.error === 0) {
        navErrorBadge.style.opacity = '0.5';
    } else {
        navErrorBadge.style.opacity = '1';
    }
}

// Table Rendering
function renderTable() {
    logsTableBody.innerHTML = '';
    
    if (filteredLogs.length === 0) {
        logsTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    <div class="empty-content">
                        <i class="fa-solid fa-filter-circle-xmark"></i>
                        <p>No logs match the current filters.</p>
                    </div>
                </td>
            </tr>
        `;
        updatePagination(0);
        return;
    }

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredLogs.length);
    const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

    // Sort descending by default for display (newest first)
    const sortedForDisplay = [...paginatedLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    sortedForDisplay.forEach((log, index) => {
        const tr = document.createElement('tr');
        tr.className = `animate-row level-${log.level.toLowerCase()}-row`;
        tr.style.animationDelay = `${index * 0.02}s`;
        
        const dateObj = new Date(log.timestamp);
        const formattedDate = `${dateObj.toLocaleDateString()} ${dateObj.toLocaleTimeString()}`;
        
        tr.innerHTML = `
            <td><span class="timestamp">${formattedDate}</span></td>
            <td><span class="level-label level-${log.level.toLowerCase()}">${log.level}</span></td>
            <td><span class="component">${log.component}</span></td>
            <td><span class="msg-cell" title="${escapeHtml(log.message.split('\n')[0])}">${escapeHtml(log.message.split('\n')[0])}</span></td>
            <td>
                <button class="btn-secondary btn-sm" onclick="showLogDetails(${log.id})">Details</button>
            </td>
        `;
        
        logsTableBody.appendChild(tr);
    });

    updatePagination(filteredLogs.length, startIndex, endIndex);
}

function updatePagination(totalItems, startIndex = 0, endIndex = 0) {
    if (totalItems === 0) {
        pageInfoSpan.innerText = 'Showing 0 of 0 entries';
        prevPageBtn.disabled = true;
        nextPageBtn.disabled = true;
        currentPageSpan.innerText = '1';
        return;
    }

    const totalPages = Math.ceil(totalItems / itemsPerPage);
    pageInfoSpan.innerText = `Showing ${startIndex + 1} to ${endIndex} of ${totalItems} entries`;
    currentPageSpan.innerText = currentPage;
    
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
}

// Filtering
function filterLogs() {
    const level = levelFilter.value;
    const search = globalSearch.value.toLowerCase();
    
    filteredLogs = logs.filter(log => {
        const matchLevel = level === 'ALL' || log.level === level;
        const matchSearch = search === '' || 
                            log.message.toLowerCase().includes(search) || 
                            log.component.toLowerCase().includes(search) ||
                            log.level.toLowerCase().includes(search) ||
                            log.raw.toLowerCase().includes(search);
                            
        return matchLevel && matchSearch;
    });
    
    currentPage = 1;
    updateUI();
}

// Chart.js Integration
function updateChart() {
    if (!logs.length) return;

    const ctx = document.getElementById('timelineChart').getContext('2d');
    
    // Group logs by time intervals
    // We group them into 30 buckets across the selected time range
    const timeRange = timeRangeSelect.value; // 'all', '1h', '24h'
    let startTime = new Date(logs[0].timestamp).getTime();
    const endTime = new Date().getTime(); // or last log timestamp
    
    if (timeRange === '1h') startTime = endTime - (60 * 60 * 1000);
    if (timeRange === '24h') startTime = endTime - (24 * 60 * 60 * 1000);
    
    // Filter logs for chart based on time, but keep current search/level filters
    const chartLogs = filteredLogs.filter(log => new Date(log.timestamp).getTime() >= startTime);
    
    // Create buckets
    const numBuckets = 30;
    const bucketSize = (endTime - startTime) / numBuckets;
    
    const buckets = Array.from({length: numBuckets}, (_, i) => ({
        time: new Date(startTime + (i * bucketSize)),
        ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0
    }));

    chartLogs.forEach(log => {
        const time = new Date(log.timestamp).getTime();
        const bucketIndex = Math.min(
            Math.floor((time - startTime) / bucketSize),
            numBuckets - 1
        );
        if (bucketIndex >= 0 && bucketIndex < numBuckets) {
            buckets[bucketIndex][log.level]++;
        }
    });

    const labels = buckets.map(b => b.time);
    
    const data = {
        labels: labels,
        datasets: [
            {
                label: 'Error',
                data: buckets.map(b => b.ERROR),
                backgroundColor: 'rgba(239, 68, 68, 0.8)',
                borderColor: 'rgba(239, 68, 68, 1)',
                borderWidth: 1,
                borderRadius: 4,
                stack: 'Stack 0',
            },
            {
                label: 'Warning',
                data: buckets.map(b => b.WARN),
                backgroundColor: 'rgba(245, 158, 11, 0.8)',
                borderColor: 'rgba(245, 158, 11, 1)',
                borderWidth: 1,
                borderRadius: 4,
                stack: 'Stack 0',
            },
            {
                label: 'Info',
                data: buckets.map(b => b.INFO),
                backgroundColor: 'rgba(59, 130, 246, 0.8)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 1,
                borderRadius: 4,
                stack: 'Stack 0',
            },
            {
                label: 'Debug',
                data: buckets.map(b => b.DEBUG),
                backgroundColor: 'rgba(168, 85, 247, 0.8)',
                borderColor: 'rgba(168, 85, 247, 1)',
                borderWidth: 1,
                borderRadius: 4,
                stack: 'Stack 0',
            }
        ]
    };

    if (chartInstance) {
        chartInstance.destroy();
    }

    const config = {
        type: 'bar',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index',
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: 'rgba(255,255,255,0.7)',
                        usePointStyle: true,
                        boxWidth: 8
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(20, 20, 30, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    boxPadding: 6
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: timeRange === '1h' ? 'minute' : (timeRange === '24h' ? 'hour' : 'day'),
                        displayFormats: {
                            minute: 'HH:mm',
                            hour: 'HH:mm',
                            day: 'MMM D'
                        }
                    },
                    stacked: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.5)' }
                },
                y: {
                    stacked: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.5)' },
                    beginAtZero: true
                }
            }
        }
    };

    chartInstance = new Chart(ctx, config);
}

// Modal Functions
window.showLogDetails = function(id) {
    const log = logs.find(l => l.id === id);
    if (!log) return;

    const dateObj = new Date(log.timestamp);
    const formattedDate = `${dateObj.toLocaleDateString()} ${dateObj.toLocaleTimeString()}.${dateObj.getMilliseconds()}`;

    modalBody.innerHTML = `
        <div class="detail-row">
            <label>Timestamp</label>
            <div class="value">${formattedDate}</div>
        </div>
        <div class="detail-row">
            <label>Level</label>
            <div class="value"><span class="level-label level-${log.level.toLowerCase()}">${log.level}</span></div>
        </div>
        <div class="detail-row">
            <label>Component</label>
            <div class="value">${log.component}</div>
        </div>
        <div class="detail-row">
            <label>Message</label>
            <div class="code-block">${escapeHtml(log.message)}</div>
        </div>
        <div class="detail-row">
            <label>Raw Log</label>
            <div class="code-block" style="opacity: 0.7; font-size: 0.8rem;">${escapeHtml(log.raw)}</div>
        </div>
    `;

    copyLogBtn.onclick = () => {
        navigator.clipboard.writeText(log.raw).then(() => {
            const originalHTML = copyLogBtn.innerHTML;
            copyLogBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            setTimeout(() => { copyLogBtn.innerHTML = originalHTML; }, 2000);
        });
    };

    modal.classList.add('active');
};

function closeModal() {
    modal.classList.remove('active');
}

// Utilities
function escapeHtml(unsafe) {
    return (unsafe || '').toString()
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function animateValue(obj, start, end, duration) {
    if (start === end) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        let current = Math.floor(progress * (end - start) + start);
        obj.innerHTML = current.toLocaleString();
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = end.toLocaleString();
        }
    };
    window.requestAnimationFrame(step);
}
