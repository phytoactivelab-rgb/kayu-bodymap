/**
 * Main Application Logic for KAYU Cream Questionnaire Form
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Interactive Body Map
    const bodyMap = new BodyMapSelector('bodymap-container', {
        maxPins: 3,
        onPinsChange: (pins) => {
            // Optional: validate or update live status
        }
    });

    const form = document.getElementById('kayu-questionnaire-form');
    const submitBtn = document.getElementById('btn-submit-form');
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('btn-close-modal');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nameInput = document.getElementById('input-name');
        const emailInput = document.getElementById('input-email');
        const genderRadio = document.querySelector('input[name="gender"]:checked');
        const ageRadio = document.querySelector('input[name="age_range"]:checked');
        const pins = bodyMap.getPins();

        // Client-side Validations
        if (!nameInput.value.trim()) {
            bodyMap.showToast('กรุณากรอกชื่อหรือชื่อเล่น');
            nameInput.focus();
            return;
        }

        if (!emailInput.value.trim() || !validateEmail(emailInput.value.trim())) {
            bodyMap.showToast('กรุณากรอกอีเมลที่ถูกต้องเพื่อแจ้งผลรางวัล');
            emailInput.focus();
            return;
        }

        if (!genderRadio) {
            bodyMap.showToast('กรุณาเลือกเพศ');
            return;
        }

        if (!ageRadio) {
            bodyMap.showToast('กรุณาเลือกช่วงอายุ');
            return;
        }

        if (pins.length < 1) {
            bodyMap.showToast('กรุณาคลิกหรือแตะเลือกจุดที่คันบนแผนที่รูปคนอย่างน้อย 1 จุด');
            return;
        }

        if (pins.length > 3) {
            bodyMap.showToast('เลือกจุดที่คันได้สูงสุดไม่เกิน 3 จุด');
            return;
        }

        // Prepare Payload
        const payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            gender: genderRadio.value,
            age_range: ageRadio.value,
            pins: pins
        };

        // Submit via Fetch API
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>กำลังบันทึกข้อมูล...</span> ⏳';

        try {
            const response = await fetch('/api/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok && data.status === 'success') {
                // Show Success Modal
                successModal.classList.add('active');
                form.reset();
                bodyMap.clearPins();
            } else {
                bodyMap.showToast(data.detail || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง');
            }
        } catch (err) {
            console.error('Submission error:', err);
            bodyMap.showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>ส่งแบบสอบถามลุ้นรับรางวัล</span> 🎁';
        }
    });

    closeModalBtn.addEventListener('click', () => {
        successModal.classList.remove('active');
    });

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    }
});
