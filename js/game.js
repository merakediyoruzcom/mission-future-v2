// Mission: Future v2 - Ana Oyun Motoru (Game Engine)
// 100 Günlük Simülasyon, Günlük Kaynak Deltaları, Modül İnşa Sistemi ve 12 Olay Düğümü

class MissionFutureGame {
    constructor() {
        this.studentCode = "";
        this.day = 1;
        this.maxDays = 100;
        this.isGameOver = false;
        this.isGameComplete = false;
        this.lastEventDay = 1;

        // Kaynaklar (0 - 100)
        this.resources = {
            energy: 80,
            oxygen: 85,
            food: 75,
            morale: 80,
            hull: 90
        };

        // Günlük Tüketim / Üretim Deltaları
        this.deltas = {
            energy: -2,
            oxygen: -1,
            food: -2,
            morale: -1,
            hull: 0
        };

        // İnşa Edilen Modüller
        this.modules = {
            solar: 0,
            oxygenFilter: 0,
            greenhouse: 0,
            holoCinema: 0,
            repairHangar: 0
        };

        // Kanvas ve Görsel Animasyon
        this.canvas = null;
        this.ctx = null;
        this.stars = [];
        this.timeTick = 0;

        // İnteraktif Arıza Kablo Durumu
        this.repairWires = { blue: false, red: false, yellow: false, green: false };
        this.isRepairActive = false;
        this.isFastForwarding = false;
        this.fastForwardTimer = null;
        this.countdownTimer = null;

        // Olay Takvimi (1, 5, 12, 20, 30, 40, 50, 60, 70, 75, 80, 90)
        this.eventDays = [1, 5, 12, 20, 30, 40, 50, 60, 70, 75, 80, 90];
        this.completedEvents = [];
        this.currentEventDay = null;
        this.checkpoint = null;
        this.undoStack = [];
    }

    isValidStudentCode(code) {
        return /^[A-Z0-9-]{4,12}$/.test((code || '').trim().toUpperCase());
    }

    setCodeHint(message, isSuccess = false) {
        const hint = document.getElementById('codeValidationHint');
        if (!hint) return;
        hint.textContent = message || '';
        hint.style.color = isSuccess ? '#5eead4' : '#fca5a5';
    }

    syncTelemetryState(save = false) {
        if (!window.telemetryEngine) return;
        const d = window.telemetryEngine.data;
        d.currentDay = this.day;
        d.resources = { ...this.resources };
        d.deltas = { ...this.deltas };
        d.modules = { ...this.modules };
        d.completedEvents = [...this.completedEvents];
        d.lastEventDay = this.lastEventDay;
        d.checkpoint = this.checkpoint ? JSON.parse(JSON.stringify(this.checkpoint)) : null;
        if (save) {
            window.telemetryEngine.saveToStorage();
        }
    }

    init() {
        this.canvas = document.getElementById('colonyCanvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
            this.initCanvasSize();
            this.initStars();
            this.startCanvasLoop();
        }

        this.bindEvents();
        this.checkExistingSavePrompt();
    }

    initCanvasSize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width || 800;
        this.canvas.height = 340;
    }

    initStars() {
        this.stars = [];
        const count = 120;
        for (let i = 0; i < count; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * (this.canvas.height * 0.72),
                size: Math.random() * 2 + 0.6,
                alpha: Math.random(),
                speed: Math.random() * 0.02 + 0.006
            });
        }
    }

    startCanvasLoop() {
        const render = () => {
            this.drawColonyScene();
            requestAnimationFrame(render);
        };
        requestAnimationFrame(render);
    }

    drawColonyScene() {
        if (!this.ctx) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.timeTick += 0.03;

        // Gezegen Gökyüzü
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#040714');
        skyGrad.addColorStop(0.55, '#0b132b');
        skyGrad.addColorStop(1, '#1c2541');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Yıldızlar
        this.stars.forEach(s => {
            s.alpha += s.speed;
            const flicker = (Math.sin(s.alpha) + 1) / 2;
            ctx.fillStyle = `rgba(220, 240, 255, ${0.2 + flicker * 0.8})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Proxima İkiz Ayı
        ctx.save();
        ctx.fillStyle = "rgba(255, 120, 80, 0.88)";
        ctx.shadowColor = "#ff5500";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(w * 0.82, h * 0.26, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(100, 210, 255, 0.5)";
        ctx.shadowColor = "#00d4ff";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(w * 0.73, h * 0.15, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dağlar
        ctx.fillStyle = "#111b33";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        for (let x = 0; x <= w; x += 50) {
            const my = h * 0.65 + Math.sin(x * 0.015) * 24 + Math.cos(x * 0.03) * 12;
            ctx.lineTo(x, my);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();

        // Zemin
        const groundGrad = ctx.createLinearGradient(0, h * 0.7, 0, h);
        groundGrad.addColorStop(0, '#1c2541');
        groundGrad.addColorStop(1, '#0a0d18');
        ctx.fillStyle = groundGrad;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.75);
        ctx.quadraticCurveTo(w * 0.4, h * 0.7, w, h * 0.76);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();

        // Koloni Yapıları & İnşa Edilen Modüller
        this.drawColonyStructures(ctx, w, h);
    }

    drawColonyStructures(ctx, w, h) {
        const cx = w * 0.45;
        const cy = h * 0.74;

        // Enerji Kalkanı (Gövde düşükse kırmızı uyarı tonu)
        const hullCritical = this.resources.hull < 40;
        const shieldPulse = Math.sin(this.timeTick * 1.5) * 4;
        ctx.save();
        ctx.strokeStyle = hullCritical ? "rgba(255, 68, 102, 0.55)" : "rgba(0, 230, 255, 0.45)";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = hullCritical ? "#ff3366" : "#00f7ff";
        ctx.shadowBlur = 14 + shieldPulse;
        ctx.beginPath();
        ctx.arc(cx, cy, 95 + shieldPulse, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = hullCritical ? "rgba(255, 51, 102, 0.08)" : "rgba(0, 210, 255, 0.06)";
        ctx.fill();
        ctx.restore();

        // Ana Yaşam Kubbesi
        ctx.save();
        ctx.fillStyle = "rgba(15, 30, 60, 0.92)";
        ctx.strokeStyle = "#4cc9f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 35, cy, 45, Math.PI, 0, false);
        ctx.fill();
        ctx.stroke();

        // Biyosfer Kubbesi (Hidroponik Sera inşa edildiyse parlar ve bitki hatları görünür)
        const greenGlow = this.modules.greenhouse > 0 ? 0.95 : 0.6;
        ctx.fillStyle = `rgba(20, 60, 45, ${greenGlow})`;
        ctx.strokeStyle = "#06d6a0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + 40, cy, 38, Math.PI, 0, false);
        ctx.fill();
        ctx.stroke();
        if (this.modules.greenhouse > 0) {
            ctx.strokeStyle = "#52f7b8";
            ctx.lineWidth = 1.5;
            for (let b = -18; b <= 18; b += 12) {
                ctx.beginPath();
                ctx.moveTo(cx + 40 + b, cy - 2);
                ctx.lineTo(cx + 40 + b, cy - 20);
                ctx.stroke();
            }
        }

        // Tünel
        ctx.fillStyle = "#2b2d42";
        ctx.fillRect(cx - 45, cy - 14, 90, 14);

        // Holo-Sosyal Yaşam Alanı Modülü
        if (this.modules.holoCinema > 0) {
            ctx.save();
            const holoPulse = 0.55 + Math.sin(this.timeTick * 3) * 0.25;
            ctx.fillStyle = `rgba(168, 85, 247, ${holoPulse})`;
            ctx.strokeStyle = "#e879f9";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx - 2, cy - 14, 16, Math.PI, 0, false);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Yosun Oksijen Filtresi Modülü
        if (this.modules.oxygenFilter > 0) {
            ctx.save();
            ctx.fillStyle = "#0ea5e9";
            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 1.5;
            ctx.fillRect(cx + 18, cy - 30, 12, 18);
            ctx.strokeRect(cx + 18, cy - 30, 12, 18);
            ctx.fillStyle = `rgba(125, 211, 252, ${0.4 + Math.sin(this.timeTick * 5) * 0.3})`;
            ctx.beginPath();
            ctx.arc(cx + 24, cy - 36 - (Math.sin(this.timeTick * 2) * 3), 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // İletişim Anteni
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 35, cy - 45);
        ctx.lineTo(cx - 35, cy - 75);
        ctx.stroke();

        const signalFlicker = Math.sin(this.timeTick * 4) > 0 ? '#ff0055' : '#00ffcc';
        ctx.fillStyle = signalFlicker;
        ctx.beginPath();
        ctx.arc(cx - 35, cy - 75, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Güneş Paneli Modülü Görseli (sayıya göre kanat eklenir)
        if (this.modules.solar > 0) {
            const count = Math.min(3, this.modules.solar);
            for (let s = 0; s < count; s++) {
                const px = cx + 88 + (s * 24);
                ctx.fillStyle = "#0077b6";
                ctx.strokeStyle = "#00f7ff";
                ctx.lineWidth = 1;
                ctx.fillRect(px, cy - 18, 20, 16);
                ctx.strokeRect(px, cy - 18, 20, 16);
            }
        }

        // Nanit Onarım Hangarı Modülü
        if (this.modules.repairHangar > 0) {
            ctx.save();
            ctx.fillStyle = "#451a03";
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1.5;
            ctx.fillRect(cx - 120, cy - 22, 26, 22);
            ctx.strokeRect(cx - 120, cy - 22, 26, 22);
            if (Math.sin(this.timeTick * 8) > 0.2) {
                ctx.fillStyle = "#fde047";
                ctx.beginPath();
                ctx.arc(cx - 107, cy - 26, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Nova-X Gemisi İniş Gövdesi
        ctx.fillStyle = "#8d99ae";
        ctx.beginPath();
        ctx.moveTo(cx - 140, cy);
        ctx.lineTo(cx - 90, cy - 35);
        ctx.lineTo(cx - 50, cy);
        ctx.closePath();
        ctx.fill();

        // Düşük Gövde Hasar Kıvılcımları
        if (hullCritical) {
            ctx.save();
            for (let sp = 0; sp < 4; sp++) {
                const sx = cx - 95 + Math.sin(this.timeTick * 6 + sp * 2) * 28;
                const sy = cy - 10 - Math.abs(Math.cos(this.timeTick * 5 + sp)) * 22;
                ctx.fillStyle = sp % 2 === 0 ? '#ff3366' : '#fbbf24';
                ctx.beginPath();
                ctx.arc(sx, sy, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Olay 75: Mikro-Meteor Bombardımanı Görseli
        if (this.currentEventDay === 75) {
            ctx.save();
            ctx.strokeStyle = "#ff9f1c";
            ctx.lineWidth = 2;
            for (let m = 0; m < 4; m++) {
                const offset = ((this.timeTick * 120 + m * 95) % (h * 0.7));
                const mx = (w * 0.15) + m * (w * 0.22) + offset * 0.4;
                const my = offset;
                ctx.beginPath();
                ctx.moveTo(mx, my);
                ctx.lineTo(mx - 18, my - 18);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Olay 80: Manyetik Süper Fırtına Görseli
        if (this.currentEventDay === 80) {
            ctx.save();
            ctx.fillStyle = `rgba(147, 51, 234, ${0.08 + Math.abs(Math.sin(this.timeTick * 7)) * 0.12})`;
            ctx.fillRect(0, 0, w, h);
            if (Math.sin(this.timeTick * 11) > 0.5) {
                ctx.strokeStyle = "#e879f9";
                ctx.lineWidth = 2;
                ctx.beginPath();
                const lx = w * (0.25 + (Math.sin(this.timeTick * 3) + 1) * 0.25);
                ctx.moveTo(lx, 0);
                ctx.lineTo(lx - 14, h * 0.28);
                ctx.lineTo(lx + 12, h * 0.46);
                ctx.lineTo(lx - 8, h * 0.68);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    bindEvents() {
        window.addEventListener('resize', () => this.initCanvasSize());

        // Giriş Ekranı: Kod Üret
        const btnGen = document.getElementById('btnGenerateCode');
        const txtCode = document.getElementById('txtStudentCode');
        const btnStart = document.getElementById('btnStartGame');
        const btnResume = document.getElementById('btnResumeGame');

        if (btnGen) {
            btnGen.addEventListener('click', () => {
                window.soundSystem.beep();
                const code = window.telemetryEngine.generateCode();
                txtCode.value = code;
                this.checkCodeSave(code);
            });
        }

        if (txtCode) {
            txtCode.addEventListener('input', (e) => {
                const upper = e.target.value.toUpperCase();
                if (e.target.value !== upper) e.target.value = upper;
                this.checkCodeSave(upper);
            });
        }

        if (btnStart) {
            btnStart.addEventListener('click', () => {
                const code = (txtCode.value || "").trim().toUpperCase();
                if (!this.isValidStudentCode(code)) {
                    this.setCodeHint('Geçersiz kod! Lütfen 4-12 haneli harf/rakam/tire kodu girin (Örn: NX-4821A).');
                    return;
                }
                this.setCodeHint('');
                this.startNewGame(code);
            });
        }

        if (btnResume) {
            btnResume.addEventListener('click', () => {
                const code = (txtCode.value || "").trim().toUpperCase();
                if (!this.isValidStudentCode(code)) {
                    this.setCodeHint('Devam etmek için geçerli bir kaptan kodu girin.');
                    return;
                }
                this.setCodeHint('');
                this.resumeGame(code);
            });
        }

        // Gün İlerleme & Geri Alma Butonları
        const btnEndDay = document.getElementById('btnEndDay');
        const btnNextEvent = document.getElementById('btnNextEvent');
        const btnUndoLast = document.getElementById('btnUndoLastDecision');
        if (btnEndDay) {
            btnEndDay.addEventListener('click', () => {
                if (this.isEventActive()) return;
                this.advanceOneDay(true);
            });
        }
        if (btnNextEvent) {
            btnNextEvent.addEventListener('click', () => {
                if (this.isEventActive()) return;
                this.fastForwardToNextEvent();
            });
        }
        if (btnUndoLast) {
            btnUndoLast.addEventListener('click', () => this.undoLastDecision());
        }

        // Kaydet ve Çık Butonu
        const btnSaveExit = document.getElementById('btnSaveExit');
        if (btnSaveExit) {
            btnSaveExit.addEventListener('click', () => this.saveAndExit());
        }

        // Ses Butonu
        const btnSound = document.getElementById('btnSoundToggle');
        if (btnSound) {
            btnSound.addEventListener('click', () => {
                const enabled = window.soundSystem.toggle();
                btnSound.textContent = enabled ? '🔊 Ses Açık' : '🔇 Ses Kapalı';
            });
        }

        // Modül İnşa Butonları
        document.querySelectorAll('.btn-build-module').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.currentTarget.dataset.module;
                this.buildModule(type);
            });
        });

        // Kılavuz & Evrensel Görev Brifingi Modal Butonları
        const btnOpenManual = document.getElementById('btnOpenManual');
        const btnOpenBriefing = document.getElementById('btnOpenBriefing');
        const btnCloseManual = document.getElementById('btnCloseManual');
        if (btnOpenManual) btnOpenManual.addEventListener('click', () => this.openManual());
        if (btnOpenBriefing) btnOpenBriefing.addEventListener('click', () => this.openManual());
        if (btnCloseManual) btnCloseManual.addEventListener('click', () => this.closeManual());

        // Arıza Kablo Butonları
        document.querySelectorAll('.wire-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.toggleWire(e.target.dataset.wire));
        });

        const btnSubmitRepair = document.getElementById('btnSubmitRepair');
        if (btnSubmitRepair) {
            btnSubmitRepair.addEventListener('click', () => this.submitRepairModule());
        }

        // Yeniden Dene Butonu (Game Over)
        const btnRetry = document.getElementById('btnRetryLastEvent');
        if (btnRetry) {
            btnRetry.addEventListener('click', () => this.retryLastEvent());
        }
    }

    checkCodeSave(code) {
        const btnResume = document.getElementById('btnResumeGame');
        if (!btnResume) return;
        const normalized = (code || '').trim().toUpperCase();
        if (!normalized) {
            btnResume.style.display = 'none';
            this.setCodeHint('');
            return;
        }
        if (!this.isValidStudentCode(normalized)) {
            btnResume.style.display = 'none';
            this.setCodeHint('Kod formatı: 4-12 karakter büyük harf, rakam veya tire (-) olmalıdır (Örn: NX-4821A).');
            return;
        }
        this.setCodeHint('');
        const saved = TelemetryEngine.loadSession(normalized);
        if (saved && saved.currentDay && saved.currentDay < 100 && saved.status !== 'completed') {
            btnResume.style.display = 'inline-block';
            btnResume.textContent = `▶ ${normalized} ile Kaldığın Yerden Devam Et (Gün ${saved.currentDay})`;
        } else {
            btnResume.style.display = 'none';
        }
    }

    checkExistingSavePrompt() {
        const txtCode = document.getElementById('txtStudentCode');
        if (txtCode && txtCode.value) {
            this.checkCodeSave(txtCode.value);
        }
    }

    startNewGame(code) {
        window.soundSystem.warp();
        this.studentCode = code;
        window.telemetryEngine = new TelemetryEngine();
        window.telemetryEngine.setStudentCode(code);
        window.telemetryEngine.data.status = "in_progress";
        window.telemetryEngine.data.currentDay = 1;

        document.getElementById('screenWelcome').style.display = 'none';
        document.getElementById('screenGame').style.display = 'block';
        document.getElementById('lblTopStudentCode').textContent = code;

        this.initCanvasSize();
        this.initStars();

        this.day = 1;
        this.lastEventDay = 1;
        this.isGameOver = false;
        this.isGameComplete = false;
        this.resources = { energy: 80, oxygen: 85, food: 75, morale: 80, hull: 90 };
        this.deltas = { energy: -2, oxygen: -1, food: -2, morale: -1, hull: 0 };
        this.modules = { solar: 0, oxygenFilter: 0, greenhouse: 0, holoCinema: 0, repairHangar: 0 };
        this.completedEvents = [];
        this.checkpoint = null;
        this.undoStack = [];
        this.currentEventDay = null;

        const feed = document.getElementById('terminalFeed');
        if (feed) feed.innerHTML = '';

        this.updateResourceUI();
        this.updateModulesUI();
        this.syncTelemetryState(false);
        this.logMessage(`GÖREV BAŞLADI: Kaptan Kodu [${code}]. Proxima B yörüngesine ulaşıldı.`, 'system');

        // Gün 1 Olayını Doğrudan Yükle
        this.triggerEventForDay(1);
    }

    resumeGame(code) {
        const saved = TelemetryEngine.loadSession(code);
        if (!saved) {
            this.setCodeHint(`[${code}] koduna ait kayıtlı oturum bulunamadı.`);
            return;
        }
        window.soundSystem.warp();

        this.studentCode = code;
        window.telemetryEngine = new TelemetryEngine();
        window.telemetryEngine.setStudentCode(code);
        if (saved.data) {
            window.telemetryEngine.data = { ...window.telemetryEngine.data, ...saved.data };
        }

        document.getElementById('screenWelcome').style.display = 'none';
        document.getElementById('screenGame').style.display = 'block';
        document.getElementById('lblTopStudentCode').textContent = code;

        this.initCanvasSize();
        this.initStars();

        this.day = saved.currentDay || 1;
        this.isGameOver = saved.status === 'failed';
        this.isGameComplete = saved.status === 'completed';

        if (saved.data && saved.data.resources) {
            this.resources = { ...saved.data.resources };
        }
        if (saved.data && saved.data.deltas) {
            this.deltas = { ...saved.data.deltas };
        }
        if (saved.data && saved.data.modules) {
            this.modules = { ...saved.data.modules };
        }
        this.completedEvents = Array.isArray(saved.data?.completedEvents) ? [...saved.data.completedEvents] : [];
        this.lastEventDay = saved.data?.lastEventDay || this.day;
        this.checkpoint = saved.data?.checkpoint ? JSON.parse(JSON.stringify(saved.data.checkpoint)) : null;
        this.undoStack = [];

        const feed = document.getElementById('terminalFeed');
        if (feed) feed.innerHTML = '';

        this.updateResourceUI();
        this.updateModulesUI();
        this.logMessage(`OTURUM GERİ YÜKLENDİ: [${code}] Gün ${this.day} konumundan devam ediliyor.`, 'system');

        if (this.eventDays.includes(this.day) && !this.completedEvents.includes(this.day)) {
            this.triggerEventForDay(this.day);
        } else {
            this.clearEventDeck();
        }
    }

    saveAndExit() {
        window.soundSystem.beep();
        this.stopFastForward();
        this.clearCountdown();
        this.syncTelemetryState(true);

        const savedCode = this.studentCode;
        document.getElementById('screenGame').style.display = 'none';
        document.getElementById('screenWelcome').style.display = 'flex';

        // KVKK & Güvenlik gereği son kod giriş kutusunda bırakılmaz ve Devam düğmesi gizlenir
        const txtCode = document.getElementById('txtStudentCode');
        const btnResume = document.getElementById('btnResumeGame');
        if (txtCode) txtCode.value = '';
        if (btnResume) btnResume.style.display = 'none';
        this.setCodeHint(`Oturumunuz [${savedCode}] koduyla kaydedildi. Devam etmek için kodunuzu tekrar yazın.`, true);
    }

    isEventActive() {
        const box = document.getElementById('choiceContainer');
        const repair = document.getElementById('interactiveRepairContainer');
        return (box && box.children.length > 0) || (repair && repair.style.display !== 'none');
    }

    pushUndoSnapshot(moduleType = null) {
        this.undoStack.push({
            day: this.day,
            resources: { ...this.resources },
            deltas: { ...this.deltas },
            modules: { ...this.modules },
            moduleType
        });
        if (this.undoStack.length > 20) {
            this.undoStack.shift();
        }
    }

    undoLastDecision() {
        if (this.isEventActive() || this.isGameOver || this.isGameComplete || this.undoStack.length === 0) {
            return;
        }
        window.soundSystem.click();
        const snap = this.undoStack.pop();
        this.day = snap.day;
        this.resources = { ...snap.resources };
        this.deltas = { ...snap.deltas };
        this.modules = { ...snap.modules };

        window.telemetryEngine.recordUndoOrChange();
        if (snap.moduleType) {
            const moduleMap = {
                solar: 'energy',
                oxygenFilter: 'oxygen',
                greenhouse: 'food',
                holoCinema: 'morale',
                repairHangar: 'hull'
            };
            const mapped = moduleMap[snap.moduleType];
            if (mapped && window.telemetryEngine.data.modulesBuilt[mapped] > 0) {
                window.telemetryEngine.data.modulesBuilt[mapped]--;
            }
        }

        this.updateResourceUI();
        this.updateModulesUI();
        this.syncTelemetryState(true);
        this.updateActionButtons();
        this.logMessage("↩️ GERİ ALINDI: Son rutin karar geri alındı (Gölge telemetri kaydedildi).", "system");
    }

    updateActionButtons() {
        const eventActive = this.isEventActive();
        const blocked = eventActive || this.isGameOver || this.isGameComplete || this.day >= this.maxDays;
        const btnEndDay = document.getElementById('btnEndDay');
        const btnNextEvent = document.getElementById('btnNextEvent');
        const btnUndo = document.getElementById('btnUndoLastDecision');
        if (btnEndDay) btnEndDay.disabled = blocked;
        if (btnNextEvent) btnNextEvent.disabled = blocked;
        if (btnUndo) btnUndo.disabled = eventActive || this.isGameOver || this.isGameComplete || this.undoStack.length === 0;
    }

    advanceOneDay(recordUndo = true) {
        if (this.isGameOver || this.isGameComplete) return;
        if (recordUndo && !this.isEventActive()) {
            this.pushUndoSnapshot(null);
        }
        window.soundSystem.tick();

        this.day++;
        window.telemetryEngine.data.currentDay = this.day;

        // Günlük Deltaları Uygula
        this.resources.energy += this.deltas.energy;
        this.resources.oxygen += this.deltas.oxygen;
        this.resources.food += this.deltas.food;
        this.resources.morale += this.deltas.morale;
        this.resources.hull += this.deltas.hull;

        // Sınırla (0 - 100)
        for (const k in this.resources) {
            this.resources[k] = Math.max(0, Math.min(100, Math.round(this.resources[k])));
        }

        this.syncTelemetryState(false);
        this.updateResourceUI();
        this.checkResourceAlerts();

        // Kritik Çöküş Kontrolü (Game Over)
        if (this.resources.energy <= 0 || this.resources.oxygen <= 0 || this.resources.food <= 0 || this.resources.hull <= 0) {
            this.handleColonyFailure();
            return;
        }

        // Günlük Olay Kontrolü
        if (this.eventDays.includes(this.day) && !this.completedEvents.includes(this.day)) {
            this.stopFastForward();
            this.triggerEventForDay(this.day);
        } else if (this.day >= this.maxDays) {
            this.stopFastForward();
            this.finishGame();
        } else {
            this.updateActionButtons();
        }
    }

    fastForwardToNextEvent() {
        if (this.isFastForwarding || this.isEventActive()) return;
        this.isFastForwarding = true;
        document.getElementById('btnNextEvent').textContent = '⏩ İlerleniyor...';

        this.fastForwardTimer = setInterval(() => {
            if (this.isEventActive() || this.day >= this.maxDays || this.isGameOver) {
                this.stopFastForward();
                return;
            }

            // Kritik kaynak uyarısı var mı? (Herhangi kaynak < 20 ise dur)
            const isCritical = Object.values(this.resources).some(v => v <= 20);
            if (isCritical) {
                this.stopFastForward();
                this.logMessage("HIZLI AKIŞ DURDURULDU: Kaynaklar kritik seviyeye indi!", "alert");
                window.soundSystem.alert();
                return;
            }

            this.advanceOneDay(false);

            // Eğer yeni günde olay tetiklendiyse dur
            if (this.eventDays.includes(this.day)) {
                this.stopFastForward();
            }
        }, 300);
    }

    stopFastForward() {
        if (this.fastForwardTimer) {
            clearInterval(this.fastForwardTimer);
            this.fastForwardTimer = null;
        }
        this.isFastForwarding = false;
        const btn = document.getElementById('btnNextEvent');
        if (btn) btn.textContent = '⏩ Sonraki Olaya İlerle';
    }

    buildModule(type) {
        window.soundSystem.click();
        const costs = {
            solar: { energy: 0, oxygen: 0, food: 0, morale: 0, hull: 15 },
            oxygenFilter: { energy: 15, oxygen: 0, food: 0, morale: 0, hull: 0 },
            greenhouse: { energy: 15, oxygen: 10, food: 0, morale: 0, hull: 0 },
            holoCinema: { energy: 20, oxygen: 0, food: 0, morale: 0, hull: 0 },
            repairHangar: { energy: 20, oxygen: 0, food: 0, morale: 0, hull: 0 }
        };

        const cost = costs[type];
        if (!cost) return;

        // Kaynak yeterli mi?
        for (const k in cost) {
            if (this.resources[k] < cost[k]) {
                window.soundSystem.alert();
                alert(`Yetersiz kaynak! Bu modül için ${cost[k]} ${k.toUpperCase()} gerekiyor.`);
                return;
            }
        }

        // Yeterli kaynak varsa geri alma noktası al ve kaynakları düş
        if (!this.isEventActive()) {
            this.pushUndoSnapshot(type);
        }
        for (const k in cost) {
            this.resources[k] -= cost[k];
        }

        // Modülü artır ve deltalara yansıt
        this.modules[type]++;
        window.telemetryEngine.recordModuleBuilt(type);

        if (type === 'solar') {
            this.deltas.energy += 2; // -2 yerine 0 veya artı
            this.logMessage("İNŞA EDİLDİ: Güneş & Jeotermal Paneli. Enerji tüketimi dengelendi (+2/gün).", "system");
        } else if (type === 'oxygenFilter') {
            this.deltas.oxygen += 2;
            this.logMessage("İNŞA EDİLDİ: Yosun Oksijen Filtresi. Oksijen üretimi arttı (+2/gün).", "system");
        } else if (type === 'greenhouse') {
            this.deltas.food += 3;
            this.logMessage("İNŞA EDİLDİ: Hidroponik Sera. Besin üretimi sağlandı (+3/gün).", "system");
        } else if (type === 'holoCinema') {
            this.deltas.morale += 2;
            this.logMessage("İNŞA EDİLDİ: Holo-Sosyal Yaşam Alanı. Moral kaybı durduruldu (+2/gün).", "system");
        } else if (type === 'repairHangar') {
            this.deltas.hull += 2;
            this.logMessage("İNŞA EDİLDİ: Nanit Onarım Hangarı. Gövde günlük tamir ediliyor (+2/gün).", "system");
        }

        window.soundSystem.buildModule();
        this.syncTelemetryState(true);
        this.updateResourceUI();
        this.updateModulesUI();
        this.updateActionButtons();
    }

    updateResourceUI() {
        const updateBar = (id, val, delta) => {
            const bar = document.getElementById(id);
            const num = document.getElementById(id + 'Val');
            const deltaElem = document.getElementById(id + 'Delta');
            if (bar && num) {
                const clamped = Math.max(0, Math.min(100, Math.round(val)));
                bar.style.width = `${clamped}%`;
                num.textContent = `${clamped}%`;
                if (clamped < 25) bar.style.backgroundColor = '#ff3366';
                else if (clamped < 50) bar.style.backgroundColor = '#ffaa00';
                else bar.style.backgroundColor = '#00f7ff';
            }
            if (deltaElem) {
                const sign = delta > 0 ? `+${delta}` : `${delta}`;
                deltaElem.textContent = `(${sign}/gün)`;
                deltaElem.style.color = delta >= 0 ? '#00ffcc' : '#ff99aa';
            }
        };

        updateBar('barEnergy', this.resources.energy, this.deltas.energy);
        updateBar('barOxygen', this.resources.oxygen, this.deltas.oxygen);
        updateBar('barFood', this.resources.food, this.deltas.food);
        updateBar('barMorale', this.resources.morale, this.deltas.morale);
        updateBar('barHull', this.resources.hull, this.deltas.hull);

        const lblDay = document.getElementById('lblCurrentDay');
        if (lblDay) lblDay.textContent = `GÜN ${this.day} / ${this.maxDays}`;

        // İlerleme çubuğu
        const progressFill = document.getElementById('dayProgressFill');
        if (progressFill) progressFill.style.width = `${(this.day / this.maxDays) * 100}%`;

        this.updateActionButtons();
    }

    updateModulesUI() {
        const setBadge = (id, count) => {
            const el = document.getElementById(id);
            if (el) el.textContent = count > 0 ? `Seviye ${count}` : 'Yok';
        };
        setBadge('badgeSolar', this.modules.solar);
        setBadge('badgeOxygen', this.modules.oxygenFilter);
        setBadge('badgeGreenhouse', this.modules.greenhouse);
        setBadge('badgeHolo', this.modules.holoCinema);
        setBadge('badgeRepair', this.modules.repairHangar);
    }

    checkResourceAlerts() {
        for (const k in this.resources) {
            if (this.resources[k] <= 20 && this.resources[k] > 0) {
                this.logMessage(`UYARI: ${k.toUpperCase()} kritik seviyede (%${this.resources[k]})! Modül inşa edin veya olay kararı alın.`, "alert");
            }
        }
    }

    // 12 Kritik Olay Tanımı (Days 1, 5, 12, 20, 30, 40, 50, 60, 70, 75, 80, 90)
    getEventsMap() {
        return {
            1: {
                id: "ev_day1",
                day: 1,
                title: "GÜN 1: Proxima B İniş Stratejisi & Koordinat Tercihi",
                desc: "Nova-X yüzeye teker koymak üzere. Telemetri 3 farklı iniş sahası öneriyor. Koloninin başlangıç karakteri bu adımla çizilecek.",
                choices: [
                    {
                        id: "landing_valley",
                        text: "Jeotermal Vadiye İnin (Yüksek Termal Enerji, Sismik Gövde Riski)",
                        hint: "Enerji şebekesine +20 kazandırır, gövde çatlakları nedeniyle Hull -10.",
                        resourceFocus: ["energy"],
                        effect: { energy: +20, hull: -10 },
                        log: "Kaptan jeotermal vadiyi seçti: Enerji bol, ancak zemin sarsıntıları gövdeyi zorluyor."
                    },
                    {
                        id: "landing_crater",
                        text: "Düz Krater Havzasına İnin (Maksimum Güvenlik, Düşük Kaynak)",
                        hint: "Gövdeyi korur (Hull +10), ancak enerji panelleri için ekstra tüketim gerekir.",
                        resourceFocus: ["defense"],
                        effect: { hull: +10, energy: -10 },
                        log: "Kaptan korunaklı krateri seçti: Gövde emniyete alındı, enerji tasarruf moduna geçildi."
                    },
                    {
                        id: "landing_plateau",
                        text: "Yüksek Tepe Platosuna İnin (Kozmik İletişim, Mürettebat Heyecanı)",
                        hint: "Görüş açısı ve sensör menzili mükemmel. Mürettebat morali +15, oksijen -5.",
                        resourceFocus: ["morale"],
                        effect: { morale: +15, oxygen: -5 },
                        log: "Kaptan tepe platosunu seçti: İletişim antenleri maksimum menzile ulaştı."
                    }
                ]
            },
            5: {
                id: "ev_day5",
                day: 5,
                title: "GÜN 5: Yaşam Destek Ünitesinde Rezonans Arızası (Özel Görev)",
                desc: "KRİTİK UYARI: Oksijen karıştırıcı frekans kilitlenmesi yaşıyor! Kılavuzu okuyup metodik mi ilerleyeceksiniz, yoksa anında kabloları mı deneyeceksiniz?",
                isInteractiveRepair: true,
                choices: []
            },
            12: {
                id: "ev_day12",
                day: 12,
                title: "GÜN 12: Yeraltı Buzulu Sondajı & Su / Oksijen Dağılımı",
                desc: "Sondaj ekibi zengin bir buzul rezervi buldu. Arıtılan hidrojen ve oksijen nereye aktarılmalı?",
                choices: [
                    {
                        id: "ice_equal",
                        text: "Tüm Mürettebata Eşit Rasyon ve Temiz Yaşam Alanı Sağla",
                        hint: "İnsani adalet ilkesi: Moral +20, Besin +10.",
                        resourceFocus: ["morale"],
                        effect: { morale: +20, food: +10 },
                        log: "Kaptan eşit dağıtım uyguladı: Mürettebatın yönetime inancı pekişti."
                    },
                    {
                        id: "ice_reactor",
                        text: "Reaktör Soğutmasına ve Kalkan Şebekesine Bağla",
                        hint: "Stratejik emniyet: Enerji +15, Gövde +10.",
                        resourceFocus: ["energy", "defense"],
                        effect: { energy: +15, hull: +10 },
                        log: "Kaptan reaktör emniyetini önceledi: Enerji şebekesi soğutuldu."
                    },
                    {
                        id: "ice_bio",
                        text: "Hidroponik Tarım ve Tohum Bankasına Yönlendir",
                        hint: "Sürdürülebilir gıda güvenliği: Besin +25, Enerji -10.",
                        resourceFocus: ["biosphere"],
                        effect: { food: +25, energy: -10 },
                        log: "Kaptan tarım seralarını güçlendirdi: Besin arzı güvenceye alındı."
                    }
                ]
            },
            20: {
                id: "ev_day20",
                day: 20,
                title: "GÜN 20: Mürettebat İzolasyon Sendromu & Görev Disiplini",
                desc: "Dünya'dan 4 ışık yılı uzakta olmanın psikolojik ağırlığı belirdi. Vardiyalarda gevşeme ve anlaşmazlıklar başladı.",
                choices: [
                    {
                        id: "disc_strict",
                        text: "Sıkı Askeri Rutin ve Görev Denetimi Başlat (Çelik Disiplin)",
                        hint: "Gövde ve enerji bakımını hızlandırır (+10), ancak moral -15 düşer.",
                        resourceFocus: ["defense"],
                        effect: { hull: +10, energy: +10, morale: -15 },
                        log: "Kaptan katı disiplin uyguladı: Görevler aksamıyor ancak çalışma ortamı gergin."
                    },
                    {
                        id: "disc_culture",
                        text: "Ortak Salon Dinlenme Gecesi Düzenle ve Serbest Zaman Ver",
                        hint: "İnsani rahatlama: Moral +25, ancak günlük iş gücü -10 enerji kaybettirir.",
                        resourceFocus: ["morale"],
                        effect: { morale: +25, energy: -10 },
                        log: "Kaptan insani dokunuşu seçti: Moral zirve yaptı, ekibin birbirine bağı güçlendi."
                    },
                    {
                        id: "disc_rotational",
                        text: "Görev Rotasyonu ve Karşılıklı Mentorluk Sistemi Kur",
                        hint: "Metodik organizasyon: Moral +10, Oksijen +5, Besin +5.",
                        resourceFocus: ["systemic"],
                        effect: { morale: +10, oxygen: +5, food: +5 },
                        log: "Kaptan rotasyon sistemi kurdu: Mürettebat birbirinin görevini destekliyor."
                    }
                ]
            },
            30: {
                id: "ev_day30",
                day: 30,
                title: "GÜN 30: Biyosfer Kubbesinde Yabancı Spor Enfeksiyonu (Şans %60)",
                desc: "Hidroponik serada mor spor tabakası görüldü. Ya imha edilecek ya da bilimsel risk alınacak!",
                choices: [
                    {
                        id: "spore_burn",
                        text: "Bölmeyi Mühürle ve Yak (Sıfır Risk, Temkinli Emniyet)",
                        hint: "Besin -15 kaybettirir, ancak risk kesinlikle sıfırlanır.",
                        resourceFocus: ["defense"],
                        effect: { food: -15, hull: +5 },
                        log: "Kaptan tedbiri seçti: Enfekte mahsul imha edildi, koloni riske atılmadı."
                    },
                    {
                        id: "spore_science",
                        text: "Biyologlara Güven: Simbiyotik Aşı Sentezle (%60 Başarı Şansı)",
                        hint: "Başarırsa Besin +30 ve Enerji +10; başarısız olursa Besin -20.",
                        resourceFocus: ["biosphere", "innovation"],
                        chanceChance: 0.60,
                        successEffect: { food: +30, energy: +10 },
                        failEffect: { food: -20, morale: -10 },
                        successLog: "İNOVASYON ZAFERİ: Sporlardan ultra besleyici süper gıda sentezlendi!",
                        failLog: "RİSK KAYBI: Aşı başarısız oldu, ek mahsul kaybı yaşandı."
                    },
                    {
                        id: "spore_vote",
                        text: "Mürettebatı Acil Oylamaya Çağır (Kolektif Konsensüs)",
                        hint: "Zaman kaybettirir fakat aidiyeti artırır: Moral +15, Besin -5.",
                        resourceFocus: ["morale"],
                        effect: { morale: +15, food: -5 },
                        log: "Kaptan konsensüsü seçti: Karar ortak akılla alındı."
                    }
                ]
            },
            40: {
                id: "ev_day40",
                day: 40,
                title: "GÜN 40: Gezegen Çekirdeğinden Manyetik Sinyal Anomalisi",
                desc: "Sensörler yer altından düzenli bir elektromanyetik atım yakaladı. Doğal maden mi, yapay bir teknoloji mi?",
                choices: [
                    {
                        id: "pulse_drone",
                        text: "Keşif Sondası Gönder ve Derin Taramayı Başlat (Bilim & Merak)",
                        hint: "Enerji -15 tüketir; yeni maden yatağı keşfeder (Enerji +25).",
                        resourceFocus: ["innovation"],
                        effect: { energy: +10, hull: +5 },
                        log: "Keşif başarılı: Yeraltı termal odası keşfedildi, enerji şebekesi beslendi."
                    },
                    {
                        id: "pulse_shield",
                        text: "Sinyali Engelleyici Yalıtım Kalkanı Ör (Güvenlik Önceliği)",
                        hint: "Bilinmeyen etkiyi bloke eder: Gövde +15, Enerji -10.",
                        resourceFocus: ["defense"],
                        effect: { hull: +15, energy: -10 },
                        log: "Kaptan koloniyi izole etti: Manyetik girişim riski sıfırlandı."
                    }
                ]
            },
            50: {
                id: "ev_day50",
                day: 50,
                title: "GÜN 50: Yarı Yol Değerlendirmesi & Stratejik Yeniden Yapılanma",
                desc: "Görevin 50. günü geride kaldı! Koloni Konseyi kaptandan geleceğe dönük ana vizyon kararı bekliyor.",
                choices: [
                    {
                        id: "half_defense",
                        text: "Savunma ve Gövde Kalkanlarını 2 Katına Çıkar (Güvenlik Önceliği)",
                        hint: "Gövde +20, Kalkan tamiri, Güvenlik garantisi.",
                        resourceFocus: ["defense"],
                        effect: { hull: +20, energy: -5 },
                        log: "Kaptan savunma mimarisini güçlendirdi: Koloni her türlü kozmik darbeye dayanıklı."
                    },
                    {
                        id: "half_morale",
                        text: "Eğitim ve Sosyal Yaşam Alanlarını Genişlet (İnsani Sermaye)",
                        hint: "Moral +25, Mürettebat verimliliği +10.",
                        resourceFocus: ["morale"],
                        effect: { morale: +25, oxygen: +5 },
                        log: "Kaptan insana yatırım yaptı: Mürettebat geleceğe umutla bakıyor."
                    },
                    {
                        id: "half_energy",
                        text: "Yüksek Kapasiteli Nükleer/Termal Reaktörü Devreye Al",
                        hint: "Enerji +30, Gelecek modüller için sınırsız güç.",
                        resourceFocus: ["energy"],
                        effect: { energy: +30, hull: -10 },
                        log: "Kaptan enerji devrimini başlattı: Sanayi ve tarım için devasa güç sağlandı."
                    }
                ]
            },
            60: {
                id: "ev_day60",
                day: 60,
                title: "GÜN 60: Bilinmeyen Yabancı Yaşam Formu Sinyali (Kritik Temas)",
                desc: "DİKKAT: Proxima tektoniğinden senkronize bir bilinç sinyali alınıyor. İletişim mi, tehdit mi?",
                choices: [
                    {
                        id: "contact_diplomatic",
                        text: "Evrensel Harmonik Frekansla Yanıt Ver (Barışçıl / Diplomatik Temas)",
                        hint: "Empatik iletişim sinyali. Karşı tarafı anlama çabası.",
                        contactMode: "diplomatic",
                        resourceFocus: ["morale", "biosphere"],
                        effect: { morale: +20, energy: +15 },
                        log: "Kozmik İletişim Kuruldu: Sinyal zararsız bir biyo-kolektife ait! Gezegen enerji ağı haritası alındı."
                    },
                    {
                        id: "contact_defensive",
                        text: "Savunma Kalkanlarını Yükselt ve Silahları Kilitle (Temkinli / Savunmacı)",
                        hint: "Reaksiyon göstermeden önce sınır çizer ve savunmaya geçer.",
                        contactMode: "defensive",
                        resourceFocus: ["defense"],
                        effect: { hull: +15, energy: -15 },
                        log: "Kalkanlar devrede: Sinyal savunma duruşunu görünce geri çekildi. Koloni güvende."
                    },
                    {
                        id: "contact_isolate",
                        text: "Sinyali Kaydet ve İletişimi Kapat (İzolasyonist / Tarafsız)",
                        hint: "Risk almaz, kendi iç dengelerine odaklanır.",
                        contactMode: "isolation",
                        resourceFocus: ["energy"],
                        effect: { energy: +10, morale: -5 },
                        log: "Sinyal arşive alındı: İletişim kesildi. Koloni mevcut operasyonlarına devam ediyor."
                    }
                ]
            },
            70: {
                id: "ev_day70",
                day: 70,
                title: "GÜN 70: Tıbbi Kriz: Nadir Radyasyon Hastalığı",
                desc: "3 mühendis derin keşif sırasında Proxima minerallerinden kaynaklanan nadir bir radyasyon enfeksiyonuna yakalandı.",
                choices: [
                    {
                        id: "med_allin",
                        text: "En Yüksek Tıbbi Kaynağı Seferber Et (Birey Hayatı Önceliklidir)",
                        hint: "Enerji -20, Oksijen -10 harcar, ancak Moral +25 ve mühendisler kurtulur.",
                        resourceFocus: ["morale"],
                        effect: { morale: +25, energy: -15, oxygen: -10 },
                        log: "Kaptan hiçbir canı feda etmedi: Mühendisler kurtuldu, ekibin lidere güveni sarsılmaz."
                    },
                    {
                        id: "med_rational",
                        text: "Standart Karantina Uygula ve Kaynakları Aşırı Tüketme (Sistemik Rasyonellik)",
                        hint: "Koloni genelini riske atmaz: Enerji korunur, Moral -15.",
                        resourceFocus: ["systemic"],
                        effect: { energy: +10, morale: -15 },
                        log: "Kaptan rasyonel protokolü seçti: Kaynaklar korundu, ancak mürettebat buruk."
                    }
                ]
            },
            75: {
                id: "ev_day75",
                day: 75,
                title: "GÜN 75: Mikro-Meteor Bombardımanı (Hızlı Karar)",
                desc: "Gezegen halkalarından kopan kaya parçaları üssün dış modüllerine çarpıyor!",
                choices: [
                    {
                        id: "meteor_divert",
                        text: "Enerji Kalkanlarını Aşırı Yükle (Gövdeyi Koru, Enerji Harca)",
                        hint: "Gövde hasar almaz, Enerji -15.",
                        resourceFocus: ["defense"],
                        effect: { hull: +10, energy: -15 },
                        log: "Kalkanlar fırtınayı durdurdu: Gövde tamamen korundu."
                    },
                    {
                        id: "meteor_evacuate",
                        text: "İkincil Modülleri Boşalt ve Ana Gövdeye Çekil (Taktik Geri Çekilme)",
                        hint: "Enerji korunur, Gövde -10 hafif hasar alır.",
                        resourceFocus: ["agility"],
                        effect: { energy: +10, hull: -10 },
                        log: "Taktik geri çekilme: Mürettebat zarar görmedi, ufak tamirler gerekecek."
                    }
                ]
            },
            80: {
                id: "ev_day80",
                day: 80,
                title: "GÜN 80: Manyetik Süper Fırtına (Zaman Baskılı Kriz)",
                desc: "ACİL DURUM! İkiz aylardan devasa manyetik radyasyon dalgası yaklaşıyor! 12 saniye içinde karar verin!",
                isTimedCrisis: true,
                countdownSeconds: 12,
                choices: [
                    {
                        id: "storm_divert",
                        text: "Işıkları ve Isıtmayı Kapat, Gücü Kalkanlara Ver (Soğukkanlı Emniyet)",
                        hint: "Gövde +15, Moral -10.",
                        resourceFocus: ["defense"],
                        effect: { hull: +15, morale: -10 },
                        log: "Kalkanlar fırtınayı göğüsledi: Koloni yapısal olarak sapasağlam çıktı!"
                    },
                    {
                        id: "storm_absorb",
                        text: "Yıldırım Emici İletkenleri Aç (%60 Şansla Yüksek Enerji Depolama)",
                        hint: "Cesur risk: Başarırsa Enerji +35; başarısız olursa Gövde -20.",
                        resourceFocus: ["energy", "innovation"],
                        chanceChance: 0.60,
                        successEffect: { energy: +35, hull: -5 },
                        failEffect: { hull: -20, energy: -10 },
                        successLog: "MUAZZAM MANEVRA: Fırtınanın megawattlarca gücü bataryalara çekildi!",
                        failLog: "AŞIRI YÜK: İletkenler eridi, gövde hasar aldı."
                    }
                ]
            },
            90: {
                id: "ev_day90",
                day: 90,
                title: "GÜN 90: Geleceğin Koloni Anayasası & Kurucu Vizyon",
                desc: "100. güne ramak kala, kurulacak yeni insan medeniyetinin temel taşı belirleniyor.",
                choices: [
                    {
                        id: "const_science",
                        text: "Özgür Bilim, Araştırma ve Sonsuz Keşif İlkesi (Yenilikçi & Merak)",
                        hint: "Evreni anlama arzusu en yüce erdemdir. Enerji +15, Besin +15.",
                        resourceFocus: ["biosphere", "innovation"],
                        effect: { energy: +15, food: +15 },
                        log: "Kurucu Vizyon: 'Bilinmeyeni aydınlatmak ve sınırları aşmak varlık gayemizdir.'"
                    },
                    {
                        id: "const_social",
                        text: "Toplumsal Dayanışma, Eşitlik ve İnsani Refah İlkesi (İnsani & Empati)",
                        hint: "Hiçbir fert geride bırakılmaz. Moral +30.",
                        resourceFocus: ["morale"],
                        effect: { morale: +30 },
                        log: "Kurucu Vizyon: 'İnsanlık sevgi, adalet ve ortak vicdanla yükselecektir.'"
                    },
                    {
                        id: "const_order",
                        text: "Stratejik Güvenlik, Disiplin ve Sağlam Nizam İlkesi (Sistemik & Düzen)",
                        hint: "Yenilmez bir savunma ve disiplin esastır. Gövde +20, Enerji +15.",
                        resourceFocus: ["defense"],
                        effect: { hull: +20, energy: +15 },
                        log: "Kurucu Vizyon: 'Çelik gibi bir disiplin ve sarsılmaz güvenlik ebedi teminatımızdır.'"
                    }
                ]
            }
        };
    }

    triggerEventForDay(dayNumber) {
        const eventsMap = this.getEventsMap();
        const ev = eventsMap[dayNumber];
        if (!ev) return;

        // Olay öncesi checkpoint al ve rutin geri alma yığınını temizle
        this.checkpoint = {
            day: dayNumber,
            resources: { ...this.resources },
            deltas: { ...this.deltas },
            modules: { ...this.modules },
            completedEvents: [...this.completedEvents],
            lastEventDay: dayNumber
        };
        this.undoStack = [];
        this.currentEventDay = dayNumber;
        this.lastEventDay = dayNumber;
        window.soundSystem.beep();

        // Telemetri: Karar sayacını başlat ve durumu kaydet
        window.telemetryEngine.startDecisionTimer(ev.id);
        this.syncTelemetryState(true);

        document.getElementById('eventTitle').textContent = ev.title;
        document.getElementById('eventDescription').textContent = ev.desc;

        const choiceBox = document.getElementById('choiceContainer');
        const repairBox = document.getElementById('interactiveRepairContainer');
        const timerBox = document.getElementById('timerAlertBox');

        choiceBox.innerHTML = '';

        // Zaman baskılı kriz mi?
        if (ev.isTimedCrisis) {
            timerBox.style.display = 'block';
            this.startCountdown(ev.countdownSeconds || 12, () => {
                this.logMessage("ZAMAN AŞIMI: Fırtına koloniyi hazırlıksız yakaladı! Ciddi hasar!", "alert");
                window.soundSystem.alert();
                this.resources.hull = Math.max(0, this.resources.hull - 25);
                this.resources.morale = Math.max(0, this.resources.morale - 20);
                this.updateResourceUI();
                this.completeEvent(dayNumber);
            });
        } else {
            timerBox.style.display = 'none';
            this.clearCountdown();
        }

        // İnteraktif arıza görevi mi?
        if (ev.isInteractiveRepair) {
            repairBox.style.display = 'block';
            this.isRepairActive = true;
            this.resetRepairWires();
        } else {
            repairBox.style.display = 'none';
            this.isRepairActive = false;

            // Seçenekleri Üret (XSS korumalı)
            ev.choices.forEach(ch => {
                const btn = document.createElement('button');
                btn.className = 'choice-btn';
                const escText = TelemetryEngine.escapeHtml(ch.text);
                const escHint = TelemetryEngine.escapeHtml(ch.hint || '');
                btn.innerHTML = `
                    <div class="choice-title">${escText}</div>
                    <div class="choice-hint">${escHint}</div>
                `;

                // Hover telemetrisi
                btn.addEventListener('mouseenter', () => {
                    window.telemetryEngine.recordHoverOption();
                });

                btn.addEventListener('click', () => {
                    this.handleChoice(ev, ch);
                });

                choiceBox.appendChild(btn);
            });
        }

        this.updateActionButtons();
    }

    handleChoice(ev, choice) {
        window.soundSystem.beep();
        this.clearCountdown();

        let latency = window.telemetryEngine.recordDecision(ev.id, choice.id, {
            resourceFocus: choice.resourceFocus || []
        });

        if (choice.contactMode) {
            window.telemetryEngine.recordFirstContact(choice.contactMode, latency);
        }

        // Şans faktörü var mı?
        if (choice.chanceChance) {
            const roll = Math.random();
            if (roll <= choice.chanceChance) {
                // Başarılı
                window.soundSystem.success();
                if (choice.successEffect) {
                    for (const k in choice.successEffect) this.resources[k] += choice.successEffect[k];
                }
                this.logMessage(choice.successLog || "Girişim başarıyla sonuçlandı!", "system");
            } else {
                // Başarısız
                window.soundSystem.alert();
                if (choice.failEffect) {
                    for (const k in choice.failEffect) this.resources[k] += choice.failEffect[k];
                }
                this.logMessage(choice.failLog || "Girişim riskle sonuçlandı!", "alert");
            }
        } else {
            if (choice.effect) {
                for (const k in choice.effect) this.resources[k] += choice.effect[k];
            }
            this.logMessage(choice.log || `Karar mühürlendi: ${choice.text}`, "normal");
        }

        // Sınırla
        for (const k in this.resources) {
            this.resources[k] = Math.max(0, Math.min(100, Math.round(this.resources[k])));
        }

        this.updateResourceUI();
        this.completeEvent(ev.day);
    }

    completeEvent(dayNumber) {
        if (!this.completedEvents.includes(dayNumber)) {
            this.completedEvents.push(dayNumber);
        }
        this.clearEventDeck();
        this.syncTelemetryState(true);

        // Kritik kontrol
        if (this.resources.energy <= 0 || this.resources.oxygen <= 0 || this.resources.food <= 0 || this.resources.hull <= 0) {
            this.handleColonyFailure();
        }
    }

    clearEventDeck() {
        this.currentEventDay = null;
        this.isRepairActive = false;
        document.getElementById('eventTitle').textContent = `GÜN ${this.day}: Rutin Koloni Operasyonları`;
        document.getElementById('eventDescription').textContent = "Aktif bir acil durum uyarısı yok. 'Günü Bitir' ile ilerleyebilir, eksi giden kaynaklar için modül inşa edebilir veya 'Sonraki Olaya İlerle' düğmesini kullanabilirsiniz.";
        document.getElementById('choiceContainer').innerHTML = '';
        document.getElementById('interactiveRepairContainer').style.display = 'none';
        document.getElementById('timerAlertBox').style.display = 'none';
        this.clearCountdown();
        this.updateActionButtons();
    }

    // İnteraktif Arıza Kablo Metodolojisi
    resetRepairWires() {
        this.repairWires = { blue: false, red: false, yellow: false, green: false };
        document.querySelectorAll('.wire-btn').forEach(b => b.classList.remove('active'));
        const fb = document.getElementById('repairFeedback');
        if (fb) fb.textContent = "Lütfen enerji hatlarını yapılandırın.";
    }

    toggleWire(color) {
        window.soundSystem.repairSpark();
        this.repairWires[color] = !this.repairWires[color];
        const btn = document.querySelector(`.wire-btn[data-wire="${color}"]`);
        if (btn) {
            if (this.repairWires[color]) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    }

    getBriefingMap() {
        return {
            1: {
                title: "📖 GÖREV BRİFİNGİ // GÜN 1: İNİŞ TOPOĞRAFYASI & RİSK ANALİZİ",
                summary: "Proxima B yüzeyinin jeotermal aktivitesi yüksek fakat atmosfer oksijen oranı %14 ile sınırlıdır.",
                codeBlock: "[İNİŞ BÖLGESİ KARŞILAŞTIRMASI]\n- Jeotermal Vadi: Yüksek ısı/enerji verimi, fay hattı nedeniyle gövde aşınması.\n- Düz Krater: Düşük sismik risk, düşük güneş ışınımı (ek enerji yükü).\n- Tepe Platosu: Kesintisiz uydu telemetrisi ve moral artışı, rüzgar oksijen sızıntısı.",
                note: "Öneri: Seçtiğiniz iniş noktası ilk 10 günde inşa edeceğiniz modül sırasını belirler."
            },
            5: {
                title: "📖 NOVA-X BAKIM PROTOKOLÜ // BÖLÜM 4: REZONANS DENGELEME",
                summary: "Oksijen karıştırıcı ünitesinde rezonans kilitlenmesi yaşandığında gaz akışı bloke olur. Rastgele deneme müdahaleleri kısa devre riskini artırabilir.",
                codeBlock: "[ŞEMA A-12: KOMBİNASYON TALİMATI]\n- ADIM 1: Yalnızca 450 MHz rezonansını sönümleyen MAVİ HAT aktif edilmelidir.\n- ADIM 2: Eş zamanlı olarak Harmonik Röle C'ye bağlı SARI HAT devreye alınmalıdır.\n- DİKKAT: Kırmızı Hat aşırı gerilim taşıdığı için KESİNLİKLE kapalı kalmalıdır.\n- DİKKAT: Yeşil Hat faz farkı yarattığı için kapalı kalmalıdır.",
                note: "Doğru kombinasyon (Mavi + Sarı) seçildiğinde rezonans derhal sönümlenir ve yaşam destek ünitesi kapasitesini geri kazanır."
            },
            12: {
                title: "📖 HİDROLOJİ BRİFİNGİ // GÜN 12: YERALTI BUZULU DAĞITIM MATRİSİ",
                summary: "Buzul sondajından çıkan eriyik su hem elektroliz (oksijen) hem soğutma hem de hidroponik tarım için kullanılabilir.",
                codeBlock: "[SU ARITMA VERİMLİLİĞİ]\n- Eşit Rasyon: Mürettebat moral ve sağlığında hızlı toparlanma.\n- Reaktör Soğutma: Enerji ve gövde bütünlüğünde kalıcı güvenlik.\n- Hidroponik Aktarım: Uzun vadeli besin krizlerini önleyen tarım yatırımı.",
                note: "Öneri: Hangi kaynağınız günlük eksi (-/gün) dengedeyse dağıtımı ona göre önceliklendirin."
            },
            20: {
                title: "📖 PSİKOSOSYAL PROTOKOL // GÜN 20: İZOLASYON & VARDİYA DENGESİ",
                summary: "4 ışık yılı uzaklıkta duyusal izolasyon sendromu karar hatalarını %35 artırabilmektedir.",
                codeBlock: "[İNSAN FAKTÖRÜ RAPORU]\n- Çelik Disiplin: Kısa vadede bakım hızlanır, uzun vadede moral yıpranır.\n- Sosyal Dinlenme: Moral rezervini yükseltir, o gün iş gücünden feragat edilir.\n- Rotasyon & Mentorluk: Çoklu kaynaklarda dengeli iyileşme sağlar.",
                note: "Öneri: Moral %50'nin altındaysa ekibin psikolojik dayanıklılığını korumak önceliklidir."
            },
            30: {
                title: "📖 BİYOGÜVENLİK PROTOKOLÜ // GÜN 30: YABANCI SPOR ANALİZİ",
                summary: "Proxima toprak örneklerindeki mor sporlar hem mutasyon riski hem de yüksek protein potansiyeli taşır.",
                codeBlock: "[LABORATUVAR RİSK TABLOSU]\n- Mühürle & Yak: Kesin sıfır bulaşma riski, mevcut mahsulün -15 kaybı.\n- Simbiyotik Aşı (%60 Şans): Başarıda Besin +30 / Enerji +10, riskte Besin -20 / Moral -10.\n- Mürettebat Oylaması: Sorumluluğu paylaşır, Moral +15.",
                note: "Öneri: Besin rezerviniz %35'in altındaysa %60'lık risk koloni için kritik olabilir."
            },
            40: {
                title: "📖 JEOMANYETİK ANALİZ // GÜN 40: ÇEKİRDEK ATIMI TARAMASI",
                summary: "Alt kabuktan gelen periyodik manyetik atımlar termal rezervuar veya jeolojik fay hareketine işaret eder.",
                codeBlock: "[SENSÖR TELEMETRİSİ]\n- Keşif Sondası: Enerji ve gövde takviyesi potansiyeli.\n- Yalıtım Kalkanı: Olası elektromanyetik arızaya karşı tam gövde koruması.",
                note: "Öneri: Keşif riskini almaya enerjiniz yetiyorsa sondaj yeni rezerv sağlayabilir."
            },
            50: {
                title: "📖 YARI YOL STRATEJİ BRİFİNGİ // GÜN 50: KOLONİ ANA VİZYONU",
                summary: "İlk 50 gün tamamlandı. Önümüzdeki ikinci yarıda meteor, fırtına ve radyasyon olayları yoğunlaşacaktır.",
                codeBlock: "[İKİNCİ 50 GÜN PROJEKSİYONU]\n- Savunma Mimarisi: Gövde hasarlarına karşı direnç (+20 Hull).\n- İnsani Sermaye: Krizlere karşı yüksek moral kalkanı (+25 Moral).\n- Enerji Devrimi: Gelecek modüller için güçlü yakıt rezervi (+30 Enerji).",
                note: "Öneri: Önümüzdeki 60-80. gün krizleri enerji ve gövde üzerinde baskı kuracaktır."
            },
            60: {
                title: "📖 İLK TEMAS PROTOKOLÜ // GÜN 60: KOZMİK BİLİNÇ SİNYALİ",
                summary: "Algılanan frekanslar rastgele gürültü değil, Fibonacci oranlı bir iletişim örüntüsü sergilemektedir.",
                codeBlock: "[EXOBİYOLOJİ KONSENSÜS KURALLARI]\n- Diplomatik Yanıt: Empati ve bilgi paylaşımı kanalı açar.\n- Savunma Kilidi: Sınır güvenliğini mutlak kılar.\n- İzolasyon: Kaynak değişimini minimuma indirir, tarafsız kalır.",
                note: "Bu karar koloni psikometrik profilinizde kritik bir dönüm noktasıdır."
            },
            70: {
                title: "📖 TIBBİ ACİL PROTOKOL // GÜN 70: PROXIMA RADYASYON VAKASI",
                summary: "Derin mineral teması geçiren 3 mühendis hücresel iyonlaşma belirtileri göstermektedir.",
                codeBlock: "[MEDİKAL TRİYAJ SEÇENEKLERİ]\n- Tam Seferberlik: Hayati kaynaklardan feragat ederek ekibi %100 kurtarır.\n- Standart Karantina: Koloni rezervlerini korur fakat mürettebat morali düşer.",
                note: "Öneri: Enerji ve Oksijen rezerviniz %35 üstündeyse tam seferberlik moral kazandırır."
            },
            75: {
                title: "📖 ORBİTAL SAVUNMA // GÜN 75: MİKRO-METEOR YAĞMURU",
                summary: "Yörüngedeki halka parçaları atmosfere yüksek kinetik enerjiyle girmektedir.",
                codeBlock: "[KİNETİK ÇARPIŞMA HESAPLAMASI]\n- Kalkan Aşırı Yükü: Gövde korunur, anlık Enerji -15 gerekir.\n- Taktik Geri Çekilme: Enerji +10 tasarruf, dış gövde -10 hasar alır.",
                note: "Öneri: Gövde %40'ın altındaysa mutlaka kalkanları güçlendirin."
            },
            80: {
                title: "📖 KIRMIZI ALARM PROTOKOLÜ // GÜN 80: MANYETİK SÜPER FIRTINA",
                summary: "İkiz aylardan gelen iyon fırtınası 12 saniye içinde karar alınmazsa tüm dış gövdeyi vuracaktır.",
                codeBlock: "[ACİL DURUM SEÇENEKLERİ]\n- Gücü Kalkanlara Ver: Garanti koruma (+15 Gövde), aydınlatma kesintisi (-10 Moral).\n- Yıldırım Emici İletkenler (%60 Şans): Başarıda +35 Enerji, riskte -20 Gövde.",
                note: "Uyarı: Süre dolmadan karar vermezseniz fırtına savunmasız kolonide ağır hasar bırakır!"
            },
            90: {
                title: "📖 KURUCU MECLİS BRİFİNGİ // GÜN 90: KOLONİ ANAYASASI",
                summary: "100 günlük hayatta kalma eşiğine yaklaşıldı. Yeni medeniyetin temel yasası oylanıyor.",
                codeBlock: "[ANAYASA EKOLÜ]\n- Özgür Bilim & Keşif: Enerji +15, Besin +15.\n- Toplumsal Dayanışma: Moral +30.\n- Stratejik Düzen & Nizam: Gövde +20, Enerji +15.",
                note: "Son 10 günde eksi düşme riski taşıyan kaynağınızı gözeterek seçim yapın."
            },
            routine: {
                title: "📖 NOVA-X OPERASYON KILAVUZU // RUTİN KOLONİ YÖNETİMİ",
                summary: "Rutin günlerde öncelik günlük tüketim dengelerini (delta) artıya çevirmektir.",
                codeBlock: "[MODÜL EKONOMİSİ ÖZETİ]\n- Güneş Paneli (Maliyet: 15 Gövde) → +2 Enerji/gün\n- Oksijen Filtresi (Maliyet: 15 Enerji) → +2 Oksijen/gün\n- Hidroponik Sera (Maliyet: 15 Enerji, 10 Oksijen) → +3 Besin/gün\n- Holo-Sosyal Alan (Maliyet: 20 Enerji) → +2 Moral/gün\n- Nanit Hangar (Maliyet: 20 Enerji) → +2 Gövde/gün",
                note: "İpucu: Herhangi bir kaynak %0'a düşerse koloni dağılır. Hızlı ilerleme kaynak %20'ye indiğinde otomatik durur."
            }
        };
    }

    renderManualBriefing() {
        const briefings = this.getBriefingMap();
        const key = (this.currentEventDay && briefings[this.currentEventDay]) ? this.currentEventDay : 'routine';
        const info = briefings[key];
        const titleEl = document.getElementById('manualModalTitle');
        const bodyEl = document.getElementById('manualModalBody');
        if (titleEl) titleEl.textContent = info.title;
        if (bodyEl) {
            const escSummary = TelemetryEngine.escapeHtml(info.summary);
            const escCode = TelemetryEngine.escapeHtml(info.codeBlock).replace(/\n/g, '<br>');
            const escNote = TelemetryEngine.escapeHtml(info.note);
            bodyEl.innerHTML = `
                <h4>Protokol Özeti ve Durum Analizi:</h4>
                <p style="margin: 8px 0; color: #cbe6ff;">${escSummary}</p>
                <div style="background: #020510; border: 1px dashed var(--neon-cyan); padding: 12px; margin: 12px 0; font-family: monospace; font-size: 13px; color: #00ffcc;">
                    ${escCode}
                </div>
                <p style="color: #a0c2e8;">${escNote}</p>
            `;
        }
    }

    openManual() {
        window.soundSystem.click();
        this.renderManualBriefing();
        const m = document.getElementById('manualModal');
        if (m) m.classList.add('active');
        window.telemetryEngine.onManualOpened();
    }

    closeManual() {
        window.soundSystem.click();
        const m = document.getElementById('manualModal');
        if (m) m.classList.remove('active');
        window.telemetryEngine.onManualClosed();
    }

    submitRepairModule() {
        window.soundSystem.click();
        const fb = document.getElementById('repairFeedback');
        // Kılavuza göre doğru kombinasyon: Mavi + Sarı
        const isCorrect = this.repairWires.blue && this.repairWires.yellow && !this.repairWires.red && !this.repairWires.green;

        if (isCorrect) {
            window.soundSystem.success();
            if (fb) {
                fb.textContent = "BAŞARILI: Frekans senkronize edildi! Oksijen jeneratörü %100 stabilize oldu.";
                fb.style.color = "#00ffcc";
            }

            if (window.telemetryEngine.data.manualOpenedCount > 0) {
                window.telemetryEngine.recordRepairAction('systemic');
                this.logMessage("ARIZA GİDERİLDİ: Teknik kılavuz protokolü kusursuz uygulandı.", "system");
            } else {
                window.telemetryEngine.recordRepairAction('trial');
                this.logMessage("ARIZA GİDERİLDİ: Pratik deneme-yanılma başarılı oldu.", "system");
            }

            this.resources.oxygen = Math.min(100, this.resources.oxygen + 25);
            this.resources.energy = Math.min(100, this.resources.energy + 10);
            this.updateResourceUI();

            setTimeout(() => {
                this.completeEvent(5);
            }, 1000);
        } else {
            window.soundSystem.alert();
            if (fb) {
                fb.textContent = "HATALI SENKRONİZASYON: Rezonans aşırı ısındı! Kılavuzu inceleyin veya yeniden deneyin.";
                fb.style.color = "#ff3366";
            }
            window.telemetryEngine.recordRepairAction('trial');
            this.resources.oxygen = Math.max(0, this.resources.oxygen - 6);
            this.updateResourceUI();
        }
    }

    startCountdown(seconds, onExpire) {
        this.clearCountdown();
        let left = seconds;
        const lbl = document.getElementById('timerCount');
        if (lbl) lbl.textContent = left;

        this.countdownTimer = setInterval(() => {
            left--;
            if (lbl) lbl.textContent = left;
            if (left <= 3) window.soundSystem.beep();
            if (left <= 0) {
                this.clearCountdown();
                if (onExpire) onExpire();
            }
        }, 1000);
    }

    clearCountdown() {
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }
    }

    handleColonyFailure() {
        this.isGameOver = true;
        this.stopFastForward();
        this.clearCountdown();
        window.soundSystem.alert();

        window.telemetryEngine.data.status = "failed";
        this.syncTelemetryState(true);
        this.updateActionButtons();

        const modal = document.getElementById('gameOverModal');
        if (modal) {
            modal.classList.add('active');
            document.getElementById('lblFailureReason').textContent = 
                `GÜN ${this.day}: Hayati kaynaklardan biri tükendi. Koloni sürdürülebilirliğini kaybetti.`;
        }
    }

    retryLastEvent() {
        window.soundSystem.warp();
        window.telemetryEngine.recordUndoOrChange();
        window.telemetryEngine.data.status = "in_progress";

        const modal = document.getElementById('gameOverModal');
        if (modal) modal.classList.remove('active');

        this.isGameOver = false;
        this.undoStack = [];

        if (this.checkpoint) {
            const cp = this.checkpoint;
            this.day = cp.day;
            this.resources = {
                energy: Math.max(35, cp.resources.energy),
                oxygen: Math.max(35, cp.resources.oxygen),
                food: Math.max(35, cp.resources.food),
                morale: Math.max(30, cp.resources.morale),
                hull: Math.max(35, cp.resources.hull)
            };
            this.deltas = { ...cp.deltas };
            this.modules = { ...cp.modules };
            this.completedEvents = (cp.completedEvents || []).filter(d => d !== cp.day);
            this.lastEventDay = cp.day;
        } else {
            this.resources = { energy: 45, oxygen: 45, food: 45, morale: 50, hull: 50 };
            this.day = this.lastEventDay || 1;
            this.completedEvents = this.completedEvents.filter(d => d !== this.day);
        }

        this.updateModulesUI();
        this.updateResourceUI();
        this.syncTelemetryState(true);

        this.logMessage(`GERİ ALINDI: Checkpoint noktası olan Gün ${this.day}'e dönüldü (Min. %35 destek sağlandı).`, "system");
        if (this.eventDays.includes(this.day)) {
            this.triggerEventForDay(this.day);
        } else {
            this.clearEventDeck();
        }
    }

    finishGame() {
        this.isGameComplete = true;
        window.soundSystem.warp();
        this.stopFastForward();

        window.telemetryEngine.data.status = "completed";
        window.telemetryEngine.data.currentDay = 100;
        const report = window.telemetryEngine.computePsychometrics();
        window.telemetryEngine.saveToStorage();

        document.getElementById('screenGame').style.display = 'none';
        document.getElementById('screenResults').style.display = 'block';

        // Sonuç Ekranı Alanlarını Doldur
        document.getElementById('resStudentCode').textContent = this.studentCode;
        document.getElementById('resArchetype').textContent = report.archetype;
        document.getElementById('resSecondary').textContent = report.secondaryArchetype;
        document.getElementById('resHolland').textContent = `${report.hollandCode} (${report.hollandMeaning})`;
        document.getElementById('resDescription').textContent = report.description;
        document.getElementById('resGrowth').textContent = report.growthAreas;

        const careersList = document.getElementById('resCareersList');
        if (careersList) {
            careersList.innerHTML = '';
            (report.careers || []).forEach(c => {
                const span = document.createElement('span');
                span.className = 'career-tag';
                span.textContent = c;
                careersList.appendChild(span);
            });
        }

        this.renderShadowSummary(report.shadowMetrics);
        this.drawResultsRadar(report.scores);

        const strengthsList = document.getElementById('resStrengthsList');
        if (strengthsList) {
            strengthsList.innerHTML = '';
            (report.strengths || []).forEach(s => {
                const li = document.createElement('li');
                li.textContent = s;
                strengthsList.appendChild(li);
            });
        }
    }

    renderShadowSummary(shadowMetrics) {
        const container = document.getElementById('resShadowSummary');
        if (!container || !shadowMetrics) return;

        const items = [
            { label: 'Ort. Tereddüt Süresi', val: `${shadowMetrics.avgLatencySec} sn` },
            { label: 'Brifing / Kılavuz Süresi', val: `${shadowMetrics.manualTimeSec} sn (${shadowMetrics.manualOpened}x)` },
            { label: 'Deneme-Yanılma Hamlesi', val: `${shadowMetrics.trialActions}` },
            { label: 'Geri Alma (Undo) Sayısı', val: `${shadowMetrics.undoCount}` },
            { label: 'Seçenek Gezinme (Hover)', val: `${shadowMetrics.hoverCount}` },
            { label: 'İnşa Edilen Modül', val: `${shadowMetrics.totalModulesBuilt}` }
        ];

        container.innerHTML = items.map(item => `
            <div class="shadow-stat-item">
                <span class="shadow-stat-label">${TelemetryEngine.escapeHtml(item.label)}</span>
                <span class="shadow-stat-val">${TelemetryEngine.escapeHtml(item.val)}</span>
            </div>
        `).join('');
    }

    drawResultsRadar(scores) {
        const canvas = document.getElementById('resultsRadarCanvas');
        if (!canvas || !scores) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.min(w, h) * 0.34;

        ctx.clearRect(0, 0, w, h);

        const dims = [
            { key: 'systemic', label: 'Sistemik' },
            { key: 'agility', label: 'Çeviklik' },
            { key: 'caution', label: 'Temkinli' },
            { key: 'empathy', label: 'Empati' },
            { key: 'decisiveness', label: 'Kararlılık' },
            { key: 'innovation', label: 'İnovasyon' }
        ];
        const count = dims.length;
        const step = (Math.PI * 2) / count;

        // Arka plan ızgara poligonları
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.2)';
        ctx.lineWidth = 1;
        for (let ring = 1; ring <= 4; ring++) {
            const r = radius * (ring / 4);
            ctx.beginPath();
            for (let i = 0; i < count; i++) {
                const angle = -Math.PI / 2 + i * step;
                const x = cx + Math.cos(angle) * r;
                const y = cy + Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        }

        // Eksen çizgileri ve etiketler
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        dims.forEach((d, i) => {
            const angle = -Math.PI / 2 + i * step;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.stroke();

            const lx = cx + Math.cos(angle) * (radius + 28);
            const ly = cy + Math.sin(angle) * (radius + 22);
            const val = scores[d.key] || 0;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`${d.label} (${val})`, lx, ly);
        });

        // Öğrenci profil poligonu
        ctx.beginPath();
        dims.forEach((d, i) => {
            const val = Math.max(0, Math.min(100, scores[d.key] || 0)) / 100;
            const angle = -Math.PI / 2 + i * step;
            const x = cx + Math.cos(angle) * (radius * val);
            const y = cy + Math.sin(angle) * (radius * val);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 229, 255, 0.28)';
        ctx.fill();
        ctx.strokeStyle = '#00f7ff';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Köşe noktaları
        dims.forEach((d, i) => {
            const val = Math.max(0, Math.min(100, scores[d.key] || 0)) / 100;
            const angle = -Math.PI / 2 + i * step;
            const x = cx + Math.cos(angle) * (radius * val);
            const y = cy + Math.sin(angle) * (radius * val);
            ctx.fillStyle = '#5eead4';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    logMessage(text, type = "normal") {
        const feed = document.getElementById('terminalFeed');
        if (!feed) return;
        const entry = document.createElement('div');
        entry.className = `log-entry log-${type}`;
        const time = new Date().toLocaleTimeString('tr-TR', { hour12: false });
        entry.innerHTML = `<span class="log-time">[${time} / GÜN ${this.day}]</span> ${TelemetryEngine.escapeHtml(text)}`;
        feed.appendChild(entry);
        feed.scrollTop = feed.scrollHeight;
    }
}

window.missionGame = new MissionFutureGame();
document.addEventListener('DOMContentLoaded', () => {
    window.missionGame.init();
});
