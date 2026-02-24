import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Book, UserPlus, LogIn, User, GraduationCap, Shield, Check, AlertCircle, Plus, Users } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import type { UserRole } from "../lib/bible-data";

const ROLES: { key: UserRole; label: string; desc: string }[] = [
  { key: "student", label: "학생", desc: "매일 할당된 범위를 읽고 체크합니다" },
  { key: "teacher", label: "교사", desc: "반 학생들의 읽기 현황을 확인합니다" },
  { key: "admin", label: "관리자", desc: "읽기 계획을 설정하고 전체를 관리합니다" },
];

const FONT = "'Noto Sans KR', sans-serif";

function getRoleIcon(key: UserRole, color: string, size: number) {
  if (key === "student") return <GraduationCap size={size} color={color} />;
  if (key === "teacher") return <Users size={size} color={color} />;
  return <Shield size={size} color={color} />;
}

export default function Setup() {
  const navigate = useNavigate();
  const { setupUser, loginUser, classes, addClass, allUsers } = useApp();

  const [mode, setMode] = useState<"choice" | "login" | "register">("choice");
  const [step, setStep] = useState(0);

  const [name, setName] = useState("");
  const [personalId, setPersonalId] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [newClassName, setNewClassName] = useState("");

  const [loginPersonalId, setLoginPersonalId] = useState("");
  const [loginName, setLoginName] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePersonalIdChange = (val: string) => {
    setPersonalId(val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
  };

  const handleLoginPersonalIdChange = (val: string) => {
    setLoginPersonalId(val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
  };

  const isPersonalIdValid = personalId.length >= 3 && personalId.length <= 6;
  const isPersonalIdUnique = !allUsers.some((u) => u.personalId === personalId);

  const handleLogin = async () => {
    if (!loginPersonalId.trim() || !loginName.trim()) {
      setError("개인 ID와 이름을 모두 입력해주세요.");
      return;
    }
    setLoading(true);
    try {
      await loginUser(loginPersonalId.trim(), loginName.trim());
      navigate("/");
    } catch (e: any) {
      setError(e?.message || "로그인에 실패했습니다. 정보를 확인해주세요.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterNext = () => {
    if (step === 0) {
      if (!name.trim()) {
        setError("이름을 입력해주세요.");
        return;
      }
      if (!isPersonalIdValid) {
        setError("개인 ID는 3~6자의 영문 대문자/숫자만 가능합니다.");
        return;
      }
      if (!isPersonalIdUnique) {
        setError("이미 사용 중인 개인 ID입니다. 다른 ID를 입력해주세요.");
        return;
      }
      setStep(1);
    } else if (step === 1) {
      if (role === "admin") {
        handleRegisterSubmit("admin", "");
      } else {
        setStep(2);
      }
    }
  };

  const handleRegisterSubmit = async (finalRole?: UserRole, finalClassId?: string) => {
    const r = finalRole || role;
    const c = finalClassId ?? selectedClassId;
    if (r !== "admin" && !c) {
      setError("반을 선택해주세요.");
      return;
    }
    setLoading(true);
    try {
      await setupUser(name.trim(), r, r === "admin" ? "" : c, personalId.trim());
      navigate("/");
    } catch (e: any) {
      setError(e?.message || "등록에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    try {
      await addClass(newClassName.trim());
      setNewClassName("");
    } catch (e: any) {
      setError(e?.message || "반 추가에 실패했습니다.");
    }
  };

  const handleBack = () => {
    if (mode === "login" || (mode === "register" && step === 0)) {
      setMode("choice");
      setStep(0);
      setName("");
      setPersonalId("");
      setLoginPersonalId("");
      setLoginName("");
      setRole("student");
      setSelectedClassId("");
    } else if (mode === "register" && step > 0) {
      setStep(step - 1);
    }
  };

  const styles = {
    container: {
      maxWidth: 480,
      margin: "0 auto",
      minHeight: "100vh",
      background: Colors.light.background,
      fontFamily: FONT,
      position: "relative" as const,
      display: "flex",
      flexDirection: "column" as const,
    },
    header: {
      display: "flex",
      alignItems: "center",
      padding: "16px 20px",
      gap: 12,
    },
    backButton: {
      background: "none",
      border: "none",
      cursor: "pointer",
      padding: 8,
      borderRadius: 8,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 600,
      color: Colors.light.text,
      fontFamily: FONT,
    },
    content: {
      flex: 1,
      padding: "0 24px 24px",
      display: "flex",
      flexDirection: "column" as const,
    },
    choiceContainer: {
      flex: 1,
      display: "flex",
      flexDirection: "column" as const,
      justifyContent: "center",
      alignItems: "center",
      gap: 24,
      padding: "40px 0",
    },
    appIcon: {
      width: 80,
      height: 80,
      borderRadius: 20,
      background: `linear-gradient(135deg, ${Colors.light.tint}, ${Colors.light.tint}dd)`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
      boxShadow: `0 8px 24px ${Colors.light.tint}33`,
    },
    appTitle: {
      fontSize: 28,
      fontWeight: 700,
      color: Colors.light.text,
      fontFamily: FONT,
      marginBottom: 4,
    },
    appSubtitle: {
      fontSize: 14,
      color: Colors.light.textSecondary,
      fontFamily: FONT,
      marginBottom: 24,
    },
    choiceCard: {
      width: "100%",
      maxWidth: 360,
      background: Colors.light.card,
      borderRadius: 16,
      padding: "24px 20px",
      border: `1px solid ${Colors.light.border}`,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: 16,
      transition: "all 0.2s ease",
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    },
    choiceIconWrap: {
      width: 48,
      height: 48,
      borderRadius: 12,
      background: Colors.light.tintLight,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    choiceTextWrap: {
      flex: 1,
    },
    choiceLabel: {
      fontSize: 16,
      fontWeight: 600,
      color: Colors.light.text,
      fontFamily: FONT,
      marginBottom: 4,
    },
    choiceDesc: {
      fontSize: 13,
      color: Colors.light.textSecondary,
      fontFamily: FONT,
    },
    formGroup: {
      marginBottom: 20,
    },
    label: {
      fontSize: 14,
      fontWeight: 500,
      color: Colors.light.text,
      fontFamily: FONT,
      marginBottom: 8,
      display: "block",
    },
    input: {
      width: "100%",
      padding: "12px 16px",
      fontSize: 15,
      fontFamily: FONT,
      border: `1px solid ${Colors.light.border}`,
      borderRadius: 12,
      outline: "none",
      background: Colors.light.card,
      color: Colors.light.text,
      boxSizing: "border-box" as const,
      transition: "border-color 0.2s",
    },
    inputHint: {
      fontSize: 12,
      color: Colors.light.textSecondary,
      fontFamily: FONT,
      marginTop: 6,
    },
    inputError: {
      fontSize: 12,
      color: Colors.light.danger,
      fontFamily: FONT,
      marginTop: 6,
    },
    primaryButton: {
      width: "100%",
      padding: "14px 24px",
      fontSize: 16,
      fontWeight: 600,
      fontFamily: FONT,
      color: "#fff",
      background: Colors.light.tint,
      border: "none",
      borderRadius: 12,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      transition: "opacity 0.2s",
    },
    primaryButtonDisabled: {
      opacity: 0.5,
      cursor: "not-allowed",
    },
    stepIndicator: {
      display: "flex",
      justifyContent: "center",
      gap: 8,
      marginBottom: 32,
    },
    stepDot: (active: boolean) => ({
      width: active ? 24 : 8,
      height: 8,
      borderRadius: 4,
      background: active ? Colors.light.tint : Colors.light.border,
      transition: "all 0.3s ease",
    }),
    roleCard: (selected: boolean) => ({
      background: selected ? Colors.light.tintLight : Colors.light.card,
      border: `2px solid ${selected ? Colors.light.tint : Colors.light.border}`,
      borderRadius: 16,
      padding: "20px 16px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: 16,
      marginBottom: 12,
      transition: "all 0.2s ease",
    }),
    roleIconWrap: (selected: boolean) => ({
      width: 48,
      height: 48,
      borderRadius: 12,
      background: selected ? Colors.light.tint : Colors.light.tintLight,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }),
    roleLabel: {
      fontSize: 16,
      fontWeight: 600,
      color: Colors.light.text,
      fontFamily: FONT,
    },
    roleDesc: {
      fontSize: 13,
      color: Colors.light.textSecondary,
      fontFamily: FONT,
      marginTop: 2,
    },
    roleCheck: {
      marginLeft: "auto",
      flexShrink: 0,
    },
    classItem: (selected: boolean) => ({
      background: selected ? Colors.light.tintLight : Colors.light.card,
      border: `2px solid ${selected ? Colors.light.tint : Colors.light.border}`,
      borderRadius: 12,
      padding: "14px 16px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
      transition: "all 0.2s ease",
    }),
    className: {
      fontSize: 15,
      fontWeight: 500,
      color: Colors.light.text,
      fontFamily: FONT,
    },
    addClassRow: {
      display: "flex",
      gap: 8,
      marginTop: 16,
      marginBottom: 20,
    },
    addClassInput: {
      flex: 1,
      padding: "10px 14px",
      fontSize: 14,
      fontFamily: FONT,
      border: `1px solid ${Colors.light.border}`,
      borderRadius: 10,
      outline: "none",
      background: Colors.light.card,
      color: Colors.light.text,
      boxSizing: "border-box" as const,
    },
    addClassButton: {
      padding: "10px 14px",
      background: Colors.light.tint,
      color: "#fff",
      border: "none",
      borderRadius: 10,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 700,
      color: Colors.light.text,
      fontFamily: FONT,
      marginBottom: 8,
    },
    sectionDesc: {
      fontSize: 14,
      color: Colors.light.textSecondary,
      fontFamily: FONT,
      marginBottom: 24,
    },
    modalOverlay: {
      position: "fixed" as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0,0,0,0.4)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1000,
      padding: 24,
    },
    modalContent: {
      background: Colors.light.card,
      borderRadius: 16,
      padding: "24px 20px",
      maxWidth: 340,
      width: "100%",
      textAlign: "center" as const,
      boxShadow: "0 16px 48px rgba(0,0,0,0.15)",
    },
    modalIcon: {
      marginBottom: 12,
    },
    modalText: {
      fontSize: 15,
      color: Colors.light.text,
      fontFamily: FONT,
      lineHeight: 1.5,
      marginBottom: 20,
    },
    modalButton: {
      padding: "10px 24px",
      fontSize: 14,
      fontWeight: 600,
      fontFamily: FONT,
      color: "#fff",
      background: Colors.light.tint,
      border: "none",
      borderRadius: 10,
      cursor: "pointer",
    },
    emptyState: {
      textAlign: "center" as const,
      padding: "32px 16px",
      color: Colors.light.textSecondary,
      fontSize: 14,
      fontFamily: FONT,
    },
  };

  const totalSteps = role === "admin" ? 2 : 3;

  const renderChoice = () => (
    <div style={styles.choiceContainer}>
      <div style={styles.appIcon}>
        <Book size={36} color="#fff" />
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={styles.appTitle}>말씀의 길, 바이블로</div>
        <div style={styles.appSubtitle}>매일의 말씀 읽기를 함께합니다</div>
      </div>
      <div
        style={styles.choiceCard}
        onClick={() => setMode("register")}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)";
        }}
      >
        <div style={styles.choiceIconWrap}>
          <UserPlus size={22} color={Colors.light.tint} />
        </div>
        <div style={styles.choiceTextWrap}>
          <div style={styles.choiceLabel}>처음 사용합니다</div>
          <div style={styles.choiceDesc}>새 계정을 만들고 시작합니다</div>
        </div>
        <ChevronRight size={20} color={Colors.light.textSecondary} />
      </div>
      <div
        style={styles.choiceCard}
        onClick={() => setMode("login")}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)";
        }}
      >
        <div style={styles.choiceIconWrap}>
          <LogIn size={22} color={Colors.light.tint} />
        </div>
        <div style={styles.choiceTextWrap}>
          <div style={styles.choiceLabel}>이미 계정이 있습니다</div>
          <div style={styles.choiceDesc}>기존 계정으로 로그인합니다</div>
        </div>
        <ChevronRight size={20} color={Colors.light.textSecondary} />
      </div>
    </div>
  );

  const renderLogin = () => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" as const }}>
      <div style={{ marginTop: 8, marginBottom: 32 }}>
        <div style={styles.sectionTitle}>로그인</div>
        <div style={styles.sectionDesc}>등록된 개인 ID와 이름을 입력해주세요</div>
      </div>
      <div style={styles.formGroup}>
        <label style={styles.label}>개인 ID</label>
        <input
          style={styles.input}
          value={loginPersonalId}
          onChange={(e) => handleLoginPersonalIdChange(e.target.value)}
          placeholder="영문 대문자/숫자 3~6자"
          maxLength={6}
          onFocus={(e) => (e.target.style.borderColor = Colors.light.tint)}
          onBlur={(e) => (e.target.style.borderColor = Colors.light.border)}
        />
      </div>
      <div style={styles.formGroup}>
        <label style={styles.label}>이름</label>
        <input
          style={styles.input}
          value={loginName}
          onChange={(e) => setLoginName(e.target.value)}
          placeholder="이름을 입력하세요"
          onFocus={(e) => (e.target.style.borderColor = Colors.light.tint)}
          onBlur={(e) => (e.target.style.borderColor = Colors.light.border)}
        />
      </div>
      <div style={{ marginTop: "auto", paddingTop: 24 }}>
        <button
          style={{
            ...styles.primaryButton,
            ...(loading || !loginPersonalId.trim() || !loginName.trim() ? styles.primaryButtonDisabled : {}),
          }}
          disabled={loading || !loginPersonalId.trim() || !loginName.trim()}
          onClick={handleLogin}
        >
          {loading ? "로그인 중..." : "로그인"}
          {!loading && <LogIn size={18} />}
        </button>
      </div>
    </div>
  );

  const renderRegisterStep0 = () => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" as const }}>
      <div style={styles.stepIndicator}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} style={styles.stepDot(i === 0)} />
        ))}
      </div>
      <div style={{ marginBottom: 32 }}>
        <div style={styles.sectionTitle}>기본 정보</div>
        <div style={styles.sectionDesc}>이름과 개인 ID를 설정합니다</div>
      </div>
      <div style={styles.formGroup}>
        <label style={styles.label}>
          <User size={14} style={{ marginRight: 6, verticalAlign: "middle" }} />
          이름
        </label>
        <input
          style={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="이름을 입력하세요"
          onFocus={(e) => (e.target.style.borderColor = Colors.light.tint)}
          onBlur={(e) => (e.target.style.borderColor = Colors.light.border)}
        />
      </div>
      <div style={styles.formGroup}>
        <label style={styles.label}>개인 ID</label>
        <input
          style={styles.input}
          value={personalId}
          onChange={(e) => handlePersonalIdChange(e.target.value)}
          placeholder="영문 대문자/숫자 3~6자"
          maxLength={6}
          onFocus={(e) => (e.target.style.borderColor = Colors.light.tint)}
          onBlur={(e) => (e.target.style.borderColor = Colors.light.border)}
        />
        {personalId && !isPersonalIdValid && (
          <div style={styles.inputError}>3~6자의 영문 대문자/숫자만 가능합니다</div>
        )}
        {personalId && isPersonalIdValid && !isPersonalIdUnique && (
          <div style={styles.inputError}>이미 사용 중인 ID입니다</div>
        )}
        {personalId && isPersonalIdValid && isPersonalIdUnique && (
          <div style={{ ...styles.inputHint, color: Colors.light.success }}>
            <Check size={12} style={{ marginRight: 4, verticalAlign: "middle" }} />
            사용 가능한 ID입니다
          </div>
        )}
      </div>
      <div style={{ marginTop: "auto", paddingTop: 24 }}>
        <button
          style={{
            ...styles.primaryButton,
            ...(!(name.trim() && isPersonalIdValid && isPersonalIdUnique) ? styles.primaryButtonDisabled : {}),
          }}
          disabled={!(name.trim() && isPersonalIdValid && isPersonalIdUnique)}
          onClick={handleRegisterNext}
        >
          다음
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );

  const renderRegisterStep1 = () => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" as const }}>
      <div style={styles.stepIndicator}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} style={styles.stepDot(i === 1)} />
        ))}
      </div>
      <div style={{ marginBottom: 24 }}>
        <div style={styles.sectionTitle}>역할 선택</div>
        <div style={styles.sectionDesc}>사용할 역할을 선택해주세요</div>
      </div>
      {ROLES.map((r) => (
        <div
          key={r.key}
          style={styles.roleCard(role === r.key)}
          onClick={() => setRole(r.key)}
        >
          <div style={styles.roleIconWrap(role === r.key)}>
            {getRoleIcon(r.key, role === r.key ? "#fff" : Colors.light.tint, 22)}
          </div>
          <div style={{ flex: 1 }}>
            <div style={styles.roleLabel}>{r.label}</div>
            <div style={styles.roleDesc}>{r.desc}</div>
          </div>
          {role === r.key && (
            <div style={styles.roleCheck}>
              <Check size={20} color={Colors.light.tint} />
            </div>
          )}
        </div>
      ))}
      <div style={{ marginTop: "auto", paddingTop: 24 }}>
        <button
          style={styles.primaryButton}
          onClick={handleRegisterNext}
        >
          {role === "admin" ? "완료" : "다음"}
          {role === "admin" ? <Check size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>
    </div>
  );

  const renderRegisterStep2 = () => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" as const }}>
      <div style={styles.stepIndicator}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} style={styles.stepDot(i === 2)} />
        ))}
      </div>
      <div style={{ marginBottom: 24 }}>
        <div style={styles.sectionTitle}>반 선택</div>
        <div style={styles.sectionDesc}>
          {role === "teacher" ? "담당할 반을 선택하거나 새로 만드세요" : "소속 반을 선택해주세요"}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto" as const }}>
        {classes.length === 0 && (
          <div style={styles.emptyState}>
            등록된 반이 없습니다.
            {role === "teacher" && " 아래에서 새 반을 추가하세요."}
          </div>
        )}
        {classes.map((c) => (
          <div
            key={c.id}
            style={styles.classItem(selectedClassId === c.id)}
            onClick={() => setSelectedClassId(c.id)}
          >
            <span style={styles.className}>{c.name}</span>
            {selectedClassId === c.id && <Check size={18} color={Colors.light.tint} />}
          </div>
        ))}
        {role === "teacher" && (
          <div style={styles.addClassRow}>
            <input
              style={styles.addClassInput}
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="새 반 이름"
              onFocus={(e) => (e.target.style.borderColor = Colors.light.tint)}
              onBlur={(e) => (e.target.style.borderColor = Colors.light.border)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddClass();
              }}
            />
            <button style={styles.addClassButton} onClick={handleAddClass}>
              <Plus size={18} />
            </button>
          </div>
        )}
      </div>
      <div style={{ paddingTop: 24 }}>
        <button
          style={{
            ...styles.primaryButton,
            ...(!selectedClassId ? styles.primaryButtonDisabled : {}),
          }}
          disabled={!selectedClassId || loading}
          onClick={() => handleRegisterSubmit()}
        >
          {loading ? "등록 중..." : "완료"}
          {!loading && <Check size={18} />}
        </button>
      </div>
    </div>
  );

  return (
    <div style={styles.container}>
      {mode !== "choice" && (
        <div style={styles.header}>
          <button style={styles.backButton} onClick={handleBack}>
            <ChevronLeft size={24} color={Colors.light.text} />
          </button>
          <span style={styles.headerTitle}>
            {mode === "login" ? "로그인" : step === 0 ? "회원가입" : step === 1 ? "역할 선택" : "반 선택"}
          </span>
        </div>
      )}
      <div style={styles.content}>
        {mode === "choice" && renderChoice()}
        {mode === "login" && renderLogin()}
        {mode === "register" && step === 0 && renderRegisterStep0()}
        {mode === "register" && step === 1 && renderRegisterStep1()}
        {mode === "register" && step === 2 && renderRegisterStep2()}
      </div>
      {error && (
        <div style={styles.modalOverlay} onClick={() => setError("")}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalIcon}>
              <AlertCircle size={40} color={Colors.light.danger} />
            </div>
            <div style={styles.modalText}>{error}</div>
            <button style={styles.modalButton} onClick={() => setError("")}>
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}