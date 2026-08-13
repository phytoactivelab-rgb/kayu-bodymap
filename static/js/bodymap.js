/**
 * Interactive Body Map Selector Component for KAYU Cream Questionnaire
 * Handles Front & Back vector human silhouettes, pin placement (1-3 points), touch & click events.
 */

class BodyMapSelector {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.maxPins = options.maxPins || 3;
        this.onPinsChange = options.onPinsChange || function() {};
        this.pins = []; // Array of { id, view: 'front'|'back', x, y, region }
        this.activeView = 'front'; // for mobile view toggle if needed
        
        this.init();
    }

    init() {
        this.container.innerHTML = `
            <div class="bodymap-wrapper">
                <div class="bodymap-header">
                    <div class="pin-counter-badge">
                        <span id="pin-count-num">0</span> / ${this.maxPins} จุดที่เลือก
                    </div>
                    <div class="view-toggle-buttons">
                        <button type="button" class="btn-toggle active" data-view="both">ดูทั้งหน้า-หลัง</button>
                        <button type="button" class="btn-toggle" data-view="front">ด้านหน้า</button>
                        <button type="button" class="btn-toggle" data-view="back">ด้านหลัง</button>
                    </div>
                </div>

                <div class="bodymap-canvas-container view-both" id="bm-views-container">
                    <!-- FRONT VIEW -->
                    <div class="body-view-card" data-view-type="front">
                        <div class="view-label">
                            <span class="dot-front"></span> ด้านหน้า (Front)
                        </div>
                        <div class="silhouette-container" id="silhouette-front">
                            ${this.getFrontSvg()}
                            <div class="pin-overlay" id="pins-front"></div>
                        </div>
                    </div>

                    <!-- BACK VIEW -->
                    <div class="body-view-card" data-view-type="back">
                        <div class="view-label">
                            <span class="dot-back"></span> ด้านหลัง (Back)
                        </div>
                        <div class="silhouette-container" id="silhouette-back">
                            ${this.getBackSvg()}
                            <div class="pin-overlay" id="pins-back"></div>
                        </div>
                    </div>
                </div>

                <!-- SELECTED PINS LIST & ACTION BAR -->
                <div class="selected-pins-panel">
                    <div class="panel-title">จุดที่เลือกแล้ว:</div>
                    <div class="pins-chip-list" id="pins-chip-list">
                        <span class="empty-pins-msg">ยังไม่ได้เลือกจุดใดๆ (คลิกหรือแตะบนรูปคนด้านบนเพื่อปักหมุด)</span>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    static getFrontSvg() {
        return `
        <svg viewBox="0 0 200 400" class="human-silhouette-svg" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="bodyGradFront" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.12"/>
                    <stop offset="100%" stop-color="#0284c7" stop-opacity="0.2"/>
                </linearGradient>
                <filter id="glowFront" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur"/>
                    <feComposite in="SourceGraphic" in2="blur" operator="over"/>
                </filter>
            </defs>

            <!-- Guide Zones Background -->
            <g class="body-silhouette-outline" stroke="#6366f1" stroke-width="2" fill="url(#bodyGradFront)">
                <!-- Head & Face -->
                <path d="M 100,20 C 85,20 82,38 82,50 C 82,65 88,78 100,78 C 112,78 118,65 118,50 C 118,38 115,20 100,20 Z" class="zone-head"/>
                <!-- Face Features Guide -->
                <circle cx="93" cy="48" r="2" fill="#818cf8" opacity="0.5"/>
                <circle cx="107" cy="48" r="2" fill="#818cf8" opacity="0.5"/>
                
                <!-- Neck -->
                <path d="M 90,78 L 110,78 L 115,92 L 85,92 Z" class="zone-neck"/>
                
                <!-- Torso & Shoulders -->
                <path d="M 85,92 C 68,96 52,108 48,125 L 42,185 C 40,195 50,198 56,192 L 64,136 L 68,135 L 68,245 C 68,252 80,255 100,255 C 120,255 132,252 132,245 L 132,135 L 136,136 L 144,192 C 150,198 160,195 158,185 L 152,125 C 148,108 132,96 115,92 Z" class="zone-torso"/>

                <!-- Arms (Lower) & Hands -->
                <path d="M 42,188 L 34,250 C 32,258 28,265 24,272 C 22,276 27,280 30,277 C 35,272 42,260 45,250 L 53,194 Z" class="zone-arm-left"/>
                <path d="M 158,188 L 166,250 C 168,258 172,265 176,272 C 178,276 173,280 170,277 C 165,272 158,260 155,250 L 147,194 Z" class="zone-arm-right"/>

                <!-- Legs & Feet -->
                <path d="M 72,252 L 70,330 C 68,355 64,375 58,385 C 55,390 68,393 76,388 C 82,382 84,360 86,330 L 96,254 Z" class="zone-leg-left"/>
                <path d="M 128,252 L 130,330 C 132,355 136,375 142,385 C 145,390 132,393 124,388 C 118,382 116,360 114,330 L 104,254 Z" class="zone-leg-right"/>
            </g>

            <!-- Anatomical Guide Lines -->
            <g stroke="#94a3b8" stroke-width="0.75" stroke-dasharray="3,3" opacity="0.4">
                <line x1="68" y1="135" x2="132" y2="135" /> <!-- Chest line -->
                <line x1="68" y1="190" x2="132" y2="190" /> <!-- Waist line -->
                <line x1="72" y1="315" x2="128" y2="315" /> <!-- Knee line -->
            </g>
        </svg>`;
    }

    getFrontSvg() {
        return BodyMapSelector.getFrontSvg();
    }

    static getBackSvg() {
        return `
        <svg viewBox="0 0 200 400" class="human-silhouette-svg" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="bodyGradBack" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#0284c7" stop-opacity="0.12"/>
                    <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.2"/>
                </linearGradient>
            </defs>

            <!-- Guide Zones Background -->
            <g class="body-silhouette-outline" stroke="#0284c7" stroke-width="2" fill="url(#bodyGradBack)">
                <!-- Head (Back of Head) -->
                <path d="M 100,20 C 85,20 82,38 82,50 C 82,65 88,78 100,78 C 112,78 118,65 118,50 C 118,38 115,20 100,20 Z" class="zone-head"/>
                <!-- Neck Back -->
                <path d="M 90,78 L 110,78 L 115,92 L 85,92 Z" class="zone-neck"/>
                
                <!-- Back Torso & Shoulders -->
                <path d="M 85,92 C 68,96 52,108 48,125 L 42,185 C 40,195 50,198 56,192 L 64,136 L 68,135 L 68,245 C 68,252 80,255 100,255 C 120,255 132,252 132,245 L 132,135 L 136,136 L 144,192 C 150,198 160,195 158,185 L 152,125 C 148,108 132,96 115,92 Z" class="zone-torso"/>

                <!-- Spine guide line -->
                <path d="M 100,92 L 100,240" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.6"/>

                <!-- Arms (Lower) & Hands -->
                <path d="M 42,188 L 34,250 C 32,258 28,265 24,272 C 22,276 27,280 30,277 C 35,272 42,260 45,250 L 53,194 Z" class="zone-arm-left"/>
                <path d="M 158,188 L 166,250 C 168,258 172,265 176,272 C 178,276 173,280 170,277 C 165,272 158,260 155,250 L 147,194 Z" class="zone-arm-right"/>

                <!-- Legs & Feet (Back view) -->
                <path d="M 72,252 L 70,330 C 68,355 64,375 58,385 C 55,390 68,393 76,388 C 82,382 84,360 86,330 L 96,254 Z" class="zone-leg-left"/>
                <path d="M 128,252 L 130,330 C 132,355 136,375 142,385 C 145,390 132,393 124,388 C 118,382 116,360 114,330 L 104,254 Z" class="zone-leg-right"/>
            </g>

            <!-- Back Muscle Guide lines -->
            <g stroke="#38bdf8" stroke-width="0.75" opacity="0.4">
                <path d="M 100,100 Q 80,120 70,135" fill="none"/>
                <path d="M 100,100 Q 120,120 130,135" fill="none"/>
            </g>
        </svg>`;
    }

    getBackSvg() {
        return BodyMapSelector.getBackSvg();
    }

    bindEvents() {
        // Toggle view mode buttons
        const btnToggles = this.container.querySelectorAll('.btn-toggle');
        const viewsContainer = this.container.querySelector('#bm-views-container');

        btnToggles.forEach(btn => {
            btn.addEventListener('click', (e) => {
                btnToggles.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const view = btn.dataset.view;
                viewsContainer.className = `bodymap-canvas-container view-${view}`;
            });
        });

        // Click / Touch listener on front and back silhouettes
        const silFront = this.container.querySelector('#silhouette-front');
        const silBack = this.container.querySelector('#silhouette-back');

        silFront.addEventListener('click', (e) => this.handleBodyClick(e, 'front', silFront));
        silBack.addEventListener('click', (e) => this.handleBodyClick(e, 'back', silBack));
    }

    handleBodyClick(e, view, container) {
        if (this.pins.length >= this.maxPins) {
            this.showToast(`คุณเลือกครบ ${this.maxPins} จุดแล้ว (หากต้องการเปลี่ยนจุด กรุณาลบหมุดเดิมออกก่อน)`);
            return;
        }

        const rect = container.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        const xPercent = Math.round(((clientX - rect.left) / rect.width) * 1000) / 10;
        const yPercent = Math.round(((clientY - rect.top) / rect.height) * 1000) / 10;

        // Determine anatomical body region name
        const region = this.detectRegion(view, xPercent, yPercent);

        const newPin = {
            id: Date.now() + '-' + Math.random().toString(36).substr(2, 4),
            view: view,
            x: xPercent,
            y: yPercent,
            region: region
        };

        this.pins.push(newPin);
        this.renderPins();
        this.onPinsChange(this.pins);
    }

    detectRegion(view, x, y) {
        const side = (view === 'front') ? 'ด้านหน้า' : 'ด้านหลัง';
        
        if (y < 20) return `${side} - ศีรษะ/ใบหน้า`;
        if (y < 24) return `${side} - ลำคอ`;
        if (y < 35) {
            if (x < 33) return `${side} - หัวไหล่/แขนซ้าย`;
            if (x > 67) return `${side} - หัวไหล่/แขนขวา`;
            return view === 'front' ? 'ด้านหน้า - หน้าอก' : 'ด้านหลัง - หลังส่วนบน';
        }
        if (y < 62) {
            if (x < 30) return `${side} - แขน/มือซ้าย`;
            if (x > 70) return `${side} - แขน/มือขวา`;
            return view === 'front' ? 'ด้านหน้า - หน้าท้อง/เอว' : 'ด้านหลัง - หลังส่วนล่าง/เอว';
        }
        if (y < 80) {
            if (x <= 50) return `${side} - ต้นขา/ขาซ้าย`;
            return `${side} - ต้นขา/ขาขวา`;
        }
        return `${side} - น่อง/ข้อเท้า/เท้า`;
    }

    removePin(id) {
        this.pins = this.pins.filter(p => p.id !== id);
        this.renderPins();
        this.onPinsChange(this.pins);
    }

    renderPins() {
        const overlayFront = this.container.querySelector('#pins-front');
        const overlayBack = this.container.querySelector('#pins-back');
        const countSpan = this.container.querySelector('#pin-count-num');
        const chipList = this.container.querySelector('#pins-chip-list');

        overlayFront.innerHTML = '';
        overlayBack.innerHTML = '';

        countSpan.textContent = this.pins.length;

        if (this.pins.length === 0) {
            chipList.innerHTML = `<span class="empty-pins-msg">ยังไม่ได้เลือกจุดใดๆ (แตะบนรูปคนด้านบนเพื่อปักหมุด 1-3 จุด)</span>`;
            return;
        }

        chipList.innerHTML = '';

        this.pins.forEach((pin, idx) => {
            const pinNum = idx + 1;
            
            // Create DOM Pin marker
            const pinEl = document.createElement('div');
            pinEl.className = `pin-marker pin-animate view-${pin.view}`;
            pinEl.style.left = `${pin.x}%`;
            pinEl.style.top = `${pin.y}%`;
            pinEl.innerHTML = `
                <div class="pin-head">${pinNum}</div>
                <div class="pin-pulse"></div>
            `;

            pinEl.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removePin(pin.id);
            });

            if (pin.view === 'front') {
                overlayFront.appendChild(pinEl);
            } else {
                overlayBack.appendChild(pinEl);
            }

            // Create Chip in selected list below
            const chip = document.createElement('div');
            chip.className = 'pin-chip';
            chip.innerHTML = `
                <span class="chip-badge">จุดที่ ${pinNum}</span>
                <span class="chip-region">${pin.region}</span>
                <button type="button" class="chip-del-btn" title="ลบจุดนี้">&times;</button>
            `;
            chip.querySelector('.chip-del-btn').addEventListener('click', () => this.removePin(pin.id));
            chipList.appendChild(chip);
        });
    }

    getPins() {
        return this.pins;
    }

    clearPins() {
        this.pins = [];
        this.renderPins();
        this.onPinsChange(this.pins);
    }

    showToast(message) {
        let toast = document.getElementById('bodymap-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'bodymap-toast';
            toast.className = 'bodymap-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3200);
    }
}
