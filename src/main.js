import './style.css'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import SplitType from 'split-type'

// Register Plugins
gsap.registerPlugin(ScrollTrigger);

// --- LENIS SMOOTH SCROLL ---
const lenis = new Lenis({
  duration: 1.4,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  lerp: 0.1,
})

function raf(time) {
  lenis.raf(time)
  requestAnimationFrame(raf)
}
requestAnimationFrame(raf)

lenis.on('scroll', ScrollTrigger.update);

// --- NAVIGATION LOGIC ---
const initNav = () => {
  const toggleBtn = document.querySelector('.mobile-menu-toggle');
  const menuOverlay = document.querySelector('.mobile-nav-overlay');
  const navLinks = document.querySelectorAll('[data-scroll-to]');

  const closeMenu = () => {
    menuOverlay?.classList.remove('active');
    lenis.start();
  };

  const openMenu = () => {
    menuOverlay?.classList.add('active');
    lenis.stop();
  };

  toggleBtn?.addEventListener('click', () => {
    if (menuOverlay?.classList.contains('active')) closeMenu();
    else openMenu();
  });

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('data-scroll-to');
      const target = document.querySelector(targetId);

      closeMenu();

      if (target) {
        lenis.scrollTo(target, {
          duration: 2,
          offset: -50,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
      }
    });
  });
};

// --- PROJECT MODAL ENGINE ---
const initModal = () => {
  const modal = document.querySelector('#project-modal');
  const openBtns = document.querySelectorAll('.open-modal');
  const closeBtn = document.querySelector('.modal-close');

  if (!modal) return;

  openBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modal.classList.add('active');
      lenis.stop();
    });
  });

  closeBtn?.addEventListener('click', () => {
    modal.classList.remove('active');
    lenis.start();
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
      lenis.start();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      modal.classList.remove('active');
      lenis.start();
    }
  });

  // AJAX Form Submission
  const form = modal.querySelector('#contact-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerText;

      submitBtn.innerText = 'SENDING...';
      submitBtn.style.opacity = '0.5';
      submitBtn.disabled = true;

      try {
        const response = await fetch('http://localhost:5000/send-email', {
          method: 'POST',
          body: new FormData(form),
        });

        if (response.ok) {
          submitBtn.innerText = 'SUCCESS';
          submitBtn.style.background = '#00ff88';
          submitBtn.style.color = '#000';
          form.reset();
          setTimeout(() => {
            modal.classList.remove('active');
            lenis.start();
            // Reset button
            submitBtn.innerText = originalText;
            submitBtn.style.background = '';
            submitBtn.style.color = '';
            submitBtn.style.opacity = '1';
            submitBtn.disabled = false;
          }, 2000);
        } else {
          throw new Error();
        }
      } catch (err) {
        submitBtn.innerText = 'ERROR - TRY AGAIN';
        submitBtn.style.background = '#ff4444';
        setTimeout(() => {
          submitBtn.innerText = originalText;
          submitBtn.style.background = '';
          submitBtn.style.opacity = '1';
          submitBtn.disabled = false;
        }, 3000);
      }
    });
  }
};

// --- LOADER & HERO ENTRANCE ---
const initLoader = () => {
  const tl = gsap.timeline();

  tl.to('.loader-text', { y: '-100%', duration: 1, delay: 0.5, ease: "expo.inOut" })
    .to('#loader', { y: '-100%', duration: 1.2, ease: "expo.inOut" }, "-=0.2")
    .from('.hero-title .line-reveal', { y: 150, opacity: 0, duration: 1.8, stagger: 0.1, ease: "expo.out" }, "-=0.2")
    .from('.hero-subline', { opacity: 0, y: 30, duration: 1.5, ease: "expo.out" }, "-=1.4")
    .from('.hero-btns', { opacity: 0, y: 30, duration: 1.5, ease: "expo.out" }, "-=1.3")
    .from('.scroll-indicator', { opacity: 0, y: 20, duration: 1.5, ease: "expo.out" }, "-=1");
};

// --- CURSOR (POINTER ONLY) ---
const initCursor = () => {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const cursor = document.querySelector('#cursor');
  const follower = document.querySelector('#cursor-follower');
  if (!cursor || !follower) return;

  let mouseX = 0, mouseY = 0, posX = 0, posY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  gsap.ticker.add(() => {
    posX += (mouseX - posX) * 0.15;
    posY += (mouseY - posY) * 0.15;
    gsap.set(cursor, { x: mouseX, y: mouseY });
    gsap.set(follower, { x: posX - 20, y: posY - 20 });
  });

  const hoverTargets = document.querySelectorAll('button, a, .service-card, .project-item, .nav-logo');
  hoverTargets.forEach(target => {
    target.addEventListener('mouseenter', () => {
      gsap.to(cursor, { scale: 6, opacity: 0.1 });
      gsap.to(follower, { scale: 1.5, borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.05)' });
    });
    target.addEventListener('mouseleave', () => {
      gsap.to(cursor, { scale: 1, opacity: 1 });
      gsap.to(follower, { scale: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'transparent' });
    });
  });
};

// --- UNIVERSAL INTERACTIVE BG ---
const initHeroBg = () => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const container = document.querySelector('#hero-bg-canvas');
  if (!container) return;

  container.appendChild(canvas);
  let w, h, time = 0;
  let mouse = { x: -1000, y: -1000 };
  let points = [];

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    initPoints();
  };

  const initPoints = () => {
    points = [];
    const isMobile = window.innerWidth <= 768;
    const gap = isMobile ? 80 : 60;
    for (let x = -gap; x <= w + gap; x += gap) {
      for (let y = -gap; y <= h + gap; y += gap) {
        points.push({ x, y, ox: x, oy: y, vx: 0, vy: 0 });
      }
    }
  };

  const handleMove = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    mouse.x = clientX;
    mouse.y = clientY;
  };

  window.addEventListener('mousemove', handleMove);
  window.addEventListener('touchmove', handleMove);
  window.addEventListener('resize', resize);
  resize();

  const draw = () => {
    time += 0.005;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);

    points.forEach(p => {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const isMobile = window.innerWidth <= 768;
      const radius = isMobile ? 150 : 250;
      if (dist < radius) {
        const angle = Math.atan2(dy, dx);
        const force = (radius - dist) / radius;
        p.vx -= Math.cos(angle) * force * 5;
        p.vy -= Math.sin(angle) * force * 5;
      }

      p.vx += (p.ox - p.x) * 0.05;
      p.vy += (p.oy - p.y) * 0.05;
      p.vx *= 0.85;
      p.vy *= 0.85;
      p.x += p.vx;
      p.y += p.vy;

      const drawY = p.y + Math.sin(time + p.ox * 0.01) * 3;
      const opacity = 0.15 + (Math.sin(time + (p.ox + p.oy) * 0.01) + 1) * 0.1;
      ctx.fillStyle = `rgba(200, 220, 255, ${opacity})`;
      ctx.beginPath();
      ctx.arc(p.x, drawY, 1, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(draw);
  };
  draw();
};

// --- SCROLL ANIMATIONS ---
const initAnimations = () => {
  // Stat Counters
  document.querySelectorAll('.stat-num').forEach(num => {
    const target = parseInt(num.getAttribute('data-count'));
    gsap.to(num, {
      scrollTrigger: { trigger: num, start: "top 95%" },
      innerText: target,
      duration: 2.5,
      snap: { innerText: 1 },
      onUpdate: function () { num.innerText = Math.ceil(this.targets()[0].innerText) + "+"; }
    });
  });

  // Paragraph Reveal
  const revealText = document.querySelector('.reveal-text');
  if (revealText) {
    const split = new SplitType(revealText, { types: 'lines,words' });
    gsap.from(split.words, {
      scrollTrigger: {
        trigger: revealText,
        start: "top 80%",
        end: "bottom 50%",
        scrub: 1,
      },
      opacity: 0.12,
      y: 20,
      stagger: 0.1,
      ease: "power2.out"
    });
  }

  // Universal Horizontal Process Scroll (Desktop Only)
  const horizontalWrapper = document.querySelector('.horizontal-scroll-wrapper');
  if (horizontalWrapper) {
    let mm = gsap.matchMedia();

    mm.add("(min-width: 1025px)", () => {
      const xVal = horizontalWrapper.scrollWidth - window.innerWidth;
      gsap.to(horizontalWrapper, {
        x: -xVal,
        ease: "none",
        scrollTrigger: {
          trigger: '.process-horizontal',
          pin: true,
          scrub: 1,
          start: "top top",
          end: () => `+=${xVal}`,
          invalidateOnRefresh: true,
        }
      });
    });

    // Mobile fallback: horizontal scroll naturally if overflow allowed, 
    // but the CSS currently stacks or makes it look okay.
  }

  // Image Parallax
  document.querySelectorAll('.project-thumb').forEach(thumb => {
    const img = thumb.querySelector('.project-img');
    gsap.to(img, {
      yPercent: 15,
      scrollTrigger: {
        trigger: thumb,
        start: "top bottom",
        end: "bottom top",
        scrub: true
      }
    });
  });

  // Internship Animations
  const internHero = document.querySelector('.intern-hero-text');
  if (internHero) {
    gsap.to('.reveal-line', {
      scrollTrigger: {
        trigger: '#internship',
        start: "top 70%",
      },
      y: 0,
      opacity: 1,
      duration: 1.5,
      stagger: 0.1,
      ease: "expo.out"
    });

    gsap.to('.reveal-para', {
      scrollTrigger: {
        trigger: '#internship',
        start: "top 70%",
      },
      opacity: 1,
      y: 0,
      duration: 1.5,
      delay: 0.5,
      ease: "expo.out"
    });

    gsap.to('.reveal-stagger', {
      scrollTrigger: {
        trigger: '#internship',
        start: "top 70%",
      },
      opacity: 1,
      x: 0,
      duration: 1,
      stagger: 0.1,
      ease: "power2.out"
    });
  }

  gsap.to('.intern-role-row', {
    scrollTrigger: {
      trigger: '.internship-roles',
      start: "top 80%",
    },
    x: 0,
    opacity: 1,
    duration: 1,
    stagger: 0.15,
    ease: "power3.out"
  });

  gsap.to('.gain-item', {
    scrollTrigger: {
      trigger: '.gain-grid',
      start: "top 85%",
    },
    y: 0,
    opacity: 1,
    duration: 1.2,
    stagger: 0.1,
    ease: "power2.out"
  });

  // Gain Items Parallax
  document.querySelectorAll('.gain-item').forEach((item, i) => {
    gsap.to(item, {
      yPercent: i % 2 === 0 ? -15 : 15,
      scrollTrigger: {
        trigger: item,
        start: "top bottom",
        end: "bottom top",
        scrub: true
      }
    });
  });

  // Culture & FAQ Animations
  gsap.to('.culture-hero-text', {
    scrollTrigger: { trigger: '#culture', start: "top 70%" },
    opacity: 1,
    y: 0,
    duration: 1.5,
    ease: "expo.out"
  });

  gsap.to('.reveal-up', {
    scrollTrigger: {
      trigger: '#culture',
      start: "top 80%",
    },
    opacity: 1,
    y: 0,
    duration: 1.2,
    stagger: 0.15,
    ease: "power3.out"
  });

  // FAQ reveal
  gsap.to('#faq .reveal-up', {
    scrollTrigger: {
      trigger: '#faq',
      start: "top 80%",
    },
    opacity: 1,
    y: 0,
    duration: 1.2,
    stagger: 0.2,
    ease: "power3.out"
  });
};

// --- MAGNETIC EFFECT ---
const initMagnetic = () => {
  const magneticEls = document.querySelectorAll('.magnetic');
  if (window.matchMedia('(pointer: coarse)').matches) return;

  magneticEls.forEach(el => {
    el.addEventListener('mousemove', function (e) {
      const { clientX, clientY } = e;
      const { left, top, width, height } = el.getBoundingClientRect();
      const x = clientX - (left + width / 2);
      const y = clientY - (top + height / 2);
      const strength = el.getAttribute('data-strength') || 40;

      gsap.to(el, {
        x: x * (strength / 100),
        y: y * (strength / 100),
        duration: 0.6,
        ease: "power2.out"
      });
    });

    el.addEventListener('mouseleave', function () {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.6,
        ease: "elastic.out(1, 0.3)"
      });
    });
  });
};

// --- START ---
window.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initCursor();
  initNav();
  initMagnetic();
  initHeroBg();
  initAnimations();
  initModal();
  ScrollTrigger.refresh();
});
