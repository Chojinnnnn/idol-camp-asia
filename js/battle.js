/* ============ BATTLE DROPDOWN, STAGES & DYNAMIC CSV RENDERER ============ */
(function() {
  "use strict";

  const battleDropdownWrap = document.getElementById("battleDropdownWrap");
  const firstStageContainer = document.getElementById("firstStageContainer");
  const secondStageContainer = document.getElementById("secondStageContainer");
  const thirdStageContainer = document.getElementById("thirdStageContainer");

  // URLs for Google Sheets Publish to Web (CSV)
  const SHEET_ID = "1GZ1u846TR5wT3XmdA_Onz7SUZl6596242Ic8zti5PH8";
  const BASE_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSgJm-hdAxCRJmSqni3wlRQmZl4f74DiNMqr6c_O3a5mR913CYCpaiF_NQbWKOpAx6nNjxhC7EoIbwz/pub";
  
  const getProfileCsvUrl = () => `${BASE_SHEET_URL}?gid=1490647966&single=true&output=csv&t=${Date.now()}`;
  const getRound1CsvUrl = () => `${BASE_SHEET_URL}?gid=706975684&single=true&output=csv&t=${Date.now()}`;
  const getRound2CsvUrl = () => `${BASE_SHEET_URL}?gid=2088552587&single=true&output=csv&t=${Date.now()}`;
  // รองรับทั้ง Publish URL (gid=1182389425) และ gviz URL สำหรับอัปเดตข้อมูล Real-time
  const getRound3CsvUrl = () => `${BASE_SHEET_URL}?gid=1182389425&single=true&output=csv&t=${Date.now()}`;
  const getRound3GvizUrl = () => `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent("Round 3")}&t=${Date.now()}`;
  
  const PROFILE_CSV_FALLBACK = "IDOL_CAMP_COMMU_Profile.csv";
  const ROUND_1_CSV_FALLBACK = "Sheet_Round_1_IDOL_CAMP_COMMU.csv";

  let round3PollTimer = null;
  let lastRound3Signature = "";
  let currentRound3Side = "ALL";

  // แปลงลิงก์รูป Google Drive (เช่น lh3.google.com/u/0/d/ID=... หรือ drive.google.com/file/d/ID) ให้แสดงผลบนเว็บได้เสมอ
  function normalizeImageUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    const driveMatch = raw.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]{20,})/);
    if (driveMatch && (raw.includes("google.com") || raw.includes("googleusercontent.com"))) {
      return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
    }
    return raw;
  }

  // TEMPLATE สำรองสำหรับ ROUND 2
  const ROUND_2_DEFAULT_TEMPLATE = [
    { side: "B", team_size: 2, song_title: "ซ่อน (ไม่) หา", trainee_ids: "" },
    { side: "B", team_size: 2, song_title: "Cry", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "LIAR", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "IRREGULAR", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "Star Mine", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "I don’t care", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "Your Idol", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "Secret Song ???? (1)", trainee_ids: "" },
    { side: "B", team_size: 3, song_title: "Secret Song ???? (2)", trainee_ids: "" },
    { side: "B", team_size: 4, song_title: "Bling-Bang-Bang-Born", trainee_ids: "" },
    { side: "B", team_size: 4, song_title: "Who Is The Real MVP", trainee_ids: "" },
    { side: "B", team_size: 4, song_title: "Wolf", trainee_ids: "" },
    { side: "G", team_size: 2, song_title: "First Love", trainee_ids: "" },
    { side: "G", team_size: 2, song_title: "Holmes", trainee_ids: "" },
    { side: "G", team_size: 2, song_title: "Good Enough", trainee_ids: "" },
    { side: "G", team_size: 2, song_title: "Secret Song ????", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "CHOP CHOP", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "มอญซ่อนผ้า (Hidden Love)", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "Really Like You", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "DICE", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "How It’s Done", trainee_ids: "" },
    { side: "G", team_size: 3, song_title: "Secret Song ????", trainee_ids: "" },
    { side: "G", team_size: 4, song_title: "ROSE", trainee_ids: "" },
    { side: "G", team_size: 4, song_title: "Single Eyelid Girl", trainee_ids: "" }
  ];

  // ===== สไตล์ของ First Stage, Second Stage และ Third Stage =====
  const FS_STYLE_ID = "battle-stages-style";
  if (!document.getElementById(FS_STYLE_ID)) {
    const styleEl = document.createElement("style");
    styleEl.id = FS_STYLE_ID;
    styleEl.textContent = `
/* =====================================================================
   BATTLE STAGES · MODERN SOFT THEME
   ===================================================================== */
#firstStageContainer, #secondStageContainer, #thirdStageContainer {
  --b-main: #0E6FA8;
  --b-mid:  #67E0FF;
  --b-soft: #E3F6FD;
  --g-main: #E8438A;
  --g-mid:  #FFBDD9;
  --g-soft: #FFE9F3;
  --ink:    #173447;
  --ink-soft: #6B8294;
  --card:   #FFFFFF;
  --line:   rgba(23, 52, 71, 0.08);
}

.fs-wrap, .s2-wrap, .s3-wrap {
  display: flex; flex-direction: column; gap: 24px;
  max-width: 1080px; margin: 0 auto; padding: 10px;
}

.fs-state, .s2-state, .s3-state {
  text-align: center; padding: 48px 20px;
  color: var(--ink-soft);
  font-family: var(--font-display); font-weight: 600; font-size: 15px;
}
.fs-state.loading, .s2-state.loading, .s3-state.loading { animation: fsPulse 1.4s ease-in-out infinite; }
@keyframes fsPulse { 50% { opacity: 0.45; } }

.fs-top, .s2-top {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
}
.fs-top-pill, .s2-top-pill {
  position: relative; overflow: hidden;
  border-radius: 18px; padding: 15px 12px;
  text-align: center;
  font-family: var(--font-display); font-weight: 800; font-size: 15px;
  letter-spacing: 0.6px; color: var(--ink);
}
.fs-top-pill.b, .s2-top-pill.b { background: linear-gradient(135deg, #ffffff -40%, #d7f8ff 45%, #b4eeff 100%); box-shadow: 0 14px 28px -14px rgba(60, 190, 230, 0.7); }
.fs-top-pill.g, .s2-top-pill.g { background: linear-gradient(135deg, #ffffff -40%, #ffd6ea 45%, #ffbadb 100%); box-shadow: 0 14px 28px -14px rgba(255, 120, 175, 0.65); }

.fs-group, .s2-group, .s3-group {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 26px;
  overflow: hidden;
  box-shadow: 0 22px 44px -26px rgba(23, 52, 71, 0.35);
  animation: fsRise 0.55s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes fsRise {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: none; }
}

.fs-group-title, .s2-group-title, .s3-group-title {
  padding: 14px 16px; text-align: center;
  font-family: var(--font-display); font-weight: 800; font-size: 16px;
  color: var(--ink); letter-spacing: 0.2px;
  border-bottom: 1px solid var(--line);
}
.fs-group-title, .s2-group-title.all-title, .s3-group-title.all-title { background: linear-gradient(90deg, var(--b-soft) 0%, #FFFFFF 50%, var(--g-soft) 100%); color: var(--ink); }
.s2-group-title.b-title, .s3-group-title.b-title { background: linear-gradient(90deg, var(--b-soft) 0%, #FFFFFF 100%); color: var(--b-main); }
.s2-group-title.g-title, .s3-group-title.g-title { background: linear-gradient(90deg, var(--g-soft) 0%, #FFFFFF 100%); color: var(--g-main); }

.fs-match {
  display: grid; grid-template-columns: 1fr 64px 1fr;
  align-items: stretch; padding: 20px 18px;
  background: linear-gradient(90deg, rgba(103, 224, 255, 0.14) 0%, rgba(255, 255, 255, 0) 45%, rgba(255, 255, 255, 0) 55%, rgba(255, 189, 217, 0.2) 100%);
}
.fs-match + .fs-match { border-top: 1px dashed rgba(23, 52, 71, 0.12); }
.fs-side { display: flex; flex-direction: column; justify-content: center; gap: 12px; min-width: 0; }
.fs-side.b { padding-right: 8px; align-items: flex-end; }
.fs-side.g { padding-left: 8px; align-items: flex-start; }

.fs-song {
  display: inline-flex; align-items: center; max-width: 100%;
  padding: 6px 14px; border-radius: 999px;
  font-family: var(--font-display); font-weight: 800; font-size: 14px;
}
.fs-side.b .fs-song { background: var(--b-soft); color: var(--b-main); }
.fs-side.g .fs-song { background: var(--g-soft); color: var(--g-main); }
.fs-members { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }

.fs-vs-col { position: relative; display: flex; align-items: center; justify-content: center; }
.fs-vs-col::before {
  content: ""; position: absolute; top: 6px; bottom: 6px; left: 50%;
  width: 2px; transform: translateX(-50%);
  background: linear-gradient(180deg, transparent, rgba(23, 52, 71, 0.14), transparent);
}
.fs-vs {
  position: relative; z-index: 1;
  width: 46px; height: 46px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-display); font-weight: 900; font-size: 14px; color: var(--ink);
  background: linear-gradient(135deg, #d7f8ff 0%, #ffd6ea 100%);
  box-shadow: 0 0 0 5px #fff, 0 12px 24px -8px rgba(232, 120, 175, 0.55);
}

.fs-member {
  --side: var(--b-main);
  --side-soft: var(--b-soft);
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px; background: var(--card);
  border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 6px 16px -10px rgba(23, 52, 71, 0.3);
  cursor: pointer; text-align: left; min-width: 0;
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.fs-member.g { --side: var(--g-main); --side-soft: var(--g-soft); }
.fs-member:hover { transform: translateY(-3px); border-color: var(--side); }

.fs-member .fs-avatar {
  width: 42px; height: 42px; min-width: 42px; max-width: 42px; max-height: 42px;
  flex: 0 0 42px; border-radius: 50%; object-fit: cover;
  border: 2px solid var(--side); box-sizing: border-box;
}
.fs-member .fs-avatar.fallback {
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--side), var(--side-soft));
  color: #fff; font-size: 11px; font-weight: 800;
}
.fs-info { min-width: 0; flex: 1; }
.fs-info-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.fs-id {
  flex-shrink: 0; font-size: 10.5px; font-weight: 800;
  color: var(--side); background: var(--side-soft);
  padding: 3px 7px; border-radius: 999px;
}
.fs-stage { font-size: 12.5px; font-weight: 700; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fs-real { margin-top: 2px; font-size: 11.5px; font-weight: 500; color: var(--ink-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* STAGE 02 & STAGE 03 TOGGLE BAR */
.s2-nav-toggle, .s3-nav-toggle { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.s2-toggle-btn, .s3-toggle-btn {
  background: var(--surface, #fff); border: 1.5px solid var(--border, rgba(23, 52, 71, 0.1));
  padding: 10px 22px; border-radius: 999px;
  font-family: var(--font-display); font-weight: 800; font-size: 13.5px;
  color: var(--text-soft, #6B8294); cursor: pointer; transition: all 0.2s ease;
}
.s2-toggle-btn.active.b, .s3-toggle-btn.active.b { background: linear-gradient(135deg, #0E6FA8, #3FA9DB); color: #fff; border-color: transparent; }
.s2-toggle-btn.active.g, .s3-toggle-btn.active.g { background: linear-gradient(135deg, #E8438A, #FF7DB3); color: #fff; border-color: transparent; }
.s2-toggle-btn.active.all, .s3-toggle-btn.active.all { background: var(--ink); color: #fff; border-color: transparent; }

.s2-size-title {
  display: inline-flex; align-items: center; gap: 8px;
  background: #FFF8E7; border: 1px solid #FFE4A0; color: #B26A00;
  padding: 6px 18px; border-radius: 999px;
  font-family: var(--font-display); font-weight: 800; font-size: 13.5px;
  margin: 10px 0 16px 4px;
}

.s2-cards-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px; margin-bottom: 28px;
}
.s2-song-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 20px;
  padding: 18px 16px; box-shadow: 0 10px 25px -10px rgba(23, 52, 71, 0.15);
  display: flex; flex-direction: column; gap: 14px; transition: transform 0.2s ease;
}
.s2-song-card:hover { transform: translateY(-3px); }
.s2-song-card.b { border-top: 4px solid var(--b-main); }
.s2-song-card.g { border-top: 4px solid var(--g-main); }

.s2-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.s2-song-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
.s2-side-tag {
  font-family: var(--font-display); font-size: 11px; font-weight: 800;
  padding: 3px 8px; border-radius: 6px; flex-shrink: 0;
}
.s2-side-tag.b { background: var(--b-soft); color: var(--b-main); }
.s2-side-tag.g { background: var(--g-soft); color: var(--g-main); }

.s2-song-name { font-family: var(--font-display); font-weight: 800; font-size: 15px; }
.s2-song-card.b .s2-song-name { color: var(--b-main); }
.s2-song-card.g .s2-song-name { color: var(--g-main); }

.s2-size-badge {
  font-family: var(--font-display); font-size: 11px; font-weight: 700;
  padding: 4px 10px; border-radius: 999px; background: rgba(23, 52, 71, 0.05); color: var(--ink-soft);
}
.s2-slots-wrap { display: flex; flex-direction: column; gap: 8px; }
.s2-slot-empty {
  display: flex; align-items: center; gap: 10px; padding: 10px 14px;
  background: rgba(23, 52, 71, 0.02); border: 1.5px dashed rgba(23, 52, 71, 0.14);
  border-radius: 12px; color: var(--ink-soft);
}
.s2-slot-label { font-size: 12px; font-weight: 600; color: var(--ink-soft); }
.s2-slot-num { font-size: 10.5px; font-weight: 700; margin-left: auto; opacity: 0.5; }

/* =====================================================================
   STAGE 03 · COLLABORATION ALLSTARS (Guest_pic -> Guest_Name -> PIC -> SONG_TITLE -> Trainees)
   ===================================================================== */
.s3-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 22px;
}

.s3-collab-card {
  position: relative;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 24px;
  padding: 22px 18px 20px;
  box-shadow: 0 14px 32px -16px rgba(23, 52, 71, 0.22);
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}
.s3-collab-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 38px -16px rgba(23, 52, 71, 0.3);
}
.s3-collab-card.b { border-top: 4px solid var(--b-main); }
.s3-collab-card.g { border-top: 4px solid var(--g-main); }

.s3-card-top-meta {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

/* 1. วงกลม Guest_pic */
.s3-guest-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 14px;
  width: 100%;
}

.s3-guest-avatar-wrap {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  padding: 3px;
  margin-bottom: 8px;
  box-shadow: 0 8px 20px -6px rgba(23, 52, 71, 0.28);
}
.s3-collab-card.b .s3-guest-avatar-wrap {
  background: linear-gradient(135deg, #67E0FF, #0E6FA8);
}
.s3-collab-card.g .s3-guest-avatar-wrap {
  background: linear-gradient(135deg, #FFBDD9, #E8438A);
}

.s3-guest-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  object-position: center top;
  background: #f1f6fa;
  border: 2.5px solid #ffffff;
  display: block;
}

.s3-guest-avatar-fallback {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--b-soft), var(--g-soft));
  border: 2.5px solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 18px;
  color: var(--ink);
}

.s3-guest-role {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--ink-soft);
  margin-bottom: 2px;
}

/* 2. Guest_Name */
.s3-guest-name {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 16.5px;
  color: var(--ink);
  line-height: 1.25;
}

/* 3. กรอบรูปเพลงใหญ่ PIC */
.s3-song-pic-box {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(135deg, var(--b-soft), var(--g-soft));
  box-shadow: 0 8px 20px -10px rgba(23, 52, 71, 0.35);
  margin-bottom: 12px;
  display: block;
}
.s3-song-pic-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s ease;
}
a.s3-song-pic-box:hover img {
  transform: scale(1.04);
}
.s3-song-pic-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 13px;
  color: var(--ink-soft);
}
.s3-play-pill {
  position: absolute;
  right: 10px;
  bottom: 10px;
  background: rgba(18, 28, 38, 0.82);
  color: #fff;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  backdrop-filter: blur(4px);
}

/* 4. SONG_TITLE */
.s3-song-title {
  width: 100%;
  text-align: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 15px;
  line-height: 1.4;
  margin-bottom: 14px;
  padding: 0 4px;
  white-space: normal;
  word-break: break-word;
}
.s3-collab-card.b .s3-song-title { color: var(--b-main); }
.s3-collab-card.g .s3-song-title { color: var(--g-main); }

/* 5. รายชื่อเด็กฝึก (trainee_ids) */
.s3-slots-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (max-width: 760px) {
  .fs-wrap, .s2-wrap, .s3-wrap { padding: 4px; gap: 16px; }
  .fs-match { grid-template-columns: 1fr; padding: 16px 12px; row-gap: 6px; }
  .fs-side.b, .fs-side.g { padding: 0; align-items: flex-start; }
  .fs-vs-col { padding: 8px 0; }
  .s2-cards-grid, .s3-cards-grid { grid-template-columns: 1fr; }
}
`;
    document.head.appendChild(styleEl);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function formatMultiline(str) {
    return esc(String(str == null ? "" : str))
      .replace(/\r\n|\r|\n/g, "<br>");
  }

  // 1. Switch Battle Stage
  window.switchBattleStage = function(stageId) {
    if (typeof window.activateTab === "function") window.activateTab("battle");

    document.querySelectorAll(".stage-content-block").forEach(block => {
      block.classList.toggle("active", block.id === stageId);
    });

    document.querySelectorAll(".tab-sub-item").forEach(item => {
      item.classList.toggle("active", item.dataset.stage === stageId);
    });

    if (battleDropdownWrap) battleDropdownWrap.classList.remove("show");

    if (stageId === "stage-second" && typeof window.renderSecondStage === "function") {
      window.renderSecondStage();
    }
    if (stageId === "stage-third" && typeof window.renderThirdStage === "function") {
      window.renderThirdStage();
    }
  };

  document.querySelectorAll(".tab-sub-item").forEach(item => {
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      window.switchBattleStage(item.dataset.stage);
    });
  });

  // Helper to parse CSV using PapaParse
  function parseCsvAsync(url, fallbackUrl) {
    return new Promise((resolve) => {
      if (typeof Papa === "undefined") { resolve([]); return; }
      const parseFallback = () => {
        if (!fallbackUrl) { resolve([]); return; }
        Papa.parse(fallbackUrl, {
          download: true, header: true, skipEmptyLines: true,
          complete: (fbRes) => resolve(fbRes.data || []),
          error: () => resolve([])
        });
      };
      Papa.parse(url, {
        download: true, header: true, skipEmptyLines: true,
        complete: (results) => {
          if (results.data && results.data.length > 0) resolve(results.data);
          else parseFallback();
        },
        error: parseFallback
      });
    });
  }

  // อ่านค่าจากแถวโดยไม่สนตัวพิมพ์เล็ก/ใหญ่
  function pickCol(row, keys) {
    if (!row) return "";
    const targets = keys.map(k => k.trim().toLowerCase());
    for (const k of Object.keys(row)) {
      if (targets.includes(k.trim().toLowerCase())) return row[k];
    }
    return "";
  }

  function buildMemberCard(id, side, profileMap) {
    const cleanId = id.trim().toUpperCase();
    const profile = profileMap[cleanId] || profileMap[id] || {};
    const displayName = profile.name || id;
    const stageName = profile.stageName && profile.stageName.trim() !== "-" ? profile.stageName : "";
    const imgUrl = profile.image && profile.image.trim() !== "" ? normalizeImageUrl(profile.image) : "";

    const card = document.createElement("div");
    card.className = `fs-member ${side}`;
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    const openProfile = () => {
      if (typeof window.openProfileModal === "function" && (profileMap[cleanId] || profileMap[id])) {
        window.openProfileModal(profileMap[cleanId] || profileMap[id]);
      }
    };
    card.addEventListener("click", openProfile);

    const makeFallback = () => {
      const fb = document.createElement("div");
      fb.className = "fs-avatar fallback";
      fb.textContent = cleanId || id;
      return fb;
    };
    let avatar;
    if (imgUrl) {
      avatar = document.createElement("img");
      avatar.className = "fs-avatar";
      avatar.src = imgUrl;
      avatar.alt = displayName;
      avatar.loading = "lazy";
      avatar.style.cssText = "width:42px;height:42px;min-width:42px;max-width:42px;object-fit:cover;border-radius:50%;flex:0 0 42px;";
      avatar.addEventListener("error", () => avatar.replaceWith(makeFallback()));
    } else {
      avatar = makeFallback();
    }
    card.appendChild(avatar);

    const info = document.createElement("div");
    info.className = "fs-info";
    info.innerHTML = `
      <div class="fs-info-top">
        <span class="fs-id">${esc(cleanId || id)}</span>
        ${stageName ? `<span class="fs-stage">${esc(stageName)}</span>` : ""}
      </div>
      <div class="fs-real" title="${esc(displayName)}">${esc(displayName)}</div>
    `;
    card.appendChild(info);

    return card;
  }

  function buildSide(side, songName, ids, profileMap) {
    const el = document.createElement("div");
    el.className = `fs-side ${side}`;

    const song = document.createElement("div");
    song.className = "fs-song";
    song.textContent = songName || "-";
    el.appendChild(song);

    const grid = document.createElement("div");
    grid.className = "fs-members";
    ids.forEach(id => grid.appendChild(buildMemberCard(id, side, profileMap)));
    el.appendChild(grid);

    return el;
  }

  const splitIds = (str) => str ? String(str).split(",").map(id => id.trim()).filter(Boolean) : [];

  // =========================================================================
  // 3. FIRST STAGE GROUP-BASED VS MATCHUPS RENDERER
  // =========================================================================
  window.renderFirstStage = async function() {
    if (!firstStageContainer) return;
    firstStageContainer.innerHTML = `<div class="fs-state loading">กำลังโหลดข้อมูลการประชัน First Stage...</div>`;

    const [round1Data, profileData] = await Promise.all([
      parseCsvAsync(getRound1CsvUrl(), ROUND_1_CSV_FALLBACK),
      parseCsvAsync(getProfileCsvUrl(), PROFILE_CSV_FALLBACK)
    ]);

    const profileMap = {};
    profileData.forEach(p => {
      if (p.id) profileMap[p.id.trim().toUpperCase()] = p;
    });

    const validMatches = round1Data.filter(r => r.group_name && r.group_name.trim() !== "");
    if (validMatches.length === 0) {
      firstStageContainer.innerHTML = `<div class="fs-state">ไม่พบข้อมูลการแข่งขันในขณะนี้</div>`;
      return;
    }

    const groupsMap = {};
    validMatches.forEach(r => {
      const gName = r.group_name.trim();
      if (!groupsMap[gName]) groupsMap[gName] = [];
      groupsMap[gName].push(r);
    });

    firstStageContainer.innerHTML = "";
    const outerWrap = document.createElement("div");
    outerWrap.className = "fs-wrap";

    const topHeader = document.createElement("div");
    topHeader.className = "fs-top";
    topHeader.innerHTML = `
      <div class="fs-top-pill b">B-TRAINEES</div>
      <div class="fs-top-pill g">G-TRAINEES</div>
    `;
    outerWrap.appendChild(topHeader);

    Object.keys(groupsMap).forEach((groupName, index) => {
      const groupBlock = document.createElement("div");
      groupBlock.className = "fs-group";
      groupBlock.style.setProperty("--i", index);

      const titleBar = document.createElement("div");
      titleBar.className = "fs-group-title";
      titleBar.textContent = groupName;
      groupBlock.appendChild(titleBar);

      groupsMap[groupName].forEach(m => {
        const matchRow = document.createElement("div");
        matchRow.className = "fs-match";

        const vsCol = document.createElement("div");
        vsCol.className = "fs-vs-col";
        vsCol.innerHTML = `<div class="fs-vs">VS</div>`;

        matchRow.appendChild(buildSide("b", m.b_song, splitIds(m.b_ids), profileMap));
        matchRow.appendChild(vsCol);
        matchRow.appendChild(buildSide("g", m.g_song, splitIds(m.g_ids), profileMap));
        groupBlock.appendChild(matchRow);
      });

      outerWrap.appendChild(groupBlock);
    });

    firstStageContainer.appendChild(outerWrap);
  };

  // =========================================================================
  // 4. SECOND STAGE · POSITION EVALUATION
  // =========================================================================
  window.renderSecondStage = async function() {
    let container = document.getElementById("secondStageContainer");
    if (!container) {
      const stageSecondBlock = document.getElementById("stage-second");
      if (stageSecondBlock) {
        container = document.createElement("div");
        container.id = "secondStageContainer";
        stageSecondBlock.appendChild(container);
      } else {
        return;
      }
    }

    container.innerHTML = `<div class="s2-state loading">กำลังโหลดรายชื่อเพลง Second Stage...</div>`;

    const [round2Data, profileData] = await Promise.all([
      parseCsvAsync(getRound2CsvUrl(), null),
      parseCsvAsync(getProfileCsvUrl(), PROFILE_CSV_FALLBACK)
    ]);

    const profileMap = {};
    profileData.forEach(p => {
      if (p.id) profileMap[p.id.trim().toUpperCase()] = p;
    });

    let validSongs = (round2Data || []).filter(r => r.song_title && r.song_title.trim() !== "");
    if (validSongs.length === 0) {
      validSongs = ROUND_2_DEFAULT_TEMPLATE;
    }

    container.innerHTML = "";
    const outerWrap = document.createElement("div");
    outerWrap.className = "s2-wrap";

    const toggleBar = document.createElement("div");
    toggleBar.className = "s2-nav-toggle";
    toggleBar.innerHTML = `
      <button type="button" class="s2-toggle-btn active all" data-side="ALL">ดูเพลงทั้งหมด (${validSongs.length} เพลง)</button>
      <button type="button" class="s2-toggle-btn b" data-side="B">B-TRAINEES (${validSongs.filter(s => (s.side || "").trim().toUpperCase() === "B").length} เพลง)</button>
      <button type="button" class="s2-toggle-btn g" data-side="G">G-TRAINEES (${validSongs.filter(s => (s.side || "").trim().toUpperCase() === "G").length} เพลง)</button>
    `;
    outerWrap.appendChild(toggleBar);

    const contentArea = document.createElement("div");
    contentArea.className = "s2-content-area";
    outerWrap.appendChild(contentArea);

    function createSongCard(song, size) {
      const sideKey = (song.side || "B").trim().toUpperCase();
      const isB = sideKey === "B";
      const sideColor = isB ? "b" : "g";
      const sideTagText = isB ? "B-TRAINEES" : "G-TRAINEES";

      const card = document.createElement("div");
      card.className = `s2-song-card ${sideColor}`;

      const head = document.createElement("div");
      head.className = "s2-card-head";
      head.innerHTML = `
        <div class="s2-song-title-wrap">
          <span class="s2-side-tag ${sideColor}">${sideTagText}</span>
          <div class="s2-song-name">${esc(song.song_title)}</div>
        </div>
        <span class="s2-size-badge">${size} คน</span>
      `;
      card.appendChild(head);

      const slotsWrap = document.createElement("div");
      slotsWrap.className = "s2-slots-wrap";
      const assignedIds = splitIds(song.trainee_ids);

      for (let i = 0; i < size; i++) {
        if (assignedIds[i]) {
          slotsWrap.appendChild(buildMemberCard(assignedIds[i], sideColor, profileMap));
        } else {
          const emptySlot = document.createElement("div");
          emptySlot.className = "s2-slot-empty";
          emptySlot.innerHTML = `
            <div class="s2-slot-label">รอเด็กฝึกเลือกเพลง...</div>
            <div class="s2-slot-num">SLOT ${i + 1}</div>
          `;
          slotsWrap.appendChild(emptySlot);
        }
      }

      card.appendChild(slotsWrap);
      return card;
    }

    function renderSideView(selectedSide) {
      contentArea.innerHTML = "";
      const teamSizes = [2, 3, 4];

      if (selectedSide === "ALL") {
        const allGroup = document.createElement("div");
        allGroup.className = "s2-group";
        allGroup.style.marginBottom = "30px";

        const titleBar = document.createElement("div");
        titleBar.className = "s2-group-title all-title";
        titleBar.textContent = `รายชื่อเพลงการแข่งขันรอบที่ 2 ทั้งหมด (${validSongs.length} เพลง)`;
        allGroup.appendChild(titleBar);

        const innerBody = document.createElement("div");
        innerBody.style.padding = "20px 18px";

        teamSizes.forEach(size => {
          const songsOfSize = validSongs.filter(s => parseInt(s.team_size, 10) === size);
          if (songsOfSize.length === 0) return;

          const sizeHeader = document.createElement("div");
          sizeHeader.className = "s2-size-title";
          sizeHeader.textContent = `Team size: ${size} members (${songsOfSize.length} เพลง)`;
          innerBody.appendChild(sizeHeader);

          const grid = document.createElement("div");
          grid.className = "s2-cards-grid";

          songsOfSize.forEach(song => {
            grid.appendChild(createSongCard(song, size));
          });

          innerBody.appendChild(grid);
        });

        allGroup.appendChild(innerBody);
        contentArea.appendChild(allGroup);
      } else {
        const isB = selectedSide === "B";
        const sideColor = isB ? "b" : "g";
        const sideSongs = validSongs.filter(s => (s.side || "B").trim().toUpperCase() === selectedSide);
        const sideTitle = isB ? `B-TRAINEES (${sideSongs.length} เพลง)` : `G-TRAINEES (${sideSongs.length} เพลง)`;

        const sideGroup = document.createElement("div");
        sideGroup.className = "s2-group";
        sideGroup.style.marginBottom = "30px";

        const titleBar = document.createElement("div");
        titleBar.className = `s2-group-title ${sideColor}-title`;
        titleBar.textContent = sideTitle;
        sideGroup.appendChild(titleBar);

        const innerBody = document.createElement("div");
        innerBody.style.padding = "20px 18px";

        teamSizes.forEach(size => {
          const songsOfSize = sideSongs.filter(s => parseInt(s.team_size, 10) === size);
          if (songsOfSize.length === 0) return;

          const sizeHeader = document.createElement("div");
          sizeHeader.className = "s2-size-title";
          sizeHeader.textContent = `Team size: ${size} members (${songsOfSize.length} เพลง)`;
          innerBody.appendChild(sizeHeader);

          const grid = document.createElement("div");
          grid.className = "s2-cards-grid";

          songsOfSize.forEach(song => {
            grid.appendChild(createSongCard(song, size));
          });

          innerBody.appendChild(grid);
        });

        sideGroup.appendChild(innerBody);
        contentArea.appendChild(sideGroup);
      }
    }

    toggleBar.querySelectorAll(".s2-toggle-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        toggleBar.querySelectorAll(".s2-toggle-btn").forEach(b => {
          b.classList.remove("active");
          b.classList.remove("all");
        });
        btn.classList.add("active");
        if (btn.dataset.side === "ALL") btn.classList.add("all");
        renderSideView(btn.dataset.side);
      });
    });

    renderSideView("ALL");
    container.appendChild(outerWrap);
  };

  // =========================================================================
  // 5. THIRD STAGE · COLLABORATION ALLSTARS (Guest_pic -> Guest_Name -> PIC -> SONG_TITLE -> Trainees)
  // =========================================================================
  window.renderThirdStage = async function(isSilentRefresh) {
    let container = document.getElementById("thirdStageContainer");
    if (!container) {
      const stageThirdBlock = document.getElementById("stage-third");
      if (stageThirdBlock) {
        container = document.createElement("div");
        container.id = "thirdStageContainer";
        stageThirdBlock.appendChild(container);
      } else {
        return;
      }
    }

    if (!isSilentRefresh) {
      container.innerHTML = `<div class="s3-state loading">กำลังโหลดข้อมูลการแข่งขัน Third Stage...</div>`;
    }

    const [round3Data, profileData] = await Promise.all([
      parseCsvAsync(getRound3GvizUrl(), getRound3CsvUrl()),
      parseCsvAsync(getProfileCsvUrl(), PROFILE_CSV_FALLBACK)
    ]);

    const profileMap = {};
    profileData.forEach(p => {
      if (p.id) profileMap[p.id.trim().toUpperCase()] = p;
    });

    const validTeams = (round3Data || []).filter(r => {
      const song = pickCol(r, ["song_title", "song"]);
      const guest = pickCol(r, ["guest_name", "guest"]);
      return String(song || guest).trim() !== "";
    });

    if (validTeams.length === 0) {
      if (!isSilentRefresh) {
        container.innerHTML = `<div class="s3-state">ยังไม่มีข้อมูลทีมใน Round 3</div>`;
      }
      return;
    }

    // เช็กว่าข้อมูลมีการเปลี่ยนแปลงจาก Sheet หรือไม่ (สำหรับอัปเดต Real-time แบบไม่กระพริบ)
    const signature = JSON.stringify(validTeams);
    if (isSilentRefresh && signature === lastRound3Signature) {
      return;
    }
    lastRound3Signature = signature;

    const bCount = validTeams.filter(r => String(pickCol(r, ["side"])).trim().toUpperCase() === "B").length;
    const gCount = validTeams.filter(r => String(pickCol(r, ["side"])).trim().toUpperCase() === "G").length;

    container.innerHTML = "";
    const outerWrap = document.createElement("div");
    outerWrap.className = "s3-wrap";

    // แถบปุ่มสลับฝั่ง (ทั้งหมด / B-TRAINEES / G-TRAINEES)
    const toggleBar = document.createElement("div");
    toggleBar.className = "s3-nav-toggle";
    toggleBar.innerHTML = `
      <button type="button" class="s3-toggle-btn ${currentRound3Side === "ALL" ? "active all" : ""}" data-side="ALL">ทั้งหมด (${validTeams.length} ทีม)</button>
      <button type="button" class="s3-toggle-btn b ${currentRound3Side === "B" ? "active" : ""}" data-side="B">B-TRAINEES (${bCount} ทีม)</button>
      <button type="button" class="s3-toggle-btn g ${currentRound3Side === "G" ? "active" : ""}" data-side="G">G-TRAINEES (${gCount} ทีม)</button>
    `;
    outerWrap.appendChild(toggleBar);

    const contentArea = document.createElement("div");
    contentArea.className = "s3-content-area";
    outerWrap.appendChild(contentArea);

    function createCollabCard(row) {
      const sideKey = String(pickCol(row, ["side"]) || "B").trim().toUpperCase();
      const isB = sideKey === "B";
      const sideColor = isB ? "b" : "g";
      const sideTagText = isB ? "B-TRAINEES" : "G-TRAINEES";

      const teamSize = parseInt(pickCol(row, ["team_size", "size"]), 10) || 5;
      const songTitle = String(pickCol(row, ["song_title", "song"]) || "-").trim();
      const songPic = normalizeImageUrl(pickCol(row, ["pic", "image", "cover"]));
      const songLink = String(pickCol(row, ["link", "url", "video"]) || "").trim();
      const guestName = String(pickCol(row, ["guest_name", "guest", "producer"]) || "TBA").trim();
      const guestPic = normalizeImageUrl(pickCol(row, ["guest_pic", "guest_image"]));
      const assignedIds = splitIds(pickCol(row, ["trainee_ids", "ids"]));

      const card = document.createElement("div");
      card.className = `s3-collab-card ${sideColor}`;

      // ป้ายฝั่ง + จำนวนสมาชิกบนสุด
      const topMeta = document.createElement("div");
      topMeta.className = "s3-card-top-meta";
      topMeta.innerHTML = `
        <span class="s2-side-tag ${sideColor}">${sideTagText}</span>
        <span class="s2-size-badge">${teamSize} คน</span>
      `;
      card.appendChild(topMeta);

      // 1. Guest PIC (วงกลม) + 2. Guest_Name (ใต้รูปวงกลม)
      const guestBlock = document.createElement("div");
      guestBlock.className = "s3-guest-block";

      const avatarWrap = document.createElement("div");
      avatarWrap.className = "s3-guest-avatar-wrap";

      const makeGuestFallback = () => {
        const fb = document.createElement("div");
        fb.className = "s3-guest-avatar-fallback";
        fb.textContent = guestName.slice(0, 2).toUpperCase();
        return fb;
      };

      if (guestPic) {
        const gImg = document.createElement("img");
        gImg.className = "s3-guest-avatar";
        gImg.src = guestPic;
        gImg.alt = guestName;
        gImg.loading = "lazy";
        gImg.addEventListener("error", () => gImg.replaceWith(makeGuestFallback()));
        avatarWrap.appendChild(gImg);
      } else {
        avatarWrap.appendChild(makeGuestFallback());
      }

      guestBlock.appendChild(avatarWrap);
      guestBlock.insertAdjacentHTML("beforeend", `
        <div class="s3-guest-role">GUEST</div>
        <div class="s3-guest-name">${esc(guestName)}</div>
      `);
      card.appendChild(guestBlock);

      // 3. PIC (รูปปกเพลงสี่เหลี่ยม 16:9 คลิกเปิดลิงก์ได้)
      const picEl = document.createElement(songLink ? "a" : "div");
      picEl.className = "s3-song-pic-box";
      if (songLink) {
        picEl.href = songLink;
        picEl.target = "_blank";
        picEl.rel = "noopener noreferrer";
        picEl.title = `รับชม ${songTitle}`;
      }

      if (songPic) {
        const pImg = document.createElement("img");
        pImg.src = songPic;
        pImg.alt = songTitle;
        pImg.loading = "lazy";
        pImg.addEventListener("error", () => {
          pImg.replaceWith(Object.assign(document.createElement("div"), {
            className: "s3-song-pic-fallback",
            textContent: songTitle
          }));
        });
        picEl.appendChild(pImg);
      } else {
        picEl.innerHTML = `<div class="s3-song-pic-fallback">${esc(songTitle)}</div>`;
      }

      if (songLink) {
        picEl.insertAdjacentHTML("beforeend", `<span class="s3-play-pill">▶ MV / STAGE</span>`);
      }
      card.appendChild(picEl);

      // 4. SONG_TITLE (ใต้รูปปกเพลง)
      const titleEl = document.createElement("div");
      titleEl.className = "s3-song-title";
      titleEl.innerHTML = formatMultiline(songTitle);
      card.appendChild(titleEl);

      // 5. ช่องรายชื่อเด็กฝึก (อัปเดตตาม trainee_ids)
      const slotsWrap = document.createElement("div");
      slotsWrap.className = "s3-slots-wrap";

      for (let i = 0; i < teamSize; i++) {
        if (assignedIds[i]) {
          slotsWrap.appendChild(buildMemberCard(assignedIds[i], sideColor, profileMap));
        } else {
          const emptySlot = document.createElement("div");
          emptySlot.className = "s2-slot-empty";
          emptySlot.innerHTML = `
            <div class="s2-slot-label">รอประกาศสมาชิกทีม...</div>
            <div class="s2-slot-num">SLOT ${i + 1}</div>
          `;
          slotsWrap.appendChild(emptySlot);
        }
      }

      card.appendChild(slotsWrap);
      return card;
    }

    function renderSideView(selectedSide) {
      currentRound3Side = selectedSide;
      contentArea.innerHTML = "";

      const filtered = selectedSide === "ALL"
        ? validTeams
        : validTeams.filter(r => String(pickCol(r, ["side"])).trim().toUpperCase() === selectedSide);

      const groupBox = document.createElement("div");
      groupBox.className = "s3-group";

      const titleBar = document.createElement("div");
      if (selectedSide === "ALL") {
        titleBar.className = "s3-group-title all-title";
        titleBar.textContent = `รายชื่อทีมการแข่งขันรอบที่ 3 ทั้งหมด (${filtered.length} ทีม)`;
      } else if (selectedSide === "B") {
        titleBar.className = "s3-group-title b-title";
        titleBar.textContent = `B-TRAINEES (${filtered.length} ทีม)`;
      } else {
        titleBar.className = "s3-group-title g-title";
        titleBar.textContent = `G-TRAINEES (${filtered.length} ทีม)`;
      }
      groupBox.appendChild(titleBar);

      const innerBody = document.createElement("div");
      innerBody.style.padding = "22px 18px";

      const grid = document.createElement("div");
      grid.className = "s3-cards-grid";
      filtered.forEach(row => grid.appendChild(createCollabCard(row)));

      innerBody.appendChild(grid);
      groupBox.appendChild(innerBody);
      contentArea.appendChild(groupBox);
    }

    toggleBar.querySelectorAll(".s3-toggle-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        toggleBar.querySelectorAll(".s3-toggle-btn").forEach(b => {
          b.classList.remove("active");
          b.classList.remove("all");
        });
        btn.classList.add("active");
        if (btn.dataset.side === "ALL") btn.classList.add("all");
        renderSideView(btn.dataset.side);
      });
    });

    renderSideView(currentRound3Side);
    container.appendChild(outerWrap);

    // ตั้งเวลาดึงข้อมูลใหม่อัตโนมัติทุก 15 วินาทีเมื่อเปิดหน้า Stage 03 ค้างไว้ (Real-time sync)
    if (!round3PollTimer) {
      round3PollTimer = setInterval(() => {
        const s3Block = document.getElementById("stage-third");
        if (s3Block && s3Block.classList.contains("active")) {
          window.renderThirdStage(true);
        }
      }, 15000);
    }
  };

  window.renderFirstStage();
  const s2Block = document.getElementById("stage-second");
  if (s2Block && s2Block.classList.contains("active")) {
    window.renderSecondStage();
  }
  const s3Block = document.getElementById("stage-third");
  if (s3Block && s3Block.classList.contains("active")) {
    window.renderThirdStage();
  }
})();

/* ============ STAGE 03 · INFO PANEL (Collaboration Allstars) ============ */
(function () {
  "use strict";

  const STYLE_ID = "s3-info-style";
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
.s3i {
  --b-main:#0E6FA8; --b-mid:#67E0FF; --b-soft:#E3F6FD;
  --g-main:#E8438A; --g-mid:#FFBDD9; --g-soft:#FFE9F3;
  --ink:#173447; --ink-soft:#6B8294; --card:#FFFFFF; --line:rgba(23,52,71,.08);
  max-width:1080px; margin:0 auto 8px; padding:10px;
  display:flex; flex-direction:column; gap:14px; color:var(--ink);
  font-family:var(--font-body, inherit);
}
.s3i * { box-sizing:border-box; }

/* TIMELINE (แนวนอน) */
.s3i-tl {
  display:grid; grid-template-columns:repeat(6,minmax(140px,1fr));
  overflow-x:auto; scroll-snap-type:x proximity;
  padding:20px 10px 16px; background:var(--card);
  border:1px solid var(--line); border-radius:18px;
}
.s3i-tl-item { position:relative; padding:28px 8px 0; text-align:center; scroll-snap-align:start; }
.s3i-tl-item::before {
  content:""; position:absolute; top:8px; left:50%; right:-50%; height:2px;
  background:linear-gradient(90deg,var(--b-mid),var(--g-mid));
}
.s3i-tl-item:last-child::before { display:none; }
.s3i-tl-item::after {
  content:""; position:absolute; top:0; left:50%; transform:translateX(-50%);
  width:18px; height:18px; border-radius:50%; background:#fff;
  border:4px solid var(--b-main); z-index:1;
}
.s3i-tl-item:nth-child(even)::after { border-color:var(--g-main); }
.s3i-tl-item.hot::after { background:var(--g-main); box-shadow:0 0 0 5px var(--g-soft); }
.s3i-tl-item small { display:block; font-size:12px; font-weight:700; color:var(--ink-soft); margin-bottom:3px; }
.s3i-tl-item b { display:block; font-size:14px; font-weight:800; }
.s3i-tl-item span { display:block; font-size:12.5px; color:var(--ink-soft); margin-top:1px; }

/* STORY */
.s3i-story { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:16px 18px 6px; font-size:13.5px; line-height:1.75; }
.s3i-story p { margin:0 0 10px; }
.s3i-story .s3i-quote { font-style:italic; color:var(--ink-soft); border-left:3px solid var(--g-mid); padding-left:12px; }

/* SECTIONS */
.s3i-sec { background:var(--card); border:1px solid var(--line); border-radius:18px; overflow:hidden; }
.s3i-sec > summary {
  cursor:pointer; list-style:none; padding:14px 18px;
  font-family:var(--font-display, inherit); font-weight:800; font-size:15px;
  display:flex; align-items:center; justify-content:space-between; gap:10px;
}
.s3i-sec > summary::-webkit-details-marker { display:none; }
.s3i-sec > summary::after { content:"＋"; color:var(--ink-soft); font-weight:600; }
.s3i-sec[open] > summary::after { content:"－"; }
.s3i-body { padding:0 18px 18px; font-size:13.5px; line-height:1.75; }
.s3i-body h4 {
  margin:16px 0 6px; font-size:13.5px; font-weight:800;
  display:flex; align-items:center; gap:8px;
}
.s3i-body h4:first-child { margin-top:2px; }
.s3i-body h4::before { content:""; width:4px; height:15px; border-radius:2px; background:linear-gradient(var(--b-main),var(--g-main)); }
.s3i-body p { margin:0 0 8px; }

/* BULLET POINT */
.s3i-body ul { list-style:none; margin:0 0 6px; padding:0; }
.s3i-body li { position:relative; padding-left:18px; margin-bottom:5px; }
.s3i-body li::before {
  content:""; position:absolute; left:3px; top:.62em;
  width:6px; height:6px; border-radius:50%; background:var(--b-main);
}
.s3i-body li ul { margin:4px 0 2px; }
.s3i-body li ul li::before { width:5px; height:5px; border-radius:1px; background:var(--ink-soft); opacity:.55; }

.s3i-ex { display:inline-block; font-size:12px; color:var(--ink-soft); background:#F4F7F9; border-radius:8px; padding:1px 8px; word-break:break-all; }
.s3i-note { background:var(--b-soft); border-radius:12px; padding:10px 12px; font-size:12.5px; margin-top:8px; }
.s3i-warn { background:var(--g-soft); border-radius:12px; padding:10px 12px; font-size:12.5px; margin-top:8px; }
.s3i-warn ul { margin:0; }
.s3i-code { background:#F4F7F9; border-radius:10px; padding:10px 12px; font-family:ui-monospace,Menlo,monospace; font-size:12px; overflow-x:auto; white-space:pre; margin:6px 0 10px; }
.s3i-pts { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin:8px 0; }
.s3i-pt { text-align:center; border-radius:14px; padding:10px 6px; background:#F4F7F9; }
.s3i-pt b { display:block; font-size:15px; font-weight:800; }
.s3i-pt small { font-size:11.5px; color:var(--ink-soft); }
`;
    document.head.appendChild(st);
  }

  const TL_HTML = `
<div class="s3i-tl">
  <div class="s3i-tl-item hot"><small>🎲 โรลเลือกเพลง</small><b>04/12/2026</b><span>20.00 น.</span></div>
  <div class="s3i-tl-item"><small>📦 Deadline ส่งผลงาน</small><b>08/01/2027</b><span>23.59 น.</span></div>
  <div class="s3i-tl-item"><small>⏰ ส่งล่าช้า</small><b>09/01 – 10/01/2027</b><span>ถึง 23.59 น.</span></div>
  <div class="s3i-tl-item"><small>📺 ออกอากาศ</small><b>17/01/2027</b><span>19.30 น.</span></div>
  <div class="s3i-tl-item"><small>🗳 ระยะเวลาโหวต</small><b>17/01 – 22/01/2027</b><span>ถึง 23.59 น.</span></div>
  <div class="s3i-tl-item"><small>🏆 ประกาศผล</small><b>29/01/2027</b><span>20.00 น.</span></div>
</div>`;

  const INFO_HTML = `
<div class="s3i-story">
  <p class="s3i-quote">"เมื่อความฝันเดินทางมาถึงจุดเปลี่ยนสำคัญ... บททดสอบครั้งใหม่ในรอบที่ 3 ก็ได้เปิดฉากขึ้นอย่างเป็นทางการ!"</p>
  <p>ไม่มีการยืนหยัดเพียงลำพังอีกต่อไป ในรอบนี้เด็กฝึกทุกคนต้องเลือกเส้นทางของตัวเอง เพื่อจับมือและก้าวขึ้นสู่เวทีร่วมกับ Guest ที่เป็นทั้งผู้สร้างสรรค์และเพื่อนร่วมทีม ภายใต้โจทย์เพลงสุดท้าทายที่มีสีสันต่างกันอย่างสิ้นเชิง</p>
  <p>สัญชาตญาณและประสบการณ์ของ Producer จะได้มาพบกับความมุ่งมั่นของเด็กฝึก ความลงตัวนี้คือกุญแจสู่โชว์ที่เหนือความคาดหมาย และพาทีมเข้าใกล้เส้นชัยแห่งการเดบิวต์ไปอีกขั้น</p>
  <p><b>จงเลือกคู่หูที่ใช่ และสร้างตำนานบทใหม่บนเวทีนี้ไปด้วยกัน!</b></p>
</div>

<details class="s3i-sec" open>
  <summary>🎭 รายละเอียดการแสดง</summary>
  <div class="s3i-body">
    <ul>
      <li>เด็กฝึกทุกคนเลือกแสดงร่วมกับ Guest ทีมละ <b>1 คน</b></li>
      <li>รวมทั้งหมด <b>16 ทีม</b> ฝั่งละ 8 ทีม</li>
      <li>แต่ละเพลงมีเอกลักษณ์และสไตล์แตกต่างกัน</li>
    </ul>
  </div>
</details>

<details class="s3i-sec">
  <summary>🎲 กติกาการโรลเลือกเพลง</summary>
  <div class="s3i-body">
    <h4>ลำดับและรูปแบบ</h4>
    <ul>
      <li>เด็กฝึกชาย 35 คน โรลตามลำดับที่ 1–35</li>
      <li>เด็กฝึกหญิง 29 คน โรลตามลำดับที่ 1–29</li>
      <li>สามารถเลือกเพลงก่อนแล้วโรลภายหลังได้</li>
      <li>รูปแบบการเลือกทีม:</li>
    </ul>
    <div class="s3i-code">[ (เลขประจำตัวเด็กฝึก) เสตจเนมภาษาอังกฤษ : ชื่อเพลงที่เลือก ]
Ex. [ (G41) Millefeuille : So Strawberry ]</div>
    <h4>เวลาและการแท็กเรียก</h4>
    <ul>
      <li>ทุกคนมีเวลาคนละ <b>10 นาที</b> หลังถูกแท็กเรียก</li>
      <li>หากครบเวลาจะโรลต่อไม่ได้ และถูกย้ายไปเป็นลำดับสุดท้าย</li>
      <li>เมื่อถูกแท็กเรียก ต้อง <b>กดรีแอคคอมเมนต์</b> ที่ถูกแท็ก เพื่อให้ทีมงานทราบว่าเห็นแจ้งเตือนแล้ว</li>
    </ul>
    <h4>กรณีไม่มาโรล</h4>
    <ul>
      <li>ลำดับสุดท้ายที่ไม่มาโรล หากเหลือเพลงเดียว จะถูกนำชื่อไปเป็นสมาชิกของเพลงนั้นโดยอัตโนมัติ</li>
      <li>หากไม่มาโรลมากกว่า 2 คน และมีเพลงว่างมากกว่า 2 เพลง เมื่อแท็กเรียกอีกครั้งแล้วยังไม่มาภายใน 10 นาที จะสุ่มวงล้อเลือกเพลงให้อัตโนมัติ</li>
    </ul>
    <h4>โรลแทน</h4>
    <ul>
      <li>แจ้งชื่อ Facebook ของผู้โรลแทนทาง Page Facebook</li>
      <li>ต้องแจ้งก่อน <b>04/12/2026 เวลา 20.00 น.</b> เท่านั้น หลังจากนี้ไม่สามารถเปลี่ยนผู้โรลแทนได้ทุกกรณี</li>
    </ul>
  </div>
</details>

<details class="s3i-sec">
  <summary>📦 รายละเอียดไฟล์ผลงาน</summary>
  <div class="s3i-body">
    <h4>เงื่อนไขการแสดง</h4>
    <ul>
      <li>ปรับคีย์ได้อิสระ แต่สมาชิกทุกคนในทีมต้องรับทราบและตกลงร่วมกัน</li>
      <li>เพิ่มแอดลิป ฮาร์ม บทพากย์ได้อิสระ โดยตกลงกันในทีมให้เรียบร้อย</li>
      <li>แบ่งท่อนได้อิสระ แต่ต้องคำนึงถึงซีนเดี่ยวของทุกคนและเหมาะสมกับบริบทของ Position</li>
      <li>ต้องมีตำแหน่ง <b>Center / Vocal / Rapper</b> ที่ชัดเจน</li>
      <li>ต้องมี <b>ท่อนร้องเดี่ยวของ Guest</b> ในเพลงนั้นๆ</li>
    </ul>

    <h4>การอัปโหลด</h4>
    <ul>
      <li>อัปโหลดไฟล์ทั้งหมดลง <b>Google Drive</b> เพื่อความสะดวกของทีมงาน</li>
    </ul>

    <h4>รูปตัวละคร</h4>
    <ul>
      <li>รูป Illust ที่ใช้ประกอบในคลิปวิดีโอ ไฟล์ <b>.png</b> ขนาด <b>1000×1000</b> สเกลหัว–อก</li>
      <li>รวมรูปตามจำนวนสมาชิกในทีมไว้ในโฟลเดอร์เดียว ตั้งชื่อโฟลเดอร์ตามแบบฟอร์มเท่านั้น
        <ul>
          <li>ชื่อโฟลเดอร์: <b>ชื่อเพลง-ชื่อทีม</b> <span class="s3i-ex">Ex. Bad News-Meow</span></li>
        </ul>
      </li>
      <li>พื้นไม่จำเป็นต้องขาวหรือใส ตกแต่งได้ แต่ต้องเป็นรูปแบบเดียวกันทั้งทีม</li>
      <li>ชื่อไฟล์: <b>(เลขประจำตัว) เสตจเนม - ชื่อเพลง</b> เป็นภาษาอังกฤษเท่านั้น
        <ul>
          <li><span class="s3i-ex">Ex. (B41) Tian-รักติดไซเรน (My Ambulance).png</span></li>
        </ul>
      </li>
    </ul>

    <h4>ไฟล์เสียงมิกซ์</h4>
    <ul>
      <li>สกุล <b>.wav</b> เท่านั้น</li>
      <li>ชื่อไฟล์: <b>ชื่อเพลง-ชื่อทีม</b> <span class="s3i-ex">Ex. Boogie Woogie-Pompom.wav</span></li>
    </ul>

    <h4>คลิปวิดีโอผลงาน</h4>
    <ul>
      <li>สกุล <b>.mp4</b> เท่านั้น ไม่จำกัดรูปแบบ ทำเป็น Color code หรือ Full PV ก็ได้ โดยไม่ต้องแจ้งล่วงหน้า</li>
      <li>ต้องมีซีนระบุ <b>Stage Name</b> ของเด็กฝึกอย่างน้อย 1 ซีน (ใส่ในท่อนดนตรีว่างได้)</li>
      <li>หากไม่มีช่วงแนะนำตัว จะถูกหัก <b>10,000 คะแนนรายบุคคล</b></li>
      <li>ชื่อไฟล์: <b>ชื่อเพลง-ชื่อทีม</b> <span class="s3i-ex">Ex. Everytime-Lord of the Night.mp4</span></li>
    </ul>

    <h4>ภาพหน้าปกคลิปวิดีโอ</h4>
    <ul>
      <li>ไฟล์ <b>.jpg</b> ขนาด <b>1920×1080</b></li>
      <li>ชื่อไฟล์: <b>ชื่อเพลง-ชื่อทีม</b> <span class="s3i-ex">Ex. ไม่ตอบเลยน้า (What's The Matter ?)-Thai people can fly.jpg</span></li>
    </ul>

    <h4>การแก้ไขหลังส่ง</h4>
    <ul>
      <li>ชื่อไฟล์ไม่เรียบร้อยหรือข้อมูลไม่ครบ ต้องแก้ไขหลังส่ง</li>
      <li>ข้อมูลในไฟล์ไม่ถูกต้อง หรือลืมเปิดไฟล์เป็นสาธารณะ ต้องแก้ไขภายใน <b>24 ชม.</b></li>
      <li>รอบนี้ <b>ไม่หักคะแนน</b> หากมีความผิดพลาดในการส่งผลงาน</li>
    </ul>

    <div class="s3i-warn">
      <ul>
        <li>ส่งล่าช้า: ยังเข้า Live ได้ แต่ถูกหัก <b>7,500 คะแนน/คน</b></li>
        <li>เลือกไม่เข้า Live: ส่งได้ถึง 16/01/2027 23.59 น. ถูกหัก <b>3,000 คะแนน/คน</b></li>
      </ul>
    </div>
    <p style="margin-top:10px">🔗 ลิงก์ส่งผลงาน: Coming soon..</p>
  </div>
</details>

<details class="s3i-sec">
  <summary>🗳 การโหวตและคะแนน</summary>
  <div class="s3i-body">
    <h4>การโหวต</h4>
    <ul>
      <li>คะแนนโหวตจากเด็กฝึกและโหวตภายนอกเท่ากัน อยู่ที่ <b>7,599 คะแนน</b></li>
      <li>โหวตเด็กฝึกที่ชอบได้ <b>14 คนจาก 64 คน</b> (ชาย 7 + หญิง 7)</li>
      <li>โหวตทีมที่ชอบได้ <b>1 ทีมจาก 8 ทีม</b> (แยกฝั่งชายและฝั่งหญิง)</li>
    </ul>
    <h4>👑 Team MVP</h4>
    <ul>
      <li>ทีมอันดับ 1 ของแต่ละฝั่ง ได้คะแนนพิเศษรายบุคคลคนละ <b>12,000 คะแนน</b></li>
    </ul>
    <h4>⭐ Tiered Ranking Bonus</h4>
    <ul>
      <li>มอบให้เด็กฝึก 3 อันดับแรกของแต่ละฝั่ง รวม 6 รางวัล</li>
      <li>โหวตเด็กฝึกที่ชอบที่สุดได้ 6 จาก 64 คน (ชาย 3 + หญิง 3)</li>
    </ul>
    <div class="s3i-pts">
      <div class="s3i-pt"><small>อันดับ 1</small><b>12,999</b></div>
      <div class="s3i-pt"><small>อันดับ 2</small><b>10,999</b></div>
      <div class="s3i-pt"><small>อันดับ 3</small><b>8,999</b></div>
    </div>
    <ul>
      <li>ไม่มีการคัดออก เด็กฝึกทุกคนผ่านเข้าสู่รอบต่อไป (ยกเว้นกรณีถอนตัว)</li>
    </ul>
    <h4>✈️ Special Event</h4>
    <ul>
      <li>ทีมที่ได้ Team MVP ได้สิทธิ์เดินทางสู่ <b>กรุงโตเกียว ประเทศญี่ปุ่น</b></li>
      <li>ร่วมบันทึกเทปเป็นแขกรับเชิญพิเศษในรายการวาไรตี้เกมโชว์และทอล์กโชว์ <b>Nina-chan</b></li>
      <li>เล่นเกมประชันไหวพริบกับพิธีกรระดับแถวหน้าของญี่ปุ่น</li>
    </ul>
  </div>
</details>

<details class="s3i-sec">
  <summary>📝 เครดิตการส่งงาน</summary>
  <div class="s3i-body">
    <h4>รูปแบบ</h4>
    <div class="s3i-code">【#IDCAsia_CollaborationAllstars】ชื่อเพลง | Team (สเตจเนมของเกสต์) - ชื่อทีม

〈 CAST 〉
➙ (Position) สเตจเนมภาษาอังกฤษ (ชื่อ-นามสกุลตัวละครภาษาไทย) CV : นามแฝง

〈 SCRIPT 〉
(Link Script แบ่งท่อนร้อง)
Acapella : Link (.wav) *ชื่อไฟล์ ชื่อเพลง-ชื่อทีม-Acapella

〈 CREDITS 〉
Original song : ชื่อศิลปิน - ชื่อเพลง
Instrumental : Link (ถ้าเป็นของ Official ใส่ Official Instrumental)
Mix :
Illust :
PV :
Thumbnail :</div>
    <ul>
      <li>ถ้ามี Leader ใส่นำหน้าตำแหน่ง เช่น (Leader/Sub Vocal1)</li>
      <li>เกสต์ประจำทีมให้ใส่ Position เป็นคำว่า <b>'Guest'</b> เท่านั้น</li>
    </ul>
    <h4>ตัวอย่าง</h4>
    <div class="s3i-code">【#IDCAsia_CollaborationAllstars】甜蜜蜜 Tian Mi Mi | Team Tian - IDC Producers

〈 CAST 〉
➙ (Guest) Tian (หลินอี้เทียน) CV : Louie
➙ (Center) RYU (สวี่หลงอี้) CV : MIHOSHI
➙ (Main Vocal) Huāróng (หลิวฮวาหรง) CV : Cherrilynz
➙ (Sub Vocal) Jinny L (หวง ลี่จิน) CV : FLXFFYSM
➙ (Sub Vocal) Z (โจว มู่หยาง) CV : DALE
➙ (Rapper) AJIA (เช่า อันเจีย) CV : Maerin

〈 CREDITS 〉
Original song : Tian Mi Mi - Dèng Lì jūn
Instrumental : Official Instrumental
Mix : FLXFFYSM
Illust : MIHOSHI
PV : Cherrilynz</div>
  </div>
</details>`;

  // ลำดับบนหน้า: Timeline -> รายชื่อทีมรอบที่ 3 (16 ทีม) -> Info
  function inject() {
    if (document.getElementById("s3InfoTop")) return;
    const block = document.getElementById("stage-third");
    if (!block) return;

    const top = document.createElement("div");
    top.id = "s3InfoTop";
    top.className = "s3i";
    top.innerHTML = TL_HTML;

    const bottom = document.createElement("div");
    bottom.id = "s3InfoBottom";
    bottom.className = "s3i";
    bottom.innerHTML = INFO_HTML;

    let container = document.getElementById("thirdStageContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "thirdStageContainer";
      block.appendChild(container);
    }
    container.parentNode.insertBefore(top, container);
    container.parentNode.insertBefore(bottom, container.nextSibling);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject);
  else inject();
})();
