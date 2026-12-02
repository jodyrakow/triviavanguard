// ScoringMode.js — scoring with Supabase as source of truth
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ui,
  ButtonPrimary,
  ButtonTab,
  colors as theme,
  tokens,
} from "./styles/index.js";
import {
  buildCorrectCountMap,
  computeCellPoints,
  buildTeamTotals,
  computeSolosForRound,
  computeSocialsForRound,
} from "./scoring/compute.js";
import { supabase } from "./App.js";
import { createPortal } from "react-dom";


function TeamNumberEntryPanel({ title, teams, getValue, onChange, onCommit, onClose }) {
  const refs = useRef({});
  const [drafts, setDrafts] = useState({});
  const values = teams.map(t => drafts[t.showTeamId] ?? String(getValue(t) ?? ""));
  const move = (index, direction) => {
    const next = index + direction;
    if (next >= 0 && next < teams.length) {
      refs.current[teams[next].showTeamId]?.focus();
      refs.current[teams[next].showTeamId]?.select();
    } else refs.current[teams[index].showTeamId]?.blur();
  };
  return createPortal(
    <div style={{ position: "fixed", inset: 0, zIndex: 10020, pointerEvents: "none", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "8vh" }}>
      <div role="dialog" aria-label={title} style={{ pointerEvents: "auto", width: "min(420px, 94vw)", maxHeight: "80vh", display: "flex", flexDirection: "column", background: "#fff", border: "2px solid #DC6A24", borderRadius: 9, boxShadow: "0 8px 36px rgba(0,0,0,.3)", color: "#2B394A" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#2B394A", color: "#fff", padding: ".65rem .85rem", borderRadius: "7px 7px 0 0" }}>
          <strong>{title}</strong>
          <button type="button" onClick={onClose} style={{ background: "transparent", color: "#fff", border: 0, fontSize: "1.25rem", cursor: "pointer" }} aria-label={`Close ${title}`}>×</button>
        </div>
        <div style={{ overflowY: "auto", padding: ".7rem .85rem" }}>
          <div style={{ fontSize: ".8rem", marginBottom: ".6rem", color: "#596579" }}>Enter / ↓: next team · ↑: previous team · Tab / Shift+Tab also work</div>
          {teams.map((t, idx) => (
            <label key={t.showTeamId} style={{ display: "grid", gridTemplateColumns: "1fr 105px", alignItems: "center", gap: ".75rem", marginBottom: ".45rem" }}>
              <span>{t.teamName}</span>
              <input ref={el => { refs.current[t.showTeamId] = el; }} type="text" inputMode="decimal" placeholder="—"
                value={values[idx]}
                onChange={e => {
                  const raw = e.target.value;
                  if (!/^-?\d*\.?\d*$/.test(raw)) return;
                  setDrafts(prev => ({ ...prev, [t.showTeamId]: raw }));
                  onChange?.(t.showTeamId, raw);
                }}
                onBlur={e => {
                  onCommit(t.showTeamId, e.target.value);
                  setDrafts(prev => { const next = { ...prev }; delete next[t.showTeamId]; return next; });
                }}
                onKeyDown={e => {
                  if (["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
                    e.preventDefault();
                    move(idx, e.key === "ArrowUp" ? -1 : 1);
                  } else if (e.key === "Tab") {
                    e.preventDefault();
                    move(idx, e.shiftKey ? -1 : 1);
                  }
                }}
                style={{ width: "100%", boxSizing: "border-box", padding: ".35rem .4rem", border: "1px solid #DC6A24", borderRadius: 5, textAlign: "center", fontSize: "1rem" }}
                aria-label={`${title} for ${t.teamName}`} />
            </label>
          ))}
        </div>
      </div>
    </div>, document.body
  );
}

// Save a single cell to Supabase (debounced calls happen in the component)
const saveCellToSupabase = async (showId, showTeamId, showQuestionId, cell) => {
  try {
    console.log("🟢 SUPABASE SAVE:", { showTeamId, showQuestionId, cell });
    const res = await fetch("/.netlify/functions/supaSaveScoringCell", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        showId,
        showTeamId,
        showQuestionId,
        cell,
        updatedBy: window.localStorage.getItem("hostDevice") || "unknown",
      }),
    });
    if (!res.ok) {
      console.error("Failed to save cell:", await res.text());
    } else {
      console.log("🟢 SUPABASE SAVE SUCCESS");
    }
  } catch (err) {
    console.error("saveCellToSupabase error:", err);
  }
};

// Load all scoring cells for a show from Supabase
const loadGridFromSupabase = async (showId) => {
  try {
    console.log("🔵 SUPABASE LOAD: Fetching grid for show", showId);
    const res = await fetch(
      `/.netlify/functions/supaLoadScoringCells?showId=${encodeURIComponent(showId)}`,
    );
    if (!res.ok) {
      console.error("Failed to load grid:", await res.text());
      return null;
    }
    const { grid, cellCount } = await res.json();
    console.log("🔵 SUPABASE LOAD SUCCESS:", cellCount, "cells loaded");
    return grid || {};
  } catch (err) {
    console.error("loadGridFromSupabase error:", err);
    return null;
  }
};

// Save a ShowTeam to Supabase (add, rename, bonus, league toggle)
const saveShowTeamToSupabase = async (showId, showTeam) => {
  try {
    console.log("🟢 SUPABASE SAVE SHOWTEAM:", { showId, showTeam });
    const res = await fetch("/.netlify/functions/supaSaveShowTeam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        showId,
        showTeam,
        updatedBy: window.localStorage.getItem("hostDevice") || "unknown",
      }),
    });
    if (!res.ok) {
      console.error("Failed to save ShowTeam:", await res.text());
    } else {
      console.log("🟢 SUPABASE SAVE SHOWTEAM SUCCESS");
    }
  } catch (err) {
    console.error("saveShowTeamToSupabase error:", err);
  }
};

// Remove a ShowTeam from Supabase (soft delete)
const removeShowTeamFromSupabase = async (showId, showTeamId) => {
  try {
    console.log("🟢 SUPABASE REMOVE SHOWTEAM:", { showId, showTeamId });
    const res = await fetch("/.netlify/functions/supaRemoveShowTeam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        showId,
        showTeamId,
        updatedBy: window.localStorage.getItem("hostDevice") || "unknown",
      }),
    });
    if (!res.ok) {
      console.error("Failed to remove ShowTeam:", await res.text());
    } else {
      console.log("🟢 SUPABASE REMOVE SHOWTEAM SUCCESS");
    }
  } catch (err) {
    console.error("removeShowTeamFromSupabase error:", err);
  }
};

// Load all ShowTeams for a show from Supabase
const loadShowTeamsFromSupabase = async (showId) => {
  try {
    console.log("🔵 SUPABASE LOAD SHOWTEAMS: Fetching for show", showId);
    const res = await fetch(
      `/.netlify/functions/supaLoadShowTeams?showId=${encodeURIComponent(showId)}`,
    );
    if (!res.ok) {
      console.error("Failed to load ShowTeams:", await res.text());
      return null;
    }
    const { teams, count } = await res.json();
    console.log("🔵 SUPABASE LOAD SHOWTEAMS SUCCESS:", count, "teams loaded");
    return teams || [];
  } catch (err) {
    console.error("loadShowTeamsFromSupabase error:", err);
    return null;
  }
};

// Feature flag for faction battle (matches SidebarMenu.js)
const ENABLE_FACTION_BATTLE = false;

export default function ScoringMode({
  showBundle, // { rounds: [{ round, questions: [...] }], teams?: [...] }
  selectedShowId,
  selectedRoundId, // string, e.g. "1"
  preloadedTeams = [], // [{showTeamId, teamId?, teamName, showBonus}]
  cachedState, // { teams, grid, entryOrder } from App-level cache
  onChangeState = () => {},
  scoringMode,
  setScoringMode,
  pubPoints,
  setPubPoints,
  poolPerQuestion,
  setPoolPerQuestion,
  poolContribution,
  setPoolContribution,
}) {
  const roundNumber = Number(selectedRoundId);

  // ---- Build question list for the round (compact shape for grid) ----
  const roundObj = useMemo(() => {
    if (!Array.isArray(showBundle?.rounds)) return null;
    return (
      showBundle.rounds.find((r) => Number(r.round) === roundNumber) || null
    );
  }, [showBundle, roundNumber]);

  const teamBarRef = useRef(null);

  const questions = useMemo(() => {
    // Flatten questions from categories structure
    const raw = [];
    const categories = roundObj?.categories || [];
    for (const cat of categories) {
      const catQuestions = cat.questions || [];
      raw.push(...catQuestions);
    }

    // Find the single tiebreaker question (if present)
    const tbQ =
      raw.find((q) => (q.questionType || "").toLowerCase() === "tiebreaker") ||
      raw.find((q) => String(q.questionOrder).toUpperCase() === "TB") ||
      raw.find((q) => String(q.id || "").startsWith("tb-")) ||
      null;

    // Exclude tiebreaker from the regular grid
    const rawNonTB = tbQ ? raw.filter((q) => q !== tbQ) : raw;

    // Same sort as before (letters first, then numbers)
    const bySort = [...rawNonTB].sort((a, b) => {
      const sa = Number(a.sortOrder ?? 9999);
      const sb = Number(b.sortOrder ?? 9999);
      if (sa !== sb) return sa - sb;
      const cvt = (val) => {
        if (typeof val === "string" && /^[A-Z]$/i.test(val)) {
          return val.toUpperCase().charCodeAt(0) - 64; // A=1
        }
        const n = parseInt(val, 10);
        return isNaN(n) ? 9999 : 100 + n;
      };
      return cvt(a.questionOrder) - cvt(b.questionOrder);
    });

    return bySort.map((q) => ({
      showQuestionId: q.showQuestionId || q.id, // prefer showQuestionId, fall back to id
      questionId: (Array.isArray(q.questionId) && q.questionId[0]) || null,
      order: q.questionOrder,
      text: q.questionText || "",
      questionNotes: q.questionNotes || "",
      answer: q.answer || "",
      answerNotes: q.answerNotes || "",
      pubPerQuestion:
        typeof q.pointsPerQuestion === "number" ? q.pointsPerQuestion : null,
      // Bonus click-cycle fields
      bonusAvailable: !!q.bonusAvailable,
      bonusValue: q.bonusValue || null,
      maxBonuses: typeof q.maxBonuses === "number" ? q.maxBonuses : null,
      // Partial credit fields
      partialCreditAvailable: !!q.partialCreditAvailable,
      numParts: typeof q.numParts === "number" ? q.numParts : null,
    }));
  }, [roundObj]);

  // --- Tiebreaker detection (one per show) ---
  const tiebreaker = React.useMemo(() => {
    // Search BOTH the flat questions array (where host-added TBs live)
    // AND the nested categories structure (for Airtable TBs)
    const list = [];

    // First: check flat questions array (host-added tiebreakers)
    const flatQuestions = roundObj?.questions || [];
    list.push(...flatQuestions);

    // Second: check nested categories structure (Airtable tiebreakers)
    const categories = roundObj?.categories || [];
    for (const cat of categories) {
      const catQuestions = cat.questions || [];
      list.push(...catQuestions);
    }

    // prefer explicit type, else "TB" order, else id that starts with tb-
    return (
      list.find((q) => (q.questionType || "").toLowerCase() === "tiebreaker") ||
      list.find((q) => String(q.questionOrder).toUpperCase() === "TB") ||
      list.find((q) => String(q.id || "").startsWith("tb-")) ||
      null
    );
  }, [roundObj]);

  // ---------------- Local state (loaded from Supabase - the source of truth) ----------------
  const [teams, setTeams] = useState([]); // [{showTeamId, teamId?, teamName, showBonus}]
  const [grid, setGrid] = useState({}); // {[showTeamId]: {[showQuestionId]: {isCorrect, bonusCount}}}
  const [entryOrder, setEntryOrder] = useState([]); // [showTeamId]
  const [supabaseLoaded, setSupabaseLoaded] = useState(false); // track if Supabase load finished

  // Search results state (used by Add Team modal)
  const [searchResults, setSearchResults] = useState([]);
  // 🔁 MOVED UP: Add Team modal state so it's defined before useEffect below
  const [addingTeam, setAddingTeam] = useState(false);
  const [teamManageMode, setTeamManageMode] = useState("add");
  const [bonusEntryOpen, setBonusEntryOpen] = useState(false);
  const [newTeamLeague, setNewTeamLeague] = useState(false);
  const [showGridAnswers, setShowGridAnswers] = useState(false);
  const answerScrollRef = useRef(null);
  const answerOffsetRef = useRef(0);
  const syncAnswerScroll = useCallback((offset) => {
    answerOffsetRef.current = offset;
    answerScrollRef.current?.closest("table")?.querySelectorAll("[data-grid-answer-track]").forEach(el => {
      el.style.transform = `translateX(-${offset}px)`;
    });
  }, []);
  useEffect(() => {
    if (!showGridAnswers) { answerOffsetRef.current = 0; return; }
    const bar = answerScrollRef.current;
    const table = bar?.closest("table");
    if (!bar || !table) return;
    const update = () => {
      const tracks = [...table.querySelectorAll("[data-grid-answer-track]")];
      const max = Math.max(0, ...tracks.map(el => el.offsetWidth - el.parentElement.clientWidth));
      const spacer = bar.firstElementChild;
      if (spacer) spacer.style.width = `${bar.clientWidth + max}px`;
      bar.scrollLeft = Math.min(answerOffsetRef.current, max);
      syncAnswerScroll(bar.scrollLeft);
    };
    const wheel = (e) => {
      if (!e.target.closest("[data-grid-answer-cell]")) return;
      const delta = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!delta || bar.scrollWidth <= bar.clientWidth) return;
      e.preventDefault();
      bar.scrollLeft += delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? bar.clientWidth : 1);
      syncAnswerScroll(bar.scrollLeft);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(table);
    table.querySelectorAll("[data-grid-answer-track]").forEach(el => observer.observe(el));
    table.addEventListener("wheel", wheel, { passive: false });
    return () => { observer.disconnect(); table.removeEventListener("wheel", wheel); };
  });

  const [scoreDetailsTeamId, setScoreDetailsTeamId] = useState(null);
  const [scoreDetailsPosition, setScoreDetailsPosition] = useState({ top: 0, left: 0 });
  const openScoreDetails = (id, element) => {
    const rect = element.getBoundingClientRect();
    setScoreDetailsPosition({ top: Math.min(rect.bottom + 6, window.innerHeight - 30), left: Math.max(8, Math.min(rect.left + rect.width / 2 - 145, window.innerWidth - 308)) });
    setScoreDetailsTeamId(id);
  };
  const [copyTeamsOpen, setCopyTeamsOpen] = useState(false);
  const [copySourceShows, setCopySourceShows] = useState([]);
  const [copySourceId, setCopySourceId] = useState("");
  const [copyCandidates, setCopyCandidates] = useState([]);
  const [copySelected, setCopySelected] = useState([]);
  const [copyBusy, setCopyBusy] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [copyResult, setCopyResult] = useState("");

  const loadCopyData = async (sourceId = "") => {
    setCopyBusy(true);
    setCopyError("");
    setCopyResult("");
    try {
      const query = new URLSearchParams({ destinationShowId: selectedShowId });
      if (sourceId) query.set("sourceShowId", sourceId);
      const res = await fetch("/.netlify/functions/copyShowTeams?" + query.toString());
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to load teams");
      if (sourceId) {
        setCopyCandidates(data.teams || []);
        setCopySelected((data.teams || []).filter((t) => !t.alreadyInDestination).map((t) => t.teamId));
      } else {
        setCopySourceShows(data.shows || []);
      }
    } catch (err) { setCopyError(err.message); }
    finally { setCopyBusy(false); }
  };

  const copySelectedTeams = async () => {
    setCopyBusy(true);
    setCopyError("");
    try {
      const res = await fetch("/.netlify/functions/copyShowTeams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceShowId: copySourceId, destinationShowId: selectedShowId, teamIds: copySelected })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to copy teams");
      setCopyResult(`Added ${data.added}; restored ${data.restored}; already present ${data.skipped}.`);
      setCopyCandidates((prev) => prev.map((team) => copySelected.includes(team.teamId) ? { ...team, alreadyInDestination: true } : team));
      setCopySelected([]);
      const refreshed = await loadShowTeamsFromSupabase(selectedShowId);
      if (Array.isArray(refreshed)) {
        setTeams(refreshed);
        setEntryOrder(refreshed.map((t) => t.showTeamId));
      }
    } catch (err) { setCopyError(err.message); }
    finally { setCopyBusy(false); }
  };
  const [removedTeamsOpen, setRemovedTeamsOpen] = useState(false);
  const [removedTeams, setRemovedTeams] = useState([]);
  const [removedTeamsBusy, setRemovedTeamsBusy] = useState(false);
  const [removedTeamsError, setRemovedTeamsError] = useState("");
  const openRemovedTeams = async () => {
    setRemovedTeamsOpen(true);
    setRemovedTeamsError("");
    try {
      const res = await fetch(`/.netlify/functions/supaManageRemovedTeams?showId=${encodeURIComponent(selectedShowId)}`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRemovedTeams(data.teams || []);
    } catch (err) {
      setRemovedTeamsError(err.message);
    }
  };
  const restoreRemovedTeam = async (team) => {
    setRemovedTeamsBusy(true);
    setRemovedTeamsError("");
    try {
      const res = await fetch("/.netlify/functions/supaManageRemovedTeams", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showId: selectedShowId, showTeamId: team.showTeamId }),
      });
      if (!res.ok) throw new Error(await res.text());
      const result = await res.json();
      const restoredId = result.showTeamId || team.showTeamId;
      const restoredTeam = { ...team, showTeamId: restoredId };
      setRemovedTeams(prev => prev.filter(t => t.showTeamId !== team.showTeamId));
      setTeams(prev => prev.some(t => t.showTeamId === restoredId) ? prev : [...prev, restoredTeam]);
      setEntryOrder(prev => prev.includes(restoredId) ? prev : [...prev, restoredId]);
      const savedGrid = await loadGridFromSupabase(selectedShowId);
      if (savedGrid) setGrid(prev => ({ ...prev, [restoredId]: savedGrid[restoredId] || {} }));
    } catch (err) {
      setRemovedTeamsError(err.message);
    } finally {
      setRemovedTeamsBusy(false);
    }
  };
  const [teamInput, setTeamInput] = useState("");
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  // Debounce and abort refs for team search
  const searchDebounceRef = useRef(null);
  const searchAbortRef = useRef(null);
  // Keep refs to each cell <div> for scrolling into view
  const cellRefs = useRef({});
  const tbRefs = useRef({});
  const [tbEntryOpen, setTbEntryOpen] = useState(false);
  const scoringBroadcastRef = useRef(null);
  const onEnterBlur = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.blur();
    }
  };

  // OLD tv:mark, tv:cellEdit, tv:tbEdit, tv:teamBonus listeners REMOVED - now using Supabase realtime

  // Remove a team and all their cells
  const removeTeam = (showTeamId) => {
    const hasAnyScores =
      Object.values(grid[showTeamId] || {}).some(
        (c) => c?.isCorrect || (c?.bonusCount ?? 0) !== 0,
      ) ||
      (teams.find((t) => t.showTeamId === showTeamId)?.showBonus ?? 0) !== 0;

    const name =
      teams.find((t) => t.showTeamId === showTeamId)?.teamName || "this team";
    const ok = window.confirm(
      hasAnyScores
        ? `Delete “${name}” and all their scores/bonuses for this round? This cannot be undone.`
        : `Delete “${name}”?`,
    );
    if (!ok) return;

    setTeams((prev) => prev.filter((t) => t.showTeamId !== showTeamId));
    setGrid((prev) => {
      const next = { ...prev };
      delete next[showTeamId];
      return next;
    });
    setEntryOrder((prev) => prev.filter((id) => id !== showTeamId));

    // If focused column was this team, bump focus left if possible
    setFocus((f) => {
      const totalAfter = Math.max(0, teams.length - 1);
      const newTeamIdx = Math.min(f.teamIdx, Math.max(0, totalAfter - 1));
      return { teamIdx: newTeamIdx, qIdx: f.qIdx };
    });

    // Save removal to Supabase (soft delete)
    removeShowTeamFromSupabase(selectedShowId, showTeamId);
  };

  useEffect(() => {
    if (!addingTeam) setSearchResults([]);
  }, [addingTeam]);

  const pubPerQuestionByShowQ = useMemo(() => {
    const m = {};
    for (const q of questions) {
      if (q.pubPerQuestion !== null && q.pubPerQuestion !== undefined) {
        m[q.showQuestionId] = q.pubPerQuestion; // allow 0 as a valid value
      }
    }
    return m;
  }, [questions]);

  const moveTeam = (teamId, delta) => {
    setEntryOrder((prev) => {
      const idx = prev.indexOf(teamId);
      if (idx === -1) return prev;
      const newIdx = Math.min(Math.max(0, idx + delta), prev.length - 1);
      const copy = [...prev];
      copy.splice(idx, 1);
      copy.splice(newIdx, 0, teamId);
      return copy;
    });
  };

  // ---------- Load teams and grid from Supabase (the ONLY source of truth) ----------
  useEffect(() => {
    if (!selectedShowId) return;

    // Clear state and reload from Supabase
    setTeams([]);
    setGrid({});
    setEntryOrder([]);
    setFocus({ teamIdx: 0, qIdx: 0 });
    setSupabaseLoaded(false);

    const loadFromSupabase = async () => {
      console.log(
        "🔵 SUPABASE: Loading teams and grid for show",
        selectedShowId,
      );

      // Load teams from Supabase
      const supabaseTeams = await loadShowTeamsFromSupabase(selectedShowId);
      if (supabaseTeams && supabaseTeams.length > 0) {
        console.log("🔵 SUPABASE: Loaded", supabaseTeams.length, "teams");
        // supabaseTeams is already in camelCase from the Netlify function
        setTeams(supabaseTeams);
        setEntryOrder(supabaseTeams.map((t) => t.showTeamId));
      }

      // Load grid from Supabase
      const supabaseGrid = await loadGridFromSupabase(selectedShowId);
      if (supabaseGrid) {
        console.log(
          "🔵 SUPABASE: Loaded grid with",
          Object.keys(supabaseGrid).length,
          "teams",
        );
        setGrid(supabaseGrid);
      }

      setSupabaseLoaded(true);
    };
    loadFromSupabase();
  }, [selectedShowId]);

  // ---------- Supabase realtime subscription for scoring_cells ----------
  useEffect(() => {
    if (!supabase || !selectedShowId) return;

    console.log(
      "🟣 SUPABASE REALTIME: Subscribing to scoring_cells for show",
      selectedShowId,
    );
    const channel = supabase
      .channel(`scoring_cells:${selectedShowId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "scoring_cells",
          filter: `show_id=eq.${selectedShowId}`,
        },
        (payload) => {
          const { new: newRow } = payload;
          if (!newRow) return;

          console.log("🟣 SUPABASE REALTIME UPDATE:", {
            team: newRow.show_team_id,
            question: newRow.show_question_id,
            isCorrect: newRow.is_correct,
          });
          const {
            show_team_id,
            show_question_id,
            is_correct,
            bonus_count,
            partial_count,
            tiebreaker_guess,
            tiebreaker_guess_raw,
          } = newRow;

          setGrid((prev) => {
            const byTeam = prev[show_team_id] ? { ...prev[show_team_id] } : {};
            byTeam[show_question_id] = {
              isCorrect: is_correct,
              bonusCount: bonus_count || 0,
              partialCount: partial_count ?? 0,
              tiebreakerGuess: tiebreaker_guess,
              tiebreakerGuessRaw: tiebreaker_guess_raw,
            };
            return { ...prev, [show_team_id]: byTeam };
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedShowId]);

  // ---------- Supabase realtime subscription for show_teams ----------
  useEffect(() => {
    if (!supabase || !selectedShowId) return;

    console.log(
      "🟣 SUPABASE REALTIME: Subscribing to show_teams for show",
      selectedShowId,
    );
    const channel = supabase
      .channel(`show_teams:${selectedShowId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "show_teams",
          filter: `show_id=eq.${selectedShowId}`,
        },
        (payload) => {
          const { new: newRow, eventType } = payload;
          if (!newRow) return;

          console.log("🟣 SUPABASE REALTIME SHOWTEAM UPDATE:", {
            event: eventType,
            showTeamId: newRow.show_team_id,
            teamName: newRow.team_name,
            isRemoved: newRow.is_removed,
          });

          const showTeamId = newRow.show_team_id;

          // Handle removal (soft delete)
          if (newRow.is_removed) {
            setTeams((prev) => prev.filter((t) => t.showTeamId !== showTeamId));
            setGrid((prev) => {
              const next = { ...prev };
              delete next[showTeamId];
              return next;
            });
            setEntryOrder((prev) => prev.filter((id) => id !== showTeamId));
            return;
          }

          // Handle add or update
          const updatedTeam = {
            showTeamId: newRow.show_team_id,
            teamId: newRow.team_id,
            teamName: newRow.team_name,
            showBonus: newRow.show_bonus || 0,
            isLeague: newRow.is_league || false,
          };

          setTeams((prev) => {
            const existingIdx = prev.findIndex(
              (t) => t.showTeamId === showTeamId,
            );
            if (existingIdx >= 0) {
              // Update existing team
              const updated = [...prev];
              updated[existingIdx] = {
                ...updated[existingIdx],
                ...updatedTeam,
              };
              return updated;
            } else {
              // Add new team
              return [...prev, updatedTeam];
            }
          });

          // Add to entry order if new
          setEntryOrder((prev) => {
            if (!prev.includes(showTeamId)) {
              return [...prev, showTeamId];
            }
            return prev;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedShowId]);

  // ---------- Scoring broadcast channel (team bonus live sync) ----------
  useEffect(() => {
    if (!supabase || !selectedShowId) return;

    const ch = supabase
      .channel(`scoring:${selectedShowId}`)
      .on("broadcast", { event: "team_bonus" }, ({ payload }) => {
        const { showTeamId, showBonus } = payload || {};
        if (!showTeamId) return;
        setTeams((prev) =>
          prev.map((t) =>
            t.showTeamId === showTeamId ? { ...t, showBonus: showBonus ?? 0 } : t,
          ),
        );
      })
      .subscribe();

    scoringBroadcastRef.current = ch;

    return () => {
      supabase.removeChannel(ch);
      scoringBroadcastRef.current = null;
    };
  }, [selectedShowId]);

  // ---------- Sync state back to App-level cache for ResultsMode ----------
  const lastSentRef = useRef("");
  useEffect(() => {
    // Don't sync empty state to cache before Supabase has loaded
    // This prevents clobbering the cache during initial component mount
    if (!supabaseLoaded) return;

    const payload = { teams, grid, entryOrder };
    const key = JSON.stringify(payload);
    if (key !== lastSentRef.current) {
      lastSentRef.current = key;
      onChangeState(payload);
    }
  }, [teams, grid, entryOrder, onChangeState, supabaseLoaded]);

  // ---------------- View wiring (sorting, team mode, nav) ----------------
  const [sortMode, setSortMode] = useState("entry"); // "entry" | "alpha"

  const visibleTeams = useMemo(() => {
    if (!teams.length) return [];
    if (sortMode === "alpha") {
      return [...teams].sort((a, b) =>
        (a.teamName || "").localeCompare(b.teamName || "", "en", {
          sensitivity: "base",
        }),
      );
    }
    const pos = new Map(entryOrder.map((id, i) => [id, i]));
    return [...teams].sort(
      (a, b) => (pos.get(a.showTeamId) ?? 1e9) - (pos.get(b.showTeamId) ?? 1e9),
    );
  }, [teams, sortMode, entryOrder]);

  const [teamMode, setTeamMode] = useState(false);
  const [teamIdxSolo, setTeamIdxSolo] = useState(0);
  const renderTeams = useMemo(() => {
    if (!teamMode) return visibleTeams;
    const one = visibleTeams[teamIdxSolo];
    return one ? [one] : [];
  }, [teamMode, visibleTeams, teamIdxSolo]);

  // after renderTeams/useState etc., put these at top level:
  const nextTeam = useCallback(() => {
    if (!visibleTeams.length) return;
    setTeamIdxSolo((i) => (i + 1) % visibleTeams.length);
  }, [visibleTeams.length]);

  const prevTeam = useCallback(() => {
    if (!visibleTeams.length) return;
    setTeamIdxSolo((i) => (i - 1 + visibleTeams.length) % visibleTeams.length);
  }, [visibleTeams.length]);

  // OLD tv:teamAdd, tv:teamRemove, tv:teamRename listeners REMOVED - now using Supabase show_teams realtime

  const renameTeam = (showTeamId, nextName) => {
    const name = String(nextName ?? "").trim();
    if (!name) return;

    let updatedTeam = null;
    setTeams((prev) =>
      prev.map((t) => {
        if (t.showTeamId === showTeamId) {
          updatedTeam = { ...t, teamName: name };
          return updatedTeam;
        }
        return t;
      }),
    );

    // Save to Supabase
    if (updatedTeam) {
      saveShowTeamToSupabase(selectedShowId, updatedTeam);
    }
  };

  const toggleLeague = async (showTeamId, isLeague) => {
    const original = teams.find(t => t.showTeamId === showTeamId);
    if (!original || !!original.isLeague === isLeague) return;
    // Optimistically update the checkbox, then revert if either save fails.
    setTeams(prev => prev.map(t =>
      t.showTeamId === showTeamId ? { ...t, isLeague } : t
    ));
    try {
      const response = await fetch("/.netlify/functions/saveLeagueStatus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showId: selectedShowId, showTeamId, isLeague }),
      });
      if (!response.ok) throw new Error(await response.text());
    } catch (error) {
      console.error("Unable to save League status:", error);
      setTeams(prev => prev.map(t =>
        t.showTeamId === showTeamId ? { ...t, isLeague: !!original.isLeague } : t
      ));
      window.alert("League status could not be saved to Airtable and Supabase. Please try again.");
    }
  };

  const setFactionPledge = (showTeamId, factionPledge) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.showTeamId === showTeamId ? { ...t, factionPledge } : t,
      ),
    );
    try {
      window.sendFactionPledge?.({
        showId: selectedShowId,
        teamId: showTeamId,
        factionPledge,
        ts: Date.now(),
      });
    } catch {}
  };

  // ---------------- Focus + keyboard nav ----------------
  const [focus, setFocus] = useState({ teamIdx: 0, qIdx: 0 });
  useEffect(() => {
    setFocus((f) => ({
      teamIdx: Math.min(f.teamIdx, Math.max(renderTeams.length - 1, 0)),
      qIdx: Math.min(f.qIdx, Math.max(questions.length - 1, 0)),
    }));
  }, [renderTeams, questions.length]);

  const toggleCell = useCallback(
    (showTeamId, showQuestionId) => {
      // Find team and question by ID instead of index to avoid stale closure issues
      const t = teams.find((team) => team.showTeamId === showTeamId);
      const q = questions.find(
        (question) => question.showQuestionId === showQuestionId,
      );
      if (!t || !q) return;

      setGrid((prev) => {
        const byTeam = prev[showTeamId] ? { ...prev[showTeamId] } : {};
        const cell = byTeam[showQuestionId] || {
          isCorrect: false,
          bonusCount: 0,
          partialCount: 0,
        };

        let nextOn, nextBonusCount, nextPartialCount;

        // --- Partial credit path (mutually exclusive with bonus) ---
        if (q.partialCreditAvailable && q.numParts > 0) {
          const currentPartial = cell.partialCount || 0;
          nextBonusCount = 0;

          if (currentPartial < q.numParts) {
            nextPartialCount = currentPartial + 1;
            nextOn = nextPartialCount === q.numParts;
          } else {
            // Already at max — cycle back to wrong
            nextPartialCount = 0;
            nextOn = false;
          }
        } else {
          // --- Bonus path (existing logic) ---
          nextPartialCount = 0;
          const maxBonuses = q.maxBonuses || 0;
          const hasBonusAvailable = q.bonusAvailable && maxBonuses > 0;
          const currentBonusCount = cell.bonusCount || 0;

          if (!cell.isCorrect) {
            nextOn = true;
            nextBonusCount = 0;
          } else if (hasBonusAvailable && currentBonusCount < maxBonuses) {
            nextOn = true;
            nextBonusCount = currentBonusCount + 1;
          } else {
            nextOn = false;
            nextBonusCount = 0;
          }
        }

        const newCell = {
          ...cell,
          isCorrect: nextOn,
          bonusCount: nextBonusCount,
          partialCount: nextPartialCount,
        };
        byTeam[showQuestionId] = newCell;

        // Save to Supabase
        saveCellToSupabase(selectedShowId, showTeamId, showQuestionId, newCell);

        console.log("[toggleCell]", {
          question: q.order,
          nowCorrect: nextOn,
          bonusCount: nextBonusCount,
          bonusAvailable: q.bonusAvailable,
          bonusValue: q.bonusValue,
          maxBonuses: q.maxBonuses,
        });

        // OLD BROADCAST REMOVED - now using Supabase scoring_cells realtime

        return { ...prev, [showTeamId]: byTeam };
      });
    },
    [teams, questions, selectedShowId, selectedRoundId],
  );

  // Mark all cells in a question row as "passed" (reviewed but not clicked)
  // This is called when the host navigates forward past a question
  const markRowPassed = useCallback(
    (showQuestionId) => {
      setGrid((prev) => {
        let updated = { ...prev };
        let anyChanges = false;

        for (const t of teams) {
          const byTeam = updated[t.showTeamId]
            ? { ...updated[t.showTeamId] }
            : {};
          // Only mark if cell doesn't exist yet
          if (!byTeam[showQuestionId]) {
            byTeam[showQuestionId] = { isCorrect: false, passed: true };
            updated[t.showTeamId] = byTeam;
            anyChanges = true;
            // Save to Supabase
            saveCellToSupabase(
              selectedShowId,
              t.showTeamId,
              showQuestionId,
              byTeam[showQuestionId],
            );
          }
        }

        return anyChanges ? updated : prev;
      });
    },
    [teams, selectedShowId],
  );

  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      if (!renderTeams.length || !questions.length) return;

      const { teamIdx, qIdx } = focus;

      if (e.key === "1" || e.key === " ") {
        e.preventDefault();
        const team = teamMode ? renderTeams[0] : renderTeams[teamIdx];
        const question = questions[qIdx];
        if (team && question) {
          toggleCell(team.showTeamId, question.showQuestionId);
        }
      } else if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        // Mark current row as passed before moving forward
        const currentQuestion = questions[qIdx];
        if (currentQuestion) {
          markRowPassed(currentQuestion.showQuestionId);
        }
        // otherwise: advance to next question in this column
        setFocus(({ teamIdx: t, qIdx }) => ({
          teamIdx: teamMode ? teamIdxSolo : t,
          qIdx: (qIdx + 1) % questions.length, // ✅ wraps to top when at last row
        }));
      } else if (e.key === "Tab" && e.shiftKey) {
        e.preventDefault();
        setFocus(({ teamIdx: t, qIdx }) => ({
          teamIdx: teamMode ? teamIdxSolo : t,
          qIdx: (qIdx - 1 + questions.length) % questions.length,
        }));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (teamMode) {
          nextTeam(); // 👈 cycle to next team
          setFocus((f) => ({ teamIdx: 0, qIdx: f.qIdx })); // single column
        } else {
          setFocus(({ teamIdx, qIdx }) => ({
            teamIdx: Math.min(teamIdx + 1, renderTeams.length - 1),
            qIdx,
          }));
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (teamMode) {
          prevTeam(); // 👈 cycle to previous team
          setFocus((f) => ({ teamIdx: 0, qIdx: f.qIdx }));
        } else {
          setFocus(({ teamIdx, qIdx }) => ({
            teamIdx: Math.max(teamIdx - 1, 0),
            qIdx,
          }));
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        // Mark current row as passed before moving forward
        const currentQuestion = questions[qIdx];
        if (currentQuestion && qIdx < questions.length - 1) {
          markRowPassed(currentQuestion.showQuestionId);
        }
        // otherwise: advance down in the grid as usual
        setFocus(({ teamIdx: t, qIdx }) => ({
          teamIdx: teamMode ? teamIdxSolo : t,
          qIdx: Math.min(qIdx + 1, questions.length - 1),
        }));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocus(({ teamIdx: t, qIdx }) => ({
          teamIdx: teamMode ? teamIdxSolo : t,
          qIdx: Math.max(qIdx - 1, 0),
        }));
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    renderTeams,
    questions,
    focus,
    teamMode,
    teamIdxSolo,
    nextTeam,
    prevTeam,
    toggleCell,
    markRowPassed,
    tiebreaker,
    visibleTeams,
  ]); // 👈 include next/prev

  // 👉 Auto-scroll focused cell into view
  useEffect(() => {
    if (!renderTeams.length || !questions.length) return;

    const logicalTeamIdx = teamMode ? 0 : focus.teamIdx;
    const t = renderTeams[logicalTeamIdx];
    const q = questions[focus.qIdx];
    if (!t || !q) return;

    const key = `${t.showTeamId}:${q.showQuestionId}`;
    const el = cellRefs.current[key];
    if (!el || typeof el.getBoundingClientRect !== "function") return;

    // 1) center it (good for large jumps)
    el.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "smooth",
    });

    // 2) then correct for sticky chrome (table header + optional team bar)
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();

      // Increased to show full header + controls bar (including Team Scoring Mode button)
      const baseTopGuard = 180; // header (~55px) + controls bar (~100px) + margin/padding (~25px)
      const extraTeamBar =
        teamMode && teamBarRef.current
          ? teamBarRef.current.getBoundingClientRect().height || 0
          : 0;

      const topLimit = baseTopGuard + extraTeamBar;
      const bottomLimit = window.innerHeight - 56; // your BOTTOM_GUARD

      let dy = 0;
      if (r.top < topLimit) dy = r.top - topLimit;
      else if (r.bottom > bottomLimit) dy = r.bottom - bottomLimit;

      if (dy !== 0) window.scrollBy({ top: dy, behavior: "smooth" });
    });
  }, [focus, renderTeams, questions, teamMode, teamIdxSolo]);

  // ---------------- Derived scoring helpers ----------------
  const correctCountByShowQuestionId = useMemo(() => {
    return buildCorrectCountMap(teams, questions, grid);
  }, [questions, teams, grid]);

  // Build scoring config object for utility functions
  const scoringConfig = useMemo(
    () => ({
      mode: scoringMode,
      pubPoints: Number(pubPoints || 0),
      poolPerQuestion: Number(poolPerQuestion || 0),
      poolContribution: Number(poolContribution || 0),
      teamCount: teams.length,
    }),
    [scoringMode, pubPoints, poolPerQuestion, poolContribution, teams.length],
  );

  const earnedFor = useCallback(
    (cell, showQuestionId) => {
      if (!cell) return 0;

      // Cell format for compute utility
      const adaptedCell = {
        isCorrect: cell.isCorrect,
        bonusCount: cell.bonusCount || 0,
        partialCount: cell.partialCount || 0,
      };

      // Handle per-question pub points (if this question has its own value, use it)
      let config = scoringConfig;
      if (scoringConfig.mode === "pub") {
        const perQPub = pubPerQuestionByShowQ[showQuestionId];
        if (perQPub !== null && perQPub !== undefined) {
          config = { ...scoringConfig, pubPoints: perQPub };
        }
      }

      const correctCount = correctCountByShowQuestionId[showQuestionId] || 0;

      // Get question bonus info for click-cycle bonus calculation
      const q = questions.find((q) => q.showQuestionId === showQuestionId);
      const questionBonus = q?.bonusAvailable
        ? { bonusValue: q.bonusValue, maxBonuses: q.maxBonuses }
        : null;
      const questionPartial =
        q?.partialCreditAvailable && q?.numParts > 0
          ? { numParts: q.numParts }
          : null;

      return computeCellPoints(
        adaptedCell,
        config,
        correctCount,
        questionBonus,
        questionPartial,
      );
    },
    [
      correctCountByShowQuestionId,
      scoringConfig,
      pubPerQuestionByShowQ,
      questions,
    ],
  );

  // Adapt grid format for buildTeamTotals utility
  const adaptedGrid = useMemo(() => {
    const adapted = {};
    for (const teamId in grid) {
      adapted[teamId] = {};
      for (const questionId in grid[teamId]) {
        const cell = grid[teamId][questionId];
        adapted[teamId][questionId] = {
          isCorrect: cell.isCorrect,
          bonusCount: cell.bonusCount || 0,
          partialCount: cell.partialCount || 0,
        };
      }
    }
    return adapted;
  }, [grid]);

  const displayTotals = useMemo(() => {
    if (!teams.length || !questions.length) return {};
    return buildTeamTotals(
      teams,
      questions,
      adaptedGrid,
      scoringConfig,
      correctCountByShowQuestionId,
    );
  }, [
    teams,
    questions,
    adaptedGrid,
    scoringConfig,
    correctCountByShowQuestionId,
  ]);

  // ---------------- Local mutations (pure state) ----------------
  const updateShowBonus = (showTeamId, val) => {
    const v = Number(val) || 0;

    const currentTeam = teams.find((t) => t.showTeamId === showTeamId);
    if (!currentTeam) return;

    const updatedTeam = { ...currentTeam, showBonus: v };
    setTeams((prev) =>
      prev.map((t) => (t.showTeamId === showTeamId ? updatedTeam : t)),
    );

    // Save to Supabase (persists for new host joins)
    saveShowTeamToSupabase(selectedShowId, updatedTeam);

    // Broadcast to other active hosts immediately
    scoringBroadcastRef.current?.send({
      type: "broadcast",
      event: "team_bonus",
      payload: { showTeamId, showBonus: v },
    });
  };

  const toggleLeagueForNewTeam = async (showTeamId) => {
    const response = await fetch("/.netlify/functions/saveLeagueStatus", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showId: selectedShowId, showTeamId, isLeague: true }),
    });
    if (!response.ok) {
      window.alert("Team was added, but league status could not be saved. Please update it in Manage teams.");
      return;
    }
    setTeams(prev => prev.map(t => t.showTeamId === showTeamId ? { ...t, isLeague: true } : t));
  };

  const [duplicateTeamPrompt, setDuplicateTeamPrompt] = useState(null);

  const addTeamLocal = async (teamName, airtableTeamId = null, allowDuplicateName = false) => {
    const trimmed = (teamName || "").trim();
    if (!trimmed) return;

    setIsCreatingTeam(true);

    try {
      // Call Airtable to create ShowTeam (and Team if needed)
      const res = await fetch("/.netlify/functions/createShowTeam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showId: selectedShowId,
          teamName: trimmed,
          teamId: airtableTeamId, // Pass existing Team ID if from search
          allowDuplicateName,
        }),
      });

      if (res.status === 409) {
        const conflict = await res.json();
        if (conflict.code === "TEAM_NAME_EXISTS") {
          setDuplicateTeamPrompt({ name: trimmed, matches: conflict.matches || [] });
          return;
        }
      }
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to create team");
      }

      const { showTeamId, teamId, teamName: finalName, alreadyExisted } = await res.json();
      if (alreadyExisted || teams.some((t) => t.showTeamId === showTeamId || t.teamId === teamId)) {
        setAddingTeam(false);
        setDuplicateTeamPrompt(null);
        setTeamInput("");
        setSearchResults([]);
        return;
      }

      const newTeam = {
        showTeamId, // Real Airtable ShowTeam ID
        teamId, // Real Airtable Team ID
        teamName: finalName || trimmed,
        showBonus: 0,
        isLeague: false,
      };

      let entryOrderIdx = 0;
      setTeams((prev) => {
        entryOrderIdx = prev.length; // Will be the index in the new array
        const updated = [...prev, newTeam];
        // Set focus to the new team (will be last in visible teams)
        setTimeout(() => {
          setTeamIdxSolo(updated.length - 1);
          setFocus({ teamIdx: updated.length - 1, qIdx: 0 });
        }, 0);
        return updated;
      });
      setEntryOrder((prev) => [...prev, newTeam.showTeamId]);

      // Save to Supabase
      saveShowTeamToSupabase(selectedShowId, {
        ...newTeam,
        entryOrder: entryOrderIdx,
      });

      // Apply league status using the existing Airtable + Supabase endpoint.
      if (newTeamLeague) await toggleLeagueForNewTeam(newTeam.showTeamId);

      // Close modal and reset input
      setAddingTeam(false);
      setNewTeamLeague(false);
      setDuplicateTeamPrompt(null);
      setTeamInput("");
      setSearchResults([]);
    } catch (err) {
      console.error("Failed to create team:", err);
      alert(`Failed to add team: ${err.message}`);
    } finally {
      setIsCreatingTeam(false);
    }
  };

  // --- TB ADD: helpers to read/write tiebreaker guesses in local grid -------
  // --- TB ADD: helpers to read/write tiebreaker guesses in local grid -------
  const getTBGuess = (showTeamId) => {
    if (!tiebreaker) return "";
    const cell =
      grid[showTeamId]?.[tiebreaker.showQuestionId || tiebreaker.id] || {};
    if (typeof cell.tiebreakerGuessRaw === "string")
      return cell.tiebreakerGuessRaw;
    if (
      typeof cell.tiebreakerGuess === "number" &&
      Number.isFinite(cell.tiebreakerGuess)
    ) {
      return String(cell.tiebreakerGuess);
    }
    return "";
  };

  // Allow partial numerics while typing (e.g., "-", ".", "12.", "0.").
  const setTBGuess = (showTeamId, nextStr) => {
    if (!tiebreaker) return;
    const raw = String(nextStr ?? "");

    // Accept empty or partial numeric inputs
    const partialOk = /^-?\d*\.?\d*$/.test(raw);
    if (!partialOk) return; // ignore disallowed characters

    setGrid((prev) => {
      const byTeam = prev[showTeamId] ? { ...prev[showTeamId] } : {};
      const cell = byTeam[tiebreaker.showQuestionId || tiebreaker.id] || {
        isCorrect: false,
        bonusCount: 0,
      };
      byTeam[tiebreaker.showQuestionId || tiebreaker.id] = {
        ...cell,
        tiebreakerGuessRaw: raw,
      };
      return { ...prev, [showTeamId]: byTeam };
    });

    // OLD BROADCAST REMOVED - now using Supabase scoring_cells realtime (sync happens on blur/save)
  };

  // Commit on blur: coerce to number if valid, else clear
  const commitTBGuess = (showTeamId) => {
    if (!tiebreaker) return;
    const raw = getTBGuess(showTeamId).trim();
    const num = raw === "" ? null : Number(raw);

    setGrid((prev) => {
      const byTeam = prev[showTeamId] ? { ...prev[showTeamId] } : {};
      const cell = byTeam[tiebreaker.showQuestionId || tiebreaker.id] || {
        isCorrect: false,
        bonusCount: 0,
      };

      const showQuestionId = tiebreaker.showQuestionId || tiebreaker.id;
      let newCell;
      if (raw === "" || Number.isNaN(num)) {
        newCell = {
          ...cell,
          tiebreakerGuess: null,
          tiebreakerGuessRaw: "",
        };
      } else {
        // normalize stored raw to canonical string
        const normalized = String(num);
        newCell = {
          ...cell,
          tiebreakerGuess: num,
          tiebreakerGuessRaw: normalized,
        };
      }
      byTeam[showQuestionId] = newCell;

      // Save to Supabase
      saveCellToSupabase(selectedShowId, showTeamId, showQuestionId, newCell);

      return { ...prev, [showTeamId]: byTeam };
    });

    // OLD BROADCAST REMOVED - Supabase realtime syncs via saveCellToSupabase above
  };

  // ---------------- Sticky & tile styles ----------------
  const COL_Q_WIDTH = 60;
  const TEAM_COL_WIDTH = 120;
  const bonusBorder = "1px solid rgba(220,106,36,0.65)";
  const thinRowBorder = "1px solid rgba(220,106,36,0.35)";
  const focusColor = theme.dark;
  const HEADER_ROW_HEIGHT = 44; // Height to position bonus row below header

  const sticky = {
    thTop: {
      position: "sticky",
      top: 0,
      zIndex: 10,
      background: "#fff",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)", // Add shadow for visibility
    },
    qNumTh: {
      position: "sticky",
      left: 0,
      top: 0,
      zIndex: 11, // Higher than thTop so corner cell stays on top
      background: "#fff",
      textAlign: "center",
      minWidth: COL_Q_WIDTH,
      width: showGridAnswers ? "calc(25.5ch + 2rem)" : COL_Q_WIDTH,
      maxWidth: showGridAnswers ? "calc(25.5ch + 2rem)" : COL_Q_WIDTH,
      whiteSpace: "nowrap",
      boxShadow: "2px 2px 4px rgba(0,0,0,0.1)", // Shadow on both axes
    },
    qNumTd: {
      position: "sticky",
      left: 0,
      zIndex: 5,
      background: "#fff",
      textAlign: "center",
      minWidth: COL_Q_WIDTH,
      width: showGridAnswers ? "calc(25.5ch + 2rem)" : COL_Q_WIDTH,
      maxWidth: showGridAnswers ? "calc(25.5ch + 2rem)" : COL_Q_WIDTH,
      whiteSpace: "nowrap",
      boxShadow: "2px 0 4px rgba(0,0,0,0.05)", // Subtle shadow
    },
    bonusRowCell: {
      position: "sticky",
      top: HEADER_ROW_HEIGHT, // sits just under the header row
      zIndex: 9,
      background: "#fff",
      boxShadow: "0 2px 4px rgba(0,0,0,0.08)",
    },
  };

  const tileBase = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 36,
    height: 30,
    borderRadius: 5,
    border: "1px solid #DC6A24",
    padding: "0 .25rem",
    userSelect: "none",
    fontSize: ".95rem",
  };
  const tileStates = {
    correct: { background: "#DC6A24", color: "#fff", cursor: "pointer" },
    correctWithBonus: {
      background: theme.dark,
      color: "#fff",
      cursor: "pointer",
    },
    wrong: { background: "#fff1e6", color: "#2B394A", cursor: "pointer" },
    partialCredit: { background: "#B0B8C1", color: "#fff", cursor: "pointer" },
  };
  const tileFocus = {
    boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${focusColor}`,
    transform: "scale(1.04)",
    outline: "none",
    transition: "box-shadow 120ms ease, transform 120ms ease",
  };

  // --------- Solos calculation ---------
  const solosData = useMemo(() => {
    const result = computeSolosForRound(teams, questions, adaptedGrid);
    // Format as "Team Name (#5, #7)" sorted by team name
    const formatted = {
      count: result.count,
      teams: result.teams
        .map((t) => ({
          teamName: t.teamName,
          display: `${t.teamName} (#${t.questionLabels.join(", #")})`,
        }))
        .sort((a, b) => a.teamName.localeCompare(b.teamName)),
    };
    return formatted;
  }, [teams, questions, adaptedGrid]);

  // --------- Socials calculation (questions where zero teams got correct) ---------
  const socialsData = useMemo(() => {
    return computeSocialsForRound(teams, questions, adaptedGrid);
  }, [teams, questions, adaptedGrid]);

  // ---------------- Render ----------------

  return (
    <div
      style={{
        marginTop: "1rem",
        fontFamily: "Questrial, sans-serif",
        color: theme.dark,
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: theme.dark,
          padding: "0.5rem 0",
          borderTop: `2px solid ${theme.accent}`,
          borderBottom: `2px solid ${theme.accent}`,
          marginBottom: "0.75rem",
        }}
      >
        <h2
          style={{
            color: theme.accent,
            fontFamily: "Antonio",
            fontSize: "1.6rem",
            margin: 0,
            textIndent: "0.5rem",
            letterSpacing: "0.015em",
          }}
        >
          Scores
        </h2>
        {/* Solos display */}
        {solosData.count > 0 && (
          <div
            style={{
              color: "#fff",
              fontFamily: tokens.font.body,
              fontSize: "0.95rem",
              marginLeft: "0.5rem",
              marginTop: "0.25rem",
              marginRight: "1rem",
            }}
          >
            {solosData.count} solo{solosData.count !== 1 ? "s" : ""} this round:{" "}
            {solosData.teams.map((t) => t.display).join(", ")}
          </div>
        )}
        {/* Socials display */}
        {socialsData.count > 0 && (
          <div
            style={{
              color: "#fff",
              fontFamily: tokens.font.body,
              fontSize: "0.95rem",
              marginLeft: "0.5rem",
              marginTop: "0.25rem",
              marginRight: "1rem",
            }}
          >
            {socialsData.count} social{socialsData.count !== 1 ? "s" : ""} this
            round: #{socialsData.questionLabels.join(", #")}
          </div>
        )}
      </div>

      {/* Top controls */}
      <ui.Bar>
        {/* LEFT controls */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: ".35rem",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "nowrap",
              minWidth: 0,
            }}
          >
            <ButtonPrimary onClick={() => { setTeamManageMode("add"); setAddingTeam(true); }}>
              Manage teams
            </ButtonPrimary>
            {tiebreaker && <button type="button" onClick={() => setTbEntryOpen(true)} style={{ padding: ".5rem .75rem", border: `1px solid ${theme.accent}`, borderRadius: 5, background: "#fff", color: theme.accent, fontWeight: 700, cursor: "pointer" }}>🎯 Tiebreaker guesses</button>}

            <button type="button" onClick={() => setShowGridAnswers(v => !v)} aria-pressed={showGridAnswers} style={{ padding: ".5rem .75rem", border: `1px solid ${theme.accent}`, borderRadius: 5, background: "#fff", color: theme.accent, fontWeight: 700, cursor: "pointer" }}>{showGridAnswers ? "Hide answers" : "Show answers"}</button>

            <ui.Segmented style={{ flexShrink: 0 }}>
              <button
                style={ui.segBtn(sortMode === "entry")}
                onClick={() => setSortMode("entry")}
                title="Entry order"
              >
                Entry
              </button>
              <button
                style={ui.segBtn(sortMode === "alpha")}
                onClick={() => setSortMode("alpha")}
                title="Alphabetical"
              >
                A→Z
              </button>
            </ui.Segmented>

            <ButtonTab
              active={teamMode}
              onClick={() => {
                if (!teamMode) {
                  // Entering team mode - show the currently focused team
                  setTeamIdxSolo(focus.teamIdx);
                }
                setTeamMode((prev) => !prev);
              }}
              title="Toggle team scoring mode"
              style={{ flexShrink: 0 }}
            >
              {teamMode ? "Exit Team Scoring Mode" : "Team Scoring Mode"}
            </ButtonTab>
          </div>
        </div>

        {/* RIGHT stats */}
        <div
          style={{
            justifySelf: "end",
            minWidth: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            textAlign: "right",
          }}
        >
          <strong>Teams:</strong> {teams.length} &nbsp;|&nbsp;
          <strong>Questions:</strong> {questions.length}
        </div>
      </ui.Bar>

      {/* Grid */}
      <div
        style={{
          overflowX: "auto",
          overflowY: "auto", // 👈 allow vertical scroll *inside* grid
          maxHeight: "70vh",
          background: "#fff",
          border: "1px solid #ddd",
          borderRadius: "0.5rem",
          display: "block",
          maxWidth: "100%",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {teamMode && (
          <div
            ref={teamBarRef}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.4rem 0.5rem",
              borderBottom: "1px solid #eee",
              position: "sticky",
              top: 0,
              background: "#fff",
              zIndex: 5,
            }}
          >
            <div
              style={{
                fontWeight: 600,
                color: theme.dark,
                whiteSpace: "nowrap",
              }}
            >
              Scoring team:
            </div>

            <ui.Segmented style={{ flexShrink: 0 }}>
              <button
                style={ui.segBtn(false)}
                onClick={prevTeam}
                title="Previous team"
              >
                ◀
              </button>
              <button
                style={{
                  ...ui.segBtn(false),
                  borderLeft: "1px solid rgba(220,106,36,0.35)", // thin light orange divider
                }}
                onClick={nextTeam}
                title="Next team"
              >
                ▶
              </button>
            </ui.Segmented>

            <select
              value={teamIdxSolo}
              onChange={(e) => setTeamIdxSolo(Number(e.target.value))}
              style={{
                padding: "0.35rem 0.5rem",
                border: "1px solid #ccc",
                borderRadius: "0.35rem",
                minWidth: 180,
                maxWidth: 360,
              }}
              title="Choose team to score"
            >
              {visibleTeams.map((t, idx) => (
                <option key={t.showTeamId} value={idx}>
                  {t.teamName}
                </option>
              ))}
            </select>
          </div>
        )}

        <table
          style={{
            width: "auto",
            borderCollapse: "separate",
            tableLayout: "fixed",
            borderSpacing: 0,
          }}
        >
          <thead>
            <tr style={{ background: theme.bg, borderBottom: thinRowBorder }}>
              <th
                style={{
                  padding: "0.35rem 0.4rem",
                  ...sticky.qNumTh,
                  ...sticky.thTop,
                }}
              >
                Q#
                {showGridAnswers && <div ref={answerScrollRef} onScroll={e => syncAnswerScroll(e.currentTarget.scrollLeft)} aria-label="Scroll all answers horizontally" style={{ width: "100%", height: 12, overflowX: "scroll", overflowY: "hidden", scrollbarWidth: "thin" }}><div style={{ height: 1 }} /></div>}
              </th>
              {renderTeams.map((t) => (
                <th
                  key={t.showTeamId}
                  style={{
                    textAlign: "center",
                    padding: "0.3rem",
                    width: TEAM_COL_WIDTH,
                    maxWidth: TEAM_COL_WIDTH,
                    minWidth: TEAM_COL_WIDTH,
                    ...sticky.thTop,
                    borderBottom: "none",
                  }}
                >
                  {/* Team name (renamable) */}
                  <div
                    style={{
                      fontSize: "0.95rem",
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      overflowWrap: "anywhere",
                      lineHeight: 1.1,
                      cursor: "pointer",
                    }}
                    title="Right-click or double-click to rename"
                    onDoubleClick={() => {
                      const v = window.prompt("Rename team:", t.teamName);
                      if (v !== null) renameTeam(t.showTeamId, v);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      const v = window.prompt("Rename team:", t.teamName);
                      if (v !== null) renameTeam(t.showTeamId, v);
                    }}
                  >
                    {t.teamName}
                  </div>

                  {/* Faction pledge dropdown */}
                  {ENABLE_FACTION_BATTLE && (
                    <div
                      style={{
                        marginTop: "0.35rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.25rem",
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "0.25rem",
                          fontSize: "0.75rem",
                          userSelect: "none",
                        }}
                      >
                        <span style={{ opacity: 0.85 }}>Faction</span>
                        <select
                          value={t.factionPledge || ""}
                          onChange={(e) => {
                            setFactionPledge(
                              t.showTeamId,
                              e.target.value || null,
                            );
                          }}
                          style={{
                            cursor: "pointer",
                            fontSize: "0.7rem",
                            padding: "0.15rem 0.25rem",
                            borderRadius: "3px",
                            border: `1px solid ${theme.accent}`,
                            backgroundColor: theme.bg,
                            color: theme.accent,
                            fontFamily: tokens.font.body,
                          }}
                        >
                          <option value="">None</option>
                          <option value="Star Trek">🖖 Star Trek</option>
                          <option value="Star Wars">⚔️ Star Wars</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {/* Read-only total and scoring exceptions */}
                  <div style={{ marginTop: ".3rem", position: "relative", display: "flex", justifyContent: "center" }}>
                    <button type="button"
                      onMouseEnter={e => openScoreDetails(t.showTeamId, e.currentTarget)}
                      onMouseLeave={() => setScoreDetailsTeamId(null)}
                      onFocus={e => openScoreDetails(t.showTeamId, e.currentTarget)}
                      onBlur={() => setScoreDetailsTeamId(null)}
                      onClick={e => { if (scoreDetailsTeamId === t.showTeamId) setScoreDetailsTeamId(null); else openScoreDetails(t.showTeamId, e.currentTarget); }}
                      aria-label={`Score details for ${t.teamName}`}
                      style={{ background: "transparent", border: "none", color: theme.dark, cursor: "pointer", padding: ".15rem .35rem", fontSize: ".95rem", fontWeight: 700 }}>
                      {displayTotals[t.showTeamId] ?? 0} <span style={{ fontSize: ".7rem", opacity: .65 }}>ⓘ</span>
                    </button>
                    {scoreDetailsTeamId === t.showTeamId && createPortal(
                      <div style={{ position: "fixed", pointerEvents: "none", zIndex: 11000, top: scoreDetailsPosition.top, left: scoreDetailsPosition.left, width: 290, maxHeight: "min(65vh, 440px)", overflowY: "auto", boxSizing: "border-box", padding: ".8rem", background: "#fff", color: theme.dark, border: `1px solid ${theme.accent}`, borderRadius: 7, boxShadow: "0 6px 22px rgba(0,0,0,.25)", textAlign: "left", whiteSpace: "normal", fontSize: ".85rem", fontWeight: 400 }}>
                        <strong>{t.teamName} · {displayTotals[t.showTeamId] ?? 0} points</strong>
                        <div style={{ marginTop: ".5rem", color: "#265b3b" }}>Team bonus: {Number(t.showBonus || 0) > 0 ? "+" : ""}{t.showBonus || 0}</div>
                        <div style={{ borderTop: "1px solid #ddd", marginTop: ".5rem", paddingTop: ".5rem", fontWeight: 700 }}>Questions with unusual scoring</div>
                        {(() => {
                          const unusual = questions.filter(q => {
                            const cell = grid[t.showTeamId]?.[q.showQuestionId];
                            return (cell?.bonusCount || 0) > 0 || (cell?.partialCount || 0) > 0 && (cell?.partialCount || 0) < (q.numParts || Infinity);
                          });
                          return unusual.length ? unusual.map(q => {
                            const cell = grid[t.showTeamId]?.[q.showQuestionId];
                            const hasBonus = (cell?.bonusCount || 0) > 0;
                            return <div key={q.showQuestionId} style={{ marginTop: ".4rem", display: "flex", gap: ".5rem", justifyContent: "space-between" }}>
                              <span>Q{q.order}: <span style={{ color: hasBonus ? "#a65b12" : "#316caa" }}>{hasBonus ? `${cell.bonusCount} bonus${cell.bonusCount === 1 ? "" : "es"}` : `${cell.partialCount} of ${q.numParts} parts`}</span></span>
                              <strong>{earnedFor(cell, q.showQuestionId)} pts</strong>
                            </div>;
                          }) : <div style={{ marginTop: ".4rem", opacity: .7 }}>No question bonuses or partial credit awarded.</div>;
                        })()}
                      </div>, document.body
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {questions.map((q, qi) => (
              <tr key={q.showQuestionId}>
                <td
                  data-grid-answer-cell={showGridAnswers ? "" : undefined}
                  style={{
                    padding: "0.35rem",
                    ...sticky.qNumTd,
                    borderBottom: thinRowBorder,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: showGridAnswers ? "flex-start" : "center", gap: ".55rem", whiteSpace: "nowrap", minWidth: 0, width: "100%", overflow: "hidden" }}>
                    <strong style={{ flexShrink: 0, ...(showGridAnswers ? { width: "1.25rem", textAlign: "left" } : {}) }}>{q.order}</strong>
                    {showGridAnswers && q.answer && <div title={q.answer} style={{ flex: "1 1 0", minWidth: 0, overflow: "hidden", textAlign: "left", fontSize: ".85rem", fontWeight: 400, color: theme.dark, whiteSpace: "nowrap" }}><span data-grid-answer-track style={{ display: "block", width: "max-content", minWidth: "100%", whiteSpace: "nowrap" }}>{q.answer}</span></div>}
                  </div>
                </td>

                {renderTeams.map((t, ti) => {
                  // 👇 use 0 when teamMode renders a single column
                  const renderIndex = teamMode ? 0 : ti;

                  const cell = grid[t.showTeamId]?.[q.showQuestionId];
                  const on = !!cell?.isCorrect;
                  const bonusCount = cell?.bonusCount || 0;
                  const partialCount = cell?.partialCount || 0;
                  const numParts = q.numParts || 0;
                  // normalize focus to the single rendered column in team mode
                  const focusTeamIdx = teamMode ? 0 : focus.teamIdx;

                  // highlight should compare against the rendered index (0 in team mode)
                  const isFocused =
                    focusTeamIdx === renderIndex && focus.qIdx === qi;

                  const pts = earnedFor(cell, q.showQuestionId);

                  // Determine tile state: correct with bonus, partial credit, correct, or wrong
                  let tileState = tileStates.wrong;
                  if (
                    q.partialCreditAvailable &&
                    numParts > 0 &&
                    partialCount > 0 &&
                    !on
                  ) {
                    tileState = tileStates.partialCredit;
                  } else if (on && bonusCount > 0) {
                    tileState = tileStates.correctWithBonus;
                  } else if (on) {
                    tileState = tileStates.correct;
                  }

                  const style = {
                    ...tileBase,
                    ...tileState,
                    ...(isFocused ? tileFocus : null),

                    scrollMarginTop: 8,
                    scrollMarginBottom: 8,
                    // Gray border for partial credit questions
                    ...(q.partialCreditAvailable && numParts > 0
                      ? {
                          borderColor: "#8896A4",
                          ...(!on && partialCount === 0
                            ? { background: "#F0F2F5" }
                            : null),
                        }
                      : null),
                    // Dark blue border for questions with bonus available
                    ...(q.bonusAvailable
                      ? {
                          borderColor: theme.dark,
                          ...(on ? null : { background: "#EAF2FB" }),
                        }
                      : null),
                  };

                  return (
                    <td
                      key={t.showTeamId}
                      style={{
                        textAlign: "center",
                        padding: "0.25rem",
                        borderBottom: thinRowBorder,
                      }}
                    >
                      <div
                        tabIndex={-1}
                        ref={(el) => {
                          cellRefs.current[
                            `${t.showTeamId}:${q.showQuestionId}`
                          ] = el;
                        }}
                        role="button"
                        aria-pressed={!!cell?.isCorrect}
                        // 👇 clicking outer area selects the cell without toggling
                        onClick={() => {
                          setFocus({
                            teamIdx: renderIndex,
                            qIdx: qi,
                          });
                        }}
                        style={style}
                        title={
                          on
                            ? bonusCount > 0
                              ? `Correct — ${pts} pts (${bonusCount} bonus${bonusCount > 1 ? "es" : ""} applied)\n(Click to toggle • 1/Space to toggle)`
                              : `Correct — ${pts} pts\n(Click to toggle • 1/Space to toggle)`
                            : q.partialCreditAvailable && partialCount > 0
                              ? `Partial credit — ${partialCount}/${numParts} parts — ${pts} pts\n(Click to toggle • 1/Space to toggle)`
                              : `Incorrect\n(Click to toggle • 1/Space to toggle)`
                        }
                      >
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCell(t.showTeamId, q.showQuestionId);
                          }}
                          style={{ cursor: "pointer", display: "block" }}
                        >
                          {on
                            ? bonusCount > 0
                              ? `(${bonusCount}⭑) ${pts}`
                              : `✓ ${pts}`
                            : q.partialCreditAvailable && partialCount > 0
                              ? `${"●".repeat(partialCount)}${"○".repeat(numParts - partialCount)} ${pts}`
                              : "○"}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}

          </tbody>
        </table>
      </div>

      <div style={{ marginTop: ".5rem", fontSize: ".9rem" }}>
        Keyboard: <code>1</code> / <code>Space</code> toggle • <code>Tab</code>/
        <code>Shift+Tab</code> next/prev question • <code>←/→</code> team •{" "}
        <code>↑/↓</code> question
      </div>

      {tbEntryOpen && tiebreaker && <TeamNumberEntryPanel
        title="🎯 Tiebreaker guesses" teams={visibleTeams}
        getValue={t => getTBGuess(t.showTeamId)} onChange={setTBGuess}
        onCommit={showTeamId => commitTBGuess(showTeamId)}
        onClose={() => setTbEntryOpen(false)}
      />}
      {bonusEntryOpen && <TeamNumberEntryPanel
        title="Team bonus points" teams={visibleTeams}
        getValue={t => t.showBonus ?? 0}
        onCommit={(showTeamId, value) => updateShowBonus(showTeamId, value)}
        onClose={() => setBonusEntryOpen(false)}
      />}

      {duplicateTeamPrompt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(43,57,74,.7)", zIndex: 10001, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div role="dialog" aria-modal="true" aria-label="Team name already exists" style={{ background: "#fff", borderRadius: 8, padding: "1.25rem", width: "min(92vw, 480px)", maxHeight: "85vh", overflowY: "auto" }}>
            <h3 style={{ marginTop: 0 }}>Team name already exists</h3>
            <p>A team named <strong>{duplicateTeamPrompt.name}</strong> already exists in Airtable. Select an existing team, or explicitly create a separate Team record.</p>
            {duplicateTeamPrompt.matches.map((match) => (
              <button key={match.teamId} disabled={isCreatingTeam} onClick={() => { setDuplicateTeamPrompt(null); addTeamLocal(match.teamName, match.teamId); }} style={{ display: "block", width: "100%", padding: ".65rem", marginBottom: ".5rem", textAlign: "left", border: "1px solid #ccc", borderRadius: 5, background: "#fff", cursor: "pointer" }}>
                Use existing: {match.teamName}
              </button>
            ))}
            <div style={{ display: "flex", gap: ".5rem", marginTop: "1rem" }}>
              <button disabled={isCreatingTeam} onClick={() => setDuplicateTeamPrompt(null)}>Cancel</button>
              <button disabled={isCreatingTeam} onClick={() => { const name = duplicateTeamPrompt.name; setDuplicateTeamPrompt(null); addTeamLocal(name, null, true); }} style={{ marginLeft: "auto", padding: ".5rem", background: theme.accent, color: "#fff", border: 0, borderRadius: 5 }}>
                Create new team anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {copyTeamsOpen && createPortal(
        <div style={{ position: "fixed", inset: 0, background: "rgba(43,57,74,.65)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }} onClick={() => !copyBusy && setCopyTeamsOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", color: "#263447", borderRadius: 9, padding: "1.25rem", width: "min(540px, 100%)", maxHeight: "85vh", overflowY: "auto" }}>
            <h3 style={{ marginTop: 0 }}>Copy teams from another show</h3>
            <p>Teams are added to this show. Existing teams and scores are preserved.</p>
            <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>Source show</label>
            <select value={copySourceId} disabled={copyBusy} onChange={(e) => { const id = e.target.value; setCopySourceId(id); setCopyCandidates([]); setCopySelected([]); if (id) loadCopyData(id); }} style={{ width: "100%", padding: ".55rem", marginBottom: ".75rem" }}>
              <option value="">Choose a show…</option>
              {copySourceShows.map((show) => <option key={show.id} value={show.id}>{show.label}</option>)}
            </select>
            {copySourceId && copyCandidates.length > 0 && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: ".5rem" }}>
                  <strong>{copySelected.length} selected</strong>
                  <div>
                    <button type="button" onClick={() => setCopySelected(copyCandidates.filter((t) => !t.alreadyInDestination).map((t) => t.teamId))}>Select all</button>
                    <button type="button" onClick={() => setCopySelected([])} style={{ marginLeft: 8 }}>Deselect all</button>
                  </div>
                </div>
                <div style={{ border: "1px solid #ddd", borderRadius: 5, maxHeight: 300, overflowY: "auto", padding: ".5rem" }}>
                  {copyCandidates.map((team) => (
                    <label key={team.teamId} style={{ display: "flex", gap: 10, alignItems: "center", padding: ".4rem" }}>
                      <input type="checkbox" disabled={copyBusy || team.alreadyInDestination} checked={copySelected.includes(team.teamId)} onChange={(e) => setCopySelected((prev) => e.target.checked ? [...prev, team.teamId] : prev.filter((id) => id !== team.teamId))} />
                      <span>{team.teamName}</span>
                      {team.alreadyInDestination && <span style={{ marginLeft: "auto", color: "#667" }}>Already in show</span>}
                    </label>
                  ))}
                </div>
              </>
            )}
            {copySourceId && !copyBusy && copyCandidates.length === 0 && <p>No teams found in that show.</p>}
            {copyError && <p role="alert" style={{ color: "#a22" }}>{copyError}</p>}
            {copyResult && <p role="status" style={{ color: "#265b3b" }}>{copyResult}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "1rem" }}>
              <button type="button" disabled={copyBusy} onClick={() => setCopyTeamsOpen(false)}>Close</button>
              <button type="button" disabled={copyBusy || !copySourceId || !copySelected.length} onClick={copySelectedTeams} style={{ padding: ".55rem .85rem", border: 0, borderRadius: 5, background: "#e87524", color: "#fff", fontWeight: 700, opacity: copyBusy || !copySelected.length ? .5 : 1 }}>
                {copyBusy ? "Working…" : `Copy ${copySelected.length} selected team${copySelected.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        </div>, document.body
      )}

      {removedTeamsOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(43,57,74,.7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div role="dialog" aria-modal="true" aria-label="Removed teams" style={{ background: "#fff", padding: "1rem", borderRadius: 8, width: "min(92vw, 460px)", maxHeight: "85vh", overflowY: "auto" }}>
            <h3 style={{ marginTop: 0 }}>Removed teams</h3>
            <p>Restoring a team brings back its existing scores and bonuses.</p>
            {removedTeamsError && <p role="alert" style={{ color: "#b42318" }}>{removedTeamsError}</p>}
            {!removedTeams.length && !removedTeamsError && <p>No removed teams for this show.</p>}
            {removedTeams.map(team => (
              <div key={team.showTeamId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: ".75rem", padding: ".5rem 0", borderBottom: "1px solid #ddd" }}>
                <span>{team.teamName}</span>
                <button disabled={removedTeamsBusy} onClick={() => restoreRemovedTeam(team)}>Restore</button>
              </div>
            ))}
            <button style={{ marginTop: "1rem" }} disabled={removedTeamsBusy} onClick={() => setRemovedTeamsOpen(false)}>Close</button>
          </div>
        </div>
      )}
      {/* Add Team Modal (local or Airtable search) */}
      {addingTeam && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(43,57,74,.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
          onClick={() => setAddingTeam(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              padding: "1rem",
              borderRadius: "0.5rem",
              minWidth: 420,
              border: `1px solid ${theme.accent}`,
            }}
          >
            <h3 style={{ marginTop: 0, color: theme.dark }}>Manage teams</h3>
            <div role="group" aria-label="Team management action" style={{ display: "flex", flexDirection: "column", gap: ".3rem", marginBottom: ".85rem" }}>
              {[
                ["add", "Add team"],
                ["copy", "Copy teams from another show"],
                ["remove", "Remove team"],
                ["league", "League status"],
                ["restore", "Restore removed teams"],
                ["bonus", "Team bonus points"],
              ].map(([id, label]) => (
                <label key={id} style={{ cursor: "pointer", padding: ".2rem 0", fontWeight: teamManageMode === id ? 700 : 400 }}>
                  <input type="radio" name="teamManageMode" checked={teamManageMode === id} onChange={() => setTeamManageMode(id)} style={{ marginRight: ".5rem", accentColor: theme.accent }} />
                  {label}
                </label>
              ))}
            </div>
            {teamManageMode === "add" && <h4 style={{ margin: "0 0 .6rem" }}>Add team to this show</h4>}
            {teamManageMode === "copy" && <div><p>Copy teams from a previous show without replacing existing teams or scores.</p><button onClick={() => { setAddingTeam(false); setCopyTeamsOpen(true); setCopySourceId(""); setCopyCandidates([]); setCopySelected([]); loadCopyData(); }}>Choose show and teams</button></div>}
            {teamManageMode === "restore" && <div><p>Restore previously removed teams and their scores.</p><button onClick={() => { setAddingTeam(false); openRemovedTeams(); }}>View removed teams</button></div>}
            {teamManageMode === "bonus" && <div><p>Enter bonus points in the same team-by-team panel as tiebreaker guesses.</p><button onClick={() => { setAddingTeam(false); setBonusEntryOpen(true); }}>Open team bonus points</button></div>}
            {teamManageMode === "league" && <div>
              <p>Mark which teams participate in the league. Changes save immediately.</p>
              {visibleTeams.map(t => <label key={t.showTeamId} style={{ display: "flex", alignItems: "center", gap: ".6rem", padding: ".45rem 0", borderBottom: "1px solid #eee" }}>
                <input type="checkbox" checked={!!t.isLeague} onChange={e => toggleLeague(t.showTeamId, e.target.checked)} />
                <span>{t.teamName}</span>
              </label>)}
            </div>}
            {teamManageMode === "remove" && <div>
              <p>Select a team to remove. You'll be asked to confirm before anything changes.</p>
              <div style={{ maxHeight: "35vh", overflowY: "auto" }}>
                {visibleTeams.map(t => <button key={t.showTeamId} type="button" onClick={() => removeTeam(t.showTeamId)} style={{ display: "block", width: "100%", padding: ".5rem", marginBottom: ".25rem", textAlign: "left", border: "1px solid #ddd", borderRadius: 5, background: "#fff", cursor: "pointer" }}>Remove {t.teamName}</button>)}
              </div>
            </div>}
            {teamManageMode === "add" && <>

            {/* Search field */}
            <input
              autoFocus
              value={teamInput}
              onChange={(e) => {
                const val = e.target.value;
                setTeamInput(val);

                // Clear any pending debounce
                if (searchDebounceRef.current) {
                  clearTimeout(searchDebounceRef.current);
                }

                // Abort any in-flight request
                if (searchAbortRef.current) {
                  searchAbortRef.current.abort();
                }

                if (val.length >= 3) {
                  // Debounce: wait 300ms after last keystroke
                  searchDebounceRef.current = setTimeout(async () => {
                    const controller = new AbortController();
                    searchAbortRef.current = controller;

                    try {
                      const res = await fetch(
                        `/.netlify/functions/searchTeams?q=${encodeURIComponent(val)}`,
                        { signal: controller.signal },
                      );
                      const json = await res.json();

                      // Normalize to { id, name, recentShowTeams: [{id,label}] }
                      const normalized = (json.matches || []).map((m) => {
                        const id = m.teamId ?? m.id ?? "";
                        const name = m.teamName ?? m.name ?? "";
                        // If backend returns strings in m.showTeams, convert to [{id,label}]
                        const recentShowTeams = Array.isArray(m.showTeams)
                          ? m.showTeams.map((label, idx) => ({
                              id: `${id}::${idx}`, // unique key for React
                              label: String(label || ""),
                            }))
                          : Array.isArray(m.recentShowTeams)
                            ? m.recentShowTeams.map((r, idx) => ({
                                id: r.id ?? `${id}::${idx}`,
                                label: r.label ?? String(r || ""),
                              }))
                            : [];

                        return { id, name, recentShowTeams };
                      });

                      setSearchResults(normalized);
                    } catch (err) {
                      // Ignore abort errors (expected when typing fast)
                      if (err.name !== "AbortError") {
                        console.error("searchTeams error:", err);
                        setSearchResults([]);
                      }
                    }
                  }, 300);
                } else {
                  setSearchResults([]);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isCreatingTeam) {
                  e.preventDefault();
                  if (searchResults.length > 0) {
                    const t = searchResults[0];
                    addTeamLocal(t.name, t.id);
                  } else if (teamInput.trim()) {
                    addTeamLocal(teamInput.trim());
                  }
                  // Modal closing handled by addTeamLocal on success
                } else if (e.key === "Escape" && !isCreatingTeam) {
                  e.preventDefault();
                  setAddingTeam(false);
                }
              }}
              placeholder="Enter team name"
              style={{
                width: "100%",
                marginBottom: ".5rem",
                padding: "0.5rem",
                border: "1px solid #ccc",
                borderRadius: "0.25rem",
              }}
            />

            {searchResults.map((t) => (
              <div
                key={t.id} // ✅ unique team key
                onClick={() => {
                  if (isCreatingTeam) return;
                  addTeamLocal(t.name, t.id);
                  // Modal closing handled by addTeamLocal on success
                }}
                style={{
                  padding: ".45rem .6rem",
                  cursor: "pointer",
                  borderBottom: "1px solid #eee",
                }}
                title={
                  Array.isArray(t.recentShowTeams) && t.recentShowTeams.length
                    ? `Recent: ${t.recentShowTeams.map((r) => r.label).join(" • ")}`
                    : ""
                }
              >
                <div style={{ fontWeight: 600 }}>{t.name}</div>

                {Array.isArray(t.recentShowTeams) &&
                  t.recentShowTeams.length > 0 && (
                    <div
                      style={{ fontSize: ".85rem", opacity: 0.8, marginTop: 4 }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>
                        Recent:
                      </div>
                      <div>
                        {t.recentShowTeams.slice(0, 3).map((r) => (
                          <div key={r.id} style={{ lineHeight: 1.2 }}>
                            {r.label}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            ))}

            {/* Loading indicator */}
            {isCreatingTeam && (
              <div
                style={{
                  padding: "0.5rem",
                  textAlign: "center",
                  color: theme.accent,
                }}
              >
                Adding team...
              </div>
            )}

            <label style={{ display: "flex", alignItems: "center", gap: ".5rem", margin: ".6rem 0" }}>
              <input type="checkbox" checked={newTeamLeague} onChange={e => setNewTeamLeague(e.target.checked)} />
              League team
            </label>

            {/* Manual add fallback */}
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                disabled={isCreatingTeam || !teamInput.trim()}
                onClick={() => {
                  if (isCreatingTeam) return;
                  addTeamLocal(teamInput); // no Airtable ID
                  // Modal closing handled by addTeamLocal on success
                }}
                style={{
                  padding: "0.5rem 0.75rem",
                  border: `1px solid ${theme.accent}`,
                  background: isCreatingTeam ? "#ccc" : theme.accent,
                  color: "#fff",
                  borderRadius: "0.25rem",
                  cursor: isCreatingTeam ? "wait" : "pointer",
                  flex: 1,
                  opacity: isCreatingTeam || !teamInput.trim() ? 0.6 : 1,
                }}
              >
                {isCreatingTeam
                  ? "Adding..."
                  : `Add "${teamInput || "Unnamed"}"`}
              </button>
              <button
                disabled={isCreatingTeam}
                onClick={() => setAddingTeam(false)}
                style={{
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  background: "#f7f7f7",
                  borderRadius: "0.25rem",
                  cursor: isCreatingTeam ? "not-allowed" : "pointer",
                  opacity: isCreatingTeam ? 0.6 : 1,
                }}
              >
                Cancel
              </button>
            </div>
            </>}
            {teamManageMode !== "add" && <button type="button" onClick={() => setAddingTeam(false)} style={{ marginTop: ".8rem" }}>Close</button>}
          </div>
        </div>
      )}
    </div>
  );
}
