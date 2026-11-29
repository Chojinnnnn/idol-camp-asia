/* ============ OFFICIAL RANKING & REAL-TIME TEMPLATE RENDERER ============ */
(function() {
  "use strict";

  let allRankingTrainees = [];
  let currentRankingSide = "B";
  let currentRankingRoundKey = "rankSecond";
  let rankingPollTimer = null;
  let lastRankingSignature = "";

  const SHEET_ID = "1GZ1u846TR5wT3XmdA_Onz7SUZl6596242Ic8zti5PH8";
  const PROFILE_GVIZ_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent("Profile")}`;
  const PROFILE_PUB_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSgJm-hdAxCRJmSqni3wlRQmZl4f74DiNMqr6c_O3a5mR913CYCpaiF_NQbWKOpAx6nNjxhC7EoIbwz/pub?gid=1490647966&single=true&output=csv";

  // รายชื่อ ID ที่ตกรอบ (ใช้ตรวจสอบเสริมร่วมกับคอลัมน์ status ในชีต)
  const ELIMINATED_IDS = ["G01", "G03", "G17", "G31", "G32", "G35", "B10", "B26", "B37"];

  const rankSideBBtn = document.getElementById("rankSideB");
  const rankSideGBtn = document.getElementById("rankSideG");
  const rankingRoundSelect = document.getElementById("rankingRoundSelect");

  // สไตล์สำหรับ Template ช่องว่างและเคสอันดับเท่ากัน
  const RANK_TEMPLATE_STYLE_ID = "ranking-template-slot-style";
  if (!document.getElementById(RANK_TEMPLATE_STYLE_ID)) {
    const styleEl = document.createElement("style");
    styleEl.id = RANK_TEMPLATE_STYLE_ID;
    styleEl.textContent = `
      .ranking-item.is-empty-slot {
        cursor: default;
      }
      .ranking-item.is-empty-slot:hover {
        transform: none;
      }
      .rank-avatar-placeholder {
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(28, 147, 214, 0.06);
        border: 2.5px dashed rgba(28, 147, 214, 0.35);
        color: #5F8CA3;
        font-family: var(--font-display);
        font-weight: 800;
        font-size: 20px;
        box-sizing: border-box;
      }
      .pyramid-rank-1 .rank-avatar-placeholder {
        width: 154px;
        height: 154px;
        font-size: 28px;
        border-width: 3px;
      }
      .rank-std-size .rank-avatar-placeholder {
        width: 112px;
        height: 112px;
        font-size: 20px;
      }
      .rank-small-size .rank-avatar-placeholder {
        width: 88px;
        height: 88px;
        font-size: 16px;
      }
      .ranking-content-box.side-g-theme .rank-avatar-placeholder {
        background: rgba(232, 67, 138, 0.06);
        border-color: rgba(232, 67, 138, 0.35);
        color: #c25985;
      }
      .ranking-item.is-empty-slot .rank-meta-name {
        opacity: 0.55;
      }
      .ranking-item.is-empty-slot .rank-meta-stage {
        color: var(--text-soft);
        font-weight: 600;
        opacity: 0.75;
      }
      .ranking-item.is-revealed {
        animation: rankRevealPop 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      .rank-tie-group {
        display: inline-flex;
        flex-direction: row;
        flex-wrap: nowrap;
        align-items: flex-start;
        justify-content: center;
        gap: 12px;
        padding: 8px 12px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px dashed var(--border);
      }
      @keyframes rankRevealPop {
        from { opacity: 0; transform: scale(0.92); }
        to { opacity: 1; transform: scale(1); }
      }
    `;
    document.head.appendChild(styleEl);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function isEliminatedTrainee(t) {
    if (!t) return false;
    const id = String(t.id || "").trim().toUpperCase();
    const status = String(t.status || "").trim().toLowerCase();
    return status === "eliminated" || ELIMINATED_IDS.includes(id);
  }

  // จำนวนคนตั้งต้นของแต่ละรอบ (แยกฝั่ง B / G)
  function getTotalSlotsForRound(activeSideList, roundKey) {
    const sideUpper = String(currentRankingSide || "B").trim().toUpperCase();

    if (roundKey === "rankSecond") {
      return sideUpper === "B" ? 35 : 29;
    }

    const activeCount = activeSideList.length;
    if (roundKey === "rankFirst") return activeCount > 0 ? activeCount : 40;
    return activeCount > 0 ? activeCount : 20;
  }

  window.initRankingData = function(data) {
    allRankingTrainees = data || [];
    lastRankingSignature = buildSignature(allRankingTrainees);
    renderFullRanking();
    startRealtimeSync();
  };

  function buildSignature(list) {
    return (list || [])
      .map(t => `${t.id}:${t.rankFirst}|${t.rankSecond}|${t.rankThird}|${t.rankFinal}|${t.status}`)
      .join(";");
  }

  function createSingleRankingCard(t, rankNum, sizeClass) {
    const card = document.createElement("div");

    // ช่องว่าง Template (ยังไม่มีใครได้อันดับนี้)
    if (!t) {
      card.className = `ranking-item is-empty-slot ${sizeClass}`;
      card.innerHTML = `
        <div class="rank-avatar-wrap">
          <div class="rank-badge-num">${rankNum}</div>
          <div class="rank-avatar-placeholder">?</div>
        </div>
        <div class="rank-meta-name">RANK #${rankNum}</div>
        <div class="rank-meta-stage">รอประกาศผล</div>
      `;
      return card;
    }

    // การ์ดเด็กฝึกที่มีอันดับ (ไม่มีมงกุฎ)
    card.className = `ranking-item is-revealed ${sizeClass}`;
    const displayName = t.stageName && t.stageName.trim() ? t.stageName : t.name;

    card.innerHTML = `
      <div class="rank-avatar-wrap">
        <div class="rank-badge-num">${rankNum}</div>
        <img class="rank-avatar-img" src="${esc(t.image || "")}" alt="${esc(displayName)}">
      </div>
      <div class="rank-meta-name">${esc(t.name || "")}</div>
      <div class="rank-meta-stage">${esc(displayName)}</div>
    `;
    card.addEventListener("click", () => {
      if (typeof window.openProfileModal === "function") window.openProfileModal(t);
    });
    return card;
  }

  // สร้าง Element สำหรับ 1 ตำแหน่งอันดับ (รองรับกรณีมีหลายคนได้อันดับเท่ากันในเลขเดียวกัน)
  // ไม่ครอบ .rank-tie-group ชิดกัน ให้แต่ละคนเป็นการ์ดอิสระที่ใส่เลข rankNum เดียวกัน
  function createRankSlotElement(traineesInRank, rankNum, sizeClass, hidden) {
    const frag = document.createDocumentFragment();
    if (hidden) return frag;

    if (!traineesInRank || traineesInRank.length === 0) {
      frag.appendChild(createSingleRankingCard(null, rankNum, sizeClass));
      return frag;
    }

    traineesInRank.forEach(t => {
      frag.appendChild(createSingleRankingCard(t, rankNum, sizeClass));
    });
    return frag;
  }

  // แทนที่ฟังก์ชัน renderFullRanking() เดิมใน js/ranking.js ด้วยโค้ดนี้
  function renderFullRanking() {
    const pyramidEl = document.getElementById("rankPyramid");
    const tier2El = document.getElementById("rankTier2");
    const tier3El = document.getElementById("rankTier3");
    const contentBox = document.querySelector(".ranking-content-box");
    const tier3Banner = document.querySelector(".rank-sub-block:last-child .rank-banner-tag");

    if (!pyramidEl || !tier2El || !tier3El) return;
    if (contentBox) contentBox.classList.toggle("side-g-theme", currentRankingSide === "G");

    pyramidEl.innerHTML = "";
    tier2El.innerHTML = "";
    tier3El.innerHTML = "";

    // 1. กรองเฉพาะฝั่งที่เลือก และตัดคนที่ eliminated ออก
    const activeSideTrainees = allRankingTrainees.filter(
      t =>
        (t.side || "").trim().toUpperCase() === currentRankingSide.toUpperCase() &&
        !isEliminatedTrainee(t)
    );

    const totalHeadcount = getTotalSlotsForRound(activeSideTrainees, currentRankingRoundKey);

    // 2. จัดกลุ่มคนที่มีอันดับเดียวกัน
    const rankBuckets = {};
    activeSideTrainees.forEach(t => {
      const rVal = parseInt(t[currentRankingRoundKey], 10) || 0;
      if (rVal > 0) {
        if (!rankBuckets[rVal]) rankBuckets[rVal] = [];
        rankBuckets[rVal].push(t);
      }
    });

    // 3. หักจำนวนคนที่ซ้ำเกินมาออกจากจำนวนคนทั้งหมด เพื่อไม่ให้มีอันดับท้ายเกินโควตา
    // เช่น มี 29 คน และอันดับ 28 ร่วมกัน 2 คน -> หักออก 1 -> อันดับสูงสุดคือ 28 (ตัดอันดับ 29 ทิ้งทันที)
    // 3. คำนวณโควตาอันดับจริง (หักคนที่ซ้ำอันดับออก)
    const extraTieCount = Object.values(rankBuckets).reduce(
      (sum, arr) => sum + Math.max(0, arr.length - 1),
      0
    );
    const maxAssignedRank = Math.max(0, ...Object.keys(rankBuckets).map(Number));
    const rankCap = Math.max(1, totalHeadcount - extraTieCount);   // โควตาอันดับสูงสุดที่ควรมี Template
    const maxRankToShow = Math.max(rankCap, maxAssignedRank);       // ต้องวนถึงอันดับที่มีคนได้จริงด้วย

    // เลขอันดับที่ถูกข้ามหลังเสมอกัน (เช่น 5,5 -> ข้าม 6)
    const skippedRanks = new Set();
    Object.keys(rankBuckets).forEach(k => {
      const r = Number(k);
      const size = rankBuckets[r].length;
      for (let i = 1; i < size; i++) {
        if (!rankBuckets[r + i]) skippedRanks.add(r + i);
      }
    });

    if (tier3Banner) {
      tier3Banner.textContent = rankCap > 10 ? `RANK 11 - ${rankCap}` : "RANK 11+";
    }

    // 4. สร้างช่องอันดับ (ช่องว่างที่เกินโควตา/ถูกข้าม จะถูกซ่อน ไม่สร้าง Template)
    const slots = [];
    for (let rank = 1; rank <= maxRankToShow; rank++) {
      const trainees = rankBuckets[rank] || [];
      const hidden = trainees.length === 0 && (rank > rankCap || skippedRanks.has(rank));
      slots.push({ rank, trainees, hidden });
    }

    // แถวที่ 1: อันดับ 1
    
    if (slots[0]) {
      const r1 = document.createElement("div");
      r1.className = "pyramid-row";
      r1.appendChild(createRankSlotElement(slots[0].trainees, 1, "pyramid-rank-1", slots[0].hidden));
      pyramidEl.appendChild(r1);
    }

    // แถวที่ 2
    if (slots[1] || slots[2]) {
      const r2 = document.createElement("div");
      r2.className = "pyramid-row pyramid-row-mid";
      if (slots[1]) r2.appendChild(createRankSlotElement(slots[1].trainees, 2, "rank-std-size", slots[1].hidden));
      if (slots[2]) r2.appendChild(createRankSlotElement(slots[2].trainees, 3, "rank-std-size", slots[2].hidden));
      pyramidEl.appendChild(r2);
    }

    // แถวที่ 3
    if (slots[3] || slots[4]) {
      const r3 = document.createElement("div");
      r3.className = "pyramid-row pyramid-row-bottom";
      if (slots[3]) r3.appendChild(createRankSlotElement(slots[3].trainees, 4, "rank-std-size", slots[3].hidden));
      if (slots[4]) r3.appendChild(createRankSlotElement(slots[4].trainees, 5, "rank-std-size", slots[4].hidden));
      pyramidEl.appendChild(r3);
    }

    slots.slice(5, 10).forEach(s => {
      tier2El.appendChild(createRankSlotElement(s.trainees, s.rank, "rank-std-size", s.hidden));
    });

    slots.slice(10).forEach(s => {
      tier3El.appendChild(createRankSlotElement(s.trainees, s.rank, "rank-small-size", s.hidden));
    });
  }

  function applyFreshRows(rows) {
    const validRows = (rows || []).filter(r => r.id && r.id.trim() !== "");
    if (validRows.length === 0) return;

    const rowById = {};
    validRows.forEach(r => { rowById[r.id.trim()] = r; });

    if (allRankingTrainees.length > 0) {
      allRankingTrainees.forEach(t => {
        const fresh = rowById[t.id.trim()];
        if (fresh) {
          t.rankFirst = fresh.rankFirst;
          t.rankSecond = fresh.rankSecond;
          t.rankThird = fresh.rankThird;
          t.rankFinal = fresh.rankFinal;
          t.status = fresh.status;
        }
      });
    } else {
      allRankingTrainees = validRows;
    }

    const newSig = buildSignature(allRankingTrainees);
    if (newSig !== lastRankingSignature) {
      lastRankingSignature = newSig;
      renderFullRanking();
    }
  }

  function fetchLatestRankingData() {
    if (typeof Papa === "undefined") return;
    const url = `${PROFILE_GVIZ_URL}&t=${Date.now()}`;

    Papa.parse(url, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: function(res) {
        applyFreshRows(res.data);
      },
      error: function() {
        Papa.parse(`${PROFILE_PUB_URL}&t=${Date.now()}`, {
          download: true,
          header: true,
          skipEmptyLines: true,
          complete: function(fbRes) {
            applyFreshRows(fbRes.data);
          }
        });
      }
    });
  }

  function startRealtimeSync() {
    if (rankingPollTimer) return;
    rankingPollTimer = setInterval(() => {
      const rankingPanel = document.getElementById("panel-ranking");
      if (!document.hidden && rankingPanel && rankingPanel.classList.contains("active")) {
        fetchLatestRankingData();
      }
    }, 10000);
  }

  if (rankSideBBtn && rankSideGBtn) {
    rankSideBBtn.addEventListener("click", () => {
      rankSideBBtn.classList.add("active");
      rankSideGBtn.classList.remove("active");
      currentRankingSide = "B";
      renderFullRanking();
    });
    rankSideGBtn.addEventListener("click", () => {
      rankSideGBtn.classList.add("active");
      rankSideBBtn.classList.remove("active");
      currentRankingSide = "G";
      renderFullRanking();
    });
  }

  if (rankingRoundSelect) {
    rankingRoundSelect.addEventListener("change", (e) => {
      currentRankingRoundKey = e.target.value;
      renderFullRanking();
      fetchLatestRankingData();
    });
  }
})();
