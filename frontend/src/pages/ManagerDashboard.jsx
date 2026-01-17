import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, AlertCircle, User, BookOpen, Calendar, FileText } from 'lucide-react';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    fetchPendingRequests();
  }, []);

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
    if (!confirm('Approve this change request?')) return;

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
    const reason = prompt('Enter rejection reason (optional):');
    if (reason === null) return; // Cancelled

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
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
    </div>
  );
}
