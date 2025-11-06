import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Search, CalendarDays, Star, User, LogIn, LogOut, Plus, BookOpen, MessageSquare } from "lucide-react";

/************************************
  Minimal frontend for a Django/DRF backend
  - React + Tailwind (UI-ready)
  - Simple API client (JWT-ready)
  - Pages: Home, Catalog, Tutors, Tutor detail, Schedule, Reviews, Login, Register, Account
  - Replace API_BASE_URL with your backend base URL (e.g. http://127.0.0.1:8000)
  - Replace endpoints in api.* to match your Django urls
*************************************/

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// ------- DEMO MODE (turn off later) -------
const DEMO = true;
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

// Reviews
const demoReviews = [
  { id: 1, tutor: 101, reviewer_name: "Nour A.",   rating: 5, comment: "Super helpful! Clear steps and tips." , created_at: "2025-10-20T10:00:00Z" },
  { id: 2, tutor: 102, reviewer_name: "Hamad R.",  rating: 4, comment: "Great practice problems, explained well.", created_at: "2025-10-17T18:00:00Z" },
  { id: 3, tutor: 104, reviewer_name: "Sara K.",   rating: 5, comment: "Made Python loops finally click!",      created_at: "2025-10-11T15:30:00Z" },
  { id: 4, tutor: 103, reviewer_name: "Ali M.",    rating: 5, comment: "Matrices and eigenvalues made easy.",    created_at: "2025-09-28T09:45:00Z" },
  { id: 5, tutor: 101, reviewer_name: "Leen T.",   rating: 4, comment: "Great pace for Calc II series.",         created_at: "2025-09-20T16:10:00Z" },
];

// Availability: generate slots for the next 3 days
const iso = (d) => new Date(d).toISOString();
const day = (offset = 0, h = 10, m = 0) => {
  const t = new Date();
  t.setHours(h, m, 0, 0);
  t.setDate(t.getDate() + offset);
  return t;
};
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
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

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
    return request("/api/auth/jwt/create/", { method: "POST", body: { email, password } })
      .then((d) => { storage.token = d.access; return d; });
  },
  async register({ email, password, first_name, last_name }) {
    return request("/api/accounts/register/", { method: "POST", body: { email, password, first_name, last_name } });
  },
  async me() { return request("/api/accounts/me/"); },

  async subjects(params = {}) {
    const q = new URLSearchParams(params).toString();
    return request(`/api/catalog/subjects/${q ? `?${q}` : ""}`);
  },
  async tutors(params = {}) {
    const q = new URLSearchParams(params).toString();
    return request(`/api/catalog/tutors/${q ? `?${q}` : ""}`);
  },
  async tutor(id) { return request(`/api/catalog/tutors/${id}/`); },

  async availability(tutorId, params = {}) {
    const q = new URLSearchParams({ tutor: tutorId, ...params }).toString();
    return request(`/api/scheduling/availability/${q ? `?${q}` : ""}`);
  },
  async book({ tutor, start, end, notes }) {
    return request(`/api/scheduling/bookings/`, { method: "POST", body: { tutor, start, end, notes } });
  },

  async reviews(params = {}) {
    const q = new URLSearchParams(params).toString();
    return request(`/api/reviews/${q ? `?${q}` : ""}`);
  },
  async addReview({ tutor, rating, comment }) {
    return request(`/api/reviews/`, { method: "POST", body: { tutor, rating, comment } });
  },
};

// --- mock layer ---
const api = DEMO ? {
  async login()        { return sleep(300).then(() => ({ access: "demo-token" })); },
  async register()     { return sleep(300).then(() => ({ ok: true })); },
  async me()           { return sleep(0).then(() => null); }, // keep unauthenticated in demo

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
} : realApi;

/*************** UI components ***************/
const Shell = ({ children }) => {
  const [me, setMe] = useState(null);
  const nav = useNavigate();
  useEffect(() => { api.me().then(setMe).catch(() => setMe(null)); }, [storage.token]);
  const logout = () => { storage.token = ""; setMe(null); nav("/"); };
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link to="/" className="text-xl font-semibold tracking-tight">AURAK Tutoring</Link>
          <nav className="ml-auto flex items-center gap-1">
            <Nav to="/catalog">Catalog</Nav>
            <Nav to="/tutors">Tutors</Nav>
            <Nav to="/schedule">Schedule</Nav>
            <Nav to="/reviews">Reviews</Nav>
            {me ? (
              <div className="flex items-center gap-2 ml-2">
                <Link to="/account" className="px-3 py-1.5 rounded-xl hover:bg-slate-100 flex items-center gap-2"><User className="w-4 h-4"/> {me.first_name || me.email}</Link>
                <button onClick={logout} className="px-3 py-1.5 rounded-xl hover:bg-slate-100 flex items-center gap-2"><LogOut className="w-4 h-4"/>Logout</button>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-2">
                <Link to="/login" className="px-3 py-1.5 rounded-xl hover:bg-slate-100 flex items-center gap-2"><LogIn className="w-4 h-4"/>Login</Link>
                <Link to="/register" className="px-3 py-1.5 rounded-xl hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-xl flex items-center gap-2"><Plus className="w-4 h-4"/>Register</Link>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      <footer className="max-w-6xl mx-auto px-4 pb-12 text-sm text-slate-500">© {new Date().getFullYear()} AURAK Tutoring Center</footer>
    </div>
  );
};

const Nav = ({ to, children }) => (
  <NavLink to={to} className={({ isActive }) => cls("px-3 py-1.5 rounded-xl", isActive ? "bg-slate-900 text-white" : "hover:bg-slate-100")}>{children}</NavLink>
);

const Card = ({ children }) => (
  <div className="rounded-2xl border bg-white p-4 shadow-sm">{children}</div>
);

/*************** Pages ***************/
function Home() {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => { api.subjects({ limit: 6 }).then(setSubjects).catch(() => setSubjects([])); }, []);
  return (
    <div className="grid md:grid-cols-3 gap-6">
      <Card>
        <h2 className="text-xl font-semibold mb-2 flex items-center gap-2"><BookOpen className="w-5 h-5"/> Popular Subjects</h2>
        <ul className="space-y-2">
          {subjects.length === 0 && <li className="text-slate-500">No subjects yet. Configure /api/catalog/subjects/</li>}
          {subjects.map((s) => (
            <li key={s.id} className="flex items-center justify-between">
              <span>{s.name}</span>
              <Link to={`/tutors?subject=${s.id}`} className="text-indigo-600 hover:underline">Find tutors</Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold mb-2 flex items-center gap-2"><CalendarDays className="w-5 h-5"/> Book a Session</h2>
        <p className="text-slate-600 mb-3">Browse available time slots and reserve in seconds.</p>
        <Link className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white" to="/schedule">Go to schedule</Link>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold mb-2 flex items-center gap-2"><MessageSquare className="w-5 h-5"/> Recent Reviews</h2>
        <ReviewsList compact />
      </Card>
    </div>
  );
}

function Catalog() {
  const [query, setQuery] = useState("");
  const [subjects, setSubjects] = useState([]);
  useEffect(() => { api.subjects({ search: query }).then(setSubjects).catch(() => setSubjects([])); }, [query]);
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Subject Catalog</h1>
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white w-full max-w-md">
          <Search className="w-4 h-4"/>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects…" className="outline-none w-full"/>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
        {subjects.map((s) => (
          <Card key={s.id}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">{s.name}</h3>
                <p className="text-sm text-slate-600">{s.description}</p>
              </div>
              <Link to={`/tutors?subject=${s.id}`} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white">Browse</Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Tutors() {
  const [params] = useSearchParams();
  const subject = params.get("subject") || "";
  const [tutors, setTutors] = useState([]);
  useEffect(() => { api.tutors(subject ? { subject } : {}).then(setTutors).catch(() => setTutors([])); }, [subject]);
  useEffect(() => {
  const demo = [
    { id: 1, name: "Omar Nassar", email: "omar@aurak.edu", bio: "Calculus specialist", avg_rating: 5, rate: 80 },
    { id: 2, name: "Fatima Al Qasimi", email: "fatima@aurak.edu", bio: "Data Structures coach", avg_rating: 4, rate: 90 },
  ];
  setTutors(demo);
}, []);
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Tutors {subject && <span className="text-slate-500 text-base">(subject #{subject})</span>}</h1>
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
        {tutors.map((t) => (<TutorCard key={t.id} tutor={t}/>))}
        {tutors.length === 0 && <p className="text-slate-500">No tutors found. Check /api/catalog/tutors/ endpoint.</p>}
      </div>
    </div>
  );
}

const starsEl = (n) => Array.from({ length: 5 }, (_, i) => <Star key={i} className={cls("w-4 h-4", i < (n||0) ? "fill-yellow-400" : "stroke-slate-300")} />);

const TutorCard = ({ tutor }) => (
  <Card>
    <div className="flex items-start gap-3">
      <img alt="avatar" src={tutor.avatar_url || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(tutor.name || tutor.email || "Tutor")}`} className="w-14 h-14 rounded-xl object-cover"/>
      <div className="grow">
        <div className="flex items-center justify-between">
          <Link to={`/tutors/${tutor.id}`} className="font-medium hover:underline">{tutor.name || tutor.email}</Link>
          <div className="flex items-center gap-1">{starsEl(Math.round(tutor.avg_rating || 0))}</div>
        </div>
        <p className="text-sm text-slate-600 mt-1">{tutor.bio || "Experienced tutor"}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-slate-700 font-medium">{tutor.rate ? `$${tutor.rate}/hr` : "Rate on request"}</span>
          <Link to={`/schedule?tutor=${tutor.id}`} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white">Book</Link>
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
          <ReviewsList items={reviews} emptyText="No reviews yet." />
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
  const [notes, setNotes] = useState("");
  const nav = useNavigate();

  useEffect(() => {
    api.availability(tutorId, { date }).then(setSlots).catch(() => setSlots([]));
  }, [tutorId, date]);

  const book = async (slot) => {
    try {
      await api.book({ tutor: tutorId, start: slot.start, end: slot.end, notes });
      nav("/schedule?success=1");
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="space-y-3">
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 border rounded-xl"/>
      <div className="grid grid-cols-2 gap-2">
        {slots.length === 0 && <p className="text-slate-500">No slots. Configure /api/scheduling/availability/</p>}
        {slots.map((s) => (
          <button key={s.start} onClick={() => book(s)} className="px-3 py-2 rounded-xl border hover:bg-slate-50 text-left">
            <div className="font-medium">{new Date(s.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="text-xs text-slate-500">{new Date(s.start).toLocaleDateString()}</div>
          </button>
        ))}
      </div>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for the tutor (optional)" className="w-full px-3 py-2 border rounded-xl"/>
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

function ReviewsList({ items, compact=false, emptyText = "No reviews." }) {
  const [data, setData] = useState(items || []);
  useEffect(() => { if (!items) api.reviews({ limit: compact ? 3 : 50 }).then(setData).catch(() => setData([])); }, [items, compact]);
  if (!data || data.length === 0) return <p className="text-slate-500">{emptyText}</p>;
  return (
    <div className={cls("space-y-3", compact && "divide-y")}>
      {data.map((r) => (
        <div key={r.id} className={cls("py-2", compact && "pt-3")}>
          <div className="flex items-center justify-between">
            <div className="font-medium">{r.reviewer_name || "Student"}</div>
            <div className="flex items-center gap-1">{starsEl(r.rating)}</div>
          </div>
          <p className="text-slate-700 text-sm mt-1">{r.comment}</p>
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
  const submit = async (e) => {
    e.preventDefault();
    try { await api.login({ email, password }); nav("/"); } catch (e) { alert(e.message); }
  };
  return (
    <AuthCard title="Login" onSubmit={submit} submitText="Sign in">
      <Input label="Email" value={email} onChange={setEmail} type="email"/>
      <Input label="Password" value={password} onChange={setPassword} type="password"/>
    </AuthCard>
  );
}

function Register() {
  const nav = useNavigate();
  const [first_name, setFirst] = useState("");
  const [last_name, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try { await api.register({ email, password, first_name, last_name }); await api.login({ email, password }); nav("/"); } catch (e) { alert(e.message); }
  };
  return (
    <AuthCard title="Create an account" onSubmit={submit} submitText="Register">
      <Input label="First name" value={first_name} onChange={setFirst}/>
      <Input label="Last name" value={last_name} onChange={setLast}/>
      <Input label="Email" value={email} onChange={setEmail} type="email"/>
      <Input label="Password" value={password} onChange={setPassword} type="password"/>
    </AuthCard>
  );
}

function Account() {
  const [me, setMe] = useState(null);
  useEffect(() => { api.me().then(setMe).catch(() => setMe(null)); }, []);
  if (!me) return <p className="text-slate-500">Not logged in.</p>;
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <h2 className="text-xl font-semibold mb-2">Profile</h2>
        <p className="text-slate-700">{me.first_name} {me.last_name}</p>
        <p className="text-slate-600">{me.email}</p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold mb-2">My bookings</h2>
        <p className="text-slate-500">(Hook this to /api/scheduling/bookings/?mine=1)</p>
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
        <button className="w-full px-4 py-2 rounded-xl bg-slate-900 text-white">{submitText}</button>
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
            <Route path="/" element={<Home/>} />
            <Route path="/catalog" element={<Catalog/>} />
            <Route path="/tutors" element={<Tutors/>} />
            <Route path="/tutors/:id" element={<DynamicTutorDetail/>} />
            <Route path="/schedule" element={<Schedule/>} />
            <Route path="/reviews" element={<Reviews/>} />
            <Route path="/login" element={<Login/>} />
            <Route path="/register" element={<Register/>} />
            <Route path="/account" element={<Account/>} />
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
