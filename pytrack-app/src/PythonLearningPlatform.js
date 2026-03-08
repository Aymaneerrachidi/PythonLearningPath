import { useState, useEffect, useCallback } from "react";

const TOPICS = [
  "Variables & Data Types", "Control Flow", "Functions", "Lists & Tuples",
  "Dictionaries & Sets", "Loops", "OOP", "File I/O", "Modules & Packages",
  "Error Handling", "List Comprehensions", "Decorators", "Generators",
  "APIs & Requests", "Data Science Basics"
];

const RESOURCES_DEFAULT = [
  { id: 1, title: "Python.org Official Docs", url: "https://docs.python.org/3/", type: "docs", saved: true },
  { id: 2, title: "Automate the Boring Stuff", url: "https://automatetheboringstuff.com/", type: "book", saved: true },
  { id: 3, title: "CS50P – Python by Harvard", url: "https://cs50.harvard.edu/python/", type: "course", saved: true },
  { id: 4, title: "Real Python Tutorials", url: "https://realpython.com/", type: "website", saved: true },
];

const ACHIEVEMENTS = [
  { id: "first_course", icon: "🎯", title: "First Step", desc: "Add your first course" },
  { id: "five_courses", icon: "📚", title: "Bookworm", desc: "Add 5 courses" },
  { id: "first_complete", icon: "✅", title: "Done Deal", desc: "Complete a course" },
  { id: "streak_3", icon: "🔥", title: "On Fire", desc: "3-day streak" },
  { id: "streak_7", icon: "⚡", title: "Week Warrior", desc: "7-day streak" },
  { id: "xp_100", icon: "💎", title: "Century Club", desc: "Earn 100 XP" },
  { id: "resource_5", icon: "🔗", title: "Researcher", desc: "Save 5 resources" },
  { id: "topic_master", icon: "🏆", title: "Topic Master", desc: "Master a Python topic" },
];

const TYPE_COLORS = {
  course: { bg: "#1a3a2a", text: "#4ade80", border: "#22c55e" },
  book: { bg: "#2a1a3a", text: "#c084fc", border: "#a855f7" },
  video: { bg: "#3a1a1a", text: "#f87171", border: "#ef4444" },
  docs: { bg: "#1a2a3a", text: "#60a5fa", border: "#3b82f6" },
  website: { bg: "#2a2a1a", text: "#facc15", border: "#eab308" },
  article: { bg: "#1a3a3a", text: "#34d399", border: "#10b981" },
};

const STATUS_STYLE = {
  "Not Started": { bg: "#1e1e2e", text: "#6b7280", dot: "#374151" },
  "In Progress": { bg: "#1a2a3a", text: "#60a5fa", dot: "#3b82f6" },
  "Completed": { bg: "#1a3a2a", text: "#4ade80", dot: "#22c55e" },
  "Paused": { bg: "#2a2a1a", text: "#facc15", dot: "#eab308" },
};

const defaultState = {
  courses: [],
  resources: RESOURCES_DEFAULT,
  topicProgress: {},
  xp: 0,
  streak: 0,
  lastVisit: null,
  totalSessions: 0,
  achievements: [],
  dailyGoalMinutes: 30,
  todayMinutes: 0,
  notifications: [],
  notes: {},
  nextId: 10,
};

export default function PythonLearningPlatform() {
  const [state, setState] = useState(defaultState);
  const [tab, setTab] = useState("dashboard");
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showAddResource, setShowAddResource] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [newCourse, setNewCourse] = useState({ title: "", platform: "", url: "", status: "Not Started", topic: TOPICS[0], priority: "Medium", notes: "" });
  const [newResource, setNewResource] = useState({ title: "", url: "", type: "website" });
  const [toast, setToast] = useState(null);
  const [showGoalInput, setShowGoalInput] = useState(false);
  const [sessionMinutes, setSessionMinutes] = useState("");
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState(null);

  // Load from storage
  useEffect(() => {
    const load = async () => {
      try {
        const r = await window.storage.get("pylearn_state");
        if (r) {
          const saved = JSON.parse(r.value);
          // Check & update streak
          const today = new Date().toDateString();
          const last = saved.lastVisit;
          let streak = saved.streak || 0;
          if (last !== today) {
            const yesterday = new Date(Date.now() - 86400000).toDateString();
            streak = last === yesterday ? streak + 1 : 1;
          }
          setState({ ...defaultState, ...saved, streak, lastVisit: today, totalSessions: (saved.totalSessions || 0) + 1 });
        } else {
          const today = new Date().toDateString();
          setState(s => ({ ...s, lastVisit: today, streak: 1 }));
        }
      } catch { setState(s => ({ ...s, lastVisit: new Date().toDateString() })); }
    };
    load();
  }, []);

  const save = useCallback(async (newState) => {
    try { await window.storage.set("pylearn_state", JSON.stringify(newState)); } catch {}
  }, []);

  const updateState = useCallback((updater) => {
    setState(prev => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      save(next);
      return next;
    });
  }, [save]);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const addXP = (amount, reason) => {
    updateState(s => {
      const newXP = (s.xp || 0) + amount;
      const newNotifs = [{ id: Date.now(), msg: `+${amount} XP — ${reason}`, time: new Date().toLocaleTimeString() }, ...(s.notifications || []).slice(0, 9)];
      return { ...s, xp: newXP, notifications: newNotifs };
    });
    showToast(`+${amount} XP! ${reason}`, "xp");
  };

  const checkAchievements = (s) => {
    const earned = [];
    const a = s.achievements || [];
    if (s.courses.length >= 1 && !a.includes("first_course")) earned.push("first_course");
    if (s.courses.length >= 5 && !a.includes("five_courses")) earned.push("five_courses");
    if (s.courses.filter(c => c.status === "Completed").length >= 1 && !a.includes("first_complete")) earned.push("first_complete");
    if ((s.streak || 0) >= 3 && !a.includes("streak_3")) earned.push("streak_3");
    if ((s.streak || 0) >= 7 && !a.includes("streak_7")) earned.push("streak_7");
    if ((s.xp || 0) >= 100 && !a.includes("xp_100")) earned.push("xp_100");
    if (s.resources.length >= 5 && !a.includes("resource_5")) earned.push("resource_5");
    const mastered = Object.values(s.topicProgress || {}).filter(v => v >= 100).length;
    if (mastered >= 1 && !a.includes("topic_master")) earned.push("topic_master");
    return earned;
  };

  const addCourse = () => {
    if (!newCourse.title.trim()) return;
    updateState(s => {
      const course = { ...newCourse, id: s.nextId, createdAt: new Date().toLocaleDateString(), progress: 0 };
      const updated = { ...s, courses: [...s.courses, course], nextId: s.nextId + 1 };
      const newAch = checkAchievements(updated);
      if (newAch.length) updated.achievements = [...(s.achievements || []), ...newAch];
      return updated;
    });
    addXP(10, "Added new course");
    setNewCourse({ title: "", platform: "", url: "", status: "Not Started", topic: TOPICS[0], priority: "Medium", notes: "" });
    setShowAddCourse(false);
  };

  const updateCourseStatus = (id, status) => {
    updateState(s => {
      const courses = s.courses.map(c => c.id === id ? { ...c, status, completedAt: status === "Completed" ? new Date().toLocaleDateString() : c.completedAt } : c);
      const updated = { ...s, courses };
      const newAch = checkAchievements(updated);
      if (newAch.length) updated.achievements = [...(s.achievements || []), ...newAch];
      return updated;
    });
    if (status === "Completed") addXP(50, "Completed a course! 🎉");
    else if (status === "In Progress") addXP(5, "Started a course");
  };

  const deleteCourse = (id) => {
    updateState(s => ({ ...s, courses: s.courses.filter(c => c.id !== id) }));
    setSelectedCourse(null);
    showToast("Course removed", "info");
  };

  const addResource = () => {
    if (!newResource.title.trim()) return;
    updateState(s => {
      const res = { ...newResource, id: s.nextId, saved: true };
      const updated = { ...s, resources: [...s.resources, res], nextId: s.nextId + 1 };
      const newAch = checkAchievements(updated);
      if (newAch.length) updated.achievements = [...(s.achievements || []), ...newAch];
      return updated;
    });
    addXP(5, "Saved a resource");
    setNewResource({ title: "", url: "", type: "website" });
    setShowAddResource(false);
  };

  const logSession = () => {
    const mins = parseInt(sessionMinutes);
    if (!mins || mins <= 0) return;
    updateState(s => {
      const today = s.todayMinutes + mins;
      const notifs = [{ id: Date.now(), msg: `Logged ${mins} min study session`, time: new Date().toLocaleTimeString() }, ...(s.notifications || []).slice(0, 9)];
      return { ...s, todayMinutes: today, notifications: notifs };
    });
    addXP(Math.floor(mins / 10) * 5, `${mins} min study session`);
    setSessionMinutes("");
    setShowGoalInput(false);
  };

  const updateTopicProgress = (topic, value) => {
    updateState(s => {
      const tp = { ...s.topicProgress, [topic]: Math.min(100, Math.max(0, value)) };
      const updated = { ...s, topicProgress: tp };
      const newAch = checkAchievements(updated);
      if (newAch.length) updated.achievements = [...(s.achievements || []), ...newAch];
      return updated;
    });
  };

  const level = Math.floor(state.xp / 100) + 1;
  const xpInLevel = state.xp % 100;
  const completedCourses = state.courses.filter(c => c.status === "Completed").length;
  const inProgressCourses = state.courses.filter(c => c.status === "In Progress").length;
  const avgTopicProgress = Object.values(state.topicProgress || {}).length
    ? Math.round(Object.values(state.topicProgress).reduce((a, b) => a + b, 0) / Object.values(state.topicProgress).length)
    : 0;

  const styles = {
    app: { background: "#0a0a0f", minHeight: "100vh", fontFamily: "'Fira Code', 'Courier New', monospace", color: "#e2e8f0" },
    header: { background: "linear-gradient(135deg, #0d1117 0%, #161b22 100%)", borderBottom: "1px solid #21262d", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64, position: "sticky", top: 0, zIndex: 100 },
    logo: { display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: 700, color: "#58d68d" },
    nav: { display: "flex", gap: 4, background: "#161b22", borderRadius: 10, padding: 4, border: "1px solid #21262d" },
    navBtn: (active) => ({ padding: "7px 16px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s", background: active ? "#238636" : "transparent", color: active ? "#fff" : "#8b949e" }),
    headerRight: { display: "flex", alignItems: "center", gap: 16 },
    statPill: { display: "flex", alignItems: "center", gap: 6, background: "#161b22", border: "1px solid #21262d", borderRadius: 20, padding: "5px 12px", fontSize: 13, color: "#e2e8f0" },
    content: { maxWidth: 1100, margin: "0 auto", padding: "28px 20px" },
    grid: (cols) => ({ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 }),
    card: { background: "#161b22", border: "1px solid #21262d", borderRadius: 12, padding: 20, transition: "border-color 0.2s" },
    cardGreen: { background: "linear-gradient(135deg, #0d2818, #0f3a1f)", border: "1px solid #238636", borderRadius: 12, padding: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 700, marginBottom: 16, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 8 },
    btn: (color = "#238636") => ({ background: color, color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s" }),
    btnOutline: { background: "transparent", color: "#58d68d", border: "1px solid #238636", borderRadius: 8, padding: "7px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 },
    input: { background: "#0d1117", border: "1px solid #30363d", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, width: "100%", outline: "none", fontFamily: "inherit" },
    select: { background: "#0d1117", border: "1px solid #30363d", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, outline: "none", fontFamily: "inherit" },
    tag: (color) => ({ background: color + "22", color: color, border: `1px solid ${color}44`, borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600 }),
    progressBar: (pct, color = "#238636") => ({ height: 6, background: "#21262d", borderRadius: 3, overflow: "hidden", position: "relative" }),
    modal: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" },
    modalBox: { background: "#161b22", border: "1px solid #30363d", borderRadius: 16, padding: 28, width: 460, maxWidth: "90vw", maxHeight: "85vh", overflowY: "auto" },
  };

  const ProgressFill = ({ pct, color = "#238636", height = 6 }) => (
    <div style={{ height, background: "#21262d", borderRadius: height / 2, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${Math.min(100, pct)}%`, background: color, borderRadius: height / 2, transition: "width 0.5s ease" }} />
    </div>
  );

  const StatCard = ({ icon, label, value, sub, color = "#58d68d" }) => (
    <div style={{ ...styles.card, textAlign: "center" }}>
      <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "#8b949e", marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "#4ade80", marginTop: 4 }}>{sub}</div>}
    </div>
  );

  return (
    <div style={styles.app}>
      {/* TOAST */}
      {toast && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 9999, background: toast.type === "xp" ? "#1a3a2a" : toast.type === "info" ? "#1a2a3a" : "#1a3a2a", border: `1px solid ${toast.type === "xp" ? "#238636" : "#30363d"}`, borderRadius: 10, padding: "12px 20px", fontSize: 14, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
          {toast.type === "xp" ? "✨" : "ℹ️"} {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <span style={{ fontSize: 26 }}>🐍</span>
          <span>PyTrack</span>
          <span style={{ fontSize: 11, color: "#4d8456", marginLeft: 4 }}>v1.0</span>
        </div>
        <nav style={styles.nav}>
          {[["dashboard","📊 Dashboard"],["courses","📚 Courses"],["resources","🔗 Resources"],["topics","🗺️ Roadmap"],["achievements","🏆 Achievements"]].map(([id, label]) => (
            <button key={id} style={styles.navBtn(tab === id)} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
        <div style={styles.headerRight}>
          <div style={styles.statPill}>🔥 {state.streak} day{state.streak !== 1 ? "s" : ""}</div>
          <div style={styles.statPill}>⭐ Lvl {level}</div>
          <div style={{ ...styles.statPill, color: "#facc15" }}>💎 {state.xp} XP</div>
        </div>
      </header>

      <main style={styles.content}>
        {/* ═══════════════ DASHBOARD ═══════════════ */}
        {tab === "dashboard" && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, color: "#58d68d", margin: 0 }}>Welcome back! 👋</h1>
              <p style={{ color: "#8b949e", marginTop: 6, fontSize: 14 }}>You're on a <strong style={{ color: "#f97316" }}>{state.streak}-day streak</strong> — keep it going!</p>
            </div>

            {/* Stats row */}
            <div style={styles.grid(5)}>
              <StatCard icon="📚" label="Total Courses" value={state.courses.length} color="#60a5fa" />
              <StatCard icon="✅" label="Completed" value={completedCourses} color="#4ade80" />
              <StatCard icon="⏳" label="In Progress" value={inProgressCourses} color="#facc15" />
              <StatCard icon="💎" label="Total XP" value={state.xp} sub={`Level ${level}`} color="#c084fc" />
              <StatCard icon="🗺️" label="Topics Progress" value={`${avgTopicProgress}%`} color="#f97316" />
            </div>

            {/* Level progress */}
            <div style={{ ...styles.card, marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontWeight: 700 }}>Level {level} → {level + 1}</span>
                <span style={{ color: "#8b949e", fontSize: 13 }}>{xpInLevel}/100 XP</span>
              </div>
              <ProgressFill pct={xpInLevel} color="#c084fc" height={10} />
              <div style={{ fontSize: 12, color: "#8b949e", marginTop: 6 }}>{100 - xpInLevel} XP until next level</div>
            </div>

            {/* Daily goal */}
            <div style={{ ...styles.cardGreen, marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>🎯 Daily Study Goal</div>
                  <div style={{ color: "#8b949e", fontSize: 13 }}>{state.todayMinutes}/{state.dailyGoalMinutes} minutes today</div>
                </div>
                <button style={styles.btn()} onClick={() => setShowGoalInput(true)}>+ Log Session</button>
              </div>
              <ProgressFill pct={(state.todayMinutes / state.dailyGoalMinutes) * 100} color="#4ade80" height={12} />
              {state.todayMinutes >= state.dailyGoalMinutes && (
                <div style={{ marginTop: 8, color: "#4ade80", fontSize: 13, fontWeight: 600 }}>🎉 Daily goal achieved!</div>
              )}
            </div>

            {/* Recent courses */}
            <div style={{ marginTop: 24 }}>
              <div style={styles.sectionTitle}>📚 Recent Courses
                <button style={{ ...styles.btnOutline, marginLeft: "auto", fontSize: 12 }} onClick={() => setTab("courses")}>View All</button>
              </div>
              {state.courses.length === 0 ? (
                <div style={{ ...styles.card, textAlign: "center", padding: 40 }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
                  <div style={{ color: "#8b949e" }}>No courses yet. Add your first one!</div>
                  <button style={{ ...styles.btn(), marginTop: 16 }} onClick={() => { setTab("courses"); setShowAddCourse(true); }}>+ Add First Course</button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {state.courses.slice(-3).reverse().map(course => (
                    <div key={course.id} style={{ ...styles.card, display: "flex", alignItems: "center", gap: 16, cursor: "pointer" }} onClick={() => { setSelectedCourse(course); setTab("courses"); }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700 }}>{course.title}</div>
                        <div style={{ fontSize: 12, color: "#8b949e", marginTop: 2 }}>{course.platform || "Self-study"} • {course.topic}</div>
                      </div>
                      <div style={styles.tag(STATUS_STYLE[course.status]?.dot || "#6b7280")}>{course.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            {state.notifications?.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <div style={styles.sectionTitle}>🔔 Activity Feed</div>
                <div style={{ ...styles.card }}>
                  {state.notifications.slice(0, 5).map((n, i) => (
                    <div key={n.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: i < 4 ? "1px solid #21262d" : "none" }}>
                      <span style={{ fontSize: 13 }}>{n.msg}</span>
                      <span style={{ fontSize: 11, color: "#6b7280" }}>{n.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════ COURSES ═══════════════ */}
        {tab === "courses" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: "#58d68d", margin: 0 }}>📚 My Courses</h1>
                <p style={{ color: "#8b949e", marginTop: 4, fontSize: 13 }}>{state.courses.length} courses tracked</p>
              </div>
              <button style={styles.btn()} onClick={() => setShowAddCourse(true)}>+ Add Course</button>
            </div>

            {/* Filter pills */}
            {state.courses.length > 0 && (
              <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                {["All", "Not Started", "In Progress", "Completed", "Paused"].map(status => {
                  const count = status === "All" ? state.courses.length : state.courses.filter(c => c.status === status).length;
                  return (
                    <div key={status} style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 20, padding: "4px 12px", fontSize: 12, color: "#8b949e", cursor: "default" }}>
                      {status} ({count})
                    </div>
                  );
                })}
              </div>
            )}

            {state.courses.length === 0 ? (
              <div style={{ ...styles.card, textAlign: "center", padding: 60 }}>
                <div style={{ fontSize: 60, marginBottom: 16 }}>🐍</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Start Your Python Journey</div>
                <div style={{ color: "#8b949e", marginBottom: 20 }}>Add courses, books, or tutorials to track your learning</div>
                <button style={styles.btn()} onClick={() => setShowAddCourse(true)}>+ Add Your First Course</button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {state.courses.map(course => (
                  <div key={course.id} style={{ ...styles.card, cursor: "pointer", borderColor: selectedCourse?.id === course.id ? "#238636" : "#21262d" }}
                    onClick={() => setSelectedCourse(selectedCourse?.id === course.id ? null : course)}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{course.title}</span>
                          <span style={styles.tag(STATUS_STYLE[course.status]?.dot || "#6b7280")}>{course.status}</span>
                          {course.priority === "High" && <span style={styles.tag("#f97316")}>🔥 High</span>}
                        </div>
                        <div style={{ fontSize: 12, color: "#8b949e", marginTop: 4 }}>
                          {course.platform && <span>{course.platform} • </span>}
                          {course.topic} • Added {course.createdAt}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <select style={{ ...styles.select, fontSize: 12, padding: "4px 8px" }}
                          value={course.status}
                          onClick={e => e.stopPropagation()}
                          onChange={e => { e.stopPropagation(); updateCourseStatus(course.id, e.target.value); }}>
                          {["Not Started", "In Progress", "Completed", "Paused"].map(s => <option key={s}>{s}</option>)}
                        </select>
                        <button style={{ background: "transparent", border: "1px solid #30363d", color: "#f87171", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}
                          onClick={e => { e.stopPropagation(); deleteCourse(course.id); }}>✕</button>
                      </div>
                    </div>
                    {selectedCourse?.id === course.id && (
                      <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #21262d" }}>
                        {course.url && (
                          <div style={{ marginBottom: 10 }}>
                            <span style={{ color: "#8b949e", fontSize: 12 }}>Link: </span>
                            <a href={course.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa", fontSize: 13 }} onClick={e => e.stopPropagation()}>{course.url}</a>
                          </div>
                        )}
                        {course.notes && (
                          <div style={{ background: "#0d1117", borderRadius: 8, padding: 12, fontSize: 13, color: "#8b949e" }}>
                            📝 {course.notes}
                          </div>
                        )}
                        {course.completedAt && <div style={{ marginTop: 8, fontSize: 12, color: "#4ade80" }}>✅ Completed on {course.completedAt}</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════ RESOURCES ═══════════════ */}
        {tab === "resources" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: "#58d68d", margin: 0 }}>🔗 Resources</h1>
                <p style={{ color: "#8b949e", marginTop: 4, fontSize: 13 }}>{state.resources.length} resources saved</p>
              </div>
              <button style={styles.btn()} onClick={() => setShowAddResource(true)}>+ Save Resource</button>
            </div>
            <div style={styles.grid(2)}>
              {state.resources.map(res => {
                const t = TYPE_COLORS[res.type] || TYPE_COLORS.website;
                return (
                  <div key={res.id} style={{ background: t.bg, border: `1px solid ${t.border}44`, borderRadius: 12, padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={styles.tag(t.text)}>{res.type}</div>
                        <div style={{ fontWeight: 700, marginTop: 8, fontSize: 14 }}>{res.title}</div>
                      </div>
                      <button style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", fontSize: 14, padding: 4 }}
                        onClick={() => updateState(s => ({ ...s, resources: s.resources.filter(r => r.id !== res.id) }))}>✕</button>
                    </div>
                    {res.url && (
                      <a href={res.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", marginTop: 10, color: t.text, fontSize: 12, wordBreak: "break-all", opacity: 0.8 }}>
                        🔗 {res.url}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Recommended for beginners */}
            <div style={{ marginTop: 32 }}>
              <div style={styles.sectionTitle}>⭐ Recommended for Beginners</div>
              <div style={{ ...styles.card }}>
                {[
                  { title: "Python for Everybody (Coursera)", url: "https://www.coursera.org/specializations/python", type: "course" },
                  { title: "freeCodeCamp Python Full Course", url: "https://www.youtube.com/watch?v=rfscVS0vtbw", type: "video" },
                  { title: "W3Schools Python", url: "https://www.w3schools.com/python/", type: "website" },
                  { title: "Codecademy Learn Python 3", url: "https://www.codecademy.com/learn/learn-python-3", type: "course" },
                ].map((r, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < 3 ? "1px solid #21262d" : "none" }}>
                    <span style={styles.tag(TYPE_COLORS[r.type]?.text || "#8b949e")}>{r.type}</span>
                    <span style={{ flex: 1, fontSize: 13 }}>{r.title}</span>
                    <button style={{ ...styles.btnOutline, fontSize: 11, padding: "4px 10px" }}
                      onClick={() => { updateState(s => ({ ...s, resources: [...s.resources, { ...r, id: s.nextId, saved: true }], nextId: s.nextId + 1 })); addXP(5, "Saved resource"); showToast("Resource saved!"); }}>
                      + Save
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ ROADMAP / TOPICS ═══════════════ */}
        {tab === "topics" && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: "#58d68d", margin: 0 }}>🗺️ Python Roadmap</h1>
              <p style={{ color: "#8b949e", marginTop: 4, fontSize: 13 }}>Track your progress across Python topics — click to update</p>
            </div>
            <div style={styles.grid(3)}>
              {TOPICS.map((topic, i) => {
                const progress = state.topicProgress?.[topic] || 0;
                const color = progress === 100 ? "#4ade80" : progress >= 50 ? "#facc15" : "#60a5fa";
                return (
                  <div key={topic} style={{ ...styles.card, cursor: "pointer" }}
                    onClick={() => { setSelectedTopic(topic); setShowTopicModal(true); }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{i + 1}. {topic}</span>
                      <span style={{ color, fontWeight: 700, fontSize: 13 }}>{progress}%</span>
                    </div>
                    <ProgressFill pct={progress} color={color} />
                    {progress === 100 && <div style={{ marginTop: 6, fontSize: 11, color: "#4ade80" }}>✅ Mastered!</div>}
                  </div>
                );
              })}
            </div>
            <div style={{ ...styles.card, marginTop: 16, display: "flex", gap: 24, justifyContent: "center" }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#4ade80" }}>{Object.values(state.topicProgress || {}).filter(v => v === 100).length}</div>
                <div style={{ fontSize: 12, color: "#8b949e" }}>Mastered</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#facc15" }}>{Object.values(state.topicProgress || {}).filter(v => v > 0 && v < 100).length}</div>
                <div style={{ fontSize: 12, color: "#8b949e" }}>In Progress</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#8b949e" }}>{TOPICS.length - Object.values(state.topicProgress || {}).filter(v => v > 0).length}</div>
                <div style={{ fontSize: 12, color: "#8b949e" }}>Not Started</div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ ACHIEVEMENTS ═══════════════ */}
        {tab === "achievements" && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: "#58d68d", margin: 0 }}>🏆 Achievements</h1>
              <p style={{ color: "#8b949e", marginTop: 4, fontSize: 13 }}>{state.achievements?.length || 0}/{ACHIEVEMENTS.length} unlocked</p>
            </div>
            <div style={styles.grid(4)}>
              {ACHIEVEMENTS.map(ach => {
                const earned = state.achievements?.includes(ach.id);
                return (
                  <div key={ach.id} style={{ ...styles.card, textAlign: "center", opacity: earned ? 1 : 0.4, borderColor: earned ? "#238636" : "#21262d" }}>
                    <div style={{ fontSize: 36, marginBottom: 8 }}>{ach.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{ach.title}</div>
                    <div style={{ fontSize: 11, color: "#8b949e", marginTop: 4 }}>{ach.desc}</div>
                    {earned && <div style={{ marginTop: 8, fontSize: 11, color: "#4ade80" }}>✅ Unlocked!</div>}
                  </div>
                );
              })}
            </div>
            {/* Stats summary */}
            <div style={{ marginTop: 24 }}>
              <div style={styles.sectionTitle}>📊 Your Stats</div>
              <div style={styles.grid(3)}>
                <div style={styles.card}>
                  <div style={{ color: "#8b949e", fontSize: 12, marginBottom: 4 }}>Total Sessions</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#60a5fa" }}>{state.totalSessions}</div>
                </div>
                <div style={styles.card}>
                  <div style={{ color: "#8b949e", fontSize: 12, marginBottom: 4 }}>Best Streak</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#f97316" }}>{state.streak} 🔥</div>
                </div>
                <div style={styles.card}>
                  <div style={{ color: "#8b949e", fontSize: 12, marginBottom: 4 }}>Today</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#4ade80" }}>{state.todayMinutes} min</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ═══════════════ MODALS ═══════════════ */}

      {/* Add Course */}
      {showAddCourse && (
        <div style={styles.modal} onClick={() => setShowAddCourse(false)}>
          <div style={styles.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 20px", color: "#58d68d" }}>+ Add New Course</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Course Title *</label>
                <input style={styles.input} placeholder="e.g. Python Crash Course" value={newCourse.title} onChange={e => setNewCourse(c => ({ ...c, title: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Platform / Source</label>
                <input style={styles.input} placeholder="e.g. Udemy, YouTube, Book..." value={newCourse.platform} onChange={e => setNewCourse(c => ({ ...c, platform: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>URL (optional)</label>
                <input style={styles.input} placeholder="https://..." value={newCourse.url} onChange={e => setNewCourse(c => ({ ...c, url: e.target.value }))} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Topic</label>
                  <select style={{ ...styles.select, width: "100%" }} value={newCourse.topic} onChange={e => setNewCourse(c => ({ ...c, topic: e.target.value }))}>
                    {TOPICS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Priority</label>
                  <select style={{ ...styles.select, width: "100%" }} value={newCourse.priority} onChange={e => setNewCourse(c => ({ ...c, priority: e.target.value }))}>
                    {["Low", "Medium", "High"].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Status</label>
                <select style={{ ...styles.select, width: "100%" }} value={newCourse.status} onChange={e => setNewCourse(c => ({ ...c, status: e.target.value }))}>
                  {["Not Started", "In Progress", "Completed", "Paused"].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Notes</label>
                <textarea style={{ ...styles.input, height: 70, resize: "vertical" }} placeholder="Add notes, reminders..." value={newCourse.notes} onChange={e => setNewCourse(c => ({ ...c, notes: e.target.value }))} />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button style={styles.btn()} onClick={addCourse}>Add Course (+10 XP)</button>
                <button style={styles.btnOutline} onClick={() => setShowAddCourse(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Resource */}
      {showAddResource && (
        <div style={styles.modal} onClick={() => setShowAddResource(false)}>
          <div style={styles.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 20px", color: "#58d68d" }}>+ Save Resource</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Title *</label>
                <input style={styles.input} placeholder="Resource name" value={newResource.title} onChange={e => setNewResource(r => ({ ...r, title: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>URL</label>
                <input style={styles.input} placeholder="https://..." value={newResource.url} onChange={e => setNewResource(r => ({ ...r, url: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Type</label>
                <select style={{ ...styles.select, width: "100%" }} value={newResource.type} onChange={e => setNewResource(r => ({ ...r, type: e.target.value }))}>
                  {["course", "book", "video", "docs", "website", "article"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button style={styles.btn()} onClick={addResource}>Save (+5 XP)</button>
                <button style={styles.btnOutline} onClick={() => setShowAddResource(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Log Session */}
      {showGoalInput && (
        <div style={styles.modal} onClick={() => setShowGoalInput(false)}>
          <div style={{ ...styles.modalBox, width: 320 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 16px", color: "#58d68d" }}>⏱ Log Study Session</h2>
            <label style={{ fontSize: 12, color: "#8b949e", marginBottom: 4, display: "block" }}>Minutes studied</label>
            <input style={styles.input} type="number" min="1" placeholder="e.g. 30" value={sessionMinutes} onChange={e => setSessionMinutes(e.target.value)} />
            <div style={{ fontSize: 12, color: "#8b949e", marginTop: 8 }}>You earn 5 XP per 10 minutes</div>
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button style={styles.btn()} onClick={logSession}>Log Session</button>
              <button style={styles.btnOutline} onClick={() => setShowGoalInput(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Topic Progress */}
      {showTopicModal && selectedTopic && (
        <div style={styles.modal} onClick={() => setShowTopicModal(false)}>
          <div style={{ ...styles.modalBox, width: 380 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 8px", color: "#58d68d" }}>{selectedTopic}</h2>
            <div style={{ color: "#8b949e", fontSize: 13, marginBottom: 20 }}>Drag to update your progress</div>
            <div style={{ fontSize: 32, fontWeight: 800, textAlign: "center", color: "#4ade80", marginBottom: 16 }}>
              {state.topicProgress?.[selectedTopic] || 0}%
            </div>
            <ProgressFill pct={state.topicProgress?.[selectedTopic] || 0} height={12} />
            <input type="range" min="0" max="100" step="5"
              value={state.topicProgress?.[selectedTopic] || 0}
              onChange={e => updateTopicProgress(selectedTopic, parseInt(e.target.value))}
              style={{ width: "100%", marginTop: 16, accentColor: "#238636" }} />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "#6b7280" }}>
              <span>0% — Not started</span><span>50% — Learning</span><span>100% — Mastered</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 20, flexWrap: "wrap" }}>
              {[0, 25, 50, 75, 100].map(v => (
                <button key={v} style={{ ...styles.btnOutline, fontSize: 12, padding: "5px 12px" }}
                  onClick={() => updateTopicProgress(selectedTopic, v)}>{v}%</button>
              ))}
            </div>
            <button style={{ ...styles.btn(), marginTop: 16, width: "100%" }} onClick={() => { setShowTopicModal(false); if ((state.topicProgress?.[selectedTopic] || 0) === 100) addXP(20, `Mastered ${selectedTopic}! 🎓`); }}>
              Save Progress
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
