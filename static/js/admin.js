/**
 * Admin Dashboard JS Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginWrapper = document.getElementById('admin-login-wrapper');
    const dashboardWrapper = document.getElementById('admin-dashboard-wrapper');
    const loginForm = document.getElementById('admin-login-form');
    const passwordInput = document.getElementById('admin-password-input');
    const logoutBtn = document.getElementById('btn-admin-logout');
    const exportBtn = document.getElementById('btn-export-csv');
    const resetBtn = document.getElementById('btn-reset-data');
    const searchInput = document.getElementById('table-search-input');

    let adminToken = sessionStorage.getItem('kayu_admin_token') || null;
    let cachedAnalytics = null;

    if (adminToken) {
        verifyAndLoadDashboard();
    }

    resetBtn.addEventListener('click', async () => {
        if (!adminToken) return;
        if (!confirm('⚠️ คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลคำตอบทั้งหมดออกจากระบบ?\n(ข้อมูลทดสอบจะถูกลบทั้งหมดและไม่สามารถกู้คืนได้)')) {
            return;
        }

        try {
            const res = await fetch('/api/admin/reset', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message || 'ลบข้อมูลเรียบร้อยแล้ว');
                verifyAndLoadDashboard();
            } else {
                alert(data.detail || 'เกิดข้อผิดพลาดในการลบข้อมูล');
            }
        } catch (err) {
            console.error('Reset error:', err);
            alert('เกิดข้อผิดพลาด ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์');
        }
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwd = passwordInput.value;
        if (!pwd) return;

        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: pwd })
            });

            const data = await res.json();
            if (res.ok && data.status === 'success') {
                adminToken = data.token;
                sessionStorage.setItem('kayu_admin_token', adminToken);
                verifyAndLoadDashboard();
            } else {
                alert(data.detail || 'รหัสผ่านไม่ถูกต้อง');
            }
        } catch (err) {
            console.error('Login error:', err);
            alert('ไม่สามารถเชื่อมต่อระบบได้');
        }
    });

    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('kayu_admin_token');
        adminToken = null;
        loginWrapper.style.display = 'block';
        dashboardWrapper.style.display = 'none';
        passwordInput.value = '';
    });

    exportBtn.addEventListener('click', () => {
        if (!adminToken) return;
        window.location.href = `/api/admin/export?token=${adminToken}`;
    });

    async function verifyAndLoadDashboard() {
        try {
            const res = await fetch('/api/admin/analytics', {
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });

            if (!res.ok) {
                sessionStorage.removeItem('kayu_admin_token');
                loginWrapper.style.display = 'block';
                dashboardWrapper.style.display = 'none';
                return;
            }

            const data = await res.json();
            cachedAnalytics = data;
            loginWrapper.style.display = 'none';
            dashboardWrapper.style.display = 'block';

            renderDashboard(data);
        } catch (err) {
            console.error('Error fetching analytics:', err);
        }
    }

    function renderDashboard(data) {
        // Render Stat summary cards
        document.getElementById('stat-total-count').textContent = data.total_responses;
        document.getElementById('stat-total-pins').textContent = data.pins.length;

        // Top gender
        const topGender = getTopKey(data.gender_stats);
        document.getElementById('stat-top-gender').textContent = topGender || '-';

        // Top Age
        const topAge = getTopKey(data.age_stats);
        document.getElementById('stat-top-age').textContent = topAge || '-';

        // Render Heatmaps
        renderHeatmap(data.pins);

        // Render Demographics
        renderProgressBars('gender-breakdown-list', data.gender_stats, data.total_responses);
        renderProgressBars('age-breakdown-list', data.age_stats, data.total_responses);

        // Render Responses Table
        renderTable(data.responses);

        // Search listener
        searchInput.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            const filtered = data.responses.filter(r => 
                r.name.toLowerCase().includes(q) || 
                r.email.toLowerCase().includes(q) ||
                r.gender.toLowerCase().includes(q) ||
                r.age_range.toLowerCase().includes(q)
            );
            renderTable(filtered);
        });
    }

    function renderHeatmap(pins) {
        document.getElementById('admin-svg-front').innerHTML = BodyMapSelector.getFrontSvg();
        document.getElementById('admin-svg-back').innerHTML = BodyMapSelector.getBackSvg();

        const frontOverlay = document.getElementById('admin-heatmap-front');
        const backOverlay = document.getElementById('admin-heatmap-back');

        frontOverlay.innerHTML = '';
        backOverlay.innerHTML = '';

        pins.forEach(pin => {
            const dot = document.createElement('div');
            dot.className = 'heatmap-dot';
            dot.style.left = `${pin.x}%`;
            dot.style.top = `${pin.y}%`;
            dot.title = pin.region || 'จุดที่คัน';

            if (pin.view === 'front') {
                frontOverlay.appendChild(dot);
            } else {
                backOverlay.appendChild(dot);
            }
        });
    }

    function renderProgressBars(elementId, statsMap, total) {
        const container = document.getElementById(elementId);
        container.innerHTML = '';

        if (!statsMap || Object.keys(statsMap).length === 0) {
            container.innerHTML = '<span style="color:var(--text-muted); font-size:0.85rem;">ยังไม่มีข้อมูล</span>';
            return;
        }

        Object.entries(statsMap).forEach(([key, count]) => {
            const percent = total > 0 ? Math.round((count / total) * 100) : 0;
            const item = document.createElement('div');
            item.innerHTML = `
                <div style="display:flex; justify-content:space-between; font-size:0.88rem; font-weight:500;">
                    <span>${key}</span>
                    <span>${count} คน (${percent}%)</span>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-fill" style="width: ${percent}%"></div>
                </div>
            `;
            container.appendChild(item);
        });
    }

    function renderTable(responses) {
        const tbody = document.getElementById('response-table-body');
        tbody.innerHTML = '';

        if (!responses || responses.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted)">ยังไม่มีผู้ตอบแบบสอบถาม</td></tr>`;
            return;
        }

        responses.forEach((r, idx) => {
            const tr = document.createElement('tr');
            const pinsText = r.pins.map(p => `${p.view === 'front' ? 'หน้า' : 'หลัง'}: ${p.region}`).join('<br>');
            const formattedDate = new Date(r.created_at).toLocaleString('th-TH');

            tr.innerHTML = `
                <td>${r.id}</td>
                <td><strong>${escapeHtml(r.name)}</strong></td>
                <td>${escapeHtml(r.email)}</td>
                <td>${escapeHtml(r.gender)}</td>
                <td>${escapeHtml(r.age_range)}</td>
                <td><span class="chip-badge">${r.pins.length} จุด</span></td>
                <td style="font-size:0.82rem;">${pinsText || '-'}</td>
                <td style="font-size:0.8rem; color:var(--text-muted);">${formattedDate}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    function getTopKey(map) {
        if (!map) return null;
        let topKey = null;
        let maxVal = -1;
        Object.entries(map).forEach(([k, v]) => {
            if (v > maxVal) {
                maxVal = v;
                topKey = k;
            }
        });
        return topKey;
    }

    function escapeHtml(str) {
        return (str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
});
