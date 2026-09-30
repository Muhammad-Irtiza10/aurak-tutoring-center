import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, GraduationCap, Mail, Lock, Phone, BookOpen, Briefcase, Image, X, Check, AlertCircle } from 'lucide-react';
import { LogoCoin } from '../components/LazyThree.jsx';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const cls = (...xs) => xs.filter(Boolean).join(" ");

// AlertModal Component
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
          className="w-full px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl hover:opacity-90 transition-opacity font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
};

// API helper
async function request(path, { method = "GET", body, headers } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const errData = await res.json();
      const errorMsg = errData.error || errData.detail || errData.message || JSON.stringify(errData);
      throw new Error(errorMsg);
    } else {
      const errText = await res.text();
      throw new Error(errText || `HTTP ${res.status}`);
    }
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('student'); // 'student' or 'tutor'
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-6xl grid gap-10 lg:grid-cols-[1.1fr_1fr] items-center"
      >
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.16em]">
            <LogoCoin size={68} />
            <span>AURAK Tutoring Center</span>
          </div>
          <h1 className="h-title mt-5 mb-6 max-w-[14ch] text-gray-900 dark:text-white">
            The <em>smarter way</em> to learn at AURAK
          </h1>
          <div className="grid gap-6 sm:grid-cols-[1.3fr_1fr]">
            <p className="max-w-[40ch] text-gray-600 dark:text-gray-300">
              Connect with expert tutors and excel in your studies. Book live time slots and get a reminder before every session.
            </p>
            <ul className="h-list grid gap-2.5 text-sm font-semibold">
              <li>Verified tutors</li>
              <li>Live slot booking</li>
              <li>Session reminders</li>
            </ul>
          </div>
          <div className="h-links mt-8">
            <button type="button" onClick={() => setActiveTab('student')} className="flex min-h-[58px] items-center justify-between gap-3 px-4 font-semibold border-r border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5">
              I'm a student <span className="text-aurak-gold">&rarr;</span>
            </button>
            <button type="button" onClick={() => setActiveTab('tutor')} className="flex min-h-[58px] items-center justify-between gap-3 px-4 font-semibold hover:bg-black/5 dark:hover:bg-white/5">
              I'm a tutor <span className="text-aurak-gold">&rarr;</span>
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="glass overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-black/10 dark:border-white/10">
            <button
              onClick={() => setActiveTab('student')}
              className={cls(
                "flex-1 py-4 px-6 text-center font-semibold transition-all",
                activeTab === 'student'
                  ? "bg-black/[.03] dark:bg-white/5 text-gray-900 dark:text-white shadow-[inset_0_-3px_0_#e2303f]"
                  : "text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5"
              )}
            >
              <div className="flex items-center justify-center gap-2">
                <GraduationCap className="w-5 h-5" />
                <span>Student</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('tutor')}
              className={cls(
                "flex-1 py-4 px-6 text-center font-semibold transition-all",
                activeTab === 'tutor'
                  ? "bg-black/[.03] dark:bg-white/5 text-gray-900 dark:text-white shadow-[inset_0_-3px_0_#dcae55]"
                  : "text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5"
              )}
            >
              <div className="flex items-center justify-center gap-2">
                <Briefcase className="w-5 h-5" />
                <span>Tutor</span>
              </div>
            </button>
          </div>

          {/* Content */}
          <div className="p-8">
            <AnimatePresence mode="wait">
              {mode === 'login' ? (
                <LoginForm key="login" role={activeTab} onSwitchToRegister={() => setMode('register')} navigate={navigate} />
              ) : (
                <RegisterForm key="register" role={activeTab} onSwitchToLogin={() => setMode('login')} navigate={navigate} />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer */}
        <div className="lg:col-span-2 text-center text-gray-600 dark:text-gray-400 text-sm">
          <p>© {new Date().getFullYear()} AURAK Tutoring Center. All rights reserved.</p>
        </div>
      </motion.div>
    </div>
  );
}

// Login Form Component
function LoginForm({ role, onSwitchToRegister, navigate }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: '', message: '', type: 'error' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await request("/api/accounts/login/", {
        method: "POST",
        body: { email, password }
      });

      // Store token
      localStorage.setItem("jwt", data.access);
      
      // Check if user role matches selected tab
      if (data.user.role.toLowerCase() !== role) {
        setAlertModal({ 
          isOpen: true, 
          title: 'Wrong Account Type', 
          message: `This account is registered as a ${data.user.role.toLowerCase()}. Please use the correct tab.`, 
          type: 'error' 
        });
        localStorage.removeItem("jwt");
        setLoading(false);
        return;
      }

      // Show success modal
      setAlertModal({ 
        isOpen: true, 
        title: 'Success!', 
        message: 'Login successful! Redirecting...', 
        type: 'success' 
      });

      // Trigger auth change event so Shell component updates
      window.dispatchEvent(new Event("auth-change"));
      
      // Navigate after showing modal
      setTimeout(() => {
        setAlertModal({ isOpen: false, title: '', message: '', type: 'error' });
        navigate('/home');
      }, 2000);
    } catch (err) {
      setAlertModal({ 
        isOpen: true, 
        title: 'Login Failed', 
        message: err.message || 'Invalid email or password. Please check your credentials.', 
        type: 'error' 
      });
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
    >
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Sign in as {role === 'student' ? 'Student' : 'Tutor'}
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Mail className="w-4 h-4 inline mr-2" />
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="your.email@example.com"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Lock className="w-4 h-4 inline mr-2" />
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="••••••••"
            required
          />
        </div>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className={cls(
              "text-sm hover:underline",
              role === 'student' ? "text-blue-600 hover:text-blue-700" : "text-amber-600 hover:text-amber-700"
            )}
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={cls(
            "w-full py-3 rounded-xl font-semibold text-white transition-all",
            role === 'student' ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-600 hover:bg-amber-700",
            loading && "opacity-50 cursor-not-allowed"
          )}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Don't have an account?{' '}
          <button
            onClick={onSwitchToRegister}
            className={cls(
              "font-semibold hover:underline",
              role === 'student' ? "text-blue-600" : "text-amber-600"
            )}
          >
            Register here
          </button>
        </p>
      </div>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </motion.div>
  );
}

// Register Form Component
function RegisterForm({ role, onSwitchToLogin, navigate }) {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    password2: '',
    gender: '',
    phone: '',
    // Student specific
    major: '',
    student_id: '',
    // Tutor specific
    bio: '',
    experience_years: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'success' });
  
  // OTP state
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otp, setOtp] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validate passwords match
    if (formData.password !== formData.password2) {
      setError("Passwords don't match");
      setLoading(false);
      return;
    }

    try {
      const endpoint = role === 'student' 
        ? "/api/accounts/register/student/"
        : "/api/accounts/register/tutor/";

      const payload = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        password2: formData.password2,
        first_name: formData.first_name,
        last_name: formData.last_name,
        gender: formData.gender,
        phone: formData.phone
      };

      if (role === 'student') {
        payload.major = formData.major;
        payload.student_id = formData.student_id;
      } else {
        payload.bio = formData.bio;
        payload.experience_years = parseInt(formData.experience_years) || 0;
      }

      const response = await request(endpoint, {
        method: "POST",
        body: payload
      });

      // OTP sent - show OTP screen
      setRegisteredEmail(formData.email);
      setShowOtpScreen(true);
      setAlert({
        isOpen: true,
        title: 'OTP Sent',
        message: response.message || 'Please check your email for the verification code.',
        type: 'success'
      });
      
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = role === 'student'
        ? "/api/accounts/verify-otp/student/"
        : "/api/accounts/verify-otp/tutor/";

      const response = await request(endpoint, {
        method: "POST",
        body: {
          email: registeredEmail,
          otp: otp
        }
      });

      // Success - different handling for student vs tutor
      if (role === 'student') {
        // Student gets JWT tokens immediately
        localStorage.setItem('jwt', response.access);
        localStorage.setItem('refresh', response.refresh);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        setAlert({
          isOpen: true,
          title: 'Registration Successful',
          message: 'Welcome! Redirecting to home...',
          type: 'success'
        });
        setTimeout(() => navigate('/home'), 2000);
      } else {
        // Tutor needs manager approval
        setAlert({
          isOpen: true,
          title: 'Registration Submitted',
          message: response.message || 'Your registration is pending manager approval. You will be able to login once approved.',
          type: 'success'
        });
        setTimeout(() => onSwitchToLogin(), 2000);
      }
      
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // If OTP screen should be shown
  if (showOtpScreen) {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
      >
        <AlertModal
          isOpen={alert.isOpen}
          onClose={() => setAlert({ ...alert, isOpen: false })}
          title={alert.title}
          message={alert.message}
          type={alert.type}
        />
        
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Verify Your Email
        </h2>
        
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          We've sent a 6-digit verification code to <span className="font-semibold">{registeredEmail}</span>
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleOtpSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Enter 6-Digit Code
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white text-center text-2xl tracking-widest"
              placeholder="000000"
              maxLength="6"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Code expires in 10 minutes
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className={cls(
              "w-full py-3 rounded-xl font-semibold text-white transition-all",
              role === 'student' ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-600 hover:bg-amber-700",
              (loading || otp.length !== 6) && "opacity-50 cursor-not-allowed"
            )}
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
          
          <button
            type="button"
            onClick={() => setShowOtpScreen(false)}
            className="w-full py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            ← Back to registration
          </button>
        </form>
      </motion.div>
    );
  }
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
    >
      <AlertModal
        isOpen={alert.isOpen}
        onClose={() => setAlert({ ...alert, isOpen: false })}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />
      
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Register as {role === 'student' ? 'Student' : 'Tutor'}
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              First Name *
            </label>
            <input
              type="text"
              name="first_name"
              value={formData.first_name}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Last Name *
            </label>
            <input
              type="text"
              name="last_name"
              value={formData.last_name}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Username *
          </label>
          <input
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email *
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Password *
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Confirm Password *
            </label>
            <input
              type="password"
              name="password2"
              value={formData.password2}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Gender
            </label>
            <select
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
            >
              <option value="">Select...</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
              placeholder="+971501234567"
            />
          </div>
        </div>

        {/* Student Specific Fields */}
        {role === 'student' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <BookOpen className="w-4 h-4 inline mr-2" />
                Student ID *
              </label>
              <input
                type="text"
                name="student_id"
                value={formData.student_id}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                placeholder="e.g., 2023006109"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <BookOpen className="w-4 h-4 inline mr-2" />
                Major *
              </label>
              <input
                type="text"
                name="major"
                value={formData.major}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                placeholder="e.g., Computer Science"
                required
              />
            </div>
          </>
        )}

        {/* Tutor Specific Fields */}
        {role === 'tutor' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio *
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                rows="3"
                placeholder="Tell us about your teaching experience..."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Years of Experience *
              </label>
              <input
                type="number"
                name="experience_years"
                value={formData.experience_years}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                min="0"
                required
              />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className={cls(
            "w-full py-3 rounded-xl font-semibold text-white transition-all",
            role === 'student' ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-600 hover:bg-amber-700",
            loading && "opacity-50 cursor-not-allowed"
          )}
        >
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Already have an account?{' '}
          <button
            onClick={onSwitchToLogin}
            className={cls(
              "font-semibold hover:underline",
              role === 'student' ? "text-blue-600" : "text-amber-600"
            )}
          >
            Sign in here
          </button>
        </p>
      </div>
    </motion.div>
  );
}
