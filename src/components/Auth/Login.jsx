import React, { useState } from 'react';
import styles from './Login.module.css';
import BrandMark from '../BrandMark';

const roles = [
  { id: 'principal', title: 'Principal', icon: '🏛️' },
  { id: 'hod', title: 'HOD', icon: '👨‍🏫' },
  { id: 'staff', title: 'Staff', icon: '💼' },
  { id: 'student', title: 'Student', icon: '🎓' }
];

const DEMO_CREDENTIALS = {
  principal: {
    label: 'Principal (Admin)',
    name: 'Principal',
    password: 'admin',
    summary: 'Name: Principal | Password: admin'
  },
  hod: {
    label: 'HOD (CSE)',
    userid: 'HOD001',
    dept: 'CSE',
    password: 'demo123',
    summary: 'ID: HOD001 | Dept: CSE | Password: demo123'
  },
  staff: {
    label: 'Staff (CSE)',
    userid: 'STF001',
    dept: 'CSE',
    password: 'demo123',
    summary: 'ID: STF001 | Dept: CSE | Password: demo123'
  },
  student: {
    label: 'Student (CSE)',
    userid: 'STU001',
    dept: 'CSE',
    password: 'demo123',
    summary: 'ID: STU001 | Dept: CSE | Password: demo123'
  }
};

const Login = ({ onLogin, onChangePassword }) => {
  const [selectedRole, setSelectedRole] = useState(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    userid: '',
    dept: '',
    password: '',
    newPassword: ''
  });

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    setIsChangingPassword(false);
    setErrorMsg('');
    // Reset form when changing roles
    setFormData({ name: '', userid: '', dept: '', password: '', newPassword: '' });
  };

  const handleFillDemo = () => {
    const demo = DEMO_CREDENTIALS[selectedRole];
    if (!demo) return;
    setErrorMsg('');
    setFormData({
      name: demo.name || '',
      userid: demo.userid || '',
      dept: demo.dept || '',
      password: demo.password || '',
      newPassword: ''
    });
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      if (isChangingPassword) {
        const result = await onChangePassword(selectedRole, formData);
        if (result?.success) {
          setIsChangingPassword(false);
          setFormData({ ...formData, password: '', newPassword: '' });
          alert('Password changed successfully! Please login securely with your new password.');
        } else {
          setErrorMsg(result?.message || 'Failed to change password');
        }
      } else {
        const result = await onLogin(selectedRole, formData);
        if (result && !result.success) {
          setErrorMsg(result.message || 'Invalid credentials');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 1: Role Selection
  if (!selectedRole) {
    return (
      <div className={styles.loginContainer}>
        <div className={styles.selectionCard}>
          <BrandMark className={styles.brandBadge} />
          <h1 className={styles.title}>Welcome to LeaveFlow</h1>
          <p className={styles.subtitle}>Select your portal to continue</p>
          
          <div className={styles.roleGrid}>
            {roles.map(role => (
              <button 
                key={role.id} 
                className={styles.roleButton}
                onClick={() => handleRoleSelect(role.id)}
              >
                <span className={styles.roleIcon}>{role.icon}</span>
                <span className={styles.roleTitle}>{role.title}</span>
              </button>
            ))}
          </div>

          <div style={{ marginTop: '1.75rem', padding: '1rem', background: 'var(--color-surface, #f8fafc)', border: '1px solid var(--color-border, #e2e8f0)', borderRadius: 'var(--radius-md)', textAlign: 'left', fontSize: '0.82rem' }}>
            <div style={{ fontWeight: 700, color: 'var(--color-primary-700, #4338ca)', marginBottom: '0.5rem' }}>
              Demo Credentials (All Views)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--color-text-muted, #475569)' }}>
              {roles.map(r => (
                <div key={r.id}>
                  <strong>{r.title}:</strong> {DEMO_CREDENTIALS[r.id].summary}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Role-based Login Form
  return (
    <div className={styles.loginContainer}>
      <div className={`${styles.loginFormCard} ${styles.animateIn}`}>
        <button 
          type="button"
          className={styles.backButton} 
          onClick={() => setSelectedRole(null)}
        >
          ← Back to Roles
        </button>
        
        <div className={styles.formHeader}>
          <span className={styles.formIcon}>
            {roles.find(r => r.id === selectedRole)?.icon}
          </span>
          <h2 className={styles.formTitle}>
            {roles.find(r => r.id === selectedRole)?.title} Login
          </h2>
        </div>

        {errorMsg && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.9rem', border: '1px solid #fca5a5' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          {selectedRole === 'principal' && (
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Name</label>
              <input 
                type="text" 
                name="name"
                className="input-field" 
                placeholder="Enter your name"
                value={formData.name}
                onChange={handleInputChange}
                required 
              />
            </div>
          )}

          {selectedRole !== 'principal' && (
             <>
               <div className={styles.inputGroup}>
                 <label className={styles.inputLabel}>User ID</label>
                 <input 
                   type="text" 
                   name="userid"
                   className="input-field" 
                   placeholder="Enter your user ID"
                   value={formData.userid}
                   onChange={handleInputChange}
                   required 
                 />
               </div>
               <div className={styles.inputGroup}>
                 <label className={styles.inputLabel}>Department</label>
                 <select 
                   name="dept"
                   className="input-field" 
                   value={formData.dept}
                   onChange={handleInputChange}
                   required 
                 >
                   <option value="">Select Department</option>
                   <option value="AIML">AIML</option>
                   <option value="AIDS">AIDS</option>
                   <option value="CSE">CSE</option>
                   <option value="CSBS">CSBS</option>
                   <option value="CCS">CCS</option>
                   <option value="ECE">ECE</option>
                   <option value="MECH">MECH</option>
                 </select>
               </div>
             </>
          )}

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>{isChangingPassword ? 'Old Password' : 'Password'}</label>
            <input 
              type="password" 
              name="password"
              className="input-field" 
              placeholder={isChangingPassword ? "Enter old password" : "Enter your password"}
              value={formData.password}
              onChange={handleInputChange}
              required 
            />
          </div>

          {isChangingPassword && (
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>New Password</label>
              <input 
                type="password" 
                name="newPassword"
                className="input-field" 
                placeholder="Enter new password"
                value={formData.newPassword}
                onChange={handleInputChange}
                required 
              />
            </div>
          )}

          <button type="submit" disabled={isSubmitting} className={`btn btn-primary ${styles.submitBtn}`}>
            {isSubmitting ? 'Please wait...' : (isChangingPassword ? 'Update Password' : 'Proceed securely')}
          </button>

          {!isChangingPassword && DEMO_CREDENTIALS[selectedRole] && (
            <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--color-surface, #f8fafc)', border: '1px dashed var(--color-border, #cbd5e1)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted, #475569)' }}>
                Demo: {DEMO_CREDENTIALS[selectedRole].summary}
              </span>
              <button
                type="button"
                onClick={handleFillDemo}
                className="btn btn-outline"
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
              >
                Fill Demo
              </button>
            </div>
          )}
          
          {selectedRole !== 'principal' && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button 
                type="button" 
                onClick={() => {
                  setIsChangingPassword(!isChangingPassword);
                  setErrorMsg('');
                }} 
                style={{ background: 'none', border: 'none', color: 'var(--color-primary-600)', fontSize: '0.9rem', cursor: 'pointer', textDecoration: 'underline' }}
              >
                {isChangingPassword ? 'Back to Login' : 'Change Password?'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default Login;
