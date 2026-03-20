import React, { useState, useEffect } from 'react';
import { FaSignInAlt, FaUserPlus, FaSignOutAlt, FaPlus, FaCheck, FaUndo, FaTrash, FaSpinner, FaUserShield, FaEye, FaEyeSlash } from 'react-icons/fa';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8080/api/v1';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [route, setRoute] = useState(token ? 'dashboard' : 'login');
  
  // App State
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Forms State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      if (user) localStorage.setItem('user', JSON.stringify(user));
      if (route === 'dashboard') fetchTasks();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [token, route]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      // Setup urlencoded form data as FastAPI OAuth2PasswordBearer expects
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Login failed');
      
      setToken(data.access_token);
      setUser(data.data.user);
      setRoute('dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Registration failed');
      
      // Auto login or switch to login
      setRoute('login');
      setError('Registration successful! Please log in.');
      document.querySelector('.status-message')?.classList.add('status-success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setRoute('login');
  };

  const fetchTasks = async () => {
    try {
      setLoadingTasks(true);
      // Admins automatically hit the systemic tasks endpoint
      const endpoint = user?.role === 'admin' ? `${API_BASE_URL}/tasks/all` : `${API_BASE_URL}/tasks/`;
      const res = await fetch(endpoint, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setTasks(data.data);
      } else if (res.status === 401) {
        handleLogout();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: taskTitle, description: taskDesc })
      });
      
      if (res.ok) {
        setTaskTitle('');
        setTaskDesc('');
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = async (task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task._id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      {route === 'login' && (
        <div className="glass-panel text-center">
          <h1>Welcome Back</h1>
          <p className="text-secondary">Sign in to manage your tasks efficiently.</p>
          
          {error && <div className="status-message">{error}</div>}
          
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <input type="email" placeholder="Email Address" required className="input-field" 
                value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="form-group" style={{ position: 'relative' }}>
              <input type={showPassword ? "text" : "password"} placeholder="Password" required className="input-field"
                style={{ paddingRight: '2.5rem' }}
                value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
            <button type="submit" className="btn btn-secondary flex align-center justify-center" style={{gap: '0.5rem'}} disabled={loading}>
              {loading ? <><FaSpinner className="spinner" /> Authenticating...</> : 'Sign In'}
            </button>
          </form>
          <div className="mt-4">
            <span className="text-secondary">Don't have an account? </span>
            <button className="link" onClick={() => {setRoute('register'); setError('');}}>Create one</button>
          </div>
        </div>
      )}

      {route === 'register' && (
        <div className="glass-panel text-center">
          <h1>Join Us</h1>
          <p className="text-secondary">Start prioritizing tasks with our modern board.</p>
          
          {error && <div className="status-message">{error}</div>}
          
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <input type="text" placeholder="Username" required className="input-field"
                value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            <div className="form-group">
              <input type="email" placeholder="Email Address" required className="input-field"
                value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="form-group" style={{ position: 'relative' }}>
              <input type={showPassword ? "text" : "password"} placeholder="Password" required className="input-field"
                style={{ paddingRight: '2.5rem' }}
                value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
            <button type="submit" className="btn btn-secondary flex align-center justify-center" style={{gap: '0.5rem'}} disabled={loading}>
              {loading ? <><FaSpinner className="spinner" /> Registering...</> : 'Sign Up'}
            </button>
          </form>
          <div className="mt-4">
            <span className="text-secondary">Already have an account? </span>
            <button className="link" onClick={() => {setRoute('login'); setError('');}}>Sign In</button>
          </div>
        </div>
      )}

      {route === 'dashboard' && (
        <div className="glass-panel" style={{ width: '100%', boxSizing: 'border-box' }}>
          <div className="mb-4">
            <div className="flex justify-between align-center">
              <h2 style={{marginBottom: 0}}>Task Dashboard</h2>
              <button onClick={handleLogout} className="btn btn-sm btn-outline flex align-center" style={{gap: '0.5rem', padding: '0.25rem 0.75rem'}}>
                <FaSignOutAlt /> Logout
              </button>
            </div>
            <p className="text-secondary" style={{paddingTop: '0.5rem', margin: 0}}>
              Welcome, {user?.username} {user?.role === 'admin' && <span className="badge badge-pending">Admin</span>}
            </p>
          </div>

          <form onSubmit={handleCreateTask} className="flex gap-4 mt-4 mb-4">
            <input type="text" placeholder="What needs to be done?" required className="input-field" 
              style={{marginBottom: 0}}
              value={taskTitle} onChange={e => setTaskTitle(e.target.value)} />
            <input type="text" placeholder="Description (optional)" className="input-field" 
              style={{marginBottom: 0}}
              value={taskDesc} onChange={e => setTaskDesc(e.target.value)} />
            <button type="submit" className="btn btn-success flex align-center justify-center" style={{width: 'auto', whiteSpace: 'nowrap', gap: '0.5rem', padding: '0.875rem 1.5rem'}}>
              <FaPlus /> Add Task
            </button>
          </form>

          <div className="task-list">
            {loadingTasks ? (
              <div className="flex justify-center align-center" style={{ padding: '3rem 0' }}>
                <FaSpinner className="spinner" style={{ fontSize: '2.5rem', color: '#8b5cf6' }} />
              </div>
            ) : tasks.length === 0 ? (
              <p className="text-center text-secondary mt-4">No tasks found. Create your first task above!</p>
            ) : (
              tasks.map(task => (
                <div key={task._id} className="task-item">
                  <div className="task-content">
                    <h3 style={{ textDecoration: task.status === 'completed' ? 'line-through' : 'none', opacity: task.status === 'completed' ? 0.6 : 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {task.title}
                      {user?.role === 'admin' && task.username && (
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'normal', background: 'rgba(0,0,0,0.2)', padding: '2px 8px', borderRadius: '12px' }}>
                          {task.username} &middot; {task.user_email}
                        </span>
                      )}
                    </h3>
                    {task.description && <p>{task.description}</p>}
                    <div className="mt-4">
                      <span className={`badge ${task.status === 'completed' ? 'badge-completed' : 'badge-pending'}`}>
                        {task.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-4 align-center">
                    <button onClick={() => handleToggleStatus(task)} className="btn btn-sm btn-outline flex align-center" style={{gap: '0.5rem'}}>
                      {task.status === 'completed' ? <><FaUndo /> Undo</> : <><FaCheck /> Complete</>}
                    </button>
                    <button onClick={() => handleDeleteTask(task._id)} className="btn btn-sm btn-danger flex align-center" style={{gap: '0.5rem'}}>
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
