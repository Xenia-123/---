document.addEventListener('DOMContentLoaded', () => {
    const scrI = document.getElementById('screenIntro');
    const scrQ = document.getElementById('screenQuestion');
    const btnS = document.getElementById('btnStart');
    const btnB = document.getElementById('btnBack');
    const pFill = document.getElementById('progressFill');
    const pDone = document.getElementById('progressDone');
    const pLeft = document.getElementById('progressLeft');
    const qNum = document.getElementById('questionNumber');
    const qText = document.getElementById('questionText');
    const optBox = document.getElementById('optionsContainer');

    let questions = [], stage = 1, idx = 0, otvety = {}, blocked = false;

    async function zagruzitVoprosy() {
        try {
            const r = await fetch('php/get_questions.php');
            if (!r.ok) throw new Error('oshibka');
            questions = await r.json();
            if (!questions.length) { alert('Вопросы не найдены'); return; }
            otvety = {};
            pokazatIntro(1);
        } catch (e) { console.error(e); alert('Ошибка загрузки вопросов'); }
    }

    function voprosyEtapa(st) { return questions.filter(q => q.stage === st); }
    function pokazatIntro(st) {
        stage = st;
        const v = voprosyEtapa(st);
        document.getElementById('stageTitle').textContent = st === 1 ? 'Этап 1 — Личностный' : 'Этап 2 — Профессиональные склонности';
        document.getElementById('stageQuestionsCount').textContent = v.length + ' вопросов';
        scrI.classList.remove('hidden'); scrQ.classList.add('hidden');
    }
    function startEtap() {
        idx = 0;
        if (!voprosyEtapa(stage).length) { alert('Нет вопросов'); return; }
        scrI.classList.add('hidden'); scrQ.classList.remove('hidden');
        pokazatVopros(); obnovitProgress();
    }
    function pokazatVopros() {
        blocked = false;
        const v = voprosyEtapa(stage);
        const q = v[idx];
        qNum.textContent = 'Вопрос ' + (idx + 1);
        qText.textContent = q.text;
        optBox.innerHTML = '';
        q.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'option-btn'; btn.dataset.value = opt.id; btn.textContent = opt.text;
            if (otvety[q.id] == opt.id) btn.classList.add('selected');
            btn.addEventListener('click', () => {
                if (blocked) return;
                blocked = true;
                optBox.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected'); otvety[q.id] = opt.id;
                setTimeout(() => sledVopros(), 300);
            });
            optBox.appendChild(btn);
        });
    }
    function sledVopros() {
        idx++;
        if (idx < voprosyEtapa(stage).length) { pokazatVopros(); obnovitProgress(); }
        else if (stage === 1) { stage = 2; pokazatIntro(2); }
        else otpravitOtvet();
    }
    function predVopros() {
        if (idx > 0) { idx--; pokazatVopros(); obnovitProgress(); }
    }
    function obnovitProgress() {
        const v = voprosyEtapa(stage);
        pFill.style.width = ((idx + 1) / v.length * 100) + '%';
        pDone.textContent = idx + 1; pLeft.textContent = v.length - idx - 1;
    }
    async function otpravitOtvet() {
        try {
            const r = await fetch('php/calculate.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers: otvety })
            });
            if (!r.ok) throw new Error('oshibka');
            const result = await r.json();
            localStorage.setItem('testResult', JSON.stringify(result));
            window.location.href = '3page.html';
        } catch (e) { console.error(e); alert('Ошибка обработки'); }
    }
    btnS.addEventListener('click', startEtap);
    btnB.addEventListener('click', predVopros);
    zagruzitVoprosy();
});