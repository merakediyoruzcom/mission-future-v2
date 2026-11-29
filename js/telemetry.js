// Mission: Future v2 - Gölge Veri (Shadow Data) & Psikometrik Telemetri Motoru
// KVKK & MEB Uyumlu - Kimliksizleştirilmiş (Pseudonymized) Veri ve Holland (RIASEC) Entegrasyonu

class TelemetryEngine {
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
        this.studentCode = "";
        this.startTime = Date.now();
        this.currentEventStart = null;
        this.currentHoverCount = 0;
        
        // Ham Gölge Veri Sayaçları
        this.data = {
            code: "",
            startedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            decisionLatencies: [],       // Karar öncesi tereddüt süreleri (ms)
            manualOpenTime: 0,           // Kılavuz/Şema okuma toplam süresi (ms)
            manualOpenedCount: 0,        // Kılavuzun kaç kez açıldığı
            trialAndErrorCount: 0,       // Arızada rastgele deneme hamleleri
            systemicRepairSuccess: false,// Kılavuz sonrası tek seferde doğru onarım
            firstContactChoice: null,    // 'diplomatic' | 'defensive' | 'isolation'
            firstContactLatency: 0,      // İlk temasta düşünme süresi (ms)
            panicClickCount: 0,          // Hızlı/gergin tıklama (>3 tık/400ms)
            undoAttempts: 0,             // Seçim değiştirme veya geri dönme istekleri
            optionsHoverCount: 0,        // Seçenekler arasında gezinme/kararsızlık
            modulesBuilt: {
                energy: 0,
                oxygen: 0,
                food: 0,
                morale: 0,
                hull: 0
            },
            eventHistory: [],            // Karar geçmişi
            status: "in_progress",       // "in_progress" | "completed" | "failed"
            currentDay: 1,
            completedEvents: [],         // Tamamlanan olay günleri/ID'leri
            lastEventDay: 0,             // Son olay günü
            checkpoint: null,            // Yeniden deneme için kayıt noktası
            resources: { energy: 75, oxygen: 80, food: 75, morale: 80, hull: 85 },
            deltas: { energy: 0, oxygen: 0, food: 0, morale: 0, hull: 0 },
            modules: { solar: 1, oxygenFilter: 1, greenhouse: 1, holoCinema: 1, repairHangar: 1 },
            finalScores: null,
            archetype: null,
            hollandCode: null
        };

        this.rapidClickWindow = [];
        this.isManualOpen = false;
        this.manualOpenTimestamp = null;
        this.broadcastChannel = null;

        try {
            if (window.BroadcastChannel) {
                this.broadcastChannel = new BroadcastChannel('mf_v2_channel');
            }
        } catch (e) {
            console.warn("BroadcastChannel not supported", e);
        }
    }

    setStudentCode(code) {
        this.studentCode = (code || "").trim().toUpperCase();
        this.data.code = this.studentCode;
    }

    generateCode() {
        const randNum = Math.floor(1000 + Math.random() * 9000);
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const suffix = chars[Math.floor(Math.random() * chars.length)];
        return `NX-${randNum}${suffix}`;
    }

    registerGlobalClick() {
        const now = Date.now();
        this.rapidClickWindow.push(now);
        this.rapidClickWindow = this.rapidClickWindow.filter(t => now - t <= 400);
        if (this.rapidClickWindow.length >= 4) {
            this.data.panicClickCount++;
            this.rapidClickWindow = [];
        }
    }

    recordHoverOption() {
        this.data.optionsHoverCount++;
    }

    startDecisionTimer(eventId) {
        this.currentEventStart = {
            id: eventId,
            time: Date.now()
        };
    }

    recordDecision(eventId, choiceId, attributes = {}) {
        let latency = 0;
        if (this.currentEventStart && this.currentEventStart.id === eventId) {
            latency = Date.now() - this.currentEventStart.time;
            this.data.decisionLatencies.push(latency);
        }

        this.data.eventHistory.push({
            eventId,
            choiceId,
            latency,
            timestamp: Date.now() - this.startTime,
            attributes
        });

        this.currentEventStart = null;
        this.data.updatedAt = new Date().toISOString();
        return latency;
    }

    onManualOpened() {
        this.isManualOpen = true;
        this.manualOpenTimestamp = Date.now();
        this.data.manualOpenedCount++;
    }

    onManualClosed() {
        if (!this.isManualOpen || !this.manualOpenTimestamp) return;
        const duration = Date.now() - this.manualOpenTimestamp;
        this.data.manualOpenTime += duration;
        this.isManualOpen = false;
        this.manualOpenTimestamp = null;
    }

    recordUndoOrChange() {
        this.data.undoAttempts++;
    }

    recordRepairAction(type) {
        if (type === 'trial') {
            this.data.trialAndErrorCount++;
        } else if (type === 'systemic') {
            this.data.systemicRepairSuccess = true;
        }
    }

    recordFirstContact(mode, latency) {
        this.data.firstContactChoice = mode;
        this.data.firstContactLatency = latency;
    }

    recordModuleBuilt(type) {
        const moduleMap = {
            solar: 'energy',
            oxygenFilter: 'oxygen',
            greenhouse: 'food',
            holoCinema: 'morale',
            repairHangar: 'hull'
        };
        const mappedKey = moduleMap[type] || type;
        if (this.data.modulesBuilt[mappedKey] !== undefined) {
            this.data.modulesBuilt[mappedKey]++;
        }
    }

    // 6 Boyutlu Psikometrik Puanlama & 7 Arketip Sentezi
    computePsychometrics() {
        const d = this.data;
        const totalDecisions = d.decisionLatencies.length || 1;
        const avgLatency = d.decisionLatencies.reduce((a, b) => a + b, 0) / totalDecisions;

        // 1. Sistemik Düşünce (Investigative / Conventional)
        let systemic = 42;
        if (d.manualOpenTime > 5000) systemic += 24;
        else if (d.manualOpenTime > 1500) systemic += 14;
        if (d.systemicRepairSuccess) systemic += 16;
        if (d.trialAndErrorCount === 0 && d.manualOpenedCount > 0) systemic += 10;
        if (d.trialAndErrorCount > 3) systemic -= 14;

        // 2. Kriz Çevikliği (Enterprising / Realistic)
        let agility = 48;
        if (avgLatency < 4200) agility += 22;
        else if (avgLatency < 8500) agility += 12;
        else agility -= 10;
        if (d.trialAndErrorCount > 0 && d.trialAndErrorCount <= 3) agility += 12;
        if (d.panicClickCount > 5) agility -= 16;

        // 3. Risk Yönetimi & Temkinlilik (Conventional)
        let caution = 48;
        if (d.firstContactChoice === 'defensive') caution += 22;
        if (d.firstContactChoice === 'isolation') caution += 18;
        if (d.firstContactChoice === 'diplomatic') caution -= 12;
        if (d.manualOpenedCount >= 2) caution += 12;
        if ((d.modulesBuilt.hull || 0) > 1) caution += 10;
        if (d.undoAttempts > 2) caution += 8;

        // 4. İnsani Odak & Empati (Social)
        let empathy = 44;
        if (d.firstContactChoice === 'diplomatic') empathy += 26;
        if ((d.modulesBuilt.morale || 0) > 1) empathy += 16;
        if (d.firstContactChoice === 'defensive') empathy -= 10;
        if (d.firstContactChoice === 'isolation') empathy -= 6;

        // 5. Kararlılık (Decisiveness)
        let decisiveness = 64;
        if (d.undoAttempts === 0) decisiveness += 16;
        else decisiveness -= (d.undoAttempts * 10);
        if (d.optionsHoverCount > 15) decisiveness -= 10;
        if (d.panicClickCount === 0) decisiveness += 8;

        // 6. İnovasyon & Sürdürülebilirlik (Investigative / Artistic)
        let innovation = 46;
        const totalModules = Object.values(d.modulesBuilt).reduce((a, b) => a + b, 0);
        if (totalModules >= 4) innovation += 16;
        if ((d.modulesBuilt.food || 0) >= 1 && (d.modulesBuilt.energy || 0) >= 1) innovation += 10;
        if (d.firstContactChoice === 'diplomatic') innovation += 12;

        // Olay geçmişindeki resourceFocus ve stil etiketlerini 6 boyuta yansıt
        if (Array.isArray(d.eventHistory)) {
            d.eventHistory.forEach(item => {
                const attrs = item && item.attributes ? item.attributes : {};
                const focusRaw = attrs.resourceFocus;
                const focuses = Array.isArray(focusRaw) ? focusRaw : (focusRaw ? [focusRaw] : []);
                focuses.forEach(token => {
                    const f = String(token).toLowerCase();
                    if (['systemic', 'science', 'research', 'logic', 'analysis'].includes(f)) {
                        systemic += 3;
                        innovation += 2;
                    } else if (['energy', 'oxygen', 'food', 'eco', 'biosphere', 'sustainability', 'infrastructure', 'balanced'].includes(f)) {
                        systemic += 2;
                        innovation += 3;
                    } else if (['agility', 'speed', 'risk', 'action', 'pragmatic', 'repair'].includes(f)) {
                        agility += 3;
                        decisiveness += 2;
                    } else if (['security', 'caution', 'defense', 'hull', 'shield', 'isolation', 'defensive'].includes(f)) {
                        caution += 3;
                        decisiveness += 1;
                    } else if (['empathy', 'morale', 'communication', 'diplomatic', 'diplomacy', 'social', 'team'].includes(f)) {
                        empathy += 4;
                    } else if (['innovation', 'explore', 'experiment', 'artistic'].includes(f)) {
                        innovation += 4;
                        agility += 1;
                    }
                });
            });
        }

        systemic = Math.max(12, Math.min(98, systemic));
        agility = Math.max(15, Math.min(96, agility));
        caution = Math.max(10, Math.min(96, caution));
        empathy = Math.max(14, Math.min(98, empathy));
        decisiveness = Math.max(12, Math.min(98, decisiveness));
        innovation = Math.max(15, Math.min(96, innovation));

        const scores = {
            systemic: Math.round(systemic),
            agility: Math.round(agility),
            caution: Math.round(caution),
            empathy: Math.round(empathy),
            decisiveness: Math.round(decisiveness),
            innovation: Math.round(innovation)
        };

        const archetypeInfo = this.determine7Archetypes(scores, d);

        this.data.finalScores = scores;
        this.data.archetype = archetypeInfo.primary;
        this.data.hollandCode = archetypeInfo.holland;

        return {
            scores,
            archetype: archetypeInfo.primary,
            secondaryArchetype: archetypeInfo.secondary,
            secondaryHolland: archetypeInfo.secondaryHolland,
            hollandCode: archetypeInfo.holland,
            hollandMeaning: archetypeInfo.hollandMeaning,
            description: archetypeInfo.description,
            strengths: archetypeInfo.strengths,
            growthAreas: archetypeInfo.growthAreas,
            careers: archetypeInfo.careers,
            affinityRanking: archetypeInfo.affinityRanking,
            shadowMetrics: {
                avgLatencySec: (avgLatency / 1000).toFixed(1),
                manualTimeSec: (d.manualOpenTime / 1000).toFixed(1),
                manualOpened: d.manualOpenedCount,
                trialActions: d.trialAndErrorCount,
                panicClicks: d.panicClickCount,
                undoCount: d.undoAttempts,
                hoverCount: d.optionsHoverCount,
                totalModulesBuilt: totalModules,
                sessionDurationSec: Math.round((Date.now() - this.startTime) / 1000)
            }
        };
    }

    // 7 Özgün Arketip ve Holland (RIASEC) Ağırlıklı Uyum Puanlaması
    determine7Archetypes(s, d) {
        const mb = d.modulesBuilt || { energy: 0, oxygen: 0, food: 0, morale: 0, hull: 0 };
        const sustainedVariety = (mb.energy > 0 ? 1 : 0) + (mb.food > 0 ? 1 : 0) + (mb.oxygen > 0 ? 1 : 0);

        const profiles = [
            {
                primary: "Sistemik Stratejist",
                holland: "IC (Investigative - Conventional)",
                hollandMeaning: "Araştırmacı & Düzenli",
                description: "Kriz anında kuralları, teknik kılavuzları ve veri akışını temel alan, adımlarını önceden hesaplayan analitik zihin.",
                strengths: ["Kapsamlı mantıksal analiz", "Sıfır hata toleransı", "Sistem kurma ve dokümantasyon disiplini"],
                growthAreas: "Açık uçlu, yönergesiz ve belirsiz krizlerde inisiyatif alma eşiğini yükseltmelidir.",
                careers: ["Sistem Mimarı", "Veri Bilimci", "Havacılık & Uzay Mühendisi", "Aktüer / Finansal Analist"],
                affinity: (0.45 * s.systemic) + (0.25 * s.caution) + (0.15 * s.decisiveness) + (0.15 * s.innovation)
                    + (d.manualOpenTime > 3000 ? 6 : 0) + (d.systemicRepairSuccess ? 5 : 0)
            },
            {
                primary: "Çevik Kriz Yöneticisi",
                holland: "ER (Enterprising - Realistic)",
                hollandMeaning: "Girişimci & Gerçekçi",
                description: "Zaman baskısı altında tereddüt etmeden anında aksiyon alan, krizleri doğrudan sahada yöneten dinamik lider.",
                strengths: ["Yüksek stres toleransı", "Hızlı problem çözme", "Pratik kaynak yönetimi"],
                growthAreas: "Aşırı hız nedeniyle kılavuzlardaki kritik güvenlik detaylarını atlamamaya özen göstermelidir.",
                careers: ["Acil Durum Lideri", "Saha Operasyon Direktörü", "Hava Trafik Kontrolörü", "Cerrahi Uzmanı"],
                affinity: (0.45 * s.agility) + (0.35 * s.decisiveness) + (0.10 * s.innovation) + (0.10 * (100 - s.caution))
                    + (d.trialAndErrorCount > 0 && d.trialAndErrorCount <= 3 ? 5 : 0)
            },
            {
                primary: "İnsani Diplomat & Arabulucu",
                holland: "SE (Social - Enterprising)",
                hollandMeaning: "Sosyal & Girişimci",
                description: "Bilinmeyen tehditler karşısında dahi iletişimi ve empatiyi önceleyen, ekibin moralini koruyan kapsayıcı profil.",
                strengths: ["Kozmik iletişim ve diplomasi", "Topluluk moral motivasyonu", "Çatışma çözme"],
                growthAreas: "Duygusal yük altında objektif ve zor kriz kararları alırken kararlılığını korumalıdır.",
                careers: ["Diplomat / Arabulucu", "İnsan Kaynakları Direktörü", "Psikolojik Danışman", "Sosyal Girişimci"],
                affinity: (0.50 * s.empathy) + (0.20 * s.decisiveness) + (0.15 * s.innovation) + (0.15 * s.caution)
                    + (d.firstContactChoice === 'diplomatic' ? 8 : 0) + ((mb.morale || 0) >= 1 ? 4 : 0)
            },
            {
                primary: "Yenilikçi Kâşif & Mucit",
                holland: "IA (Investigative - Artistic)",
                hollandMeaning: "Araştırmacı & Yaratıcı",
                description: "Koloninin sınırlarını aşmak isteyen, bilinmeyene merak duyan, yeni teknolojiler ve yaşam alanları icat eden vizyoner.",
                strengths: ["Özgün problem çözme", "Keşif merakı", "Gelecek vizyonu kurma"],
                growthAreas: "Rutin operasyonlar ve mevcut kaynakların korunması gibi monoton süreçlerde sabrını geliştirmelidir.",
                careers: ["Biyoteknolog", "AR-GE Araştırmacısı", "Gezegen Bilimci", "Oyun Tasarımcısı"],
                affinity: (0.48 * s.innovation) + (0.22 * s.systemic) + (0.18 * s.agility) + (0.12 * s.empathy)
                    + ((mb.energy || 0) >= 2 && (mb.food || 0) >= 1 ? 4 : 0)
            },
            {
                primary: "Temkinli Koruyucu & Savunma Mimarı",
                holland: "CR (Conventional - Realistic)",
                hollandMeaning: "Düzenli & Gerçekçi",
                description: "Gövde kalkanlarını, siber emniyeti ve koloni güvenliğini her şeyin üstünde tutan, risk almaktan kaçınan sağlamcı muhafız.",
                strengths: ["Proaktif risk sezgisi", "Yapısal güvenlik ve denetim", "Güvenilir savunma protokolleri"],
                growthAreas: "Yeni fırsatları kaçırmamak için kontrollü risk alma ve inovasyona açık olma becerisi desteklenmelidir.",
                careers: ["Siber Güvenlik Uzmanı", "Kalite Güvence ve Risk Denetçisi", "Gövde / İnşaat Mühendisi", "Savunma Sanayii Uzmanı"],
                affinity: (0.48 * s.caution) + (0.22 * s.systemic) + (0.20 * s.decisiveness) + (0.10 * (100 - s.agility))
                    + (d.firstContactChoice === 'defensive' || d.firstContactChoice === 'isolation' ? 8 : 0)
                    + ((mb.hull || 0) >= 1 ? 4 : 0)
            },
            {
                primary: "Sürdürülebilir Koloni Lideri",
                holland: "ES (Enterprising - Social)",
                hollandMeaning: "Girişimci & Sosyal",
                description: "Kaynak tüketimini günbegün hesaplayan, ekosistemi ve koloninin 100 yıllık geleceğini dengede tutan bütüncül yönetici.",
                strengths: ["Kaynak verimliliği", "Döngüsel sistem yönetimi", "Kolektif refah odağı"],
                growthAreas: "Ani ve beklenmedik radikal krizlerde uzun vadeli plan yerine anlık refleks göstermeyi deneyimlemelidir.",
                careers: ["Sürdürülebilirlik Yöneticisi", "Şehir & Koloni Plancısı", "Ekoloji Mühendisi", "Yönetici Direktör"],
                affinity: (0.25 * s.systemic) + (0.25 * s.empathy) + (0.25 * s.innovation) + (0.25 * s.caution)
                    + (sustainedVariety === 3 ? 16 : (sustainedVariety * 2 - 4))
                    + (((mb.morale || 0) > 0 && (mb.hull || 0) > 0) ? 4 : 0)
            },
            {
                primary: "Pragmatist Uygulayıcı",
                holland: "RC (Realistic - Conventional)",
                hollandMeaning: "Gerçekçi & Düzenli",
                description: "Teoride vakit kaybetmek yerine alet çantasını alıp doğrudan sahaya inen, somut sonuçlara ve onarıma odaklı iş bitirici.",
                strengths: ["Doğrudan uygulama becerisi", "Mekanik kavrayış", "Somut problem çözme"],
                growthAreas: "Uzun vadeli strateji oluşturma ve teorik dokümantasyonu derinlemesine okuma alışkanlığı kazanmalıdır.",
                careers: ["Mekatronik Mühendisi", "Robotik Bakım Uzmanı", "Donanım Mimarı", "Operasyon Şefi"],
                affinity: (0.35 * s.agility) + (0.25 * s.decisiveness) + (0.20 * s.caution) + (0.20 * (100 - s.empathy))
                    + (d.trialAndErrorCount >= 1 ? 5 : 0) + (((mb.hull || 0) + (mb.energy || 0)) >= 2 ? 4 : 0)
            }
        ];

        const sorted = profiles.slice().sort((a, b) => b.affinity - a.affinity);
        const best = sorted[0];
        const second = sorted[1] || sorted[0];

        return {
            primary: best.primary,
            secondary: second.primary,
            secondaryHolland: second.holland,
            holland: best.holland,
            hollandMeaning: best.hollandMeaning,
            description: best.description,
            strengths: best.strengths,
            growthAreas: best.growthAreas,
            careers: best.careers,
            affinityRanking: sorted.map(item => ({
                name: item.primary,
                score: Math.round(item.affinity)
            }))
        };
    }

    // LocalStorage Kalıcılığı & Öğretmen Paneli Canlı Senkronizasyonu
    saveToStorage() {
        if (!this.studentCode) return;
        const report = this.computePsychometrics();
        const payload = {
            code: this.studentCode,
            updatedAt: new Date().toISOString(),
            status: this.data.status,
            currentDay: this.data.currentDay,
            data: this.data,
            report: report
        };

        // Tekil oturum kaydı
        localStorage.setItem(`MF_V2_SESSION_${this.studentCode}`, JSON.stringify(payload));

        // Genel Oturum Havuzunu Güncelle
        let sessionList = [];
        try {
            const raw = localStorage.getItem('MF_V2_SESSIONS');
            sessionList = raw ? JSON.parse(raw) : [];
        } catch (e) {
            sessionList = [];
        }

        const existingIdx = sessionList.findIndex(s => s.code === this.studentCode);
        if (existingIdx >= 0) {
            sessionList[existingIdx] = payload;
        } else {
            sessionList.push(payload);
        }

        localStorage.setItem('MF_V2_SESSIONS', JSON.stringify(sessionList));
        localStorage.setItem('MF_V2_SYNC_TRIGGER', Date.now().toString());

        // Diğer pencerelere canlı bildirim
        if (this.broadcastChannel) {
            try {
                this.broadcastChannel.postMessage({ type: 'SESSION_UPDATED', payload });
            } catch (e) {
                // Ignore
            }
        }
    }

    // Kaldığı yerden yükleme
    static loadSession(code) {
        if (!code) return null;
        const key = `MF_V2_SESSION_${code.trim().toUpperCase()}`;
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }
}

window.telemetryEngine = new TelemetryEngine();
document.addEventListener('click', () => {
    if (window.telemetryEngine) window.telemetryEngine.registerGlobalClick();
});
