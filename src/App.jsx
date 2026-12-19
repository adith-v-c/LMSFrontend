import React, { useState, useEffect, useCallback } from 'react';
import api from './api';
import MainLayout from './components/Layout/MainLayout';
import Login from './components/Auth/Login';
import LeaveApprovals from './pages/LeaveApprovals';
import HodLeaveDetails from './pages/HodLeaveDetails';
import ApplyLeave from './pages/ApplyLeave';
import ViewLeave from './pages/ViewLeave';
import ManageUsers from './pages/ManageUsers';
import LeaveAnalytics from './components/LeaveAnalytics';

function App() {
  const [currentPath, setCurrentPath] = useState('/');
  const [selectedHod, setSelectedHod] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isAuthenticated') === 'true');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('user');
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('token');
      return null;
    }
  });
  const [users, setUsersState] = useState([]);
  const [pendingRequests, setPendingRequestsState] = useState([]);

  const handleLogout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    setUsersState([]);
    setPendingRequestsState([]);
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api('/api/users');
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setUsersState(data);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  }, [handleLogout]);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await api('/api/requests');
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setPendingRequestsState(data);
      }
    } catch (err) {
      console.error('Failed to fetch requests:', err);
    }
  }, [handleLogout]);

  // Load users and requests from backend on mount
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    (async () => {
      if (active) {
        await Promise.all([fetchUsers(), fetchRequests()]);
      }
    })();
    return () => { active = false; };
  }, [isAuthenticated, fetchUsers, fetchRequests]);

  const handleLogin = async (role, formData) => {
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ role, ...formData })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setIsAuthenticated(true);
        setCurrentPath('/');
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.token) {
          localStorage.setItem('token', data.token);
        }
      }
      return data;
    } catch {
      return { success: false, message: 'Server unreachable. Is the backend running?' };
    }
  };

  const handleChangePassword = async (role, formData) => {
    try {
      const res = await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ role, userid: formData.userid, dept: formData.dept, oldPassword: formData.password, newPassword: formData.newPassword })
      });
      return await res.json();
    } catch {
      return { success: false, message: 'Server unreachable.' };
    }
  };

  const navigate = (path) => setCurrentPath(path);

  const handleUpdateStatus = async (reqId, newStatus) => {
    try {
      const res = await api(`/api/requests/${reqId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.message || 'Failed to update request status.');
        return;
      }
      await fetchRequests();
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Server unreachable. Is the backend running?');
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} onChangePassword={handleChangePassword} />;
  }

  const visiblePendingRequests = pendingRequests.filter(req => {
    if (req.status && req.status !== 'Pending') return false;
    if (user?.role === 'principal') return req.role === 'HOD';
    if (user?.role === 'hod') return req.dept === user?.dept && req.role === 'Staff';
    if (user?.role === 'staff') {
      if (req.dept !== user?.dept || req.role !== 'Student' || !req.userid) return false;
      const studentAccount = users.find(u => u.userid === req.userid && u.role === 'student');
      return studentAccount && studentAccount.assignedStaff === user?.userid;
    }
    return false;
  });

  const renderContent = () => {
    if (currentPath === '/approvals') {
      return (
        <LeaveApprovals
          pendingRequests={visiblePendingRequests}
          allRequests={pendingRequests}
          user={user}
          users={users}
          onUpdateStatus={handleUpdateStatus}
          onHodSelect={(hod) => {
            setSelectedHod(hod);
            navigate('/hod-leave-details');
          }}
        />
      );
    }

    if (currentPath === '/hod-leave-details') {
      return <HodLeaveDetails hod={selectedHod} navigate={navigate} />;
    }

    if (currentPath === '/apply') {
      return <ApplyLeave navigate={navigate} user={user} allRequests={pendingRequests} onRequestSubmitted={fetchRequests} />;
    }

    if (currentPath === '/view-leave') {
      return <ViewLeave user={user} navigate={navigate} pendingRequests={pendingRequests} />;
    }

    if (currentPath === '/manage-users') {
      return <ManageUsers user={user} users={users} onUsersChanged={fetchUsers} navigate={navigate} />;
    }

    const isOwnRequest = (r) =>
      (r.userid ? r.userid === user?.userid : r.name === user?.name) &&
      r.role?.toLowerCase() === user?.role?.toLowerCase();

    const userPendingCount = pendingRequests.filter(r =>
      isOwnRequest(r) && (!r.status || r.status === 'Pending')
    ).length;

    const personalApprovedLeaves = pendingRequests.filter(r =>
      isOwnRequest(r) && r.status === 'Approved'
    );
    const personalTaken = personalApprovedLeaves.reduce((sum, req) => sum + req.days, 0);
    const personalRemaining = 20 - personalTaken;

    return (
      <>
        <section className="welcome-panel">
          <div className="welcome-copy">
            <span className="eyebrow">{user?.role === 'principal' ? 'INSTITUTION OVERVIEW' : 'YOUR LEAVE SPACE'}</span>
            <h1>Good to see you, {user?.name?.split(' ')[0] || 'there'} <span>✦</span></h1>
            <p>Here’s your leave snapshot. Everything you need to plan your time is in one place.</p>
            <div className="welcome-actions">
              {user?.role !== 'principal' && <>
                <button className="btn btn-primary" onClick={() => navigate('/apply')}>＋ Apply for leave</button>
                <button className="btn btn-light" onClick={() => navigate('/view-leave')}>View my requests <span aria-hidden="true">→</span></button>
              </>}
              {user?.role === 'principal' && <button className="btn btn-light" onClick={() => navigate('/approvals')}>Review approvals <span aria-hidden="true">→</span></button>}
            </div>
          </div>
          <div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-sun">☀</div><div className="art-leaf leaf-one">✦</div><div className="art-leaf leaf-two">✦</div><div className="art-caption">MAKE ROOM<br/>TO RECHARGE</div></div>
        </section>

        {user?.role !== 'principal' && (
          <div className="stats-grid">
            <div className="stat-card stat-coral"><div className="stat-heading"><span className="stat-icon">◷</span><span>Leave taken</span></div><div className="stat-value">{personalTaken}<small> / 20 days</small></div><div className="stat-note">Approved this year</div><div className="stat-track"><span style={{ width: `${Math.min(100, personalTaken / 20 * 100)}%` }}/></div></div>
            <div className="stat-card stat-mint"><div className="stat-heading"><span className="stat-icon">✳</span><span>Available balance</span></div><div className="stat-value">{personalRemaining}<small> days</small></div><div className="stat-note">Ready when you need it</div><div className="stat-track"><span style={{ width: `${Math.min(100, personalRemaining / 20 * 100)}%` }}/></div></div>
            <div className="stat-card stat-amber"><div className="stat-heading"><span className="stat-icon">◷</span><span>Pending requests</span></div><div className="stat-value">{userPendingCount}<small> requests</small></div><div className="stat-note">Awaiting a decision</div><button className="stat-link" onClick={() => navigate('/view-leave')}>Check status <span aria-hidden="true">→</span></button></div>
          </div>
        )}

        <LeaveAnalytics user={user} allRequests={pendingRequests} />

        {user?.role === 'principal' && (
          <div style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
            <div className="card glass-panel" style={{ borderTop: '4px solid var(--color-primary-500)' }}>
              <h3 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>Active Department Staff</h3>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--color-text-main)' }}>{users.filter(u => u.role === 'staff').length}</span>
                <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem', fontSize: '0.9rem' }}>Members</span>
              </div>
            </div>
            <div className="card glass-panel" style={{ borderTop: '4px solid var(--color-warning)' }}>
              <h3 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>Global Pending Requests</h3>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--color-text-main)' }}>{visiblePendingRequests.length}</span>
                <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem', fontSize: '0.9rem' }}>Items</span>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <MainLayout
      user={user}
      navigate={navigate}
      currentPath={currentPath}
      notificationCount={user?.role === 'student' ? 0 : visiblePendingRequests.length}
      onNotificationClick={() => {
        if (user?.role !== 'student') navigate('/approvals');
      }}
    >
      {renderContent()}
    </MainLayout>
  );
}

export default App;
