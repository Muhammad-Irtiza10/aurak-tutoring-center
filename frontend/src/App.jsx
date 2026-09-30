import React, { useEffect, useState, useRef } from "react";
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Search, CalendarDays, Star, User, LogIn, LogOut, Plus, BookOpen, MessageSquare, X, Check, AlertCircle, XCircle, Sun, Moon } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { HorizonBackground, LogoCoin } from "./components/LazyThree.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import ManagerLoginPage from "./pages/ManagerLoginPage.jsx";
// Manager-only libraries (charts, PDF export) load only when the dashboard is opened.
const ManagerDashboard = React.lazy(() => import("./pages/ManagerDashboard.jsx"));


const THEME_KEY = "theme";
function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
  localStorage.setItem(THEME_KEY, theme);
}
function useTheme() {
  const [theme, setTheme] = React.useState(() => localStorage.getItem(THEME_KEY) || "light");
  React.useEffect(() => applyTheme(theme), [theme]);
  return [theme, setTheme];
}



/************************************
  Minimal frontend for a Django/DRF backend
  - React + Tailwind (UI-ready)
  - Simple API client (JWT-ready)
  - Pages: Home, Catalog, Tutors, Tutor detail, Schedule, Reviews, Login, Register, Account
  - Replace API_BASE_URL with your backend base URL (e.g. http://127.0.0.1:8000)
  - Replace endpoints in api.* to match your Django urls
*************************************/

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const ROLES = { STUDENT: "STUDENT", TUTOR: "TUTOR" };

function demoSignIn(role = ROLES.STUDENT) {
  localStorage.setItem("jwt", "demo-token");
  localStorage.setItem("demo_role", role);
}

// ------- DEMO MODE (turn off later) -------
const DEMO = false;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Subjects
const demoSubjects = [
  { id: 1, name: "Calculus I", description: "Limits · derivatives · intro integrals", department: "Math" },
  { id: 2, name: "Calculus II", description: "Integration techniques · series", department: "Math" },
  { id: 3, name: "Linear Algebra", description: "Matrices · vectors · eigenvalues", department: "Math" },
  { id: 4, name: "Discrete Structures", description: "Logic · sets · combinatorics", department: "CS" },
  { id: 5, name: "Intro to Programming", description: "Python basics · problem solving", department: "CS" },
  { id: 6, name: "Data Structures", description: "Stacks · queues · trees · graphs", department: "CS" },
  { id: 7, name: "Database Systems", description: "ERD · SQL · normalization", department: "CS" },
  { id: 8, name: "Physics I", description: "Kinematics · Newton’s laws", department: "Physics" },
];

// Tutors (map some to subjects via demoTeaches)
const demoTutors = [
  { id: 101, name: "Omar Nassar",   email: "omar@aurak.edu",   bio: "Calculus specialist and exam coach.", avg_rating: 5, rate: 80, avatar_url: "https://i.pravatar.cc/150?img=15" },
  { id: 102, name: "Fatima Al Qasimi", email: "fatima@aurak.edu", bio: "Data Structures & Algorithms mentor.", avg_rating: 4.6, rate: 90, avatar_url: "https://i.pravatar.cc/150?img=47" },
  { id: 103, name: "Khaled Rahman", email: "khaled@aurak.edu", bio: "Linear Algebra with intuitive visuals.", avg_rating: 4.8, rate: 75, avatar_url: "https://i.pravatar.cc/150?img=5" },
  { id: 104, name: "Maryam Haddad", email: "maryam@aurak.edu", bio: "Python and DB fundamentals for beginners.", avg_rating: 4.9, rate: 85, avatar_url: "https://i.pravatar.cc/150?img=32" },
  { id: 105, name: "Rashid Al Amiri", email: "rashid@aurak.edu", bio: "Physics with practical examples.", avg_rating: 4.4, rate: 70, avatar_url: "https://i.pravatar.cc/150?img=22" },
];

const demoTeaches = {
  101: [1, 2],         // Omar → Calc I & II
  102: [6],            // Fatima → Data Structures
  103: [3, 4],         // Khaled → Linear Algebra, Discrete
  104: [5, 7],         // Maryam → Python, Databases
  105: [8],            // Rashid → Physics I
};

// helpers for demo dates (place these BEFORE demoBookings)
const iso = (d) => new Date(d).toISOString();
const day = (offset = 0, h = 10, m = 0) => {
  const t = new Date();
  t.setHours(h, m, 0, 0);
  t.setDate(t.getDate() + offset);
  return t;
};

const demoBookings = [
  // status: PENDING | CONFIRMED | CANCELED
  { id: 9001, tutor: 101, tutor_name: "Omar Nassar", student: 1, student_name: "You", subject: "Calculus I",
    start: iso(day(0,10)), end: iso(day(0,11)), status: "CONFIRMED" },
  { id: 9002, tutor: 102, tutor_name: "Fatima Al Qasimi", student: 1, student_name: "You", subject: "Data Structures",
    start: iso(day(1,15)), end: iso(day(1,16)), status: "PENDING" },
  { id: 9003, tutor: 101, tutor_name: "Omar Nassar", student: 2, student_name: "Nour A.", subject: "Calculus II",
    start: iso(day(2,9)), end: iso(day(2,10)), status: "PENDING" }, // shows up on tutor view
];


// Reviews
const demoReviews = [
  { id: 1, tutor: 101, reviewer_name: "Nour A.",   rating: 5, comment: "Super helpful! Clear steps and tips." , created_at: "2025-10-20T10:00:00Z" },
  { id: 2, tutor: 102, reviewer_name: "Hamad R.",  rating: 4, comment: "Great practice problems, explained well.", created_at: "2025-10-17T18:00:00Z" },
  { id: 3, tutor: 104, reviewer_name: "Sara K.",   rating: 5, comment: "Made Python loops finally click!",      created_at: "2025-10-11T15:30:00Z" },
  { id: 4, tutor: 103, reviewer_name: "Ali M.",    rating: 5, comment: "Matrices and eigenvalues made easy.",    created_at: "2025-09-28T09:45:00Z" },
  { id: 5, tutor: 101, reviewer_name: "Leen T.",   rating: 4, comment: "Great pace for Calc II series.",         created_at: "2025-09-20T16:10:00Z" },
];

const makeSlots = (offset, hours) =>
  hours.map(([h1, h2]) => ({ start: iso(day(offset, h1, 0)), end: iso(day(offset, h2, 0)) }));

const demoAvail = {
  101: [...makeSlots(0, [[10,11],[11,12],[14,15]]), ...makeSlots(1, [[9,10],[13,14]]), ...makeSlots(2, [[10,11],[15,16]])],
  102: [...makeSlots(0, [[9,10],[10,11]]),          ...makeSlots(1, [[12,13]]),          ...makeSlots(2, [[16,17]])],
  103: [...makeSlots(0, [[11,12]]),                  ...makeSlots(1, [[10,11],[11,12]]),  ...makeSlots(2, [[9,10],[10,11]])],
  104: [...makeSlots(0, [[15,16]]),                  ...makeSlots(1, [[14,15],[15,16]]),  ...makeSlots(2, [[13,14]])],
  105: [...makeSlots(0, [[13,14],[14,15]]),          ...makeSlots(1, [[9,10]]),            ...makeSlots(2, [[11,12]])],
};


/*************** helpers ***************/
const cls = (...xs) => xs.filter(Boolean).join(" ");

/*************** API client ***************/
const storage = {
  get token() { return localStorage.getItem("jwt") || ""; },
  set token(v) { v ? localStorage.setItem("jwt", v) : localStorage.removeItem("jwt"); }
};

async function request(path, { method = "GET", body, headers } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(storage.token ? { Authorization: `Bearer ${storage.token}` } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const errData = await res.json();
      // Extract meaningful error message
      const errorMsg = errData.error || errData.detail || errData.message || JSON.stringify(errData);
      throw new Error(errorMsg);
    } else {
      const errText = await res.text();
      throw new Error(errText || `Request failed with status ${res.status}`);
    }
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

const AUTH_EVT = "auth-change";
const notifyAuthChange = () => window.dispatchEvent(new Event(AUTH_EVT));

  // ---- AUTH (adjust to your endpoints) ----
// const api = {
//   async login({ email, password }) {
//     // DRF simplejwt default: /api/auth/jwt/create/
//     return request("/api/auth/jwt/create/", { method: "POST", body: { email, password } })
//       .then((data) => { storage.token = data.access; return data; });
//   },
//   async register({ email, password, first_name, last_name }) {
//     return request("/api/accounts/register/", { method: "POST", body: { email, password, first_name, last_name } });
//   },
//   async me() { return request("/api/accounts/me/"); },

//
//   // ---- CATALOG ----
//   async subjects(params = {}) { // GET /api/catalog/subjects/?search=...
//     const q = new URLSearchParams(params).toString();
//     return request(`/api/catalog/subjects/${q ? `?${q}` : ""}`);
//   },
//   async tutors(params = {}) { // GET /api/catalog/tutors/?subject=ID
//     const q = new URLSearchParams(params).toString();
//     return request(`/api/catalog/tutors/${q ? `?${q}` : ""}`);
//   },
//   async tutor(id) { return request(`/api/catalog/tutors/${id}/`); },
//
//   // ---- SCHEDULING ----
//   async availability(tutorId, params = {}) { // GET /api/scheduling/availability/?tutor=ID
//     const q = new URLSearchParams({ tutor: tutorId, ...params }).toString();
//     return request(`/api/scheduling/availability/${q ? `?${q}` : ""}`);
//   },
//   async book({ tutor, start, end, notes }) { // POST /api/scheduling/bookings/
//     return request(`/api/scheduling/bookings/`, { method: "POST", body: { tutor, start, end, notes } });
//   },
//
//   // ---- REVIEWS ----
//   async reviews(params = {}) { // GET /api/reviews/?tutor=ID
//     const q = new URLSearchParams(params).toString();
//     return request(`/api/reviews/${q ? `?${q}` : ""}`);
//   },
//   async addReview({ tutor, rating, comment }) { // POST /api/reviews/
//     return request(`/api/reviews/`, { method: "POST", body: { tutor, rating, comment } });
//   },
// };

    // ------- API (mocked when DEMO=true) -------
const realApi = {
  async login({ email, password }) {
    // Use username for login (Django SimpleJWT expects username)
    return request("/api/accounts/login/", { 
      method: "POST", 
      body: { username: email, password }  // Changed: email->username
    }).then((d) => { 
      storage.token = d.access; 
      notifyAuthChange(); 
      return d; 
    });
  },
  async register({ email, password, first_name, last_name, role }) {
    return request("/api/accounts/register/", {
      method: "POST",
      body: { 
        username: email, // Add username
        email, 
        password, 
        password2: password,  // Add password2 for validation
        first_name, 
        last_name, 
        role 
      }
    });
  },
  async me() { 
    return request("/api/accounts/me/"); 
  },
  async subjects(params = {}) {
    const q = new URLSearchParams(params).toString();
    // Changed: subjects -> courses (backend uses Course model)
    return request(`/api/catalog/courses/${q ? `?${q}` : ""}`);
  },
  async tutors(params = {}) {
    const q = new URLSearchParams(params).toString();
    return request(`/api/catalog/tutors/${q ? `?${q}` : ""}`);
  },
  async tutor(id) { 
    return request(`/api/catalog/tutors/${id}/`); 
  },

  async availability(tutorId, params = {}) {
    const q = new URLSearchParams({ tutor: tutorId, ...params }).toString();
    // Changed: availability -> slots (backend uses AvailabilitySlot model)
    return request(`/api/scheduling/slots/${q ? `?${q}` : ""}`);
  },
  async book({ tutor, course, slot, start_at, end_at, notes }) {
    return request(`/api/scheduling/bookings/`, { 
      method: "POST", 
      body: { 
        tutor,
        course,
        slot,
        start_at,
        end_at,
        notes 
      } 
    });
  },
  // list bookings: mine as student by default; pass {as:"tutor"} to see tutor-view
  async bookings(params = {}) {
    const q = new URLSearchParams(params).toString();
    return request(`/api/scheduling/bookings/${q ? `?${q}` : ""}`);
  },
  async cancelBooking(id, payload) {
    return request(`/api/scheduling/bookings/${id}/cancel/`, {
      method: "POST",
      body: payload
    });
  },
  async confirmBooking(id) {
    return request(`/api/scheduling/bookings/${id}/confirm/`, {
      method: "POST"
    });
  },
  async blockSlot(slotId) {
    return request(`/api/scheduling/slots/${slotId}/block/`, {
      method: "POST"
    });
  },

  async reviews(params = {}) {
    const q = new URLSearchParams(params).toString();
    // Changed: /api/reviews/ -> /api/reviews/reviews/
    return request(`/api/reviews/reviews/${q ? `?${q}` : ""}`);
  },
  async addReview({ booking, tutor, rating, comment }) {
    return request(`/api/reviews/reviews/`, { 
      method: "POST", 
      body: { booking, tutor, rating, comment } 
    });
  },
  async stats() {
    return request('/api/catalog/stats/');
  },
};

// --- mock layer ---
const api = DEMO ? {
  async login() {
    const role = localStorage.getItem("demo_role") || ROLES.STUDENT;
    storage.token = "demo-token";
    notifyAuthChange();
    return { access: "demo-token", role };
  },

  async register({ email, password, first_name, last_name, role }) {
    localStorage.setItem("demo_role", role || ROLES.STUDENT);
    return sleep(300).then(() => ({ ok: true }));
  },
  async me() {
    // if not "logged in", return null
    if (!storage.token) return null;
    const role = localStorage.getItem("demo_role") || ROLES.STUDENT;
    return { id: 1, email: "you@example.com", first_name: "You", last_name: "", role };
  },

  async subjects(params = {}) {
    const search = (params.search || "").toLowerCase();
    let list = demoSubjects.filter(s => s.name.toLowerCase().includes(search));
    if (params.limit) list = list.slice(0, Number(params.limit));
    return sleep(250).then(() => list);
  },

  async tutors(params = {}) {
    let list = [...demoTutors];
    if (params.subject) {
      const sid = Number(params.subject);
      list = list.filter(t => (demoTeaches[t.id] || []).includes(sid));
    }
    return sleep(300).then(() => list);
  },

  async tutor(id) {
    const t = demoTutors.find(x => String(x.id) === String(id));
    return sleep(250).then(() => t);
  },

  async availability(tutorId, params = {}) {
    const date = params.date; // "YYYY-MM-DD"
    let slots = [...(demoAvail[tutorId] || [])];
    if (date) slots = slots.filter(s => s.start.slice(0,10) === date);
    return sleep(200).then(() => slots);
  },

  async book({ tutor, start, end, notes }) {
    // no-op booking; just return a mock confirmation
    return sleep(400).then(() => ({ id: Math.floor(Math.random()*10000), tutor, start, end, notes, status: "CONFIRMED" }));
  },

  async reviews(params = {}) {
    let list = [...demoReviews];
    if (params.tutor) list = list.filter(r => String(r.tutor) === String(params.tutor));
    if (params.limit) list = list.slice(0, Number(params.limit));
    return sleep(250).then(() => list);
  },

  async addReview({ tutor, rating, comment }) {
    const item = { id: demoReviews.length + 1, tutor, rating, comment, reviewer_name: "You", created_at: new Date().toISOString() };
    demoReviews.unshift(item);
    return sleep(250).then(() => item);
  },

  async bookings(params = {}) {
  // params.as === "tutor" -> show bookings where tutor == me (we'll treat user id 101 as "me" if role=TUTOR)
  const role = localStorage.getItem("demo_role") || ROLES.STUDENT;
  let list = [...demoBookings];

  if (role === ROLES.STUDENT && params.as !== "tutor") {
    list = list.filter(b => b.student === 1); // "You"
  } else {
    // pretend logged-in tutor is 101
    list = list.filter(b => b.tutor === 101);
  }
  // optional status filter
  if (params.status) {
    const want = String(params.status).toUpperCase();
    list = list.filter(b => b.status === want);
  }
  return sleep(250).then(() => list);
},

async cancelBooking(id, reason = "") {
  const i = demoBookings.findIndex(b => b.id === Number(id));
  if (i >= 0) demoBookings[i] = { ...demoBookings[i], status: "CANCELED", cancel_reason: reason };
  return sleep(250).then(() => demoBookings[i]);
},

async confirmBooking(id) {
  const i = demoBookings.findIndex(b => b.id === Number(id));
  if (i >= 0) demoBookings[i] = { ...demoBookings[i], status: "CONFIRMED" };
  return sleep(250).then(() => demoBookings[i]);
},

} : realApi;

// --- Count-up hook (put near top of App.jsx, after imports/helpers) ---
function useCountUp(triggerRef, end = 100, duration = 900) {
  const [val, setVal] = React.useState(0);
  React.useEffect(() => {
    if (!triggerRef?.current) return;
    const el = triggerRef.current;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - start) / duration);
        // easeInOut via cosine
        setVal(Math.floor(end * (1 - Math.cos(Math.PI * p)) / 2));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [triggerRef, end, duration]);
  return val;
}

// --- Counters component (put below the hook) ---
// --- Counters component (put below the hook) ---
function StatsCounters() {
  const ref = React.useRef(null);
  const [liveStats, setLiveStats] = useState({ tutors: 48, sessions: 1280, subjects: 36 });
  
  useEffect(() => {
    // Fetch live stats from backend
    realApi.stats()
      .then(data => {
        setLiveStats(data);
      })
      .catch(err => {
        console.error('Failed to load stats:', err);
      });
  }, []);

  const tutors = useCountUp(ref, liveStats.tutors);
  const sessions = useCountUp(ref, liveStats.sessions);
  const subjects = useCountUp(ref, liveStats.subjects);

  return (
    <div ref={ref} className="glass grid sm:grid-cols-3 sm:divide-x divide-black/10 dark:divide-white/10">
      {[
        { label: "Tutors", val: tutors },
        { label: "Sessions Booked", val: sessions },
        { label: "Subjects", val: subjects },
      ].map((s) => (
        <div key={s.label} className="text-center py-5">
          <div className="font-display text-4xl font-extrabold tabular-nums bg-gradient-to-b from-[#dcae55] to-[#9c6b15] bg-clip-text text-transparent">
            {s.val.toLocaleString()}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

/*************** UI components ***************/
const Shell = ({ children }) => {
  const [me, setMe] = useState(null);
  const [theme, setTheme] = useTheme();
  const nav = useNavigate();
  const location = useLocation();
  const isAuthPage = location.pathname === '/';
  const isManagerPage = location.pathname.startsWith('/manager');



  useEffect(() => {
    const load = () => {
      // Only call api.me() if we have a token
      if (storage.token) {
        api.me().then(setMe).catch(() => setMe(null));
      } else {
        setMe(null);
      }
    };
    load(); // initial
    window.addEventListener(AUTH_EVT, load);
    return () => window.removeEventListener(AUTH_EVT, load);
  }, []);
  //useEffect(() => {
    //const load = () => api.me().then(setMe).catch(() => setMe(null));
    //load(); // initial
    //window.addEventListener(AUTH_EVT, load);
    //return () => window.removeEventListener(AUTH_EVT, load);
  //}, []);

const logout = () => {
  storage.token = "";
  notifyAuthChange();
  setMe(null);
  nav("/");
};


  const fullScene = ["/", "/home", "/manager/login", "/forgot-password"].includes(location.pathname)
    || location.pathname.startsWith("/reset-password");
  const themeToggle = (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/5 transition hover:-translate-y-0.5 hover:border-aurak-gold"
      title="Toggle dark mode"
      aria-label="Toggle dark mode"
    >
      {theme === "dark" ? <Sun className="w-[18px] h-[18px]"/> : <Moon className="w-[18px] h-[18px]"/>}
    </button>
  );
  const headerCls = "sticky top-0 z-40 bg-white/70 dark:bg-aurak-dark/60 backdrop-blur-xl backdrop-saturate-150 border-b border-black/5 dark:border-white/10";
  const brand = (
    <>
      <LogoCoin size={36} />
      <span className="font-display text-xl font-bold tracking-tight">AURAK Tutoring</span>
    </>
  );

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 transition-colors">
      <HorizonBackground theme={theme} full={fullScene} grid={["/", "/home"].includes(location.pathname)} />
      <div className="relative z-10">
      {/* Hide header on auth page */}
      {!isAuthPage && !isManagerPage && (
      <header className={headerCls}>
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center gap-4">
          <Link to="/home" className="flex items-center gap-2.5">{brand}</Link>

          <nav className="ml-auto flex items-center gap-1">
            <Nav to="/catalog">Catalog</Nav>
            <Nav to="/tutors">Tutors</Nav>
            <Nav to="/schedule">Schedule</Nav>
            <Nav to="/reviews">Reviews</Nav>

            <div className="ml-2">{themeToggle}</div>

            {me ? (
              <div className="flex items-center gap-2 ml-2">
                {me.role === ROLES.STUDENT && <Nav to="/dashboard/student">My Bookings</Nav>}
                {me.role === ROLES.TUTOR && <Nav to="/dashboard/tutor">My Availability</Nav>}
                <Link to="/account" className="pl-1.5 pr-2 py-1.5 rounded-full border border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/5 hover:border-aurak-gold flex items-center gap-2 font-semibold text-sm">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-aurak-red to-[#7a1020] text-white"><User className="w-3.5 h-3.5"/></span>
                  {me.first_name || me.email}
                  <RoleBadge role={me.role} />
                </Link>
                <button onClick={logout} className="px-3 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 text-sm font-semibold">
                  <LogOut className="w-4 h-4"/>Logout
                </button>
              </div>
            ) : null}
          </nav>
        </div>
      </header>
      )}

      {/* Manager header - only logo and theme toggle */}
      {isManagerPage && (
      <header className={headerCls}>
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center gap-4">
          <div className="flex items-center gap-2.5">{brand}</div>

          <nav className="ml-auto flex items-center gap-1">
            {themeToggle}
          </nav>
        </div>
      </header>
      )}

      {isAuthPage && <div className="fixed right-4 top-4 z-40">{themeToggle}</div>}

      <main className={isAuthPage ? "" : "max-w-6xl mx-auto px-4 py-8"}>{children}</main>
      {!isAuthPage && !isManagerPage && (
      <footer className="max-w-6xl mx-auto px-4 pb-12 text-sm text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} AURAK Tutoring Center
      </footer>
      )}
      </div>
    </div>
  );
};

const Nav = ({ to, children }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      cls(
        "px-3 py-2 rounded-xl text-sm font-semibold transition-colors",
        isActive
          ? "bg-black/[.06] text-slate-900 shadow-[inset_0_-2px_0_#b88a2f] dark:bg-white/10 dark:text-white dark:shadow-[inset_0_-2px_0_#dcae55]"
          : "text-slate-500 hover:text-slate-900 hover:bg-black/5 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"
      )
    }
  >
    {children}
  </NavLink>
);

const Card = ({ children }) => (
  <div className="glass p-5">
    {children}
  </div>
);

const RoleBadge = ({ role }) => {
  if (!role) return null;
  const isTutor = role === ROLES.TUTOR;
  return (
    <span className={cls(
      "ml-2 text-xs px-2 py-0.5 rounded-full border",
      isTutor ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"
    )}>
      {isTutor ? "Tutor" : "Student"}
    </span>
  );
};
const AlertModal = ({ isOpen, onClose, title, message, type = "error" }) => {
  if (!isOpen) return null;
  
  const icons = {
    error: <X className="w-6 h-6 text-red-600" />,
    success: <Check className="w-6 h-6 text-green-600" />,
    warning: <AlertCircle className="w-6 h-6 text-yellow-600" />
  };
  
  const colors = {
    error: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
    success: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
    warning: "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800"
  };
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={cls("flex items-start gap-3 p-3 rounded-xl border mb-4", colors[type])}>
          <div className="flex-shrink-0 mt-0.5">{icons[type]}</div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-full px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600 font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
};

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, type = "warning" }) => {
  if (!isOpen) return null;
  
  const icons = {
    warning: <AlertCircle className="w-6 h-6 text-yellow-600" />,
    danger: <XCircle className="w-6 h-6 text-red-600" />
  };
  
  const colors = {
    warning: "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800",
    danger: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
  };
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={cls("flex items-start gap-3 p-3 rounded-xl border mb-4", colors[type])}>
          <div className="flex-shrink-0 mt-0.5">{icons[type] || <AlertCircle className="w-6 h-6 text-yellow-600" />}</div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-opacity font-medium"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

function BookingsTable({ mode = "student" /* or "tutor" */ }) {
  const [rows, setRows] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.bookings(mode === "tutor" ? { as: "tutor" } : {});
      setRows(data);
    } finally { setLoading(false); }
  }, [mode]);

  React.useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    const reason = prompt("Cancel reason (optional):") || "";
    await api.cancelBooking(id, reason);
    await load();
  };
  const confirm = async (id) => {
    await api.confirmBooking(id);
    await load();
  };

  const fmt = (t) => new Date(t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="overflow-hidden rounded-2xl border bg-white dark:bg-white/5 dark:border-white/10">
      <div className="divide-y divide-black/5 dark:divide-white/10">
        <div className="grid grid-cols-12 px-4 py-2 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-300">
          <div className="col-span-3">{mode === "tutor" ? "Student" : "Tutor"}</div>
          <div className="col-span-2">Subject</div>
          <div className="col-span-3">Start</div>
          <div className="col-span-2">End</div>
          <div className="col-span-2 text-right">Status</div>
        </div>
        {loading && <div className="p-4 text-slate-500">Loading…</div>}
        {!loading && rows?.length === 0 && <div className="p-4 text-slate-500">No bookings yet.</div>}
        {!loading && rows?.map((b) => (
          <div key={b.id} className="grid grid-cols-12 items-center px-4 py-3">
            <div className="col-span-3 font-medium">
              {mode === "tutor" ? b.student_name : b.tutor_name}
            </div>
            <div className="col-span-2">{b.subject || "—"}</div>
            <div className="col-span-3 text-slate-600 dark:text-slate-300">{fmt(b.start)}</div>
            <div className="col-span-2 text-slate-600 dark:text-slate-300">{fmt(b.end)}</div>
            <div className="col-span-2 flex items-center justify-end gap-2">
              <span className={
                "px-2 py-0.5 rounded-full text-xs border " + (
                  b.status === "CONFIRMED" ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30"
                  : b.status === "PENDING" ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30"
                  : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30"
                )
              }>{b.status}</span>

              {/* actions */}
              {mode === "student" && b.status !== "CANCELED" && (
                <button onClick={() => cancel(b.id)}
                        className="px-2 py-1 text-xs rounded-lg border border-rose-300 text-rose-700 dark:border-rose-500/40 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                  Cancel
                </button>
              )}
              {mode === "tutor" && b.status === "PENDING" && (
                <>
                  <button onClick={() => confirm(b.id)}
                          className="px-2 py-1 text-xs rounded-lg border border-emerald-300 text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10">
                    Confirm
                  </button>
                  <button onClick={() => cancel(b.id)}
                          className="px-2 py-1 text-xs rounded-lg border border-rose-300 text-rose-700 dark:border-rose-500/40 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}



/*************** Pages ***************/
const isActiveBooking = (b) => !!b.status && !b.status.startsWith("CANCEL");

function formatCountdown(ms) {
  let s = Math.max(0, Math.round(ms / 1000));
  const d = Math.floor(s / 86400);
  s %= 86400;
  const hms = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return d ? `${d}d ${hms}` : hms;
}

function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

function chartColors(dark) {
  return dark
    ? { series: "#ef3a4d", axis: "#9aa4ba", grid: "rgba(255,255,255,.08)", surface: "#101a2f" }
    : { series: "#d61f35", axis: "#566079", grid: "rgba(15,23,42,.08)", surface: "#ffffff" };
}

function ChartTip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  const n = payload[0].value;
  return (
    <div className="glass px-3 py-2 text-sm !rounded-xl">
      <div className="text-slate-500 dark:text-slate-400 text-xs">{label}</div>
      <div className="font-semibold tabular-nums">{n} {n === 1 ? unit : `${unit}s`}</div>
    </div>
  );
}

function StatTile({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/[.03] px-4 py-3">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="font-display text-3xl font-extrabold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  );
}

function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function personalStats(bookings) {
  const now = new Date();
  const active = bookings.filter(isActiveBooking);
  const held = active.filter((b) => b.status === "COMPLETED" || (b.end_at && new Date(b.end_at) < now));
  const minutes = held.reduce((sum, b) => {
    if (b.actual_duration_minutes) return sum + b.actual_duration_minutes;
    if (b.start_at && b.end_at) return sum + (new Date(b.end_at) - new Date(b.start_at)) / 60000;
    return sum;
  }, 0);
  const thisWeek = mondayOf(now);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = new Date(thisWeek);
    start.setDate(start.getDate() - (7 - i) * 7);
    return { start, label: i === 7 ? "This week" : start.toLocaleDateString([], { month: "short", day: "numeric" }), sessions: 0 };
  });
  active.forEach((b) => {
    if (!b.start_at) return;
    const wk = mondayOf(b.start_at).getTime();
    const bucket = weeks.find((w) => w.start.getTime() === wk);
    if (bucket) bucket.sessions += 1;
  });
  return {
    upcoming: active.filter((b) => b.start_at && new Date(b.start_at) > now).length,
    held: held.length,
    hours: Math.round((minutes / 60) * 10) / 10,
    total: active.length,
    weeks,
  };
}

function Home() {
  const [me, setMe] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [center, setCenter] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const dark = useIsDark();
  const c = chartColors(dark);

  useEffect(() => {
    realApi.stats().then(setCenter).catch(() => setCenter(null));
  }, []);

  useEffect(() => {
    if (!storage.token) return;
    let alive = true;
    api.me().then((user) => {
      if (!alive) return;
      setMe(user);
      return api.bookings(user.role === ROLES.TUTOR ? { as: "tutor" } : {});
    }).then((list) => {
      if (alive && Array.isArray(list)) setBookings(list);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const next = bookings
    .filter((b) => isActiveBooking(b) && b.status !== "COMPLETED" && b.start_at && new Date(b.start_at) > new Date())
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))[0] || null;

  useEffect(() => {
    if (!next) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [next]);

  const isTutor = me?.role === ROLES.TUTOR;
  const hour = new Date().getHours();
  const greeting = `${hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}${me?.first_name ? `, ${me.first_name}` : ""}`;
  const withWho = next && (isTutor ? next.student_name : next.tutor_name);
  const start = next && new Date(next.start_at);
  const mine = personalStats(bookings);
  const daily = (center?.daily || []).map((d) => ({
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString([], { month: "short", day: "numeric" }),
    sessions: d.count,
  }));
  const topCourses = center?.top_courses || [];
  const topMax = Math.max(1, ...topCourses.map((t) => t.sessions));
  const axisProps = { tick: { fill: c.axis, fontSize: 11 }, tickLine: false, axisLine: false };

  return (
    <div className="space-y-8">
      <section className="flex min-h-[380px] flex-col justify-end gap-7 pt-6">
        <span className="eyebrow">{greeting}</span>
        <div className={cls("grid items-end gap-7", next && "md:grid-cols-[1.45fr_.8fr]")}>
          {next ? (
            <h1 className="h-title max-w-[17ch]">
              Your next session is <em>{next.subject || "a tutoring session"}</em>{withWho ? ` with ${withWho.split(" ")[0]}` : ""}.
            </h1>
          ) : (
            <h1 className="h-title max-w-[17ch]">
              {isTutor ? <>Share your <em>availability</em> with students.</> : <>Find your next <em>study session</em>.</>}
            </h1>
          )}
          {next && (
            <div className="glass grid gap-2 p-6">
              <div className="eyebrow">Next session starts in</div>
              <div className="font-mono text-4xl font-semibold tabular-nums tracking-tight">{formatCountdown(start - now)}</div>
              <div className="text-slate-500 dark:text-slate-400">
                {start.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })} · {start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </div>
              <div className="flex items-center text-sm font-semibold">
                <span className="live-dot" />
                Confirmed
              </div>
              <Link to={isTutor ? "/dashboard/tutor" : "/dashboard/student"} className="mt-1 justify-self-start rounded-xl border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 px-4 py-2 text-sm font-semibold hover:border-aurak-gold">
                View in calendar
              </Link>
            </div>
          )}
        </div>
        <div className="h-links">
          <Link to="/tutors">Find a tutor <span>&rarr;</span></Link>
          <Link to="/schedule">Book a session <span>&rarr;</span></Link>
          <Link to="/catalog">Explore subjects <span>&rarr;</span></Link>
        </div>
      </section>

      <StatsCounters />

      <div className="grid gap-6 md:grid-cols-3">
        {me && (
          <section className="glass p-6 md:col-span-2">
            <div className="eyebrow">Your activity</div>
            <h2 className="mt-1 text-2xl font-bold">{isTutor ? "Sessions you've taught" : "Your study sessions"}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile label="Upcoming" value={mine.upcoming} />
              <StatTile label={isTutor ? "Sessions taught" : "Sessions attended"} value={mine.held} />
              <StatTile label={isTutor ? "Hours taught" : "Hours studied"} value={mine.hours} />
              <StatTile label="Total booked" value={mine.total} />
            </div>
            <div className="mt-5 text-sm font-semibold text-slate-500 dark:text-slate-400">Sessions per week, last 8 weeks</div>
            <div className="mt-2 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mine.weeks} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={c.grid} />
                  <XAxis dataKey="label" {...axisProps} interval={0} />
                  <YAxis allowDecimals={false} {...axisProps} />
                  <Tooltip cursor={{ fill: c.grid }} content={<ChartTip unit="session" />} />
                  <Bar dataKey="sessions" fill={c.series} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section className={cls("glass p-6", !me && "md:col-span-3")}>
          <div className="eyebrow">Across the center</div>
          <h2 className="mt-1 text-2xl font-bold">Sessions held</h2>
          <div className={cls("mt-4 grid gap-3", !me && "sm:grid-cols-3")}>
            <StatTile label="Last 24 hours" value={center?.recent?.day ?? "–"} />
            <StatTile label="Last 7 days" value={center?.recent?.week ?? "–"} />
            <StatTile label="Last 30 days" value={center?.recent?.month ?? "–"} />
          </div>
        </section>

        <section className="glass p-6 md:col-span-2">
          <div className="eyebrow">Center trend</div>
          <h2 className="mt-1 text-2xl font-bold">Sessions per day, last 14 days</h2>
          {daily.length > 0 && daily.every((d) => d.sessions === 0) && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No sessions were held in the last 14 days.</p>
          )}
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 8, right: 8, left: -28, bottom: 0 }}>
                <defs>
                  <linearGradient id="centerFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.series} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={c.series} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={c.grid} />
                <XAxis dataKey="label" {...axisProps} minTickGap={16} />
                <YAxis allowDecimals={false} {...axisProps} />
                <Tooltip cursor={{ stroke: c.axis, strokeDasharray: "3 3" }} content={<ChartTip unit="session" />} />
                <Area type="monotone" dataKey="sessions" stroke={c.series} strokeWidth={2} fill="url(#centerFill)"
                  activeDot={{ r: 5, stroke: c.surface, strokeWidth: 2, fill: c.series }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass p-6">
          <div className="eyebrow">Most booked</div>
          <h2 className="mt-1 text-2xl font-bold">Top courses</h2>
          {topCourses.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No sessions booked yet.</p>
          ) : (
            <ol className="mt-4 grid gap-3">
              {topCourses.map((t) => (
                <li key={t.code} title={`${t.name}: ${t.sessions} sessions`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{t.name}</span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">{t.sessions}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-black/5 dark:bg-white/5">
                    <div className="h-2 rounded-full" style={{ width: `${(t.sessions / topMax) * 100}%`, background: c.series }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function StudentDashboard() {
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    api.bookings().then(data => {
      console.log('Student bookings:', data);
      setBookings(data);
    }).catch(err => {
      console.error('Error fetching bookings:', err);
      setBookings([]);
    }).finally(() => setLoading(false));
  }, []);

  // Helper: Get start of week (Monday) from selected date
  const getWeekStart = (dateStr) => {
    const d = new Date(dateStr);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };


  // Helper: Get array of days in the current week
  const getWeekDays = () => {
    // Parse selectedDate without timezone issues
    const [year, month, day] = selectedDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    
    const dayOfWeek = date.getDay();
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    });
  };
  const weekDays = getWeekDays();

  // Helper: Get bookings for a specific day and hour
  // Helper: Get bookings for a specific day and hour
  const getBookingsForDayAndHour = (day, hour) => {
    return bookings.filter(booking => {
      if (!booking.start_at) return false;
      const bookingDay = booking.start_at.slice(0, 10);
      const bookingDate = new Date(booking.start_at);
      const bookingHour = bookingDate.getHours();
      return bookingDay === day && bookingHour === hour && !booking.status?.startsWith('CANCELED');
    });
  };

  const goToPreviousWeek = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() - 7);
    setSelectedDate(date.toISOString().slice(0, 10));
  };

  const goToNextWeek = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + 7);
    setSelectedDate(date.toISOString().slice(0, 10));
  };

  const goToToday = () => {
    setSelectedDate(new Date().toISOString().slice(0, 10));
  };

  const openCancelBookingModal = (booking) => {
    setSelectedBooking(booking);
    setCancelModalOpen(true);
  };

  const closeCancelModal = () => {
    setCancelModalOpen(false);
    setSelectedBooking(null);
    setCancelReason('');
  };

  const handleCancelBooking = async () => {
    try {
      const payload = { status: 'CANCELLED' };
      if (cancelReason.trim()) {
        payload.cancel_reason = cancelReason;
      }
      
      await api.cancelBooking(selectedBooking.id, payload);
      alert('Booking cancelled successfully');
      
      // Refresh bookings
      const updatedBookings = await api.bookings();
      setBookings(updatedBookings);
      
      closeCancelModal();
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      alert('Failed to cancel booking. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">My Bookings</h1>
        <div className="flex items-center justify-center py-12">
          <p className="text-slate-500 dark:text-slate-400">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  // Operating hours: 9 AM - 6 PM
  const hours = Array.from({ length: 10 }, (_, i) => i + 9);

  const parseDay = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const weekLabel = `${parseDay(weekDays[0]).toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${parseDay(weekDays[6]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const nowTime = new Date();
  const todayKey = nowTime.toISOString().slice(0, 10);
  const weekBtn = "px-4 py-2 rounded-xl text-sm font-semibold border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:border-aurak-gold transition";
  const statTiles = [
    { label: 'Total Bookings', value: bookings.length, dot: 'bg-aurak-red-2' },
    {
      label: 'This Week',
      value: bookings.filter(b => {
        if (!b.start_at) return false;
        const bookingDate = b.start_at.slice(0, 10);
        return weekDays.includes(bookingDate);
      }).length,
      dot: 'bg-aurak-gold-2',
    },
    { label: 'Confirmed', value: bookings.filter(b => b.status === 'CONFIRMED').length, dot: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Schedule</div>
          <h1 className="text-3xl font-extrabold">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{weekLabel}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={goToPreviousWeek} className={weekBtn}>← Previous Week</button>
          <button onClick={goToToday} className="btn-brand text-sm">Today</button>
          <button onClick={goToNextWeek} className={weekBtn}>Next Week →</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statTiles.map((s) => (
          <div key={s.label} className="glass px-5 py-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
              <span className={`h-2 w-2 rounded-full ${s.dot}`} />{s.label}
            </p>
            <p className="font-display text-3xl font-extrabold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[880px]">
            {/* Header with days */}
            <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-black/10 dark:border-white/10">
              <div className="p-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 self-end">Time</div>
              {weekDays.map((day) => {
                const date = parseDay(day);
                const isToday = day === todayKey;
                return (
                  <div key={day} className={`flex flex-col items-center gap-1 py-3 border-l border-black/5 dark:border-white/5 ${isToday ? 'bg-aurak-red-2/[.07]' : ''}`}>
                    <div className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${isToday ? 'text-aurak-red-2' : 'text-slate-500 dark:text-slate-400'}`}>
                      {date.toLocaleDateString([], { weekday: 'short' })}
                    </div>
                    <div className={`grid h-9 w-9 place-items-center rounded-full font-display text-lg font-bold ${isToday ? 'bg-gradient-to-br from-aurak-red-2 to-aurak-red text-white shadow-[0_8px_18px_-8px_rgba(226,48,63,.8)]' : ''}`}>
                      {date.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Time slots grid */}
            {hours.map((hour) => {
              const displayHour = hour > 12 ? hour - 12 : hour;
              const period = hour >= 12 ? 'PM' : 'AM';
              const timeLabel = `${displayHour}:00 ${period}`;

              return (
                <div key={hour} className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))]">
                  <div className="pr-3 pt-1.5 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {timeLabel}
                  </div>
                  {weekDays.map((day) => {
                    const dayBookings = getBookingsForDayAndHour(day, hour);
                    const isToday = day === todayKey;
                    const showNow = isToday && nowTime.getHours() === hour;

                    return (
                      <div key={`${day}-${hour}`} className={`relative min-h-[88px] border-l border-t border-black/5 dark:border-white/5 p-1.5 ${isToday ? 'bg-aurak-red-2/[.04]' : ''}`}>
                        {showNow && (
                          <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: `${(nowTime.getMinutes() / 60) * 100}%` }}>
                            <span className="-ml-1 h-2 w-2 rounded-full bg-aurak-red-2 shadow-[0_0_8px_rgba(226,48,63,.9)]" />
                            <span className="h-px flex-1 bg-aurak-red-2" />
                          </div>
                        )}
                        {/* Booked Slots */}
                        {dayBookings.map((booking, idx) => {
                          // Check if session has ended
                          const sessionEnded = booking.end_at ? new Date(booking.end_at) < new Date() : false;

                          return (
                            <div
                              key={`booking-${idx}`}
                              onClick={() => !sessionEnded && openCancelBookingModal(booking)}
                              className={`mb-1 rounded-xl p-2 text-xs transition ${sessionEnded
                                ? 'border border-dashed border-black/15 dark:border-white/15 bg-black/[.03] dark:bg-white/[.03] opacity-70 cursor-not-allowed'
                                : 'border border-aurak-red-2/40 bg-gradient-to-br from-aurak-red-2/25 to-aurak-gold-2/15 shadow-[0_10px_20px_-12px_rgba(226,48,63,.7)] cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_16px_26px_-12px_rgba(226,48,63,.8)]'}`}
                              title={sessionEnded ? "Session completed" : "Click to cancel booking"}
                            >
                              <div className="font-display text-[13px] font-bold leading-tight text-slate-900 dark:text-white">
                                {sessionEnded ? 'COMPLETED' : (booking.subject || 'Tutoring Session')}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
                                Tutor: {booking.tutor_name}
                              </div>
                              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                {booking.start_at ? new Date(booking.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} -
                                {booking.end_at ? new Date(booking.end_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {bookings.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-500 dark:text-slate-400">You don't have any bookings yet.</p>
          <Link to="/schedule" className="text-aurak-red hover:underline mt-2 inline-block">
            Browse available tutors →
          </Link>
        </div>
      )}

      {/* Cancel Booking Modal */}
      {cancelModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeCancelModal}>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Cancel Booking</h2>
            
            <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700 rounded">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Tutor:</strong> {selectedBooking.tutor_name}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Subject:</strong> {selectedBooking.subject}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Time:</strong> {selectedBooking.start_at ? new Date(selectedBooking.start_at).toLocaleString() : 'N/A'}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                Reason for Cancellation <span className="text-slate-400">(optional)</span>
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Optional: Let the tutor know why you're cancelling"
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                rows="4"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={closeCancelModal}
                className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={handleCancelBooking}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TutorDashboard() {
  const [me, setMe] = useState(null);
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isTutorCancelling, setIsTutorCancelling] = useState(false);
  const [blockSlotModalOpen, setBlockSlotModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [selectedCompletionBooking, setSelectedCompletionBooking] = useState(null);
  const [actualDuration, setActualDuration] = useState(60);

  useEffect(() => {
    // First get current user info
    api.me().then(user => {
      setMe(user);
      console.log('Fetching slots for tutor ID:', user.id);
      // Then fetch tutor's availability slots using their ID
      return Promise.all([
        api.availability(user.id, {}).then(data => {
          console.log('Received slots:', data);
          setSlots(data);
          return data;
        }).catch(err => {
          console.error('Error fetching slots:', err);
          setSlots([]);
        }),
        api.bookings({ as: 'tutor' }).then(data => {
          console.log('Received bookings:', data);
          setBookings(data);
          return data;
        }).catch(err => {
          console.error('Error fetching bookings:', err);
          setBookings([]);
        })
      ]);
    }).finally(() => setLoading(false));
  }, []);

  // Group slots and bookings by day and time
  const getWeekDays = (dateStr) => {
    // Parse date without timezone issues
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    
    const dayOfWeek = date.getDay();
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    });
  };

  const weekDays = getWeekDays(selectedDate);
  const hours = Array.from({ length: 10 }, (_, i) => i + 9); // 9 AM - 6 PM (9, 10, 11, 12, 13, 14, 15, 16, 17, 18)

  const getSlotsForDayAndHour = (day, hour) => {
    return slots.filter(slot => {
      const slotDate = slot.start_at?.slice(0, 10) || '';
      const slotHour = slot.start_at ? new Date(slot.start_at).getHours() : -1;
      return slotDate === day && slotHour === hour;
    });
  };
  const getBookingsForDayAndHour = (day, hour) => {
    return bookings.filter(booking => {
      const bookingDate = booking.start_at?.slice(0, 10) || '';
      const bookingHour = booking.start_at ? new Date(booking.start_at).getHours() : -1;
      return bookingDate === day && bookingHour === hour && !booking.status?.startsWith('CANCELED');
    });
  };

  const calculateBookingPercentage = (booking) => {
    if (!booking.start_at || !booking.end_at) return 0;
    const start = new Date(booking.start_at);
    const end = new Date(booking.end_at);
    const duration = (end - start) / (1000 * 60); // minutes
    return (duration / 60) * 100; // percentage of 1 hour
  };

  const getBookingColor = (percentage) => {
    if (percentage <= 25) return 'bg-blue-200 dark:bg-blue-800';
    if (percentage <= 50) return 'bg-green-200 dark:bg-green-800';
    if (percentage <= 75) return 'bg-yellow-200 dark:bg-yellow-800';
    return 'bg-orange-200 dark:bg-orange-800';
  };

  const goToPreviousWeek = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() - 7);
    setSelectedDate(date.toISOString().slice(0, 10));
  };

  const goToNextWeek = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + 7);
    setSelectedDate(date.toISOString().slice(0, 10));
  };

  const goToToday = () => {
    setSelectedDate(new Date().toISOString().slice(0, 10));
  };

  const openCancelBookingModal = (booking, isTeacher = false) => {
    setSelectedBooking(booking);
    setIsTutorCancelling(isTeacher);
    setCancelModalOpen(true);
  };

  const closeCancelModal = () => {
    setCancelModalOpen(false);
    setSelectedBooking(null);
    setCancelReason('');
    setIsTutorCancelling(false);
  };

  const handleCancelBooking = async () => {
    // For tutors, reason is mandatory
    if (isTutorCancelling && !cancelReason.trim()) {
      alert('Please provide a reason for cancellation');
      return;
    }

    try {
      const payload = { status: 'CANCELLED' };
      if (cancelReason.trim()) {
        payload.cancel_reason = cancelReason;
      }
      
      await api.cancelBooking(selectedBooking.id, payload);
      alert('Booking cancelled successfully');
      
      // Refresh both bookings AND slots (for tutors, cancellation removes the slot)
      const [updatedBookings, updatedSlots] = await Promise.all([
        api.bookings({ as: 'tutor' }),
        me ? api.availability(me.id, {}) : Promise.resolve([])
      ]);
      setBookings(updatedBookings);
      setSlots(updatedSlots);
      
      closeCancelModal();
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      alert('Failed to cancel booking. Please try again.');
    }
  };

  const openBlockSlotModal = (slot) => {
    setSelectedSlot(slot);
    setBlockSlotModalOpen(true);
  };

  const closeBlockSlotModal = () => {
    setBlockSlotModalOpen(false);
    setSelectedSlot(null);
  };

  const handleBlockSlot = async () => {
    try {
      await api.blockSlot(selectedSlot.id);
      alert('Time slot blocked successfully. Students can no longer book this time.');
      
      // Refresh slots to remove the blocked one
      if (me) {
        const updatedSlots = await api.availability(me.id, {});
        setSlots(updatedSlots);
      }
      
      closeBlockSlotModal();
    } catch (error) {
      console.error('Failed to block slot:', error);
      alert('Failed to block time slot. Please try again.');
    }
  };

  const openCompletionModal = (booking) => {
    setSelectedCompletionBooking(booking);
    // Default to booked duration if available
    if (booking.start_at && booking.end_at) {
      const bookedMinutes = (new Date(booking.end_at) - new Date(booking.start_at)) / (1000 * 60);
      setActualDuration(Math.min(Math.round(bookedMinutes / 5) * 5, 60));
    } else {
      setActualDuration(60);
    }
    setCompletionModalOpen(true);
  };

  const closeCompletionModal = () => {
    setCompletionModalOpen(false);
    setSelectedCompletionBooking(null);
    setActualDuration(60);
  };

  const markAsCompleted = (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (booking) {
      openCompletionModal(booking);
    }
  };

  const handleConfirmCompletion = async () => {
    if (!selectedCompletionBooking) return;
    
    try {
      // Use the custom backend action
      const response = await fetch(`${API_BASE_URL}/api/scheduling/bookings/${selectedCompletionBooking.id}/mark-completed/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify({
          actual_duration_minutes: actualDuration
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Backend error:', errorData);
        alert(`Failed to update: ${errorData.detail || JSON.stringify(errorData)}`);
        return;
      }
      
      const result = await response.json();
      console.log('Updated booking:', result);
      alert(`Session marked as completed! Actual duration: ${actualDuration} minutes`);
      
      closeCompletionModal();
      
      // Refresh bookings
      const updatedBookings = await api.bookings({ as: 'tutor' });
      setBookings(updatedBookings);
    } catch (error) {
      console.error('Failed to mark as completed:', error);
      alert('Failed to update session status: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">My Availability & Bookings</h1>
        <div className="flex items-center justify-center py-12">
          <p className="text-slate-500 dark:text-slate-400">Loading calendar...</p>
        </div>
      </div>
    );
  }

  const parseDay = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const nowTime = new Date();
  const todayKey = `${nowTime.getFullYear()}-${String(nowTime.getMonth() + 1).padStart(2, '0')}-${String(nowTime.getDate()).padStart(2, '0')}`;
  const weekLabel = `${parseDay(weekDays[0]).toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${parseDay(weekDays[6]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const weekBtn = "px-4 py-2 rounded-xl text-sm font-semibold border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:border-aurak-gold transition";
  const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Schedule</div>
          <h1 className="text-3xl font-extrabold">My Availability & Bookings</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{weekLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={goToPreviousWeek} className={weekBtn}>← Previous</button>
          <button onClick={goToToday} className="btn-brand text-sm">Today</button>
          <button onClick={goToNextWeek} className={weekBtn}>Next →</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass px-5 py-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400"><span className="h-2 w-2 rounded-full bg-aurak-gold-2" />Available Slots</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{slots.length}</p>
        </div>
        <div className="glass px-5 py-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400"><span className="h-2 w-2 rounded-full bg-aurak-red-2" />Total Bookings</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{bookings.length}</p>
        </div>
      </div>

      {/* No slots message */}
      {slots.length === 0 && (
        <div className="p-6 text-center bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl">
          <p className="text-yellow-800 dark:text-yellow-200 font-medium mb-2">No Available Slots Found</p>
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            You don't have any available slots set up yet, or all your slots are in the past.
            Please contact an administrator to set up your availability schedule.
          </p>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            {/* Header */}
            <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-black/10 dark:border-white/10">
              <div className="p-3 self-end font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Time</div>
              {weekDays.map((day) => {
                const date = parseDay(day);
                const isToday = day === todayKey;
                return (
                  <div key={day} className={`flex flex-col items-center gap-1 py-3 border-l border-black/5 dark:border-white/5 ${isToday ? 'bg-aurak-red-2/[.07]' : ''}`}>
                    <div className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${isToday ? 'text-aurak-red-2' : 'text-slate-500 dark:text-slate-400'}`}>
                      {date.toLocaleDateString([], { weekday: 'short' })}
                    </div>
                    <div className={`grid h-9 w-9 place-items-center rounded-full font-display text-lg font-bold ${isToday ? 'bg-gradient-to-br from-aurak-red-2 to-aurak-red text-white shadow-[0_8px_18px_-8px_rgba(226,48,63,.8)]' : ''}`}>
                      {date.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Time Slots */}
            {hours.map((hour) => {
              // Format hour as AM/PM
              const displayHour = hour > 12 ? hour - 12 : hour;
              const period = hour >= 12 ? 'PM' : 'AM';
              const timeLabel = `${displayHour}:00 ${period}`;

              return (
                <div key={hour} className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))]">
                  <div className="pr-3 pt-1.5 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {timeLabel}
                  </div>
                  {weekDays.map((day) => {
                    const daySlots = getSlotsForDayAndHour(day, hour);
                    const dayBookings = getBookingsForDayAndHour(day, hour);
                    const isToday = day === todayKey;
                    const showNow = isToday && nowTime.getHours() === hour;

                    // Check if there's a booking for this slot
                    const hasBooking = dayBookings.length > 0;

                  return (
                    <div key={`${day}-${hour}`} className={`relative h-[120px] overflow-hidden border-l border-t border-black/5 dark:border-white/5 ${isToday ? 'bg-aurak-red-2/[.04]' : ''}`}>
                      {showNow && (
                        <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: `${(nowTime.getMinutes() / 60) * 100}%` }}>
                          <span className="-ml-1 h-2 w-2 rounded-full bg-aurak-red-2 shadow-[0_0_8px_rgba(226,48,63,.9)]" />
                          <span className="h-px flex-1 bg-aurak-red-2" />
                        </div>
                      )}
                      {hasBooking ? (
                        // When there's a booking, show all bookings stacked vertically
                        <div className="h-full p-1.5 flex flex-col gap-1">
                          {dayBookings.map((booking, idx) => {
                            // Check if session has ended
                            const sessionEnded = booking.end_at ? new Date(booking.end_at) < new Date() : false;

                            return (
                              <div
                                key={`booking-${idx}`}
                                onClick={() => !sessionEnded && openCancelBookingModal(booking, true)}
                                className={`flex-1 min-h-0 rounded-xl p-2 text-xs flex flex-col justify-center transition ${sessionEnded
                                  ? 'border border-emerald-500/40 bg-emerald-500/10 cursor-not-allowed'
                                  : 'border border-aurak-red-2/40 bg-gradient-to-br from-aurak-red-2/25 to-aurak-gold-2/15 shadow-[0_10px_20px_-12px_rgba(226,48,63,.7)] cursor-pointer hover:-translate-y-0.5'}`}
                                title={sessionEnded ? "Session completed" : "Click to cancel booking"}
                              >
                                <div className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${sessionEnded ? 'text-emerald-700 dark:text-emerald-300' : 'text-aurak-red dark:text-aurak-red-2'}`}>
                                  {sessionEnded ? 'COMPLETED' : 'BOOKED'}
                                </div>
                                <div className="truncate font-display text-[13px] font-bold text-slate-900 dark:text-white">
                                  {booking.student_name || 'Student'}
                                </div>
                                <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                                  {booking.subject || 'Session'}
                                </div>
                                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                  {fmtTime(booking.start_at)} - {fmtTime(booking.end_at)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        // When there's NO booking, show available slots with text
                        <div className="h-full p-1.5 flex flex-col gap-1">
                          {daySlots.map((slot, idx) => {
                            const courses = Array.isArray(slot.courses) ? slot.courses.join(', ') : 'Available';
                            const displayCourses = courses.length > 50 ? courses.substring(0, 50) + '...' : courses;
                            return (
                              <div
                                key={`slot-${idx}`}
                                onClick={() => openBlockSlotModal(slot)}
                                className="flex-1 min-h-0 p-2 rounded-xl border border-dashed border-aurak-gold/50 bg-aurak-gold/[.08] text-slate-900 dark:text-slate-100 flex flex-col justify-center cursor-pointer hover:bg-aurak-gold/15 hover:border-aurak-gold transition-colors"
                                title={`${courses}\n\nClick to block this time slot`}
                              >
                                <div className="font-semibold text-xs break-words leading-snug">{displayCourses}</div>
                                <div className="font-mono text-[10px] mt-1 whitespace-nowrap text-slate-500 dark:text-slate-400">
                                  {fmtTime(slot.start_at)} - {fmtTime(slot.end_at)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border border-dashed border-aurak-gold/60 bg-aurak-gold/10"></div>
          <span>Available slot (click to block)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border border-aurak-red-2/40 bg-gradient-to-br from-aurak-red-2/30 to-aurak-gold-2/20"></div>
          <span>Booked (click to cancel)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border border-emerald-500/40 bg-emerald-500/15"></div>
          <span>Session ended</span>
        </div>
      </div>

      {/* Cancel Booking Modal */}
      {cancelModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeCancelModal}>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Cancel Booking</h2>
            
            <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700 rounded">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Student:</strong> {selectedBooking.student_name}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Time:</strong> {selectedBooking.start_at ? new Date(selectedBooking.start_at).toLocaleString() : 'N/A'}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                Reason for Cancellation {isTutorCancelling && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={isTutorCancelling ? "Please provide a reason (required)" : "Optional reason"}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                rows="4"
                required={isTutorCancelling}
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={closeCancelModal}
                className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={handleCancelBooking}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block Time Slot Modal */}
      {blockSlotModalOpen && selectedSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeBlockSlotModal}>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Block Time Slot</h2>
            
            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-3">
                <strong>⚠️ Warning:</strong> Blocking this time slot will prevent students from booking it.
              </p>
              <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                <p><strong>Date:</strong> {selectedSlot.start_at ? new Date(selectedSlot.start_at).toLocaleDateString() : 'N/A'}</p>
                <p><strong>Time:</strong> {selectedSlot.start_at ? new Date(selectedSlot.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} - {selectedSlot.end_at ? new Date(selectedSlot.end_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                <p><strong>Courses:</strong> {Array.isArray(selectedSlot.courses) ? selectedSlot.courses.join(', ') : 'Available'}</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              This action cannot be undone. If you need to make this time available again later, please contact an administrator.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={closeBlockSlotModal}
                className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleBlockSlot}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Block Time Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark as Completed Modal */}
      {completionModalOpen && selectedCompletionBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeCompletionModal}>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Mark Session as Completed</h2>
            
            <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                <strong>Student:</strong> {selectedCompletionBooking.student_name}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                <strong>Course:</strong> {selectedCompletionBooking.subject}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Scheduled Time:</strong> {selectedCompletionBooking.start_at ? new Date(selectedCompletionBooking.start_at).toLocaleString() : 'N/A'}
              </p>
            </div>

            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
                <strong>ℹ️ Note:</strong> Please select the actual duration of the session. This helps track accurate study hours for students.
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                Actual Session Duration <span className="text-red-500">*</span>
              </label>
              <select
                value={actualDuration}
                onChange={(e) => setActualDuration(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
              >
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={25}>25 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={35}>35 minutes</option>
                <option value={40}>40 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={50}>50 minutes</option>
                <option value={55}>55 minutes</option>
                <option value={60}>60 minutes (1 hour)</option>
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Select the actual time the student attended (not the booked time)
              </p>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={closeCompletionModal}
                className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCompletion}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
              >
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Catalog() {
  const [query, setQuery] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [dept, setDept] = useState("All");
  useEffect(() => { api.subjects({ search: query }).then(setSubjects).catch(() => setSubjects([])); }, [query]);

  const departments = [...new Set(subjects.map((s) => s.department).filter(Boolean))].sort();
  const shortDept = (d) => d.replace(/^Department of\s+/i, "").replace(/\s+Department$/i, "");
  const shown = dept === "All" ? subjects : subjects.filter((s) => s.department === dept);
  const pill = (active) => cls(
    "min-h-[38px] px-4 rounded-full border text-sm font-semibold transition-colors",
    active
      ? "border-aurak-gold bg-aurak-gold/15 text-aurak-gold dark:text-aurak-gold-2"
      : "border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:border-aurak-gold"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Catalog</div>
          <h1 className="text-3xl font-extrabold">Subject Catalog</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{shown.length} {shown.length === 1 ? "course" : "courses"}</p>
        </div>
        <div className="flex items-center gap-2 border border-black/10 rounded-xl px-3 py-2.5 bg-white text-slate-900 w-full max-w-md shadow-sm">
          <Search className="w-4 h-4 text-slate-500"/>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects…" className="outline-none w-full bg-transparent text-slate-900 placeholder:text-slate-400 [color-scheme:light]"/>
        </div>
      </div>

      {departments.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {["All", ...departments].map((d) => (
            <button key={d} type="button" aria-pressed={dept === d} onClick={() => setDept(d)} className={pill(dept === d)}>{shortDept(d)}</button>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {shown.map((s) => {
          const number = (s.code || "").match(/\d+/)?.[0];
          return (
            <div
              key={s.id}
              className="glass group relative flex min-h-[176px] flex-col overflow-hidden p-5 transition-[transform,box-shadow] duration-200 hover:shadow-[0_30px_60px_-30px_rgba(226,48,63,.55)]"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                e.currentTarget.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
              }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = ""; }}
            >
              {number && (
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-2 select-none font-display text-[110px] font-extrabold leading-none text-black/[.05] dark:text-white/[.05] transition-colors group-hover:text-aurak-red-2/10">
                  {number}
                </span>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {s.code && <span className="rounded-lg border border-aurak-gold/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-aurak-gold dark:text-aurak-gold-2">{s.code}</span>}
                {s.department && <span className="rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">{shortDept(s.department)}</span>}
              </div>
              <h3 className="mt-3 font-display text-lg font-bold leading-snug">{s.name}</h3>
              {s.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{s.description}</p>}
              <div className="relative mt-auto pt-4">
                <Link to={`/tutors?subject=${s.id}`} className="btn-brand px-3.5 py-1.5 text-sm">
                  Browse tutors <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>
          );
        })}
        {shown.length === 0 && <p className="text-slate-500 dark:text-slate-400">No courses match your search.</p>}
      </div>
    </div>
  );
}

function Tutors() {
  const [params] = useSearchParams();
  const subject = params.get("subject") || "";
  const [tutors, setTutors] = useState([]);
  useEffect(() => { api.tutors(subject ? { subject } : {}).then(setTutors).catch(() => setTutors([])); }, [subject]);
  
  // Find the highest rating
  const highestRating = tutors.length > 0 ? Math.max(...tutors.map(t => t.avg_rating || 0)) : 0;
  
  // Get all tutors with the highest rating (only if rating > 0)
  const recommendedTutors = highestRating > 0 
    ? tutors.filter(t => (t.avg_rating || 0) === highestRating)
    : [];
  
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-4">Tutors {subject && <span className="text-slate-500 text-base">(subject #{subject})</span>}</h1>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {tutors.map((t) => (<TutorCard key={t.id} tutor={t}/>))}
          {tutors.length === 0 && <p className="text-slate-500">No tutors found. Check /api/catalog/tutors/ endpoint.</p>}
        </div>
      </div>
      
      {recommendedTutors.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 fill-yellow-400 stroke-yellow-400" />
            Recommended Tutors
          </h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {recommendedTutors.map((t) => (<TutorCard key={t.id} tutor={t}/>))}
          </div>
        </div>
      )}
    </div>
  );
}

const starsEl = (n) => Array.from({ length: 5 }, (_, i) => <Star key={i} className={cls("w-4 h-4", i < (n||0) ? "fill-yellow-400" : "stroke-slate-300")} />);

const TutorCard = ({ tutor }) => (
  <Card>
    <div
      className="flex items-start gap-3 transition-transform"
      onMouseMove={(e) => {
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -6;
        const ry = ((x / rect.width) - 0.5) *  8;
        el.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "perspective(800px) rotateX(0deg) rotateY(0deg)")}
    >
      <img alt="avatar" src={tutor.avatar_url || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(tutor.name || tutor.email || "Tutor")}`} className="w-14 h-14 rounded-xl object-cover shadow" />
      <div className="grow">
        <div className="flex items-center justify-between">
          <Link to={`/tutors/${tutor.id}`} className="font-medium hover:underline">{tutor.name || tutor.email}</Link>
          <div className="flex items-center gap-1">{starsEl(Math.round(tutor.avg_rating || 0))}</div>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{tutor.bio || "Experienced tutor"}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-slate-700 dark:text-slate-300 font-medium">{tutor.rate ? `$${tutor.rate}/hr` : "Rate on request"}</span>
          <Link to={`/schedule?tutor=${tutor.id}`} className="px-3 py-1.5 rounded-xl bg-aurak-red text-white">Book</Link>
        </div>
      </div>
    </div>
  </Card>
);

function TutorDetail({ id }) {
  const [tutor, setTutor] = useState(null);
  const [reviews, setReviews] = useState([]);
  useEffect(() => { api.tutor(id).then(setTutor).catch(() => setTutor(null)); }, [id]);
  useEffect(() => { api.reviews({ tutor: id }).then(setReviews).catch(() => setReviews([])); }, [id]);
  if (!tutor) return <p className="text-slate-500">Loading…</p>;
  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-4">
        <Card>
          <div className="flex items-start gap-4">
            <img alt="avatar" src={tutor.avatar_url || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(tutor.name || "Tutor")}`} className="w-20 h-20 rounded-2xl"/>
            <div>
              <h1 className="text-2xl font-semibold">{tutor.name}</h1>
              <div className="flex items-center gap-1">{starsEl(Math.round(tutor.avg_rating || 0))}</div>
              <p className="text-slate-600 mt-2">{tutor.bio}</p>
            </div>
          </div>
        </Card>
        <Card>
          <h3 className="font-medium mb-2">Reviews</h3>
          <ReviewsList items={reviews} emptyText="No reviews yet." showNames={true} />
        </Card>
      </div>
      <div className="space-y-4">
        <Card>
          <h3 className="font-medium mb-2">Book a session</h3>
          <BookingWidget tutorId={id} />
        </Card>
      </div>
    </div>
  );
}

function BookingWidget({ tutorId }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0,10));
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [courses, setCourses] = useState([]);
  const [bookingForm, setBookingForm] = useState({
    course: '',
    start_time: '',
    end_time: '',
    duration: 60, // in minutes
    notes: '',
    additional_students: []
  });
  const [emailInput, setEmailInput] = useState('');
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: '', message: '', type: 'error' });
  const nav = useNavigate();

  useEffect(() => {
    api.availability(tutorId, { date }).then(setSlots).catch(() => setSlots([]));
    // Fetch courses that this tutor teaches
    api.subjects({ tutor: tutorId }).then(setCourses).catch(() => setCourses([]));
  }, [tutorId, date]);

  const openBookingModal = (slot) => {
    setSelectedSlot(slot);
    // Pre-fill start time from slot
    if (slot.start_at) {
      const startDate = new Date(slot.start_at);
      const endDate = new Date(slot.end_at);
      setBookingForm({
        ...bookingForm,
        start_time: startDate.toTimeString().slice(0, 5), // HH:MM format
        end_time: endDate.toTimeString().slice(0, 5),
        duration: (endDate - startDate) / (1000 * 60) // minutes
      });
    }
  };

  const closeModal = () => {
    setSelectedSlot(null);
    setBookingForm({
      course: '',
      start_time: '',
      end_time: '',
      duration: 60,
      notes: ''
    });
  };

  const handleDurationChange = (minutes) => {
    setBookingForm({ ...bookingForm, duration: minutes });
    if (bookingForm.start_time && selectedSlot) {
      // Calculate end time based on duration
      const slotStart = new Date(selectedSlot.start_at);
      const [hours, mins] = bookingForm.start_time.split(':');
      const startDateTime = new Date(slotStart);
      startDateTime.setHours(parseInt(hours), parseInt(mins), 0);
      
      const endDateTime = new Date(startDateTime.getTime() + minutes * 60000);
      const endTime = `${endDateTime.getHours().toString().padStart(2, '0')}:${endDateTime.getMinutes().toString().padStart(2, '0')}`;
      setBookingForm({ ...bookingForm, duration: minutes, end_time: endTime });
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    
    if (!bookingForm.course) {
      setAlertModal({
        isOpen: true,
        title: 'Course Required',
        message: 'Please select a course before booking.',
        type: 'warning'
      });
      return;
    }

    try {
      // Create start and end datetime strings
      const slotDate = new Date(selectedSlot.start_at);
      const [startHours, startMins] = bookingForm.start_time.split(':');
      const [endHours, endMins] = bookingForm.end_time.split(':');
      
      const startDateTime = new Date(slotDate);
      startDateTime.setHours(parseInt(startHours), parseInt(startMins), 0);
      
      const endDateTime = new Date(slotDate);
      endDateTime.setHours(parseInt(endHours), parseInt(endMins), 0);

      await api.book({
        tutor: tutorId,
        course: parseInt(bookingForm.course),
        slot: selectedSlot.id,
        start_at: startDateTime.toISOString(),
        end_at: endDateTime.toISOString(),
        notes: bookingForm.notes,
        additional_students: bookingForm.additional_students
      });
      
      closeModal();
      setAlertModal({
        isOpen: true,
        title: 'Booking Successful!',
        message: 'Your session has been booked successfully! Email notifications have been sent to all participants.',
        type: 'success'
      });
      setTimeout(() => {
        setAlertModal({ isOpen: false, title: '', message: '', type: 'error' });
      }, 3000);
      // Redirect after user sees success message
      setTimeout(() => nav("/dashboard/student"), 2500);
    } catch (e) {
      // Parse error message to show clean text
      let errorMessage = 'Booking failed. Please try again.';
      if (e.message) {
        // Remove HTTP status codes and technical jargon
        errorMessage = e.message.replace(/HTTP \d+:\s*/i, '').replace(/\["non_field_errors":\["|"\]\]/g, '');
        // Clean up common error patterns
        if (errorMessage.includes('overlaps')) {
          errorMessage = 'This booking overlaps with an existing session. Please choose a different time slot.';
        }
      }
      
      setAlertModal({
        isOpen: true,
        title: 'Booking Failed',
        message: errorMessage,
        type: 'error'
      });
    }
  };
  const formatTime = (dateStr) => {
    if (!dateStr) return 'Invalid Date';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Invalid Date';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid Date';
      
      // Use UTC to avoid timezone shifts
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth();
      const day = date.getUTCDate();
      
      const localDate = new Date(year, month, day);
      return localDate.toLocaleDateString();
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <div className="space-y-3">
      <input 
        type="date" 
        value={date} 
        onChange={(e) => setDate(e.target.value)} 
        className="px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-600 dark:text-white w-full"
      />
      <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto">
        {slots.length === 0 && <p className="text-slate-500 dark:text-slate-400 col-span-2">No available slots for this date.</p>}
        {slots.map((s, idx) => {
          const startTime = formatTime(s.start_at);
          const endTime = formatTime(s.end_at);
          const slotDate = formatDate(s.start_at);
          const courses = Array.isArray(s.courses) ? s.courses.join(', ') : '';
          
          return (
            <button 
              key={`${s.start_at}-${idx}`} 
              onClick={() => openBookingModal(s)} 
              className="px-3 py-2 rounded-xl border hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:border-slate-600 text-left transition-colors"
            >
              <div className="font-medium text-slate-900 dark:text-white">
                {startTime} - {endTime}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{slotDate}</div>
              {courses && <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">{courses}</div>}
            </button>
          );
        })}
      </div>

      {/* Booking Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div 
            className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">Book a Session</h3>
            
            <form onSubmit={submitBooking} className="space-y-4">
              {/* Selected Slot Info */}
              <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded-xl">
                <div className="text-sm text-slate-600 dark:text-slate-400">Selected Slot</div>
                <div className="font-medium text-slate-900 dark:text-white">
                  {formatDate(selectedSlot.start_at)}
                </div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                  {formatTime(selectedSlot.start_at)} - {formatTime(selectedSlot.end_at)}
                </div>
              </div>

              {/* Course Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Course/Subject *
                </label>
                <select
                  value={bookingForm.course}
                  onChange={(e) => setBookingForm({ ...bookingForm, course: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                  required
                >
                  <option value="">Select a course...</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duration Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Duration *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleDurationChange(mins)}
                      className={cls(
                        "px-3 py-2 rounded-xl border text-sm font-medium transition-colors",
                        bookingForm.duration === mins
                          ? "bg-blue-600 text-white border-blue-600"
                          : "border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Display */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={bookingForm.start_time}
                    onChange={(e) => setBookingForm({ ...bookingForm, start_time: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={bookingForm.end_time}
                    onChange={(e) => setBookingForm({ ...bookingForm, end_time: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                    required
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Notes (optional)
                </label>
                <textarea 
                  value={bookingForm.notes} 
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })} 
                  placeholder="Any special requests or topics you'd like to cover..."
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                  rows="3"
                />
              </div>

              {/* Additional Students for Group Booking */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Additional Students (Optional)
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Add email addresses of other students joining this session
                </p>
                
                {/* Display added emails as chips */}
                {bookingForm.additional_students.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {bookingForm.additional_students.map((email, idx) => (
                      <div key={idx} className="flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-sm">
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = bookingForm.additional_students.filter((_, i) => i !== idx);
                            setBookingForm({ ...bookingForm, additional_students: updated });
                          }}
                          className="text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-blue-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Input to add emails */}
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="student@aurak.edu"
                    className="flex-1 px-3 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (emailInput && emailInput.includes('@')) {
                          setBookingForm({ 
                            ...bookingForm, 
                            additional_students: [...bookingForm.additional_students, emailInput] 
                          });
                          setEmailInput('');
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (emailInput && emailInput.includes('@')) {
                        setBookingForm({ 
                          ...bookingForm, 
                          additional_students: [...bookingForm.additional_students, emailInput] 
                        });
                        setEmailInput('');
                      }
                    }}
                    className="px-3 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
}

function Schedule() {
  const [params] = useSearchParams();
  const tutor = params.get("tutor");
  const success = params.get("success");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Schedule</h1>
      {success && <Card><p className="text-green-700">Booking created! Check your email for confirmation.</p></Card>}
      {tutor ? (
        <Card>
          <h3 className="font-medium mb-2">Book with Tutor #{tutor}</h3>
          <BookingWidget tutorId={tutor} />
        </Card>
      ) : (
        <Card>
          <p>Select a tutor from the <Link to="/tutors" className="text-indigo-600 underline">tutors page</Link> to see available slots.</p>
        </Card>
      )}
    </div>
  );
}

function ReviewsList({ items, compact=false, emptyText = "No reviews.", showNames=false }) {
  const [data, setData] = useState(items || []);
  useEffect(() => { if (!items) api.reviews({ limit: compact ? 3 : 50 }).then(setData).catch(() => setData([])); }, [items, compact]);
  if (!data || data.length === 0) return <p className="text-slate-500">{emptyText}</p>;
  return (
    <div className={cls("space-y-3", compact && "divide-y")}>
      {data.map((r) => (
        <div key={r.id} className={cls("py-2", compact && "pt-3")}>
          <div className="flex items-center justify-between">
            <div className="font-medium">{showNames ? (r.reviewer_name || "Student") : "Anonymous"}</div>
            <div className="flex items-center gap-1">{starsEl(r.rating)}</div>
          </div>
          <p className="text-slate-700 dark:text-slate-300 text-sm mt-1">{r.comment}</p>
        </div>
      ))}
    </div>
  );
}
function Reviews() {
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Reviews</h1>
      <Card>
        <ReviewsList />
      </Card>
    </div>
  );
}

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: '', message: '', type: 'error' });
  
  const submit = async (e) => {
    e.preventDefault();
    console.log('Login submitted'); // ADD THIS
    try { 
      await api.login({ email, password }); 
      console.log('Login successful, showing modal'); // ADD THIS
      setAlertModal({ isOpen: true, title: 'Success!', message: 'Login successful! Redirecting...', type: 'success' });
      setTimeout(() => {
        setAlertModal({ isOpen: false, title: '', message: '', type: 'error' });
        nav("/home");
      }, 2000);
    } catch (e) { 
      console.log('Login failed, showing error modal:', e.message); // ADD THIS
      setAlertModal({ isOpen: true, title: 'Login Failed', message: e.message || 'Invalid credentials', type: 'error' });
    }
  };  
  return (
    <>
      <AuthCard title="Login" onSubmit={submit} submitText="Sign in">
        <Input label="Email" value={email} onChange={setEmail} type="email"/>
        <Input label="Password" value={password} onChange={setPassword} type="password"/>
      </AuthCard>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </>
  );
}

function Register() {
  const nav = useNavigate();
  const [first_name, setFirst] = useState("");
  const [last_name, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(ROLES.STUDENT);
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: '', message: '', type: 'error' });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.register({ email, password, first_name, last_name, role });
      await api.login({ email, password });
      setAlertModal({ isOpen: true, title: 'Success!', message: 'Registration successful! Redirecting...', type: 'success' });
      setTimeout(() => nav("/home"), 1500);
    } catch (e) { 
      setAlertModal({ isOpen: true, title: 'Registration Failed', message: e.message || 'Please try again', type: 'error' });
    }
  };

  return (
    <>
      <AuthCard title="Create an account" onSubmit={submit} submitText="Register">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="First name" value={first_name} onChange={setFirst}/>
          <Input label="Last name" value={last_name} onChange={setLast}/>
        </div>
        <Input label="Email" value={email} onChange={setEmail} type="email"/>
        <Input label="Password" value={password} onChange={setPassword} type="password"/>

        {/* role select */}
        <label className="block">
          <div className="text-sm text-slate-700 mb-2">Register as</div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer">
              <input type="radio" name="role" value={ROLES.STUDENT}
                checked={role === ROLES.STUDENT} onChange={() => setRole(ROLES.STUDENT)} />
              <span>Student</span>
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer">
              <input type="radio" name="role" value={ROLES.TUTOR}
                checked={role === ROLES.TUTOR} onChange={() => setRole(ROLES.TUTOR)} />
              <span>Tutor</span>
            </label>
          </div>
        </label>
      </AuthCard>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </>
  );
}

function Account() {
  const [me, setMe] = useState(null);
  const [bookingHistory, setBookingHistory] = useState([]);
  const [taughtCourses, setTaughtCourses] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [myReviews, setMyReviews] = useState([]); // Reviews I've written as a student
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedBookingForReview, setSelectedBookingForReview] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  
  // Edit mode states
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingTutorInfo, setEditingTutorInfo] = useState(false);
  const [editingCourses, setEditingCourses] = useState(false);
  const [editingAvailability, setEditingAvailability] = useState(false);
  
  // Photo upload states
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const photoInputRef = useRef(null);
  
  // Form data states
  const [profileForm, setProfileForm] = useState({});
  const [tutorInfoForm, setTutorInfoForm] = useState({});
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [availabilityForm, setAvailabilityForm] = useState([]);
  
  // All courses list (for course selection)
  const [allCourses, setAllCourses] = useState([]);
  const [weeklyAvailability, setWeeklyAvailability] = useState([]);
  
  // Debug: Monitor me state changes
  useEffect(() => {
    if (me) {
      console.log('me state updated:', {
        role: me.role,
        tutor_profile: me.tutor_profile,
        photo: me.tutor_profile?.photo
      });
    }
  }, [me]);
  
  useEffect(() => { 
    api.me().then(user => {
      setMe(user);
      
      // Initialize form data with current user data
      setProfileForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        gender: user.gender || ''
      });
      
      if (user.tutor_profile) {
        setTutorInfoForm({
          bio: user.tutor_profile.bio || '',
          experience_years: user.tutor_profile.experience_years || 0,
          photo: user.tutor_profile.photo || ''
        });
      }
      
      // Fetch booking history based on role
      if (user.role === ROLES.STUDENT) {
        // Get student's booking history (including completed and cancelled)
        api.bookings({ include_cancelled: true }).then(bookings => {
          setBookingHistory(bookings);
          setLoadingHistory(false);
        }).catch(() => {
          setBookingHistory([]);
          setLoadingHistory(false);
        });
        
        // Fetch all reviews to check which bookings have been reviewed
        api.reviews({}).then(allReviews => {
          setMyReviews(allReviews);
        }).catch(() => setMyReviews([]));
        
      } else if (user.role === ROLES.TUTOR) {
        // Get tutor's teaching history
        api.bookings({ as: 'tutor', include_cancelled: true }).then(bookings => {
          setBookingHistory(bookings);
          setLoadingHistory(false);
        }).catch(() => {
          setBookingHistory([]);
          setLoadingHistory(false);
        });
        
        // Fetch ALL courses for course selection
        api.subjects().then(courses => {
          setAllCourses(courses);
          
          // Get courses the tutor teaches from database
          fetch(`${API_BASE_URL}/api/accounts/my-courses/`, {
            headers: { 'Authorization': `Bearer ${storage.token}` }
          })
            .then(res => res.json())
            .then(data => {
              const courseNames = data.courses.map(c => c.name);
              const courseIds = data.courses.map(c => c.id);
              setTaughtCourses(courseNames);
              setSelectedCourseIds(courseIds);
            })
            .catch(() => {
              setTaughtCourses([]);
              setSelectedCourseIds([]);
            });
        }).catch(() => {
          setAllCourses([]);
          setTaughtCourses([]);
        });
        
        // Fetch weekly availability
        fetch(`${API_BASE_URL}/api/accounts/weekly-availability/`, {
          headers: { 'Authorization': `Bearer ${storage.token}` }
        })
          .then(res => res.json())
          .then(data => {
            setWeeklyAvailability(data);
            setAvailabilityForm(data);
          })
          .catch(() => setWeeklyAvailability([]));
        
        // Fetch reviews for this tutor
        api.reviews({ tutor: user.id }).then(setReviews).catch(() => setReviews([]));
      }
    }).catch(() => setMe(null));
  }, []);
  
  // Helper function to check if a booking has been reviewed
  const hasBeenReviewed = (bookingId) => {
    return myReviews.some(review => review.booking === bookingId);
  };
  
  const openReviewModal = (booking) => {
    setSelectedBookingForReview(booking);
    setReviewRating(5);
    setReviewComment('');
    setReviewModalOpen(true);
  };
  
  const closeReviewModal = () => {
    setReviewModalOpen(false);
    setSelectedBookingForReview(null);
    setReviewRating(5);
    setReviewComment('');
  };
  
  const handleSubmitReview = async () => {
    if (!selectedBookingForReview) return;
    
    if (reviewRating < 1 || reviewRating > 5) {
      alert('Please select a rating between 1 and 5 stars');
      return;
    }
    
    setSubmittingReview(true);
    
    const reviewData = {
      booking: selectedBookingForReview.id,
      tutor: selectedBookingForReview.tutor_id,  // Changed from tutor to tutor_id
      rating: reviewRating,
      comment: reviewComment
    };
    
    console.log('Submitting review:', reviewData);
    console.log('Selected booking:', selectedBookingForReview);
    
    try {
      const result = await api.addReview(reviewData);
      console.log('Review submitted successfully:', result);
      
      alert('Review submitted successfully!');
      closeReviewModal();
      
      // Refresh reviews list
      const updatedReviews = await api.reviews({});
      setMyReviews(updatedReviews);
      
      // Refresh booking history
      const updatedBookings = await api.bookings({ include_cancelled: true });
      setBookingHistory(updatedBookings);
    } catch (error) {
      console.error('Failed to submit review:', error);
      console.error('Error details:', error.message);
      // Parse the error message to show more details
      let errorMessage = 'Failed to submit review.';
      if (error.message) {
        try {
          // Try to parse JSON error from backend
          const errorData = JSON.parse(error.message.split(': ')[1] || '{}');
          console.log('Parsed error:', errorData);
          if (errorData.booking) {
            errorMessage = Array.isArray(errorData.booking) ? errorData.booking[0] : errorData.booking;
          } else if (errorData.detail) {
            errorMessage = errorData.detail;
          } else {
            errorMessage = error.message;
          }
        } catch (parseError) {
          console.error('Could not parse error:', parseError);
          errorMessage = error.message;
        }
      }
      alert(errorMessage);
    } finally {
      setSubmittingReview(false);
    }
  };
  
  // Handler functions for editing profile
  const handleSaveProfile = async () => {
    try {
      // Photo is already saved during upload, no need to save it again here
      
      const response = await fetch(`${API_BASE_URL}/api/accounts/update-profile/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify(profileForm)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update profile');
      }
      
      const data = await response.json();
      
      // Check if it's a pending request (for tutors)
      if (data.pending) {
        alert('Change request submitted! Waiting for manager approval.');
      } else {
        setMe(data.user);
        alert('Profile updated successfully!');
      }
      setEditingProfile(false);
    } catch (error) {
      alert('Failed to update profile: ' + error.message);
    }
  };
  
  const handleSaveTutorInfo = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/update-tutor-info/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify(tutorInfoForm)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update tutor info');
      }
      
      const data = await response.json();
      
      // Check if it's a pending request
      if (data.pending) {
        alert('Change request submitted! Waiting for manager approval.');
      } else {
        setMe(data.user);
        alert('Tutor information updated successfully!');
      }
      setEditingTutorInfo(false);
    } catch (error) {
      alert('Failed to update tutor info: ' + error.message);
    }
  };
  
  const handleRemovePhoto = async () => {
    if (!confirm('Are you sure you want to remove your profile picture?')) {
      return;
    }
    
    setUploadingPhoto(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/remove-profile-picture/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${storage.token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to remove photo');
      }
      
      // Update state to remove photo
      setMe(prevMe => {
        if (prevMe.role === ROLES.TUTOR) {
          return {
            ...prevMe,
            tutor_profile: {
              ...prevMe.tutor_profile,
              photo: ''
            }
          };
        } else if (prevMe.role === ROLES.STUDENT) {
          return {
            ...prevMe,
            student_profile: {
              ...prevMe.student_profile,
              photo: ''
            }
          };
        }
        return prevMe;
      });
      
      setTutorInfoForm(prev => ({
        ...prev, 
        photo: ''
      }));
      
      setPhotoPreview(null);
      
      alert('Profile picture removed successfully!');
      
    } catch (error) {
      alert('Failed to remove photo: ' + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };
  
  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    // Validate file size (32MB)
    if (file.size > 32 * 1024 * 1024) {
      alert('Image must be smaller than 32MB');
      return;
    }
    
    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
    
    // Upload to server
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      
      const response = await fetch(`${API_BASE_URL}/api/accounts/upload-profile-picture/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${storage.token}`
        },
        body: formData
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload photo');
      }
      
      const data = await response.json();
      
      console.log('Photo upload response:', data);
      console.log('Photo URL:', data.photo_url);
      console.log('User tutor_profile:', data.user?.tutor_profile);
      console.log('Tutor photo from response:', data.user?.tutor_profile?.photo);
      
      // Update the user state with the new photo - it's already saved on backend
      setMe(prevMe => {
        if (prevMe.role === ROLES.TUTOR) {
          return {
            ...prevMe,
            tutor_profile: {
              ...prevMe.tutor_profile,
              photo: data.photo_url
            }
          };
        } else if (prevMe.role === ROLES.STUDENT) {
          return {
            ...prevMe,
            student_profile: {
              ...prevMe.student_profile,
              photo: data.photo_url
            }
          };
        }
        return prevMe;
      });
      
      // Update the form with the new photo URL
      setTutorInfoForm(prev => ({
        ...prev, 
        photo: data.photo_url
      }));
      
      // Clear preview
      setPhotoPreview(null);
      
      alert('Profile picture uploaded successfully!');
      
    } catch (error) {
      alert('Failed to upload photo: ' + error.message);
      setPhotoPreview(null);
    } finally {
      setUploadingPhoto(false);
    }
  };
  
  const handleSaveCourses = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/update-courses/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify({ course_ids: selectedCourseIds })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update courses');
      }
      
      const data = await response.json();
      
      // Check if it's a pending request
      if (data.pending) {
        alert('Change request submitted! Waiting for manager approval.');
      } else {
        // Refresh taught courses
        const selectedCourseNames = allCourses
          .filter(c => selectedCourseIds.includes(c.id))
          .map(c => c.name);
        setTaughtCourses(selectedCourseNames);
        alert('Courses updated successfully!');
      }
      setEditingCourses(false);
    } catch (error) {
      alert('Failed to update courses: ' + error.message);
    }
  };
  
  const handleSaveAvailability = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/weekly-availability/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify({ schedules: availabilityForm })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update availability');
      }
      
      const data = await response.json();
      
      // Check if it's a pending request
      if (data.pending) {
        alert('Change request submitted! Waiting for manager approval.');
      } else {
        setWeeklyAvailability(availabilityForm);
        alert('Weekly availability updated successfully! Admin needs to run "generate_weekly_slots" command to create your booking slots.');
      }
      setEditingAvailability(false);
    } catch (error) {
      alert('Failed to update availability: ' + error.message);
    }
  };
  
  const addAvailabilitySlot = () => {
    setAvailabilityForm([...availabilityForm, { day_of_week: 'MON', start_time: '12:00', end_time: '13:00' }]);
  };
  
  const removeAvailabilitySlot = (index) => {
    setAvailabilityForm(availabilityForm.filter((_, i) => i !== index));
  };
  
  const updateAvailabilitySlot = (index, field, value) => {
    const updated = [...availabilityForm];
    updated[index] = { ...updated[index], [field]: value };
    setAvailabilityForm(updated);
  };
  
  const toggleCourseSelection = (courseId) => {
    if (selectedCourseIds.includes(courseId)) {
      setSelectedCourseIds(selectedCourseIds.filter(id => id !== courseId));
    } else {
      setSelectedCourseIds([...selectedCourseIds, courseId]);
    }
  };
  
  // State for completion modal
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [selectedCompletionBooking, setSelectedCompletionBooking] = useState(null);
  const [actualDuration, setActualDuration] = useState(60);

  const openCompletionModal = (booking) => {
    setSelectedCompletionBooking(booking);
    // Default to booked duration if available
    if (booking.start_at && booking.end_at) {
      const bookedMinutes = (new Date(booking.end_at) - new Date(booking.start_at)) / (1000 * 60);
      setActualDuration(Math.min(Math.round(bookedMinutes / 5) * 5, 60));
    } else {
      setActualDuration(60);
    }
    setCompletionModalOpen(true);
  };

  const closeCompletionModal = () => {
    setCompletionModalOpen(false);
    setSelectedCompletionBooking(null);
    setActualDuration(60);
  };

  // Helper function to mark a booking as completed (tutor only)
  const markAsCompleted = async (bookingId) => {
    openCompletionModal(bookings.find(b => b.id === bookingId) || bookingHistory.find(b => b.id === bookingId));
  };

  const handleConfirmCompletion = async () => {
    if (!selectedCompletionBooking) return;
    
    try {
      // Use the custom backend action
      const response = await fetch(`${API_BASE_URL}/api/scheduling/bookings/${selectedCompletionBooking.id}/mark-completed/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storage.token}`
        },
        body: JSON.stringify({
          actual_duration_minutes: actualDuration
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Backend error:', errorData);
        alert(`Failed to update: ${errorData.detail || JSON.stringify(errorData)}`);
        return;
      }
      
      const result = await response.json();
      console.log('Updated booking:', result);
      alert(`Session marked as completed! Actual duration: ${actualDuration} minutes`);
      
      closeCompletionModal();
      
      // Refresh booking history for tutor
      const updatedBookings = await api.bookings({ as: 'tutor', include_cancelled: true });
      setBookingHistory(updatedBookings);
    } catch (error) {
      console.error('Failed to mark as completed:', error);
      alert('Failed to update session status: ' + error.message);
    }
  };
  
  if (!me) return (
    <div className="text-center py-12">
      <p className="text-slate-500">Not logged in. Please login to view your profile.</p>
    </div>
  );
  
  // Helper to format date
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Separate history by status
  const completedSessions = bookingHistory.filter(b => b.status === 'COMPLETED');
  const upcomingSessions = bookingHistory.filter(b => b.status === 'CONFIRMED');
  const cancelledSessions = bookingHistory.filter(b => b.status?.startsWith('CANCELED'));
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>
      
      {/* Main Profile Card */}
      <Card>
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-xl font-semibold">Profile Information</h3>
          {!editingProfile && (
            <button
              onClick={() => setEditingProfile(true)}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
            >
              Edit
            </button>
          )}
        </div>
        
        <div className="flex items-start gap-4">
          {/* Hidden file input for photo upload */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
          
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden group">
            {(me.role === ROLES.TUTOR && me.tutor_profile?.photo) || (me.role === ROLES.STUDENT && me.student_profile?.photo) ? (
              <img 
                src={me.role === ROLES.TUTOR ? me.tutor_profile.photo : me.student_profile.photo} 
                alt="Profile" 
                className="w-full h-full object-cover" 
              />
            ) : (
              <span>{me.first_name?.[0] || me.username?.[0] || 'U'}</span>
            )}
            
            {/* Edit/Remove icon overlay - for both students and tutors */}
            <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-60 transition-all duration-200 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2">
                {uploadingPhoto ? (
                  <svg className="w-6 h-6 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <>
                    <button
                      onClick={(e) => { e.stopPropagation(); photoInputRef.current?.click(); }}
                      className="p-1.5 bg-blue-600 hover:bg-blue-700 rounded-full transition-colors"
                      title="Change profile picture"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                    {((me.role === ROLES.TUTOR && me.tutor_profile?.photo) || (me.role === ROLES.STUDENT && me.student_profile?.photo)) && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRemovePhoto(); }}
                        className="p-1.5 bg-red-600 hover:bg-red-700 rounded-full transition-colors"
                        title="Remove profile picture"
                      >
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </>
                )}
              </div>
          </div>
          
          {!editingProfile ? (
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-semibold">
                  {me.first_name && me.last_name ? `${me.first_name} ${me.last_name}` : me.username}
                </h2>
                <RoleBadge role={me.role}/>
              </div>
              <p className="text-slate-600 dark:text-slate-400 mb-1">
                <strong>Email:</strong> {me.email}
              </p>
              <p className="text-slate-600 dark:text-slate-400 mb-1">
                <strong>Username:</strong> {me.username}
              </p>
              {me.phone && (
                <p className="text-slate-600 dark:text-slate-400 mb-1">
                  <strong>Phone:</strong> {me.phone}
                </p>
              )}
              {me.gender && (
                <p className="text-slate-600 dark:text-slate-400 mb-1">
                  <strong>Gender:</strong> {me.gender}
                </p>
              )}
            </div>
          ) : (
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">First Name</label>
                  <input
                    type="text"
                    value={profileForm.first_name}
                    onChange={(e) => setProfileForm({...profileForm, first_name: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last Name</label>
                  <input
                    type="text"
                    value={profileForm.last_name}
                    onChange={(e) => setProfileForm({...profileForm, last_name: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Gender</label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({...profileForm, gender: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  <option value="">Select...</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleSaveProfile}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Role-specific Info */}
      {me.role === ROLES.STUDENT && me.student_profile && (
        <Card>
          <h3 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <BookOpen className="w-5 h-5"/>
            Student Information
          </h3>
          <p className="text-slate-700 dark:text-slate-300">
            <strong>Major:</strong> {me.student_profile.major || 'Not specified'}
          </p>
        </Card>
      )}

      {me.role === ROLES.TUTOR && me.tutor_profile && (
        <>
          <Card>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Star className="w-5 h-5"/>
                Tutor Information
              </h3>
              {!editingTutorInfo && (
                <button
                  onClick={() => setEditingTutorInfo(true)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  Edit
                </button>
              )}
            </div>
            
            {!editingTutorInfo ? (
              <>
                {me.tutor_profile.bio && (
                  <p className="text-slate-700 dark:text-slate-300 mb-3">
                    <strong>Bio:</strong> {me.tutor_profile.bio}
                  </p>
                )}
                <p className="text-slate-700 dark:text-slate-300 mb-2">
                  <strong>Experience:</strong> {me.tutor_profile.experience_years} years
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  <strong>Rating:</strong> {me.tutor_profile.rating_avg || 'No ratings yet'} 
                  {me.tutor_profile.rating_count > 0 && ` (${me.tutor_profile.rating_count} reviews)`}
                </p>
              </>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Bio</label>
                  <textarea
                    value={tutorInfoForm.bio}
                    onChange={(e) => setTutorInfoForm({...tutorInfoForm, bio: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Experience (years)</label>
                  <input
                    type="number"
                    min="0"
                    value={tutorInfoForm.experience_years}
                    onChange={(e) => setTutorInfoForm({...tutorInfoForm, experience_years: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveTutorInfo}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingTutorInfo(false);
                      setPhotoPreview(null);
                    }}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </Card>

          {/* Courses Taught */}
          <Card>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <BookOpen className="w-5 h-5"/>
                Courses I Teach
              </h3>
              {!editingCourses && (
                <button
                  onClick={() => setEditingCourses(true)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  Edit
                </button>
              )}
            </div>
            
            {!editingCourses ? (
              taughtCourses.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {taughtCourses.map((course, idx) => (
                    <span 
                      key={idx}
                      className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">No courses assigned yet. Click Edit to add courses.</p>
              )
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">Select the courses you teach:</p>
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                  {allCourses.map(course => (
                    <label
                      key={course.id}
                      className="flex items-center gap-2 p-2 border rounded hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(course.id)}
                        onChange={() => toggleCourseSelection(course.id)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{course.name}</span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveCourses}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingCourses(false)}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </Card>
          
          {/* Weekly Availability */}
          <Card>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <CalendarDays className="w-5 h-5"/>
                Weekly Teaching Schedule
              </h3>
              {!editingAvailability && (
                <button
                  onClick={() => setEditingAvailability(true)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  Edit
                </button>
              )}
            </div>
            
            {!editingAvailability ? (
              weeklyAvailability.length > 0 ? (
                <div className="space-y-2">
                  {weeklyAvailability.map((slot, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-800 rounded">
                      <span className="font-medium min-w-24">
                        {slot.day_of_week === 'MON' && 'Monday'}
                        {slot.day_of_week === 'TUE' && 'Tuesday'}
                        {slot.day_of_week === 'WED' && 'Wednesday'}
                        {slot.day_of_week === 'THU' && 'Thursday'}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {slot.start_time} - {slot.end_time}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">No teaching schedule set yet. Click Edit to add your available days and times.</p>
              )
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">Set your teaching days and times (12:00-16:00 only):</p>
                <div className="space-y-2">
                  {availabilityForm.map((slot, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800 rounded">
                      <select
                        value={slot.day_of_week}
                        onChange={(e) => updateAvailabilitySlot(idx, 'day_of_week', e.target.value)}
                        className="px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600"
                      >
                        <option value="MON">Monday</option>
                        <option value="TUE">Tuesday</option>
                        <option value="WED">Wednesday</option>
                        <option value="THU">Thursday</option>
                      </select>
                      <input
                        type="time"
                        min="12:00"
                        max="16:00"
                        value={slot.start_time}
                        onChange={(e) => updateAvailabilitySlot(idx, 'start_time', e.target.value)}
                        className="px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600"
                      />
                      <span>to</span>
                      <input
                        type="time"
                        min="12:00"
                        max="16:00"
                        value={slot.end_time}
                        onChange={(e) => updateAvailabilitySlot(idx, 'end_time', e.target.value)}
                        className="px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600"
                      />
                      <button
                        onClick={() => removeAvailabilitySlot(idx)}
                        className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                      >
                        <X className="w-4 h-4"/>
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addAvailabilitySlot}
                  className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 text-sm"
                >
                  + Add Time Slot
                </button>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={handleSaveAvailability}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingAvailability(false)}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                  ⚠️ After saving, ask the admin to run "generate_weekly_slots" command to create your booking slots.
                </p>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Session History */}
      <Card>
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <CalendarDays className="w-5 h-5"/>
          {me.role === ROLES.STUDENT ? 'My Session History' : 'Teaching History'}
        </h3>
        
        {loadingHistory ? (
          <p className="text-slate-500">Loading history...</p>
        ) : bookingHistory.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">
            {me.role === ROLES.STUDENT ? 'No sessions attended yet.' : 'No sessions taught yet.'}
          </p>
        ) : (
          <div className="space-y-4">
            {/* Upcoming Sessions */}
            {upcomingSessions.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-700 dark:text-green-400 mb-2">
                  Upcoming Sessions ({upcomingSessions.length})
                </h4>
                <div className="space-y-2">
                  {upcomingSessions.slice(0, 5).map(booking => (
                    <div key={booking.id} className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {booking.subject || 'Session'}
                          </p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {me.role === ROLES.STUDENT ? `Tutor: ${booking.tutor_name}` : `Student: ${booking.student_name}`}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDate(booking.start_at)}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          <span className="px-2 py-1 bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200 rounded text-xs font-medium">
                            Confirmed
                          </span>
                          {me.role === ROLES.TUTOR && new Date(booking.end_at) < new Date() && (
                            <button 
                              onClick={() => markAsCompleted(booking.id)}
                              className="text-xs px-2 py-1 bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white rounded transition-colors"
                              title="Mark this session as completed after it finishes"
                            >
                              ✓ Mark Completed
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Completed Sessions */}
            {completedSessions.length > 0 && (
              <div>
                <h4 className="font-semibold text-blue-700 dark:text-blue-400 mb-2">
                  Completed Sessions ({completedSessions.length})
                </h4>
                <div className="space-y-2">
                  {completedSessions.slice(0, 5).map(booking => (
                    <div key={booking.id} className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {booking.subject || 'Session'}
                          </p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {me.role === ROLES.STUDENT ? `Tutor: ${booking.tutor_name}` : `Student: ${booking.student_name}`}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDate(booking.start_at)}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          <span className="px-2 py-1 bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 rounded text-xs font-medium">
                            Completed
                          </span>
                          {me.role === ROLES.STUDENT && !hasBeenReviewed(booking.id) && (
                            <button
                              onClick={() => openReviewModal(booking)}
                              className="px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-white rounded text-xs font-medium transition-colors"
                            >
                              ⭐ Leave Review
                            </button>
                          )}
                          {me.role === ROLES.STUDENT && hasBeenReviewed(booking.id) && (
                            <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                              ✓ Reviewed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cancelled Sessions */}
            {cancelledSessions.length > 0 && (
              <div>
                <h4 className="font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Cancelled Sessions ({cancelledSessions.length})
                </h4>
                <div className="space-y-2">
                  {cancelledSessions.slice(0, 3).map(booking => (
                    <div key={booking.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            {booking.subject || 'Session'}
                          </p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {me.role === ROLES.STUDENT ? `Tutor: ${booking.tutor_name}` : `Student: ${booking.student_name}`}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDate(booking.start_at)}
                          </p>
                        </div>
                        <span className="px-2 py-1 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-xs font-medium">
                          Cancelled
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Reviews Section (Tutor Only) */}
      {me.role === ROLES.TUTOR && (
        <Card>
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500"/>
            Student Reviews
          </h3>
          {reviews.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">No reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map(review => (
                <div key={review.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {review.reviewer_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(review.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < review.rating ? 'fill-yellow-500 text-yellow-500' : 'text-slate-300 dark:text-slate-600'}`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
                      "{review.comment}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Review Modal (Student Only) */}
      {reviewModalOpen && selectedBookingForReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeReviewModal}>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Leave a Review</h2>
            
            <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700 rounded">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Session:</strong> {selectedBookingForReview.subject}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Tutor:</strong> {selectedBookingForReview.tutor_name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatDate(selectedBookingForReview.start_at)}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                Rating <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-8 h-8 ${star <= reviewRating ? 'fill-yellow-500 text-yellow-500' : 'text-slate-300 dark:text-slate-600'}`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                  {reviewRating} {reviewRating === 1 ? 'star' : 'stars'}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                Comment <span className="text-slate-400">(optional)</span>
              </label>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this tutor..."
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                rows="4"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={closeReviewModal}
                disabled={submittingReview}
                className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReview}
                disabled={submittingReview}
                className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <Card>
        <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
        <div className="flex flex-wrap gap-3">
          {me.role === ROLES.STUDENT && (
            <Link to="/dashboard/student" className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors">
              View My Bookings
            </Link>
          )}
          {me.role === ROLES.TUTOR && (
            <Link to="/dashboard/tutor" className="px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors">
              Manage Availability
            </Link>
          )}
          <Link to="/catalog" className="px-4 py-2 bg-slate-600 text-white rounded-xl hover:bg-slate-700 transition-colors">
            Browse Courses
          </Link>
          <Link to="/tutors" className="px-4 py-2 bg-slate-600 text-white rounded-xl hover:bg-slate-700 transition-colors">
            Find Tutors
          </Link>
        </div>
      </Card>
    </div>
  );
}

function AuthCard({ title, onSubmit, submitText, children }) {
  return (
    <Card>
      <h1 className="text-2xl font-semibold mb-4">{title}</h1>
      <form onSubmit={onSubmit} className="space-y-3 max-w-md">
        {children}
        <button className="w-full px-4 py-2 rounded-xl bg-aurak-red text-white">{submitText}</button>
      </form>
    </Card>
  );
}

function Input({ label, value, onChange, type = "text" }) {
  return (
    <label className="block">
      <div className="text-sm text-slate-700 mb-1">{label}</div>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border rounded-xl"/>
    </label>
  );
}

/*************** Router ***************/
function AppRouter() {
  return (
    <Router>
      <Shell>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<AuthPage/>} />
            <Route path="/forgot-password" element={<ForgotPasswordPage/>} />
            <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage/>} />
            <Route path="/manager" element={<Navigate to="/manager/login" replace />} />
            <Route path="/manager/login" element={<ManagerLoginPage/>} />
            <Route path="/manager/dashboard" element={
              <React.Suspense fallback={<p className="py-16 text-center text-slate-500 dark:text-slate-400">Loading dashboard…</p>}>
                <ManagerDashboard/>
              </React.Suspense>
            } />
            <Route path="/home" element={<Home/>} />
            <Route path="/catalog" element={<Catalog/>} />
            <Route path="/tutors" element={<Tutors/>} />
            <Route path="/tutors/:id" element={<DynamicTutorDetail/>} />
            <Route path="/schedule" element={<Schedule/>} />
            <Route path="/reviews" element={<Reviews/>} />
            <Route path="/account" element={<Account/>} />
            <Route path="/dashboard/student" element={<StudentDashboard/>} />
            <Route path="/dashboard/tutor"   element={<TutorDashboard/>} />
          </Routes>
        </AnimatePresence>
      </Shell>
    </Router>
  );
}

const DynamicTutorDetail = () => {
  const id = window.location.pathname.split("/").filter(Boolean).pop();
  return <TutorDetail id={id} />;
};

export default function App() { return <AppRouter/> }
