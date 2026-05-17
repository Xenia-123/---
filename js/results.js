document.addEventListener('DOMContentLoaded', async () => {
    const raw = localStorage.getItem('testResult');
    if (!raw) {
        document.body.innerHTML = '<p style="text-align:center;margin-top:100px;">Результаты не найдены. Пройдите тест сначала.</p>';
        return;
    }
    const rez = JSON.parse(raw);

    let spisok = [];
    try { const r = await fetch('php/get_specialties.php'); spisok = await r.json(); }
    catch (e) { console.error(e); return; }

    const mapa = {};
    spisok.forEach(s => { mapa[s.title] = s; });

    const personality = rez.personality || {};
    const scores      = rez.scores      || {};
    const specPerc    = rez.specialties || {};
    const rec         = rez.recommended_specialty;
    const recPercent  = specPerc[rec] ?? 0;
    const inf         = mapa[rec];

           // диаграма
    const metki = {
        communication: 'Общение\nи помощь',
        analysis:      'Анализ\nи расчёты',
        organization:  'Организация\nи управление',
        tech:          'Техника\nи технологии',
        law:           'Право\nи порядок',
    };
    const dannye = Object.keys(scores).map(k => ({ label: metki[k] || k, value: scores[k] }));
    const znach = dannye.map(e => e.value);
    const total = znach.length;
    const animatedData = new Array(total).fill(0);

    const chart = new Chart(document.getElementById('doughnutChart').getContext('2d'), {
        type: 'radar',
        data: {
            labels: dannye.map(e => e.label),
            datasets: [{
                data: animatedData,
                backgroundColor: 'rgba(51, 179, 178, 0.2)',
                borderColor: '#33B3B2',
                borderWidth: 2,
                pointBackgroundColor: '#33B3B2',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { stepSize: 20, backdropColor: 'transparent', color: '#1B2D5B', font: { size: 11, family: 'PT Sans' } },
                    pointLabels: { color: '#1B2D5B', font: { size: 12, family: 'PT Sans', weight: '600' } },
                    grid: { color: 'rgba(27, 45, 91, 0.15)' },
                    angleLines: { color: 'rgba(27, 45, 91, 0.1)' },
                },
            },
            plugins: { legend: { display: false } },
        },
    });

    // точки
    const delays = [0, 80, 160, 240, 320];
    const duration = 800;

    delays.forEach((delay, i) => {
        const start = performance.now() + delay;
        function step(now) {
            const elapsed = now - start;
            const t = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - t, 4);
            animatedData[i] = znach[i] * eased;
            chart.update();
            if (t < 1) requestAnimationFrame(step);
        }
        setTimeout(() => requestAnimationFrame(step), delay);
    });







    // ── Личностный профиль ────────────────────────────────────────────────
    const kachestva = {
        общительность: 'Общительность', усидчивость: 'Усидчивость',
        самостоятельность: 'Самостоятельность', организованность: 'Организованность',
        стрессоустойчивость: 'Стрессоустойчивость', любознательность: 'Любознательность',
    };
    const pc = document.getElementById('personalityProfile');
    pc.innerHTML = '';
    Object.entries(kachestva).forEach(([k, lab], idx) => {
        const sc = personality[k] || 0;
        const div = document.createElement('div');
        div.className = 'profile-item';
        div.innerHTML = `<span class="profile-label">${lab}</span><div class="profile-dots">${Array(5).fill(0).map((_, i) => `<span class="dot${i < sc ? ' filled' : ''} bubble-dot" style="animation-delay:${(idx*0.1+i*0.08).toFixed(2)}s"></span>`).join('')}</div>`;
        pc.appendChild(div);
    });
    setTimeout(() => document.querySelectorAll('.bubble-dot').forEach(d => { d.classList.remove('bubble-dot'); void d.offsetWidth; d.classList.add('bubble-dot'); }), 50);

    // ── Текстовая характеристика ──────────────────────────────────────────
    const har = {
        communication: 'Вы — прирождённый коммуникатор. Легко находите общий язык с людьми.',
        analysis: 'У вас аналитический склад ума. Цифры и расчёты — ваша стихия.',
        organization: 'Вы — талантливый организатор. Планирование и контроль — ваши сильные стороны.',
        tech: 'Вас привлекают технологии. Разбираться в программах вам в удовольствие.',
        law: 'Вы цените порядок и справедливость. Законы и правила — ваша опора.',
    };
    document.getElementById('characterText').textContent = har[rez.dominant_scale] || '';

    // ── Рекомендованная специальность ─────────────────────────────────────
    if (inf) {
        document.getElementById('recommendationContent').innerHTML = `<img src="${inf.photo_url}" alt="${rec}" class="recommendation-photo"><div class="recommendation-details"><h3>${rec}</h3><p class="card-after" style="margin-bottom:8px;">Соответствие: ${recPercent}%</p><p>${inf.skills}</p></div>`;
    }

    function obnovitSpec(title) {
        const d = mapa[title]; if (!d) return;
        document.getElementById('skillsList').textContent   = d.skills;
        document.getElementById('jobsList').textContent     = d.jobs;
        document.getElementById('durationText').textContent = d.duration;
        document.getElementById('documentText').textContent = d.document;
    }
    obnovitSpec(rec);

    // ── Другие специальности (топ-3) ──────────────────────────────────────
    const alt = Object.entries(specPerc)
        .filter(([t]) => t !== rec)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([title, percent]) => ({ spec: mapa[title], title, percent }))
        .filter(({ spec }) => spec);

    const altDiv = document.getElementById('alternativesList');
    altDiv.innerHTML = '';
    if (!alt.length) {
        altDiv.innerHTML = '<p>Других подходящих специальностей не найдено.</p>';
    } else {
        alt.forEach(({ spec, title, percent }) => {
            const card = document.createElement('div');
            card.className = 'alternative-card';
            card.innerHTML = `<img src="${spec.photo_url}" alt="${title}"><div class="card-info"><h3 class="card-title">${title}</h3><p class="card-after">Соответствие: ${percent}%</p></div><div class="card-overlay"><p class="card-desc">${spec.short_desc}</p></div>`;
            card.addEventListener('click', () => { obnovitSpec(title); document.getElementById('specialtyInfoCard').scrollIntoView({ behavior: 'smooth' }); });
            altDiv.appendChild(card);
        });
    }

    // ── PNG ───────────────────────────────────────────────────────────────
    document.getElementById('saveResultsBtn').addEventListener('click', async () => {
        const btn = document.getElementById('saveResultsBtn');
        btn.textContent = 'Сохраняю...'; btn.disabled = true;
        document.querySelectorAll('.bubble-dot').forEach(d => { d.style.animation = 'none'; d.style.opacity = '1'; d.style.transform = 'scale(1)'; });
        try {
            const main = document.querySelector('.results-main');
            const savedScroll = window.scrollY;
            window.scrollTo(0, 0);
            const canvasEl = await html2canvas(main, {
                scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#f5f5f5', logging: false,
                scrollX: 0, scrollY: 0, x: 0, y: 0,
                width: main.scrollWidth, height: main.scrollHeight,
                windowWidth: main.scrollWidth, windowHeight: main.scrollHeight,
                onclone(clonedDoc) {
                    clonedDoc.querySelectorAll('.bubble-dot').forEach(d => { d.style.animation = 'none'; d.style.opacity = '1'; d.style.transform = 'scale(1)'; });
                    const card = clonedDoc.getElementById('chartProfileCard');
                    if (card) card.style.overflow = 'visible';
                },
            });
            window.scrollTo(0, savedScroll);
            const a = document.createElement('a');
            a.download = 'rezultaty-proforientaciya.png';
            a.href = canvasEl.toDataURL('image/png');
            a.click();
        } catch (err) { console.error(err); alert('Не удалось сохранить результаты'); }
        finally { btn.textContent = 'Сохранить результаты'; btn.disabled = false; }
    });

    setTimeout(() => { const c = document.querySelector('.chart-container'); if (c) c.classList.add('fade-in-up'); }, 100);
});