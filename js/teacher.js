// Mission: Future v2 - Rehber Öğretmen & Psikometri Paneli Motoru
// PIN: 2085 | Canlı Senkronizasyon | Demo Sınıfı | Yerel KVKK Eşlemesi

class TeacherPanel {
    static escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    constructor() {
        this.isAuthenticated = false;
        this.pin = "2085";
        this.sessions = [];
        this.localMappings = {};
        this.radarChartCanvas = null;
        this.selectedSession = null;
        this.broadcastChannel = null;
    }

    init() {
        this.checkAuth();
        this.loadLocalMappings();
        this.bindEvents();
        this.initSync();
        this.refreshData();
    }

    checkAuth() {
        const auth = sessionStorage.getItem('MF_V2_TEACHER_AUTH');
        if (auth === 'true') {
            this.unlock();
        } else {
            this.lock();
        }
    }

    lock() {
        this.isAuthenticated = false;
        const gate = document.getElementById('pinGateModal');
        if (gate) gate.classList.add('active');
    }

    unlock() {
        this.isAuthenticated = true;
        sessionStorage.setItem('MF_V2_TEACHER_AUTH', 'true');
        const gate = document.getElementById('pinGateModal');
        if (gate) gate.classList.remove('active');
        this.refreshData();
    }

    verifyPin(inputPin) {
        if (inputPin === this.pin) {
            this.unlock();
            return true;
        } else {
            return false;
        }
    }

    initSync() {
        // Storage Event Dinleyicisi
        window.addEventListener('storage', (e) => {
            if (e.key === 'MF_V2_SYNC_TRIGGER' || e.key === 'MF_V2_SESSIONS') {
                this.refreshData();
            }
        });

        // BroadcastChannel Dinleyicisi
        try {
            if (window.BroadcastChannel) {
                this.broadcastChannel = new BroadcastChannel('mf_v2_channel');
                this.broadcastChannel.onmessage = (msg) => {
                    if (msg.data && msg.data.type === 'SESSION_UPDATED') {
                        this.refreshData();
                    }
                };
            }
        } catch (e) {
            console.warn("BroadcastChannel support missing", e);
        }

        // Periyodik kontrol (Her 3 sn)
        setInterval(() => {
            if (this.isAuthenticated) this.refreshData(true);
        }, 3000);
    }

    bindEvents() {
        // PIN Form
        const btnPin = document.getElementById('btnSubmitPin');
        const txtPin = document.getElementById('txtPinCode');
        const pinErr = document.getElementById('pinErrorMsg');

        if (btnPin && txtPin) {
            const doAuth = () => {
                if (this.verifyPin(txtPin.value.trim())) {
                    if (pinErr) pinErr.style.display = 'none';
                    txtPin.value = '';
                } else {
                    if (pinErr) pinErr.style.display = 'block';
                    txtPin.value = '';
                    txtPin.focus();
                }
            };
            btnPin.addEventListener('click', doAuth);
            txtPin.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') doAuth();
            });
        }

        // Çıkış Yap Butonu
        const btnLogout = document.getElementById('btnTeacherLogout');
        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                sessionStorage.removeItem('MF_V2_TEACHER_AUTH');
                this.lock();
            });
        }

        // Arama & Filtreleme
        const txtSearch = document.getElementById('txtSearchStudent');
        const selStatus = document.getElementById('selStatusFilter');
        if (txtSearch) txtSearch.addEventListener('input', () => this.renderTable());
        if (selStatus) selStatus.addEventListener('change', () => this.renderTable());

        // Demo Sınıfı Butonları
        const btnCreateDemo = document.getElementById('btnCreateDemoClass');
        const btnClearDemo = document.getElementById('btnClearDemoClass');
        const btnClearAll = document.getElementById('btnClearAllData');

        if (btnCreateDemo) {
            btnCreateDemo.addEventListener('click', () => this.generateDemoClass());
        }
        if (btnClearDemo) {
            btnClearDemo.addEventListener('click', () => this.clearDemoClass());
        }
        if (btnClearAll) {
            btnClearAll.addEventListener('click', () => this.clearAllData());
        }

        // Dışa Aktarma Butonları
        const btnExportCsv = document.getElementById('btnExportCsv');
        const btnExportJson = document.getElementById('btnExportJson');
        if (btnExportCsv) btnExportCsv.addEventListener('click', () => this.exportCsv());
        if (btnExportJson) btnExportJson.addEventListener('click', () => this.exportJson());

        // Öğrenci Detay Modalı Kapatma
        const btnCloseDetail = document.getElementById('btnCloseDetailModal');
        if (btnCloseDetail) {
            btnCloseDetail.addEventListener('click', () => {
                document.getElementById('studentDetailModal').classList.remove('active');
            });
        }
    }

    loadLocalMappings() {
        try {
            const raw = localStorage.getItem('MF_V2_LOCAL_MAPPINGS');
            this.localMappings = raw ? JSON.parse(raw) : {};
        } catch (e) {
            this.localMappings = {};
        }
    }

    saveLocalMapping(code, note) {
        this.localMappings[code] = note.trim();
        localStorage.setItem('MF_V2_LOCAL_MAPPINGS', JSON.stringify(this.localMappings));
    }

    refreshData(isSilent = false) {
        if (!this.isAuthenticated) return;
        try {
            const raw = localStorage.getItem('MF_V2_SESSIONS');
            this.sessions = raw ? JSON.parse(raw) : [];
        } catch (e) {
            this.sessions = [];
        }

        this.renderTable();
        this.renderStats();
    }

    renderStats() {
        const total = this.sessions.length;
        const completed = this.sessions.filter(s => s.status === 'completed').length;
        const compRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('statTotalSessions').textContent = total;
        document.getElementById('statCompletionRate').textContent = `%${compRate}`;

        // Ortalama tereddüt
        let totalLat = 0;
        let latCount = 0;
        const archetypeCounts = {};

        this.sessions.forEach(s => {
            if (s.report && s.report.shadowMetrics && s.report.shadowMetrics.avgLatencySec) {
                totalLat += parseFloat(s.report.shadowMetrics.avgLatencySec);
                latCount++;
            }
            if (s.report && s.report.archetype) {
                archetypeCounts[s.report.archetype] = (archetypeCounts[s.report.archetype] || 0) + 1;
            }
        });

        const avgLat = latCount > 0 ? (totalLat / latCount).toFixed(1) : '-';
        document.getElementById('statAvgLatency').textContent = `${avgLat} sn`;

        // En yaygın arketip
        let topArch = '-';
        let maxCount = 0;
        for (const arch in archetypeCounts) {
            if (archetypeCounts[arch] > maxCount) {
                maxCount = archetypeCounts[arch];
                topArch = arch;
            }
        }
        document.getElementById('statTopArchetype').textContent = topArch;
    }

    renderTable() {
        const tbody = document.getElementById('tblSessionsBody');
        if (!tbody) return;

        if (this.sessions.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 24px; color: #8ea5c8;">Henüz kayıtlı bir oturum bulunmuyor. 'Demo Sınıfı Oluştur' düğmesiyle test edebilirsiniz.</td></tr>`;
            return;
        }

        const searchEl = document.getElementById('txtSearchStudent');
        const filterEl = document.getElementById('selStatusFilter');
        const query = searchEl ? searchEl.value.trim().toLowerCase() : '';
        const statusFilter = filterEl ? filterEl.value : 'all';

        const filtered = this.sessions.filter(s => {
            if (statusFilter !== 'all' && s.status !== statusFilter) return false;
            if (!query) return true;
            const localNote = (this.localMappings[s.code] || '').toLowerCase();
            const arch = (s.report && s.report.archetype ? s.report.archetype : '').toLowerCase();
            const holland = (s.report && s.report.hollandCode ? s.report.hollandCode : '').toLowerCase();
            return s.code.toLowerCase().includes(query) || localNote.includes(query) || arch.includes(query) || holland.includes(query);
        });

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 24px; color: #8ea5c8;">Arama veya durum filtresiyle eşleşen oturum bulunamadı.</td></tr>`;
            return;
        }

        tbody.innerHTML = '';
        filtered.forEach(s => {
            const tr = document.createElement('tr');
            const escCode = TeacherPanel.escapeHtml(s.code);
            const isDemo = s.code.startsWith('DEMO-');

            const rep = s.report || {};
            const shadow = rep.shadowMetrics || {};
            const codeBadge = isDemo ? `<span class="badge-demo">DEMO</span> ${escCode}` : `<strong>${escCode}</strong>`;
            const localNote = TeacherPanel.escapeHtml(this.localMappings[s.code] || '');
            const dayText = TeacherPanel.escapeHtml(s.currentDay || '1');

            let statusBadge = '';
            if (s.status === 'completed') {
                statusBadge = `<span class="status-badge status-complete">Tamamlandı (Gün 100)</span>`;
            } else if (s.status === 'failed') {
                statusBadge = `<span class="status-badge status-failed">Dağıldı (Gün ${dayText})</span>`;
            } else {
                statusBadge = `<span class="status-badge status-progress">Devam Ediyor (Gün ${dayText})</span>`;
            }

            const escArch = TeacherPanel.escapeHtml(rep.archetype || '-');
            const escHolland = TeacherPanel.escapeHtml(rep.hollandCode || '');
            const latText = shadow.avgLatencySec ? `${TeacherPanel.escapeHtml(shadow.avgLatencySec)} sn` : '-';
            const manText = shadow.manualTimeSec ? `${TeacherPanel.escapeHtml(shadow.manualTimeSec)} sn (${TeacherPanel.escapeHtml(shadow.manualOpened || 0)} kez)` : '-';

            tr.innerHTML = `
                <td>${codeBadge}</td>
                <td>
                    <input type="text" class="input-local-map" data-code="${escCode}" value="${localNote}" placeholder="Öğrenci adı / Sınıf (Yalnızca burada kalır)" />
                </td>
                <td>${statusBadge}</td>
                <td>
                    <div style="font-weight:700; color:#00ffcc;">${escArch}</div>
                    <div style="font-size:12px; color:#a0c2e8;">${escHolland}</div>
                </td>
                <td>${latText}</td>
                <td>${manText}</td>
                <td>
                    <span style="color:#ffaa00;">${Number(shadow.trialActions) || 0} D/Y</span> | 
                    <span style="color:#ff3366;">${Number(shadow.panicClicks) || 0} Panik</span> | 
                    <span style="color:#cbe6ff;">${Number(shadow.undoCount) || 0} Geri</span>
                </td>
                <td style="white-space: nowrap;">
                    <button class="btn-inspect-student" data-code="${escCode}">📊 İncele</button>
                    <button class="btn-danger-sm btn-delete-student" data-code="${escCode}" title="Bu öğrenci oturumunu sil">🗑️</button>
                </td>
            `;

            tbody.appendChild(tr);
        });

        // Yerel eşleme input dinleyicileri
        tbody.querySelectorAll('.input-local-map').forEach(inp => {
            inp.addEventListener('change', (e) => {
                const code = e.target.dataset.code;
                this.saveLocalMapping(code, e.target.value);
            });
        });

        // İncele & Sil butonları
        tbody.querySelectorAll('.btn-inspect-student').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const code = e.currentTarget.dataset.code;
                this.inspectStudent(code);
            });
        });
        tbody.querySelectorAll('.btn-delete-student').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const code = e.currentTarget.dataset.code;
                this.deleteStudent(code);
            });
        });
    }

    deleteStudent(code) {
        if (!confirm(`[${code}] kodlu öğrenci oturumu silinecek. Devam etmek istiyor musunuz?`)) return;
        this.sessions = this.sessions.filter(s => s.code !== code);
        localStorage.setItem('MF_V2_SESSIONS', JSON.stringify(this.sessions));
        localStorage.removeItem(`MF_V2_SESSION_${code}`);
        delete this.localMappings[code];
        localStorage.setItem('MF_V2_LOCAL_MAPPINGS', JSON.stringify(this.localMappings));
        localStorage.setItem('MF_V2_SYNC_TRIGGER', Date.now().toString());
        if (this.broadcastChannel) {
            try { this.broadcastChannel.postMessage({ type: 'SESSION_DELETED', code }); } catch (e) {}
        }
        this.refreshData();
    }

    inspectStudent(code) {
        const s = this.sessions.find(x => x.code === code);
        if (!s) return;
        this.selectedSession = s;

        const modal = document.getElementById('studentDetailModal');
        if (!modal) return;
        modal.classList.add('active');

        const rep = s.report || {};
        const shadow = rep.shadowMetrics || {};
        const localNote = this.localMappings[s.code] || 'Belirtilmedi';
        const statusMap = {
            completed: 'Tamamlandı (Gün 100)',
            failed: `Koloni Dağıldı (Gün ${s.currentDay || '?'})`,
            in_progress: `Devam Ediyor (Gün ${s.currentDay || 1})`
        };
        const contactMap = {
            diplomatic: '🤝 Diplomatik / Barışçıl',
            defensive: '🛡️ Savunmacı / Temkinli',
            isolation: '🔇 İzolasyonist / Tarafsız'
        };

        document.getElementById('dtlStudentCode').textContent = s.code;
        document.getElementById('dtlLocalName').textContent = localNote;
        document.getElementById('dtlSessionStatus').textContent = statusMap[s.status] || 'Sürüyor';
        document.getElementById('dtlArchetype').textContent = rep.archetype || '-';
        document.getElementById('dtlHolland').textContent = `${rep.hollandCode || '-'} (${rep.hollandMeaning || ''})`;
        document.getElementById('dtlDescription').textContent = rep.description || '-';
        document.getElementById('dtlGrowth').textContent = rep.growthAreas || '-';

        // Kariyerler
        const careerContainer = document.getElementById('dtlCareersContainer');
        if (careerContainer) {
            careerContainer.innerHTML = '';
            (rep.careers || []).forEach(c => {
                const tag = document.createElement('span');
                tag.className = 'career-tag';
                tag.textContent = c;
                careerContainer.appendChild(tag);
            });
        }

        // Gölge Veriler
        document.getElementById('dtlLatency').textContent = `${shadow.avgLatencySec || 0} sn`;
        document.getElementById('dtlManual').textContent = `${shadow.manualTimeSec || 0} sn (${shadow.manualOpened || 0} kez)`;
        document.getElementById('dtlTrials').textContent = `${shadow.trialActions || 0} hamle`;
        document.getElementById('dtlPanic').textContent = `${shadow.panicClicks || 0} an`;
        document.getElementById('dtlUndo').textContent = `${shadow.undoCount || 0} kez`;
        document.getElementById('dtlModules').textContent = `${shadow.totalModulesBuilt || 0} adet`;
        const fcEl = document.getElementById('dtlFirstContact');
        if (fcEl) fcEl.textContent = contactMap[s.data?.firstContactChoice] || 'Henüz Ölçülmedi';
        const secEl = document.getElementById('dtlSecondaryArchetype');
        if (secEl) secEl.textContent = rep.secondaryArchetype || '-';
        const hovEl = document.getElementById('dtlHover');
        if (hovEl) hovEl.textContent = `${shadow.hoverCount || 0} kez`;

        // Radar Çizimi
        this.drawRadar(rep.scores || { systemic: 50, agility: 50, caution: 50, empathy: 50, decisiveness: 50, innovation: 50 });
    }

    drawRadar(scores) {
        const canvas = document.getElementById('detailRadarCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.min(cx, cy) - 45;

        ctx.clearRect(0, 0, w, h);

        const labels = ["Sistemik", "Çeviklik", "Temkin", "Empati", "Kararlılık", "İnovasyon"];
        const values = [
            scores.systemic || 50,
            scores.agility || 50,
            scores.caution || 50,
            scores.empathy || 50,
            scores.decisiveness || 50,
            scores.innovation || 50
        ];

        const sides = labels.length;
        const step = (Math.PI * 2) / sides;

        // Seviye Çizgileri
        [0.25, 0.5, 0.75, 1.0].forEach(lvl => {
            ctx.strokeStyle = "rgba(70, 160, 255, 0.25)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 0; i < sides; i++) {
                const angle = i * step - Math.PI / 2;
                const r = radius * lvl;
                const x = cx + Math.cos(angle) * r;
                const y = cy + Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        });

        // Eksenler ve Etiketler
        ctx.strokeStyle = "rgba(70, 160, 255, 0.35)";
        ctx.fillStyle = "#a8d5ff";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let i = 0; i < sides; i++) {
            const angle = i * step - Math.PI / 2;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.stroke();

            const lx = cx + Math.cos(angle) * (radius + 22);
            const ly = cy + Math.sin(angle) * (radius + 22);
            ctx.fillText(`${labels[i]} (${values[i]})`, lx, ly);
        }

        // Veri Poligonu
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const angle = i * step - Math.PI / 2;
            const r = radius * (values[i] / 100);
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(0, 255, 204, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "#00ffcc";
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    generateDemoClass() {
        const demoData = [
            {
                code: "DEMO-01",
                name: "Ali K. (9-A)",
                archetype: "Sistemik Stratejist",
                secondary: "Temkinli Koruyucu & Savunma Mimarı",
                holland: "IC (Investigative - Conventional)",
                firstContact: "isolation",
                scores: { systemic: 88, agility: 45, caution: 75, empathy: 50, decisiveness: 70, innovation: 60 },
                shadow: { avgLatencySec: "9.2", manualTimeSec: "38.5", manualOpened: 3, trialActions: 0, panicClicks: 0, undoCount: 1, hoverCount: 8, totalModulesBuilt: 4 }
            },
            {
                code: "DEMO-02",
                name: "Zeynep B. (9-A)",
                archetype: "Çevik Kriz Yöneticisi",
                secondary: "Pragmatist Uygulayıcı",
                holland: "ER (Enterprising - Realistic)",
                firstContact: "defensive",
                scores: { systemic: 50, agility: 86, caution: 35, empathy: 60, decisiveness: 85, innovation: 72 },
                shadow: { avgLatencySec: "3.4", manualTimeSec: "4.2", manualOpened: 1, trialActions: 2, panicClicks: 1, undoCount: 0, hoverCount: 4, totalModulesBuilt: 3 }
            },
            {
                code: "DEMO-03",
                name: "Emre T. (9-B)",
                archetype: "İnsani Diplomat & Arabulucu",
                secondary: "Sürdürülebilir Koloni Lideri",
                holland: "SE (Social - Enterprising)",
                firstContact: "diplomatic",
                scores: { systemic: 55, agility: 58, caution: 45, empathy: 90, decisiveness: 65, innovation: 68 },
                shadow: { avgLatencySec: "5.8", manualTimeSec: "12.0", manualOpened: 2, trialActions: 1, panicClicks: 0, undoCount: 0, hoverCount: 6, totalModulesBuilt: 5 }
            },
            {
                code: "DEMO-04",
                name: "Selin D. (9-B)",
                archetype: "Temkinli Koruyucu & Savunma Mimarı",
                secondary: "Sistemik Stratejist",
                holland: "CR (Conventional - Realistic)",
                firstContact: "defensive",
                scores: { systemic: 68, agility: 40, caution: 88, empathy: 42, decisiveness: 55, innovation: 45 },
                shadow: { avgLatencySec: "11.5", manualTimeSec: "28.0", manualOpened: 4, trialActions: 0, panicClicks: 2, undoCount: 3, hoverCount: 14, totalModulesBuilt: 4 }
            },
            {
                code: "DEMO-05",
                name: "Canberk M. (10-A)",
                archetype: "Yenilikçi Kâşif & Mucit",
                secondary: "Çevik Kriz Yöneticisi",
                holland: "IA (Investigative - Artistic)",
                firstContact: "diplomatic",
                scores: { systemic: 62, agility: 75, caution: 40, empathy: 65, decisiveness: 68, innovation: 89 },
                shadow: { avgLatencySec: "4.8", manualTimeSec: "15.0", manualOpened: 2, trialActions: 3, panicClicks: 0, undoCount: 1, hoverCount: 7, totalModulesBuilt: 6 }
            },
            {
                code: "DEMO-06",
                name: "Elif S. (10-A)",
                archetype: "Sürdürülebilir Koloni Lideri",
                secondary: "İnsani Diplomat & Arabulucu",
                holland: "ES (Enterprising - Social)",
                firstContact: "diplomatic",
                scores: { systemic: 74, agility: 65, caution: 60, empathy: 75, decisiveness: 72, innovation: 78 },
                shadow: { avgLatencySec: "6.5", manualTimeSec: "22.0", manualOpened: 2, trialActions: 1, panicClicks: 0, undoCount: 0, hoverCount: 9, totalModulesBuilt: 5 }
            },
            {
                code: "DEMO-07",
                name: "Deniz Y. (10-B)",
                archetype: "Pragmatist Uygulayıcı",
                secondary: "Çevik Kriz Yöneticisi",
                holland: "RC (Realistic - Conventional)",
                firstContact: "isolation",
                scores: { systemic: 48, agility: 78, caution: 64, empathy: 36, decisiveness: 80, innovation: 52 },
                shadow: { avgLatencySec: "3.9", manualTimeSec: "3.1", manualOpened: 1, trialActions: 3, panicClicks: 0, undoCount: 0, hoverCount: 3, totalModulesBuilt: 4 }
            }
        ];

        let currentSessions = [];
        try {
            const raw = localStorage.getItem('MF_V2_SESSIONS');
            currentSessions = raw ? JSON.parse(raw) : [];
        } catch (e) {
            currentSessions = [];
        }

        // Mevcut demoları temizle
        currentSessions = currentSessions.filter(s => !s.code.startsWith('DEMO-'));

        demoData.forEach(d => {
            const payload = {
                code: d.code,
                updatedAt: new Date().toISOString(),
                status: "completed",
                currentDay: 100,
                data: {
                    code: d.code,
                    firstContactChoice: d.firstContact,
                    trialAndErrorCount: d.shadow.trialActions,
                    manualOpenedCount: d.shadow.manualOpened,
                    manualOpenTime: parseFloat(d.shadow.manualTimeSec) * 1000,
                    panicClickCount: d.shadow.panicClicks,
                    undoAttempts: d.shadow.undoCount,
                    optionsHoverCount: d.shadow.hoverCount
                },
                report: {
                    scores: d.scores,
                    archetype: d.archetype,
                    secondaryArchetype: d.secondary,
                    hollandCode: d.holland,
                    hollandMeaning: "Kişilik & Meslek Uyumu",
                    description: `${d.archetype} profiline sahip öğrenci, koloni simülasyonunu yüksek performansla tamamladı.`,
                    strengths: ["Kriz anında tutarlılık", "Kaynak yönetimi", "Problem çözme"],
                    growthAreas: "Açık uçlu görevlerde inisiyatif alma dengesi korunmalıdır.",
                    careers: ["Mühendislik", "Yazılım", "Stratejik Yönetim", "Saha Liderliği"],
                    shadowMetrics: d.shadow
                }
            };
            currentSessions.push(payload);
            localStorage.setItem(`MF_V2_SESSION_${d.code}`, JSON.stringify(payload));
            this.localMappings[d.code] = d.name;
        });

        localStorage.setItem('MF_V2_SESSIONS', JSON.stringify(currentSessions));
        localStorage.setItem('MF_V2_LOCAL_MAPPINGS', JSON.stringify(this.localMappings));
        localStorage.setItem('MF_V2_SYNC_TRIGGER', Date.now().toString());
        if (this.broadcastChannel) {
            try { this.broadcastChannel.postMessage({ type: 'DEMO_GENERATED' }); } catch (e) {}
        }

        this.refreshData();
        alert("7 Arketipi kapsayan 7 adet DEMO öğrenci kaydı oluşturuldu. Panel, tablo filtreleri ve radar grafikleri incelenebilir.");
    }

    clearDemoClass() {
        let currentSessions = [];
        try {
            const raw = localStorage.getItem('MF_V2_SESSIONS');
            currentSessions = raw ? JSON.parse(raw) : [];
        } catch (e) {
            currentSessions = [];
        }

        currentSessions = currentSessions.filter(s => !s.code.startsWith('DEMO-'));
        Object.keys(this.localMappings).forEach(k => {
            if (k.startsWith('DEMO-')) delete this.localMappings[k];
        });
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('MF_V2_SESSION_DEMO-')) localStorage.removeItem(k);
        });

        localStorage.setItem('MF_V2_SESSIONS', JSON.stringify(currentSessions));
        localStorage.setItem('MF_V2_LOCAL_MAPPINGS', JSON.stringify(this.localMappings));
        localStorage.setItem('MF_V2_SYNC_TRIGGER', Date.now().toString());
        if (this.broadcastChannel) {
            try { this.broadcastChannel.postMessage({ type: 'DEMO_CLEARED' }); } catch (e) {}
        }

        this.refreshData();
        alert("DEMO kayıtları temizlendi. Yalnızca gerçek öğrenci verileri tutuluyor.");
    }

    clearAllData() {
        if (!confirm("DİKKAT: Tüm oturum verileri silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?")) {
            return;
        }

        // MF_V2 anahtarlarını temizle
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('MF_V2_')) {
                localStorage.removeItem(k);
            }
        });

        this.sessions = [];
        this.localMappings = {};
        this.refreshData();
        alert("Tüm oturum verileri başarıyla temizlendi.");
    }

    exportCsv() {
        if (this.sessions.length === 0) {
            alert("Dışa aktarılacak kayıt bulunmuyor.");
            return;
        }

        // KVKK: Yalnızca anonim kodlar ve metrikler aktarılır!
        const headers = [
            "AnonimKod",
            "Durum",
            "UlasilanGun",
            "BaskinArketip",
            "HollandKodu",
            "SistemikPuan",
            "CeviklikPuan",
            "TemkinPuan",
            "EmpatiPuan",
            "KararlilikPuan",
            "InovasyonPuan",
            "OrtalamaTereddutSn",
            "KilavuzOkumaSn",
            "KilavuzAcilmaSayisi",
            "DenemeYanilmaSayisi",
            "PanikTiklamaSayisi",
            "GeriAlmaSayisi",
            "ToplamModul"
        ];

        const rows = this.sessions.map(s => {
            const rep = s.report || {};
            const sc = rep.scores || {};
            const sh = rep.shadowMetrics || {};
            return [
                `"${s.code}"`,
                `"${s.status}"`,
                s.currentDay || 1,
                `"${rep.archetype || ''}"`,
                `"${rep.hollandCode || ''}"`,
                sc.systemic || 0,
                sc.agility || 0,
                sc.caution || 0,
                sc.empathy || 0,
                sc.decisiveness || 0,
                sc.innovation || 0,
                sh.avgLatencySec || 0,
                sh.manualTimeSec || 0,
                sh.manualOpened || 0,
                sh.trialActions || 0,
                sh.panicClicks || 0,
                sh.undoCount || 0,
                sh.totalModulesBuilt || 0
            ].join(",");
        });

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `MissionFuture_Rehberlik_Veri_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    exportJson() {
        if (this.sessions.length === 0) {
            alert("Dışa aktarılacak kayıt bulunmuyor.");
            return;
        }

        const exportObj = {
            metadata: {
                platform: "Mission: Future v2",
                standard: "MEB Bilişsel Değerlendirme & KVKK Anonim Protokolü",
                exportDate: new Date().toISOString(),
                totalSessions: this.sessions.length
            },
            sessions: this.sessions
        };

        const jsonString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
        const link = document.createElement("a");
        link.setAttribute("href", jsonString);
        link.setAttribute("download", `MissionFuture_Sessions_${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    }
}

window.teacherPanel = new TeacherPanel();
document.addEventListener('DOMContentLoaded', () => {
    window.teacherPanel.init();
});
