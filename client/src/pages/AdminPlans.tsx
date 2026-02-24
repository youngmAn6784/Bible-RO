import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, Edit, X, Zap, Save } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty, type ReadingPlan, BIBLE_BOOKS, getDaysInMonth } from "../lib/bible-data";

const difficulties: Difficulty[] = ["high", "medium", "low"];

export default function AdminPlans() {
  const navigate = useNavigate();
  const { plans, savePlans } = useApp();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [editDifficulty, setEditDifficulty] = useState<Difficulty | null>(null);
  const [editPassages, setEditPassages] = useState<string[]>([]);

  const yearMonth = `${year}-${String(month).padStart(2, "0")}`;
  const daysCount = getDaysInMonth(year, month);

  const monthPlans = useMemo(() => {
    return plans.filter((p) => p.yearMonth === yearMonth);
  }, [plans, yearMonth]);

  const prevMonth = () => {
    if (month === 1) { setYear(year - 1); setMonth(12); }
    else setMonth(month - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setYear(year + 1); setMonth(1); }
    else setMonth(month + 1);
  };

  const openEditor = (diff: Difficulty) => {
    const passages: string[] = [];
    for (let d = 1; d <= daysCount; d++) {
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const existing = monthPlans.find((p) => p.date === dateStr && p.difficulty === diff);
      passages.push(existing?.passage || "");
    }
    setEditPassages(passages);
    setEditDifficulty(diff);
  };

  const closeEditor = () => {
    setEditDifficulty(null);
    setEditPassages([]);
  };

  const handleAutoFill = () => {
    if (!editDifficulty) return;
    if (!window.confirm("빈 칸을 자동으로 채우시겠습니까?")) return;

    const chaptersPerDay = editDifficulty === "high" ? 5 : editDifficulty === "medium" ? 3 : 1;
    const newPassages = [...editPassages];
    let bookIdx = 0;
    let chapterIdx = 1;

    for (let i = 0; i < newPassages.length; i++) {
      if (newPassages[i].trim() !== "") continue;
      if (bookIdx >= BIBLE_BOOKS.length) break;

      const book = BIBLE_BOOKS[bookIdx];
      const startCh = chapterIdx;
      const endCh = Math.min(chapterIdx + chaptersPerDay - 1, book.chapters);

      if (startCh === endCh) {
        newPassages[i] = `${book.name} ${startCh}장`;
      } else {
        newPassages[i] = `${book.name} ${startCh}-${endCh}장`;
      }

      chapterIdx = endCh + 1;
      if (chapterIdx > book.chapters) {
        bookIdx++;
        chapterIdx = 1;
      }
    }

    setEditPassages(newPassages);
  };

  const handleSave = async () => {
    if (!editDifficulty) return;

    const otherPlans = plans.filter(
      (p) => !(p.yearMonth === yearMonth && p.difficulty === editDifficulty)
    );

    const newPlans: ReadingPlan[] = [];
    for (let d = 1; d <= daysCount; d++) {
      const passage = editPassages[d - 1]?.trim();
      if (!passage) continue;
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      newPlans.push({
        id: crypto.randomUUID(),
        date: dateStr,
        difficulty: editDifficulty,
        passage,
        yearMonth,
      });
    }

    await savePlans([...otherPlans, ...newPlans]);
    closeEditor();
  };

  const getDifficultyPlans = (diff: Difficulty) => {
    return monthPlans.filter((p) => p.difficulty === diff);
  };

  return (
    <div style={styles.container}>
      <div style={styles.navBar}>
        <button style={styles.backBtn} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} color={Colors.light.text} />
        </button>
        <span style={styles.navTitle}>읽기 계획 관리</span>
        <div style={{ width: 40 }} />
      </div>

      <div style={styles.monthSelector}>
        <button style={styles.arrowBtn} onClick={prevMonth}>
          <ChevronLeft size={20} color={Colors.light.tint} />
        </button>
        <span style={styles.monthLabel}>{year}년 {month}월</span>
        <button style={styles.arrowBtn} onClick={nextMonth}>
          <ChevronRight size={20} color={Colors.light.tint} />
        </button>
      </div>

      <div style={styles.content}>
        {difficulties.map((diff) => {
          const diffPlans = getDifficultyPlans(diff);
          const colors = DIFFICULTY_COLORS[diff];
          return (
            <div key={diff} style={styles.card}>
              <div style={styles.cardHeader}>
                <div style={styles.cardLeft}>
                  <span style={{ ...styles.badge, backgroundColor: colors.bg, color: colors.text }}>
                    {DIFFICULTY_LABELS[diff]}
                  </span>
                  <span style={styles.cardCount}>
                    {diffPlans.length} / {daysCount}일
                  </span>
                </div>
                <button style={styles.editBtn} onClick={() => openEditor(diff)}>
                  <Edit size={16} color={Colors.light.tint} />
                  <span style={styles.editText}>편집</span>
                </button>
              </div>
              {diffPlans.length > 0 && (
                <div style={styles.previewList}>
                  {diffPlans.slice(0, 5).map((p) => (
                    <div key={p.id} style={styles.previewItem}>
                      <span style={styles.previewDate}>{p.date.split("-")[2]}일</span>
                      <span style={styles.previewPassage}>{p.passage}</span>
                    </div>
                  ))}
                  {diffPlans.length > 5 && (
                    <span style={styles.moreText}>외 {diffPlans.length - 5}개...</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editDifficulty && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <button style={styles.modalCloseBtn} onClick={closeEditor}>
                <X size={22} color={Colors.light.text} />
              </button>
              <span style={{
                ...styles.badge,
                backgroundColor: DIFFICULTY_COLORS[editDifficulty].bg,
                color: DIFFICULTY_COLORS[editDifficulty].text,
              }}>
                {DIFFICULTY_LABELS[editDifficulty]}
              </span>
              <button style={styles.saveBtn} onClick={handleSave}>
                <Save size={16} color="#fff" />
                <span style={styles.saveBtnText}>저장</span>
              </button>
            </div>

            <button style={styles.autoFillBtn} onClick={handleAutoFill}>
              <Zap size={16} color={Colors.light.tint} />
              <span style={styles.autoFillText}>자동 채우기</span>
            </button>

            <div style={styles.daysList}>
              {Array.from({ length: daysCount }, (_, i) => i + 1).map((day) => (
                <div key={day} style={styles.dayRow}>
                  <span style={styles.dayLabel}>{day}일</span>
                  <input
                    style={styles.dayInput}
                    placeholder="예: 창세기 1-3장"
                    value={editPassages[day - 1] || ""}
                    onChange={(e) => {
                      const updated = [...editPassages];
                      updated[day - 1] = e.target.value;
                      setEditPassages(updated);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 480,
    margin: "0 auto",
    minHeight: "100vh",
    backgroundColor: Colors.light.background,
    fontFamily: "'Noto Sans KR', sans-serif",
  },
  navBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 12px",
    backgroundColor: Colors.light.card,
    borderBottom: `1px solid ${Colors.light.border}`,
    position: "sticky" as const,
    top: 0,
    zIndex: 100,
  },
  backBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 8,
    display: "flex",
    alignItems: "center",
  },
  navTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: Colors.light.text,
  },
  monthSelector: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: "16px 0",
  },
  arrowBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 8,
    display: "flex",
    alignItems: "center",
    borderRadius: 8,
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: 600,
    color: Colors.light.text,
    minWidth: 100,
    textAlign: "center" as const,
  },
  content: {
    padding: "0 16px 24px",
    display: "flex",
    flexDirection: "column" as const,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: 16,
    border: `1px solid ${Colors.light.border}`,
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLeft: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  badge: {
    fontSize: 13,
    fontWeight: 600,
    padding: "3px 10px",
    borderRadius: 20,
  },
  cardCount: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  editBtn: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "6px 10px",
    borderRadius: 8,
  },
  editText: {
    fontSize: 13,
    color: Colors.light.tint,
    fontWeight: 500,
  },
  previewList: {
    marginTop: 12,
    display: "flex",
    flexDirection: "column" as const,
    gap: 6,
  },
  previewItem: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  previewDate: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    minWidth: 32,
  },
  previewPassage: {
    fontSize: 13,
    color: Colors.light.text,
  },
  moreText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    position: "fixed" as const,
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.3)",
    zIndex: 999,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  modal: {
    position: "fixed" as const,
    inset: 0,
    backgroundColor: "#fff",
    zIndex: 1000,
    overflowY: "auto" as const,
    fontFamily: "'Noto Sans KR', sans-serif",
  },
  modalHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px",
    borderBottom: `1px solid ${Colors.light.border}`,
    position: "sticky" as const,
    top: 0,
    backgroundColor: "#fff",
    zIndex: 10,
  },
  modalCloseBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 6,
    display: "flex",
    alignItems: "center",
  },
  saveBtn: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.light.tint,
    border: "none",
    borderRadius: 8,
    padding: "8px 14px",
    cursor: "pointer",
  },
  saveBtnText: {
    fontSize: 14,
    color: "#fff",
    fontWeight: 600,
  },
  autoFillBtn: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    margin: "12px 16px",
    padding: "10px 16px",
    backgroundColor: Colors.light.tintLight,
    border: `1px solid ${Colors.light.tint}`,
    borderRadius: 10,
    cursor: "pointer",
    width: "calc(100% - 32px)",
    justifyContent: "center",
  },
  autoFillText: {
    fontSize: 14,
    fontWeight: 600,
    color: Colors.light.tint,
  },
  daysList: {
    padding: "8px 16px 32px",
    display: "flex",
    flexDirection: "column" as const,
    gap: 8,
  },
  dayRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: 500,
    color: Colors.light.textSecondary,
    minWidth: 36,
    textAlign: "right" as const,
  },
  dayInput: {
    flex: 1,
    padding: "10px 12px",
    fontSize: 14,
    border: `1px solid ${Colors.light.border}`,
    borderRadius: 8,
    outline: "none",
    fontFamily: "'Noto Sans KR', sans-serif",
  },
};
