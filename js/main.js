// glavnaya stranica — korusel, parallaks, reveal

document.addEventListener('DOMContentLoaded', async () => {
    const track = document.getElementById('carouselTrack');
    const btnLeft = document.querySelector('.carousel-arrow-left');
    const btnRight = document.querySelector('.carousel-arrow-right');

    let spisok = [];
    try {
        const res = await fetch('php/get_specialties.php');
        if (!res.ok) throw new Error('oshibka zagruzki');
        spisok = await res.json();
    } catch (err) {
        console.error(err);
        return;
    }
    if (!spisok.length) return;

    function sozdatKartochki() {
        const frag = document.createDocumentFragment();
        spisok.forEach(spec => {
            const card = document.createElement('article');
            card.className = 'card';
            card.innerHTML = `
                <img src="${spec.photo_url}" alt="${spec.title}" class="card-photo" loading="lazy">
                <div class="card-info"><h3 class="card-title">${spec.title}</h3></div>
                <div class="card-overlay"><p class="card-desc">${spec.short_desc}</p></div>`;
            frag.appendChild(card);
        });
        return frag;
    }

    for (let i = 0; i < 3; i++) track.appendChild(sozdatKartochki());

    const cardW = 474;
    let pos = track.scrollLeft;
    let hover = false;

    setInterval(() => {
        if (!hover) {
            pos += 1;
            track.scrollLeft = pos;
            if (pos >= cardW * spisok.length * 2) pos -= cardW * spisok.length;
        }
    }, 40);

    track.addEventListener('mouseenter', () => { hover = true; });
    track.addEventListener('mouseleave', () => { hover = false; });

    function plavno(target) {
        const start = track.scrollLeft;
        const dist = target - start;
        let t = null;
        function step(ts) {
            if (!t) t = ts;
            const p = Math.min((ts - t) / 500, 1);
            track.scrollLeft = start + dist * (1 - Math.pow(1 - p, 3));
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    btnLeft.addEventListener('click', () => {
        let np = track.scrollLeft - cardW;
        if (np < 0) np += cardW * spisok.length;
        plavno(np);
    });
    btnRight.addEventListener('click', () => {
        let np = track.scrollLeft + cardW;
        if (np >= cardW * spisok.length * 2) np -= cardW * spisok.length;
        plavno(np);
    });
    track.addEventListener('scroll', () => { pos = track.scrollLeft; });

    // parallaks
    document.querySelectorAll('[data-parallax-speed]').forEach(el => {
        const speed = parseFloat(el.getAttribute('data-parallax-speed'));
        window.addEventListener('scroll', () => {
            el.style.transform = `translate3d(0, ${window.pageYOffset * speed}px, 0)`;
        });
    });

    // reveal pri scrolle
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('revealed'); });
    }, { threshold: 0.4 });
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
});