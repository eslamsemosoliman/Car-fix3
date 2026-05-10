// ===== LOADER =====
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');
  }, 1200);
});

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ===== MOBILE MENU =====
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});

function closeMobile() {
  mobileMenu.classList.remove('open');
}

// Close on outside click
document.addEventListener('click', (e) => {
  if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
    mobileMenu.classList.remove('open');
  }
});

// ===== COUNTER ANIMATION =====
function animateCounter(el, target, duration = 2000) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) {
      el.textContent = target;
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(start);
    }
  }, 16);
}

// Trigger counters when hero is visible
const statNums = document.querySelectorAll('.stat-num');
let countersStarted = false;

const heroObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !countersStarted) {
      countersStarted = true;
      statNums.forEach(el => {
        const target = parseInt(el.getAttribute('data-target'));
        animateCounter(el, target);
      });
    }
  });
}, { threshold: 0.5 });

const heroSection = document.querySelector('.hero-stats');
if (heroSection) heroObserver.observe(heroSection);

// ===== SERVICE CARDS ANIMATION ON SCROLL =====
const serviceCards = document.querySelectorAll('.service-card');

const cardObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const delay = parseInt(entry.target.getAttribute('data-delay') || 0);
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, delay);
    }
  });
}, { threshold: 0.1 });

serviceCards.forEach(card => cardObserver.observe(card));

<!-- ===== CONTACT FORM ===== -->
const contactForm = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const btn = contactForm.querySelector('.btn-submit');
    const formData = new FormData(contactForm);
    
    btn.textContent = '⏳ جاري الإرسال...';
    btn.disabled = true;

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.get('name') || contactForm.querySelector('input[placeholder*="اسمك"]').value,
          phone: formData.get('phone') || contactForm.querySelector('input[placeholder*="هاتفك"]').value,
          service: formData.get('service') || contactForm.querySelector('select').value,
          message: formData.get('message') || contactForm.querySelector('textarea').value
        }),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (result.success) {
        formSuccess.textContent = result.message || '✅ تم إرسال طلبك! هنتواصل معاك قريباً';
        formSuccess.style.display = 'block';
        contactForm.reset();
      } else {
        throw new Error(result.message || 'خطأ في الإرسال');
      }
    } catch (error) {
      const errorDiv = document.createElement('div');
      errorDiv.style.cssText = 'color: #e74c3c; margin-top: 10px; font-weight: 600;';
      errorDiv.textContent = error.message || 'خطأ في الاتصال بالخادم';
      contactForm.appendChild(errorDiv);
      
      setTimeout(() => errorDiv.remove(), 5000);
    } finally {
      btn.textContent = 'إرسال الطلب ✓';
      btn.disabled = false;
      
      // Hide success after 5s
      if (formSuccess.style.display === 'block') {
        setTimeout(() => {
          formSuccess.style.display = 'none';
        }, 5000);
      }
    }
  });
}

// ===== SMOOTH SCROLL FOR ALL ANCHOR LINKS =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ===== ACTIVE NAV LINK ON SCROLL =====
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop - 100;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.style.color = '';
    if (link.getAttribute('href') === `#${current}`) {
      link.style.color = '#E8212A';
    }
  });
});
