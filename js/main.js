/* ============================================================
   網頁資料敘事｜D 捲動式（Scrollytelling）
   功能：文字段落捲到畫面上的觸發線時，切換對應的圖表
   使用瀏覽器原生的 Intersection Observer，不需要任何套件
   一般不需要修改這個檔案
   ============================================================ */
(function () {
  // 加上 .js：CSS 才會隱藏非目前的圖表（沒有 JS 時三張圖會依序顯示）
  document.documentElement.classList.add('js');

  // Datawrapper 自動高度：
  // 圖表載入或視窗寬度改變時，Datawrapper 會回傳圖表的實際高度，
  // 這裡把高度套用到 class="chart-frame--auto" 裡對應的 iframe。
  // 學生不需要另外貼 Datawrapper 內嵌程式碼裡的 <script>。
  window.addEventListener('message', function (event) {
    if (event.origin !== 'https://datawrapper.dwcdn.net') return;
    const heights = event.data && event.data['datawrapper-height'];
    if (!heights) return;

    document.querySelectorAll('.chart-frame--auto iframe').forEach(function (iframe) {
      if (iframe.contentWindow !== event.source) return;
      Object.keys(heights).forEach(function (id) {
        iframe.style.height = heights[id] + 'px';
      });
    });
  });

  const steps = Array.from(document.querySelectorAll('.step'));
  const slots = Array.from(document.querySelectorAll('.chart-slot'));
  const dots = Array.from(document.querySelectorAll('.progress-dot'));

  if (!steps.length || !slots.length) return;

  const mobileQuery = window.matchMedia('(max-width: 767px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let observer = null;

  // 切換到第 i 個步驟
  function activate(i) {
    if (i === current || i < 0) return;
    current = i;

    steps.forEach(function (step, k) {
      step.classList.toggle('is-active', k === i);
    });

    slots.forEach(function (slot, k) {
      const on = k === i;
      slot.classList.toggle('is-active', on);
      slot.setAttribute('aria-hidden', String(!on));
    });

    dots.forEach(function (dot, k) {
      const on = k === i;
      dot.classList.toggle('is-active', on);
      if (on) {
        dot.setAttribute('aria-current', 'step');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
  }

  // 建立捲動觀察
  // 觸發線：桌機在畫面 50% 高度；手機因為上方被圖表佔住，改在 70% 高度
  function setupObserver() {
    if (observer) observer.disconnect();

    const rootMargin = mobileQuery.matches
      ? '-70% 0px -30% 0px'
      : '-50% 0px -50% 0px';

    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          activate(steps.indexOf(entry.target));
        }
      });
    }, { rootMargin: rootMargin });

    steps.forEach(function (step) {
      observer.observe(step);
    });
  }

  // 點擊進度按鈕，捲到對應的段落
  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      const target = steps[Number(dot.dataset.target)];
      if (!target) return;
      target.scrollIntoView({
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
        block: mobileQuery.matches ? 'end' : 'center'
      });
    });
  });

  activate(0);
  setupObserver();

  // 視窗在手機與桌機寬度之間切換時，重新設定觸發線
  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', setupObserver);
  } else {
    mobileQuery.addListener(setupObserver); // 舊版 Safari
  }
})();
document.addEventListener("click", (event) => {
  const tab = event.target.closest(".q2-tab");
  if (!tab) return;

  const board = tab.closest(".q2-board");
  const view = tab.dataset.q2View;
  if (!board || !view) return;

  board.querySelectorAll(".q2-tab").forEach((btn) => {
    const active = btn === tab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  board.querySelectorAll(".q2-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.q2Panel === view);
  });
});

/* ============================================================
   方案 B：小蜜蜂依目前段落（Hero / Q1 / Q2 / Q3 / 結論）定點停靠
   ============================================================ */
(() => {
  const bee = document.getElementById("flyingBee");
  if (!bee) return;

  // 各段落停靠座標（x, y 為視窗比例；tilt 為輕微轉向角度）
  const anchors = {
    hero: { x: 0.84, y: 0.24, tilt: -12 },
    q1: { x: 0.56, y: 0.22, tilt: 8 },
    q2: { x: 0.58, y: 0.25, tilt: -6 },
    q3: { x: 0.24, y: 0.34, tilt: 14 },
    conclusion: { x: 0.82, y: 0.78, tilt: -10 }
  };

  const getStage = () => {
    const activeStep = document.querySelector(".step.is-active");
    if (activeStep) {
      const slot = Number(activeStep.dataset.slot ?? activeStep.dataset.step ?? 0);
      if (slot === 0) return "q1";
      if (slot === 1) return "q2";
      if (slot === 2) return "q3";
    }

    const conclusion = document.getElementById("conclusion");
    if (conclusion) {
      const rect = conclusion.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.55) return "conclusion";
    }

    const story = document.querySelector(".story");
    if (story) {
      const rect = story.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.45 && rect.bottom > window.innerHeight * 0.35) {
        return "q1";
      }
    }

    return "hero";
  };

  const moveBee = () => {
    const stage = getStage();
    const spot = anchors[stage] || anchors.hero;
    const isMobile = window.innerWidth <= 767;

    // 手機版固定收在右上角邊緣，避免蓋到置頂圖表卡
    const ratioX = isMobile ? 0.92 : spot.x;
    const ratioY = isMobile ? 0.14 : spot.y;

    const x = Math.round(window.innerWidth * ratioX);
    const y = Math.round(window.innerHeight * ratioY);

    bee.dataset.stage = stage;
    bee.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${spot.tilt}deg)`;
  };

  window.addEventListener("scroll", moveBee, { passive: true });
  window.addEventListener("resize", moveBee);
  document.addEventListener("click", (e) => {
    if (e.target.closest(".progress-dot, .q2-tab")) {
      requestAnimationFrame(moveBee);
    }
  });

  moveBee();
})();

/* ============================================================
   方案 B 修正版：依實際進入畫面的區塊飛往對應停靠點
   ============================================================ */
(() => {
  const bee = document.getElementById("flyingBee");
  if (!bee) return;

  const anchors = {
    hero:       { x: 0.86, y: 0.22, tilt: -12 },
    q1:         { x: 0.54, y: 0.20, tilt: 8 },
    q2:         { x: 0.88, y: 0.26, tilt: -14 },
    q3:         { x: 0.16, y: 0.30, tilt: 14 },
    conclusion: { x: 0.84, y: 0.78, tilt: -10 }
  };

  let forcedStage = null;

  const detectStage = () => {
    if (forcedStage && anchors[forcedStage]) return forcedStage;

    const vh = window.innerHeight || 800;
    const mid = vh * 0.45;

    // 1. 先看目前有 .is-active 的 step（最準）
    const activeStep = document.querySelector(".step.is-active");
    if (activeStep) {
      const steps = Array.from(document.querySelectorAll(".step"));
      const idx = steps.indexOf(activeStep);
      if (idx === 0) return "q1";
      if (idx === 1) return "q2";
      if (idx >= 2) return "q3";
    }

    // 2. 備援：直接用位置判斷 Hero / Story / Conclusion
    const conclusion = document.getElementById("conclusion");
    if (conclusion && conclusion.getBoundingClientRect().top <= mid) {
      return "conclusion";
    }

    const steps = Array.from(document.querySelectorAll(".step"));
    for (let i = 0; i < steps.length; i++) {
      const r = steps[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom >= vh * 0.2) {
        return i === 0 ? "q1" : i === 1 ? "q2" : "q3";
      }
    }

    return "hero";
  };

  const moveBee = () => {
    const stage = detectStage();
    const spot = anchors[stage] || anchors.hero;
    const isMobile = window.innerWidth <= 767;

    const rx = isMobile ? 0.91 : spot.x;
    const ry = isMobile ? 0.15 : spot.y;

    const x = Math.round(window.innerWidth * rx);
    const y = Math.round(window.innerHeight * ry);

    bee.dataset.stage = stage;
    bee.style.setProperty(
      "transform",
      `translate3d(${x}px, ${y}px, 0) rotate(${spot.tilt}deg)`,
      "important"
    );
  };

  // 點擊上方 Q1 / Q2 / Q3 進度點時，立刻帶蜜蜂飛過去（短暫鎖定避免捲動瞬間跳回）
  document.addEventListener("click", (e) => {
    const dot = e.target.closest(".progress-dot");
    if (!dot) return;
    const text = dot.textContent || "";
    if (text.includes("Q1")) forcedStage = "q1";
    else if (text.includes("Q2")) forcedStage = "q2";
    else if (text.includes("Q3")) forcedStage = "q3";
    moveBee();
    clearTimeout(window.__beeForceTimer);
    window.__beeForceTimer = setTimeout(() => {
      forcedStage = null;
      moveBee();
    }, 1200);
  });

  let ticking = false;
  const onScrollOrResize = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      moveBee();
      ticking = false;
    });
  };

  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize);

  // 初始與延遲各跑一次，確保其他腳本完成 .is-active 標記後也能跟上
  moveBee();
  setTimeout(moveBee, 300);
})();