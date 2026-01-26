import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, X, AlertCircle, User, BookOpen, Calendar, FileText, TrendingUp, Users, CheckCircle, XCircle, Clock, Download, RefreshCw } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const COLORS = ['#10b981', '#3b82f6', '#ef4444', '#f59e0b'];

// Confirmation Modal Component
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
        <div className={`flex items-start gap-3 p-3 rounded-xl border mb-4 ${colors[type]}`}>
          <div className="flex-shrink-0 mt-0.5">{icons[type]}</div>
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

// Prompt Modal Component
const PromptModal = ({ isOpen, onClose, onSubmit, title, message, placeholder = "" }) => {
  const [inputValue, setInputValue] = useState('');
  
  if (!isOpen) return null;
  
  const handleSubmit = () => {
    onSubmit(inputValue);
    setInputValue('');
    onClose();
  };
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-2">{title}</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 mb-4">{message}</p>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
            autoFocus
            onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-opacity font-medium"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [pendingRequests, setPendingRequests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [notification, setNotification] = useState(null);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [tutorAnalytics, setTutorAnalytics] = useState(null);
  const [loadingTutorStats, setLoadingTutorStats] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [studentAnalytics, setStudentAnalytics] = useState(null);
  const [loadingStudentStats, setLoadingStudentStats] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  const [promptModal, setPromptModal] = useState({ isOpen: false, title: '', message: '', onSubmit: () => {} });
  const [customSlotModalOpen, setCustomSlotModalOpen] = useState(false);
  const [customSlotForm, setCustomSlotForm] = useState({
    tutorId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:00',
    studentCount: 0,
    studentIds: [],
    courseId: ''
  });
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    fetchPendingRequests();
    fetchAnalytics();
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedTutor) {
      fetchTutorAnalytics(selectedTutor);
    }
  }, [selectedTutor]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/analytics/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/catalog/courses/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCourses(data.results || data);
      }
    } catch (err) {
      console.error('Failed to fetch courses:', err);
    }
  };

  const fetchTutorAnalytics = async (tutorId) => {
    setLoadingTutorStats(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/analytics/tutor/${tutorId}/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTutorAnalytics(data);
      } else {
        setTutorAnalytics(null);
      }
    } catch (err) {
      console.error('Failed to fetch tutor analytics:', err);
      setTutorAnalytics(null);
    } finally {
      setLoadingTutorStats(false);
    }
  };

  const fetchStudentAnalytics = async (studentIdOrDbId) => {
    setLoadingStudentStats(true);
    try {
      // Convert student_id to database ID if needed
      console.log('Searching for student:', studentIdOrDbId);
      console.log('Available students:', analytics?.students_list);
      
      const student = analytics?.students_list.find(
        s => s.student_profile?.student_id === studentIdOrDbId || s.id.toString() === studentIdOrDbId
      );
      
      console.log('Found student:', student);
      
      if (!student) {
        showNotification(`Student with ID ${studentIdOrDbId} not found`, 'error');
        setStudentAnalytics(null);
        setLoadingStudentStats(false);
        return;
      }
      
      const dbId = student.id;
      console.log('Using database ID:', dbId);
      
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/analytics/student/${dbId}/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStudentAnalytics(data);
      } else {
        setStudentAnalytics(null);
      }
    } catch (err) {
      console.error('Failed to fetch student analytics:', err);
      setStudentAnalytics(null);
    } finally {
      setLoadingStudentStats(false);
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/manager/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/pending-requests/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          navigate('/manager/login');
          return;
        }
        throw new Error('Failed to fetch requests');
      }

      const data = await response.json();
      setPendingRequests(data.requests || []);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleApprove = async (requestId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Approve Request',
      message: 'Are you sure you want to approve this change request?',
      type: 'warning',
      onConfirm: () => approveRequest(requestId)
    });
  };

  const approveRequest = async (requestId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/approve/${requestId}/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to approve request');
      }

      showNotification('Request approved successfully!', 'success');
      fetchPendingRequests(); // Refresh list
    } catch (err) {
      showNotification('Failed to approve: ' + err.message, 'error');
    }
  };

  const handleReject = async (requestId) => {
    setPromptModal({
      isOpen: true,
      title: 'Reject Request',
      message: 'Enter rejection reason (optional):',
      placeholder: 'Reason for rejection...',
      onSubmit: (reason) => rejectRequest(requestId, reason)
    });
  };

  const rejectRequest = async (requestId, reason) => {

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/reject/${requestId}/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason: reason || '' })
      });

      if (!response.ok) {
        throw new Error('Failed to reject request');
      }

      showNotification('Request rejected.', 'success');
      fetchPendingRequests(); // Refresh list
    } catch (err) {
      showNotification('Failed to reject: ' + err.message, 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/manager/login');
  };

  const handleResetAnalytics = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Analytics',
      message: 'Are you sure you want to reset ALL analytics data? This will permanently delete all bookings, reviews, and availability slots. This action cannot be undone!',
      type: 'danger',
      onConfirm: () => resetAnalytics()
    });
  };

  const resetAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/reset-analytics/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to reset analytics');
      }

      const data = await response.json();
      showNotification(`Analytics reset! Deleted ${data.deleted.bookings} bookings, ${data.deleted.reviews} reviews, ${data.deleted.availability_slots} slots.`, 'success');
      
      // Refresh analytics
      fetchAnalytics();
      setSelectedTutor(null);
      setTutorAnalytics(null);
    } catch (err) {
      showNotification('Failed to reset analytics: ' + err.message, 'error');
    }
  };

  const openCustomSlotModal = () => {
    setCustomSlotModalOpen(true);
  };

  const closeCustomSlotModal = () => {
    setCustomSlotModalOpen(false);
    setCustomSlotForm({
      tutorId: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
      studentCount: 0,
      studentIds: [],
      courseId: ''
    });
  };

  const handleCreateCustomSlot = async () => {
    if (!customSlotForm.tutorId) {
      showNotification('Please select a tutor', 'error');
      return;
    }

    // Validate if students selected, course must also be selected
    if (customSlotForm.studentCount > 0 && !customSlotForm.courseId) {
      showNotification('Please select a course when creating a booked slot', 'error');
      return;
    }

    // Convert student_ids to database IDs
    const studentDatabaseIds = customSlotForm.studentIds
      .slice(0, customSlotForm.studentCount)
      .map(studentId => {
        const student = analytics?.students_list.find(
          s => s.student_profile?.student_id === studentId
        );
        return student ? student.id : null;
      })
      .filter(id => id !== null);

    // Combine date and time into ISO format
    const startAt = `${customSlotForm.date}T${customSlotForm.startTime}:00`;
    const endAt = `${customSlotForm.date}T${customSlotForm.endTime}:00`;

    const success = await createCustomSlot(
      customSlotForm.tutorId, 
      startAt, 
      endAt,
      studentDatabaseIds,
      customSlotForm.courseId
    );
    if (success) {
      closeCustomSlotModal();
    }
  };

  const handleGenerateSlots = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Generate Availability Slots',
      message: 'This will create availability slots for the next 4 weeks based on tutors\' weekly schedules. Existing slots will not be duplicated.',
      type: 'warning',
      onConfirm: () => generateSlots()
    });
  };

  const generateSlots = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/accounts/manager/generate-slots/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to generate slots');
      }

      const data = await response.json();
      showNotification(data.message, 'success');
      
      // Refresh analytics to show new total sessions count
      fetchAnalytics();
    } catch (err) {
      showNotification('Failed to generate slots: ' + err.message, 'error');
    }
  };

  const createCustomSlot = async (tutorId, startAt, endAt, studentIds = [], courseId = '') => {
    try {
      const token = localStorage.getItem('token');
      const requestBody = {
        tutor_id: tutorId,
        start_at: startAt,
        end_at: endAt
      };

      // Add optional student and course data
      if (studentIds.length > 0 && courseId) {
        requestBody.student_ids = studentIds;
        requestBody.course_id = courseId;
      }

      const response = await fetch(`${API_BASE_URL}/api/scheduling/slots/create-custom-slot/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create custom slot');
      }

      showNotification(data.message, 'success');
      return true;
    } catch (err) {
      showNotification('Failed to create slot: ' + err.message, 'error');
      return false;
    }
  };

  const downloadTutorHoursCSV = async () => {
    if (!analytics?.tutors_list) return;

    try {
      const token = localStorage.getItem('token');
      
      // Fetch hours for each tutor
      const tutorHoursData = [];
      let daysInMonth = [];
      
      for (const tutor of analytics.tutors_list) {
        const response = await fetch(`${API_BASE_URL}/api/accounts/manager/analytics/tutor/${tutor.id}/`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          
          // Store days from first tutor
          if (daysInMonth.length === 0 && data.daily_hours) {
            daysInMonth = data.daily_hours.map(d => d.date);
          }
          
          tutorHoursData.push({
            name: `${tutor.first_name} ${tutor.last_name}`,
            dailyHours: data.daily_hours || [],
            totalHours: data.stats?.total_teaching_hours || 0
          });
        }
      }
      
      // Create CSV headers: Tutor Name, Day 1, Day 2, ..., Day N, Total
      const dayHeaders = daysInMonth.map(date => {
        const day = new Date(date);
        return `${day.toLocaleDateString('en-US', { month: 'short' })} ${day.getDate()}`;
      });
      
      const headers = ['Tutor Name', ...dayHeaders, 'Total Hours'];
      
      // Create CSV rows
      const rows = tutorHoursData.map(tutor => {
        const dailyValues = daysInMonth.map(date => {
          const dayData = tutor.dailyHours.find(d => d.date === date);
          return dayData ? dayData.hours : 0;
        });
        
        return [tutor.name, ...dailyValues, tutor.totalHours];
      });
      
      // Create CSV content
      const csvContent = [
        headers,
        ...rows
      ].map(row => row.join(',')).join('\n');
      
      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `tutor_hours_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showNotification('CSV downloaded successfully!', 'success');
    } catch (err) {
      showNotification('Failed to download CSV: ' + err.message, 'error');
    }
  };

  const generateOverallReport = () => {
    if (!analytics) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Header
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('AURAK Tutoring Center', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Overall Analytics Report', pageWidth / 2, 30, { align: 'center' });
    
    // Date
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, 36, { align: 'center' });
    
    // Stats Section
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text('Overall Statistics', 14, 55);
    
    doc.setFontSize(11);
    let yPos = 65;
    
    doc.setFont(undefined, 'bold');
    doc.text('Total Sessions:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.total_sessions.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Total Bookings:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.total_bookings.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Completed:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.completed.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Confirmed:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.confirmed.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Cancelled:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.cancelled.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Active Tutors:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(analytics.overall_stats.active_tutors.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Completion Rate:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${analytics.overall_stats.completion_rate}%`, 70, yPos);
    
    // Top Tutors Section
    yPos += 15;
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Top Performing Tutors', 14, yPos);
    
    yPos += 10;
    doc.setFontSize(11);
    analytics.top_tutors.slice(0, 5).forEach((tutor, index) => {
      doc.setFont(undefined, 'normal');
      doc.text(`${index + 1}. ${tutor.tutor__first_name} ${tutor.tutor__last_name}`, 14, yPos);
      doc.text(`${tutor.booking_count} bookings`, 120, yPos);
      yPos += 7;
    });
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('AURAK Tutoring Center - Confidential', pageWidth / 2, pageHeight - 10, { align: 'center' });
    
    // Save
    doc.save(`AURAK_Overall_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const generateTutorReport = () => {
    if (!tutorAnalytics) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Header
    doc.setFillColor(139, 92, 246);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('AURAK Tutoring Center', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Tutor Performance Report', pageWidth / 2, 30, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, 36, { align: 'center' });
    
    // Tutor Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text('Tutor Information', 14, 55);
    
    doc.setFontSize(11);
    let yPos = 65;
    
    doc.setFont(undefined, 'bold');
    doc.text('Name:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(tutorAnalytics.tutor_info.name, 50, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Email:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(tutorAnalytics.tutor_info.email, 50, yPos);
    
    // Stats Section
    yPos += 15;
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Monthly Statistics', 14, yPos);
    
    yPos += 10;
    doc.setFontSize(11);
    
    doc.setFont(undefined, 'bold');
    doc.text('Total Sessions:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(tutorAnalytics.stats.total_bookings.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Completed:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(tutorAnalytics.stats.completed.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Unique Students:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(tutorAnalytics.stats.unique_students.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Average Rating:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${tutorAnalytics.stats.avg_rating.toFixed(1)} / 5.0`, 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Completion Rate:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${tutorAnalytics.stats.completion_rate}%`, 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Total Teaching Hours:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${tutorAnalytics.stats.total_teaching_hours || 0} hours`, 70, yPos);
    
    // Recent Reviews
    if (tutorAnalytics.recent_reviews.length > 0) {
      yPos += 15;
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Recent Reviews', 14, yPos);
      
      yPos += 10;
      doc.setFontSize(10);
      
      tutorAnalytics.recent_reviews.slice(0, 5).forEach((review, index) => {
        if (yPos > pageHeight - 30) return; // Avoid overflow
        
        doc.setFont(undefined, 'bold');
        doc.text(`${review.booking__student__first_name} ${review.booking__student__last_name}`, 14, yPos);
        doc.setFont(undefined, 'normal');
        doc.text(`${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}`, 100, yPos);
        
        yPos += 6;
        const comment = review.comment || 'No comment';
        const splitComment = doc.splitTextToSize(comment, pageWidth - 28);
        doc.text(splitComment.slice(0, 2), 14, yPos);
        yPos += splitComment.slice(0, 2).length * 5 + 8;
      });
    }
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('AURAK Tutoring Center - Confidential', pageWidth / 2, pageHeight - 10, { align: 'center' });
    
    // Save
    doc.save(`AURAK_${tutorAnalytics.tutor_info.name.replace(' ', '_')}_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const generateStudentReport = () => {
    if (!studentAnalytics) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Header
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('AURAK Tutoring Center', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Student Activity Report', pageWidth / 2, 30, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, 36, { align: 'center' });
    
    // Student Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text('Student Information', 14, 55);
    
    doc.setFontSize(11);
    let yPos = 65;
    
    doc.setFont(undefined, 'bold');
    doc.text('Name:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.student_info.name, 50, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Email:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.student_info.email, 50, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Major:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.student_info.major || 'N/A', 50, yPos);
    
    // Stats Section
    yPos += 15;
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Monthly Statistics', 14, yPos);
    
    yPos += 10;
    doc.setFontSize(11);
    
    doc.setFont(undefined, 'bold');
    doc.text('Total Bookings:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.stats.total_bookings.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Completed:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.stats.completed.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Cancelled by Student:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.stats.cancelled_by_student.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Cancelled by Tutor:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(studentAnalytics.stats.cancelled_by_tutor.toString(), 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Attendance Rate:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${studentAnalytics.stats.attendance_rate}%`, 70, yPos);
    
    yPos += 8;
    doc.setFont(undefined, 'bold');
    doc.text('Total Study Hours:', 14, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`${studentAnalytics.stats.total_study_hours || 0} hours`, 70, yPos);
    
    // Most Booked Courses
    if (studentAnalytics.course_breakdown.length > 0) {
      yPos += 15;
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Most Booked Courses', 14, yPos);
      
      yPos += 10;
      doc.setFontSize(10);
      
      studentAnalytics.course_breakdown.forEach((course, index) => {
        if (yPos > pageHeight - 60) return; // Avoid overflow
        
        doc.setFont(undefined, 'bold');
        doc.text(`${index + 1}. ${course.course_name}`, 14, yPos);
        doc.setFont(undefined, 'normal');
        doc.text(`${course.count} session${course.count > 1 ? 's' : ''}`, 140, yPos);
        
        yPos += 7;
      });
    }
    
    // Recent Reviews
    if (studentAnalytics.recent_reviews.length > 0) {
      yPos += 15;
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Recent Reviews Written', 14, yPos);
      
      yPos += 10;
      doc.setFontSize(10);
      
      studentAnalytics.recent_reviews.slice(0, 5).forEach((review, index) => {
        if (yPos > pageHeight - 30) return; // Avoid overflow
        
        doc.setFont(undefined, 'bold');
        doc.text(`Tutor: ${review.booking__tutor__first_name} ${review.booking__tutor__last_name}`, 14, yPos);
        doc.setFont(undefined, 'normal');
        doc.text(`${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}`, 100, yPos);
        
        yPos += 6;
        const comment = review.comment || 'No comment';
        const splitComment = doc.splitTextToSize(comment, pageWidth - 28);
        doc.text(splitComment.slice(0, 2), 14, yPos);
        yPos += splitComment.slice(0, 2).length * 5 + 8;
      });
    }
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('AURAK Tutoring Center - Confidential', pageWidth / 2, pageHeight - 10, { align: 'center' });
    
    // Save
    doc.save(`AURAK_Student_${studentAnalytics.student_info.name.replace(' ', '_')}_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const formatChangeType = (type) => {
    const labels = {
      'PROFILE': 'Basic Profile',
      'TUTOR_INFO': 'Tutor Info',
      'COURSES': 'Courses',
      'AVAILABILITY': 'Weekly Availability',
      'TUTOR_REGISTRATION': 'New Tutor Registration'
    };
    return labels[type] || type;
  };

  const getChangeIcon = (type) => {
    const icons = {
      'PROFILE': User,
      'TUTOR_INFO': FileText,
      'COURSES': BookOpen,
      'AVAILABILITY': Calendar,
      'TUTOR_REGISTRATION': User
    };
    const Icon = icons[type] || AlertCircle;
    return <Icon className="w-5 h-5" />;
  };

  const renderOldData = (type, data) => {
    if (type === 'COURSES') {
      return data.course_names?.join(', ') || 'None';
    }
    if (type === 'AVAILABILITY') {
      return `${Object.keys(data).length} days configured`;
    }
    if (type === 'TUTOR_INFO') {
      return data.bio ? `Bio: "${data.bio.substring(0, 50)}..."` : 'No bio';
    }
    if (type === 'PROFILE') {
      return `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'N/A';
    }
    return JSON.stringify(data);
  };

  const renderNewData = (type, data) => {
    if (type === 'COURSES') {
      return data.course_names?.join(', ') || 'None';
    }
    if (type === 'AVAILABILITY') {
      return `${Object.keys(data).length} days configured`;
    }
    if (type === 'TUTOR_INFO') {
      return data.bio ? `Bio: "${data.bio.substring(0, 50)}..."` : 'No bio';
    }
    if (type === 'PROFILE') {
      return `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'N/A';
    }
    return JSON.stringify(data);
  };

  const renderDetailedData = (type, data) => {
    if (type === 'COURSES') {
      return (
        <ul className="list-disc list-inside space-y-1">
          {data.course_names?.map((course, idx) => (
            <li key={idx} className="text-sm">{course}</li>
          )) || <li className="text-sm text-gray-500">No courses</li>}
        </ul>
      );
    }
    if (type === 'AVAILABILITY') {
      const schedules = data.schedules || [];
      const dayMap = { 'MON': 'Monday', 'TUE': 'Tuesday', 'WED': 'Wednesday', 'THU': 'Thursday', 'FRI': 'Friday', 'SAT': 'Saturday', 'SUN': 'Sunday' };
      
      if (schedules.length === 0) {
        return <p className="text-sm text-gray-500">No availability configured</p>;
      }
      
      // Group by day
      const grouped = {};
      schedules.forEach(slot => {
        const day = slot.day_of_week;
        if (!grouped[day]) grouped[day] = [];
        grouped[day].push(slot);
      });
      
      return (
        <div className="space-y-2">
          {Object.keys(grouped).sort().map(day => (
            <div key={day} className="text-sm">
              <span className="font-semibold">{dayMap[day] || day}:</span>
              {grouped[day].map((slot, idx) => (
                <div key={idx} className="ml-4">
                  {slot.start_time} - {slot.end_time}
                </div>
              ))}
            </div>
          ))}
        </div>
      );
    }
    if (type === 'TUTOR_INFO') {
      return (
        <div className="space-y-2 text-sm">
          <div><span className="font-semibold">Bio:</span> {data.bio || 'N/A'}</div>
          <div><span className="font-semibold">Experience:</span> {data.experience_years || 0} years</div>
        </div>
      );
    }
    if (type === 'TUTOR_REGISTRATION') {
      return (
        <div className="space-y-2 text-sm">
          <div><span className="font-semibold">Name:</span> {data.first_name} {data.last_name}</div>
          <div><span className="font-semibold">Username:</span> {data.username}</div>
          <div><span className="font-semibold">Email:</span> {data.email}</div>
          <div><span className="font-semibold">Phone:</span> {data.phone || 'N/A'}</div>
          <div><span className="font-semibold">Gender:</span> {data.gender || 'N/A'}</div>
          <div><span className="font-semibold">Bio:</span> {data.bio || 'N/A'}</div>
          <div><span className="font-semibold">Experience:</span> {data.experience_years || 0} years</div>
        </div>
      );
    }
    if (type === 'PROFILE') {
      return (
        <div className="space-y-2 text-sm">
          <div><span className="font-semibold">Name:</span> {data.first_name} {data.last_name}</div>
          <div><span className="font-semibold">Email:</span> {data.email}</div>
          <div><span className="font-semibold">Phone:</span> {data.phone || 'N/A'}</div>
          <div><span className="font-semibold">Gender:</span> {data.gender || 'N/A'}</div>
        </div>
      );
    }
    return <pre className="text-xs overflow-auto">{JSON.stringify(data, null, 2)}</pre>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-xl text-gray-600 dark:text-gray-300">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-xl text-red-600 dark:text-red-400">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Modals */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
      />
      
      <PromptModal
        isOpen={promptModal.isOpen}
        onClose={() => setPromptModal({ ...promptModal, isOpen: false })}
        onSubmit={promptModal.onSubmit}
        title={promptModal.title}
        message={promptModal.message}
        placeholder={promptModal.placeholder}
      />
      
      {/* Notification */}
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-lg shadow-lg ${
            notification.type === 'success' 
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}
        >
          {notification.message}
        </motion.div>
      )}
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-md border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Manager Dashboard
          </h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Overall Stats Cards */}
        {analytics && (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Overall Analytics</h2>
              <div className="flex gap-3">
                <button
                  onClick={downloadTutorHoursCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Hours CSV
                </button>
                <button
                  onClick={generateOverallReport}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Generate Report
                </button>
                <button
                  onClick={handleGenerateSlots}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Generate Slots
                </button>
                <button
                  onClick={openCustomSlotModal}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Add Custom Slot
                </button>
                <button
                  onClick={handleResetAnalytics}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Reset Analytics
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Total Sessions Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Sessions</p>
                    <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                      {analytics.overall_stats.total_sessions}
                    </p>
                  </div>
                  <div className="bg-purple-100 dark:bg-purple-900 p-3 rounded-full">
                    <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-300" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Bookings</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                      {analytics.overall_stats.total_bookings}
                    </p>
                  </div>
                  <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-full">
                    <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-300" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                    <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">
                      {analytics.overall_stats.completed}
                    </p>
                  </div>
                  <div className="bg-green-100 dark:bg-green-900 p-3 rounded-full">
                    <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-300" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Active Tutors</p>
                    <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                      {analytics.overall_stats.active_tutors}
                    </p>
                  </div>
                  <div className="bg-purple-100 dark:bg-purple-900 p-3 rounded-full">
                    <Users className="w-6 h-6 text-purple-600 dark:text-purple-300" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Completion Rate</p>
                    <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                      {analytics.overall_stats.completion_rate}%
                    </p>
                  </div>
                  <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-full">
                    <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily Bookings Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Daily Bookings This Month
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={analytics.daily_bookings}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => new Date(date).getDate()}
                      stroke="#6b7280"
                    />
                    <YAxis stroke="#6b7280" />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                      contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem' }}
                    />
                    <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Booking Status Pie Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Booking Status Distribution
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Completed', value: analytics.overall_stats.completed },
                        { name: 'Confirmed', value: analytics.overall_stats.confirmed },
                        { name: 'Cancelled', value: analytics.overall_stats.cancelled }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({name, percent}) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[0, 1, 2].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Tutors Bar Chart */}
            {analytics.top_tutors.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Top Tutors by Bookings
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.top_tutors}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="tutor__first_name" 
                      stroke="#6b7280"
                      tickFormatter={(name, index) => {
                        const tutor = analytics.top_tutors[index];
                        return `${tutor.tutor__first_name} ${tutor.tutor__last_name}`;
                      }}
                    />
                    <YAxis stroke="#6b7280" />
                    <Tooltip 
                      labelFormatter={(label, data) => {
                        if (data && data[0]) {
                          const tutor = analytics.top_tutors[data[0].payload.tutor_id];
                          return `${data[0].payload.tutor__first_name} ${data[0].payload.tutor__last_name}`;
                        }
                        return label;
                      }}
                      contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem' }}
                    />
                    <Bar dataKey="booking_count" fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Individual Tutor Analytics Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Individual Tutor Analytics
                </h3>
                <div className="flex items-center gap-4">
                  <select
                    value={selectedTutor || ''}
                    onChange={(e) => {
                      const tutorId = e.target.value;
                      setSelectedTutor(tutorId || null);
                      if (tutorId) {
                        fetchTutorAnalytics(tutorId);
                      } else {
                        setTutorAnalytics(null);
                      }
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a tutor...</option>
                    {analytics.tutors_list && analytics.tutors_list.map(tutor => (
                      <option key={tutor.id} value={tutor.id}>
                        {tutor.first_name} {tutor.last_name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={generateTutorReport}
                    disabled={!selectedTutor}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Generate Report
                  </button>
                </div>
              </div>

              {loadingTutorStats && (
                <div className="text-center py-8">
                  <p className="text-gray-600 dark:text-gray-400">Loading tutor stats...</p>
                </div>
              )}

              {tutorAnalytics && !loadingTutorStats && (
                <div className="space-y-6">
                  {/* Tutor Stats Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 rounded-lg p-4">
                      <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">Total Sessions</p>
                      <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                        {tutorAnalytics.stats.total_bookings}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 rounded-lg p-4">
                      <p className="text-sm text-green-700 dark:text-green-300 font-medium">Completed</p>
                      <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">
                        {tutorAnalytics.stats.completed}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900 dark:to-purple-800 rounded-lg p-4">
                      <p className="text-sm text-purple-700 dark:text-purple-300 font-medium">Unique Students</p>
                      <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-1">
                        {tutorAnalytics.stats.unique_students}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900 dark:to-yellow-800 rounded-lg p-4">
                      <p className="text-sm text-yellow-700 dark:text-yellow-300 font-medium">Avg Rating</p>
                      <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100 mt-1">
                        {tutorAnalytics.stats.avg_rating.toFixed(1)} ⭐
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900 dark:to-indigo-800 rounded-lg p-4">
                      <p className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Teaching Hours</p>
                      <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mt-1">
                        {tutorAnalytics.stats.total_teaching_hours || 0}h
                      </p>
                    </div>
                  </div>

                  {/* Tutor Daily Chart */}
                  <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                    <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-3">
                      Daily Sessions - {tutorAnalytics.tutor_info.name}
                    </h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={tutorAnalytics.daily_bookings}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tickFormatter={(date) => new Date(date).getDate()}
                          stroke="#6b7280"
                        />
                        <YAxis stroke="#6b7280" />
                        <Tooltip 
                          labelFormatter={(date) => new Date(date).toLocaleDateString()}
                          contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem' }}
                        />
                        <Line type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Recent Reviews */}
                  {tutorAnalytics.recent_reviews.length > 0 && (
                    <div>
                      <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-3">
                        Recent Reviews
                      </h4>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {tutorAnalytics.recent_reviews.map((review, index) => (
                          <div key={index} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {review.booking__student__first_name} {review.booking__student__last_name}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {new Date(review.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-yellow-500">{'★'.repeat(review.rating)}</span>
                                <span className="text-gray-300 dark:text-gray-600">{'☆'.repeat(5 - review.rating)}</span>
                              </div>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300 text-sm">
                              {review.comment || 'No comment provided'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!selectedTutor && !loadingTutorStats && (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">
                    Select a tutor to view their detailed analytics
                  </p>
                </div>
              )}
            </div>

            {/* Individual Student Analytics Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Individual Student Analytics
                </h3>
                <div className="flex items-center gap-4">
                  <div className="relative flex gap-2">
                    <input
                      list="student-analytics-list"
                      type="text"
                      value={studentSearchInput}
                      onChange={(e) => setStudentSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && studentSearchInput) {
                          setSelectedStudent(studentSearchInput);
                          fetchStudentAnalytics(studentSearchInput);
                        }
                      }}
                      placeholder="Type or select student ID"
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500"
                    />
                    <button
                      onClick={() => {
                        if (studentSearchInput) {
                          setSelectedStudent(studentSearchInput);
                          fetchStudentAnalytics(studentSearchInput);
                        }
                      }}
                      disabled={!studentSearchInput}
                      className="px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                      Search
                    </button>
                    <datalist id="student-analytics-list">
                      {analytics.students_list && analytics.students_list
                        .filter(student => student.student_profile?.student_id)
                        .map(student => (
                          <option key={student.id} value={student.student_profile.student_id}>
                            {student.student_profile.student_id} - {student.first_name} {student.last_name}
                          </option>
                        ))
                      }
                    </datalist>
                  </div>
                  <button
                    onClick={generateStudentReport}
                    disabled={!selectedStudent}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Generate Report
                  </button>
                </div>
              </div>

              {loadingStudentStats && (
                <div className="text-center py-8">
                  <p className="text-gray-600 dark:text-gray-400">Loading student stats...</p>
                </div>
              )}

              {studentAnalytics && !loadingStudentStats && (
                <div className="space-y-6">
                  {/* Student Stats Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 rounded-lg p-4">
                      <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">Total Bookings</p>
                      <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                        {studentAnalytics.stats.total_bookings}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 rounded-lg p-4">
                      <p className="text-sm text-green-700 dark:text-green-300 font-medium">Completed</p>
                      <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">
                        {studentAnalytics.stats.completed}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900 dark:to-red-800 rounded-lg p-4">
                      <p className="text-sm text-red-700 dark:text-red-300 font-medium">Cancelled</p>
                      <p className="text-2xl font-bold text-red-900 dark:text-red-100 mt-1">
                        {studentAnalytics.stats.total_cancelled}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900 dark:to-purple-800 rounded-lg p-4">
                      <p className="text-sm text-purple-700 dark:text-purple-300 font-medium">Attendance Rate</p>
                      <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-1">
                        {studentAnalytics.stats.attendance_rate}%
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900 dark:to-indigo-800 rounded-lg p-4">
                      <p className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Study Hours</p>
                      <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mt-1">
                        {studentAnalytics.stats.total_study_hours || 0}h
                      </p>
                    </div>
                  </div>

                  {/* Daily Bookings Chart */}
                  <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                    <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
                      Daily Bookings (Current Month)
                    </h4>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={studentAnalytics.daily_bookings}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" stroke="#6b7280" tickFormatter={(date) => new Date(date).getDate()} />
                        <YAxis stroke="#6b7280" />
                        <Tooltip 
                          labelFormatter={(date) => new Date(date).toLocaleDateString()}
                          contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem' }}
                        />
                        <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Course Breakdown */}
                  {studentAnalytics.course_breakdown && studentAnalytics.course_breakdown.length > 0 && (
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                      <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
                        Most Booked Courses
                      </h4>
                      <div className="space-y-2">
                        {studentAnalytics.course_breakdown.map((course, index) => (
                          <div key={index} className="flex justify-between items-center">
                            <span className="text-sm text-gray-700 dark:text-gray-300">{course.course__name}</span>
                            <span className="text-sm font-semibold text-gray-900 dark:text-white">{course.count} sessions</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Reviews Written */}
                  {studentAnalytics.recent_reviews && studentAnalytics.recent_reviews.length > 0 && (
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                      <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
                        Recent Reviews Written
                      </h4>
                      <div className="space-y-3">
                        {studentAnalytics.recent_reviews.map((review, index) => (
                          <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-3">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {review.tutor__first_name} {review.tutor__last_name}
                                </p>
                                <p className="text-xs text-gray-600 dark:text-gray-400">
                                  {review.booking__course__name}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {new Date(review.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-yellow-500">{'★'.repeat(review.rating)}</span>
                                <span className="text-gray-300 dark:text-gray-600">{'☆'.repeat(5 - review.rating)}</span>
                              </div>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300 text-sm">
                              {review.comment || 'No comment provided'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!selectedStudent && !loadingStudentStats && (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">
                    Select a student to view their detailed analytics
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Pending Approvals Section */}
        <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Pending Approvals
          </h2>
          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
            {pendingRequests.length}
          </p>
        </div>

        {/* Requests Table */}
        {pendingRequests.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center border border-gray-200 dark:border-gray-700">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-xl text-gray-600 dark:text-gray-400">
              No pending requests
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Tutor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Current
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Requested
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {pendingRequests.map((request) => (
                  <tr 
                    key={request.id} 
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    onClick={() => setSelectedRequest(request)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-blue-600 dark:text-blue-400 mr-2">
                          {getChangeIcon(request.change_type)}
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {formatChangeType(request.change_type)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {request.tutor_name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {request.tutor_email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 dark:text-gray-300 max-w-xs truncate">
                        {renderOldData(request.change_type, request.old_data)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white max-w-xs truncate font-medium">
                        {renderNewData(request.change_type, request.new_data)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(request.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApprove(request.id);
                        }}
                        className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 mr-2 transition-colors"
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReject(request.id);
                        }}
                        className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedRequest(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatChangeType(selectedRequest.change_type)} Request Details
              </h2>
              <button
                onClick={() => setSelectedRequest(null)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Tutor Info */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Tutor Information</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{selectedRequest.tutor_name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedRequest.tutor_email}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Submitted: {new Date(selectedRequest.created_at).toLocaleString()}</p>
              </div>

              {/* Changes Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Current Data */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-sm mr-2">Current</span>
                  </h3>
                  <div className="text-gray-600 dark:text-gray-300">
                    {renderDetailedData(selectedRequest.change_type, selectedRequest.old_data)}
                  </div>
                </div>

                {/* Requested Data */}
                <div className="border border-green-200 dark:border-green-800 rounded-lg p-4 bg-green-50 dark:bg-green-900/20">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <span className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded text-sm mr-2">Requested</span>
                  </h3>
                  <div className="text-gray-600 dark:text-gray-300">
                    {renderDetailedData(selectedRequest.change_type, selectedRequest.new_data)}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    setSelectedRequest(null);
                    handleReject(selectedRequest.id);
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center"
                >
                  <X className="w-5 h-5 mr-2" />
                  Reject
                </button>
                <button
                  onClick={() => {
                    setSelectedRequest(null);
                    handleApprove(selectedRequest.id);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
                >
                  <Check className="w-5 h-5 mr-2" />
                  Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Slot Modal */}
      {customSlotModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeCustomSlotModal}>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Create Custom Availability Slot</h2>
            
            <div className="space-y-4">
              {/* Tutor Selection */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Select Tutor <span className="text-red-500">*</span>
                </label>
                <select
                  value={customSlotForm.tutorId}
                  onChange={(e) => setCustomSlotForm({ ...customSlotForm, tutorId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">-- Choose a tutor --</option>
                  {analytics?.tutors_list && analytics.tutors_list.map(tutor => (
                    <option key={tutor.id} value={tutor.id}>
                      {tutor.first_name} {tutor.last_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Selection */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={customSlotForm.date}
                  onChange={(e) => setCustomSlotForm({ ...customSlotForm, date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* Time Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Start Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={customSlotForm.startTime}
                    onChange={(e) => setCustomSlotForm({ ...customSlotForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    End Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={customSlotForm.endTime}
                    onChange={(e) => setCustomSlotForm({ ...customSlotForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Student Count Selection */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Number of Students (0 = Open Slot)
                </label>
                <select
                  value={customSlotForm.studentCount}
                  onChange={(e) => {
                    const count = parseInt(e.target.value);
                    setCustomSlotForm({ 
                      ...customSlotForm, 
                      studentCount: count,
                      studentIds: Array(count).fill(''),
                      courseId: count > 0 ? customSlotForm.courseId : ''
                    });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value={0}>0 - Open for any student</option>
                  <option value={1}>1 - Book for one student</option>
                  <option value={2}>2 - Book for two students</option>
                  <option value={3}>3 - Book for three students</option>
                  <option value={4}>4 - Book for four students</option>
                </select>
              </div>

              {/* Dynamic Student Dropdowns */}
              {customSlotForm.studentCount > 0 && (
                <>
                  {Array.from({ length: customSlotForm.studentCount }).map((_, index) => (
                    <div key={index}>
                      <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                        Student {index + 1} (Enter Student ID) <span className="text-red-500">*</span>
                      </label>
                      <input
                        list={`students-datalist-${index}`}
                        type="text"
                        value={customSlotForm.studentIds[index] || ''}
                        onChange={(e) => {
                          const newStudentIds = [...customSlotForm.studentIds];
                          newStudentIds[index] = e.target.value;
                          setCustomSlotForm({ ...customSlotForm, studentIds: newStudentIds });
                        }}
                        placeholder="Type or select student ID"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                      <datalist id={`students-datalist-${index}`}>
                        {analytics?.students_list && analytics.students_list
                          .filter(student => student.student_profile?.student_id && !customSlotForm.studentIds.includes(student.student_profile.student_id))
                          .map(student => (
                            <option 
                              key={student.id} 
                              value={student.student_profile.student_id}
                            >
                              {student.student_profile.student_id} - {student.first_name} {student.last_name}
                            </option>
                          ))
                        }
                      </datalist>
                    </div>
                  ))}

                  {/* Course Selection */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                      Course <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={customSlotForm.courseId}
                      onChange={(e) => setCustomSlotForm({ ...customSlotForm, courseId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">-- Choose a course --</option>
                      {courses && courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.code} - {course.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* Info Message */}
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
                <p className="text-sm text-purple-800 dark:text-purple-200">
                  {customSlotForm.studentCount === 0 
                    ? 'This will create an open slot that any student can book.'
                    : 'This will create a pre-booked slot for the selected student(s). The slot will appear as confirmed on both tutor and student calendars.'}
                </p>
              </div>
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={closeCustomSlotModal}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCustomSlot}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition"
              >
                Create Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
