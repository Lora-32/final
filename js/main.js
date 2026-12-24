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
   領航小蜜蜂：依頁面捲動進度沿著 #beePath 飛行
   ============================================================ */
(() => {
  const path = document.getElementById("beePath");
  const bee = document.getElementById("flyingBee");
  if (!path || !bee) return;

  const pathLength = path.getTotalLength();

  const updateBee = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(Math.max(scrollTop / maxScroll, 0), 1) : 0;

    // 取得目前位置與稍前一點點的位置，計算朝向角度
    const point = path.getPointAtLength(progress * pathLength);
    const nextPoint = path.getPointAtLength(Math.min(progress + 0.01, 1) * pathLength);

    // 轉成實際螢幕座標（對應 viewBox="0 0 100 1000"）
    const x = (point.x / 100) * window.innerWidth;
    const y = (point.y / 1000) * window.innerHeight;
    const angle = Math.atan2(
      ((nextPoint.y - point.y) / 1000) * window.innerHeight,
      ((nextPoint.x - point.x) / 100) * window.innerWidth
    ) * (180 / Math.PI);

    bee.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle * 0.25}deg)`;
  };

  window.addEventListener("scroll", updateBee, { passive: true });
  window.addEventListener("resize", updateBee);
  updateBee();
})();