import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const role = localStorage.getItem('userRole');
      
      if (!token || role !== 'admin') {
        console.log('Not authenticated as admin, redirecting to login');
        navigate('/admin');
        return false;
      }
      return true;
    };

    const fetchUsers = async () => {
      try {
        if (!checkAuth()) return;
        
        const token = localStorage.getItem('token');

        const config = {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        };

        const res = await axios.get('http://localhost:5000/api/admin/users', config);
        setUsers(res.data);
      } catch (err) {
        console.error('Error fetching users:', err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          navigate('/admin');
        }
      }
    };

    fetchUsers();
  }, [navigate]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newUser.password !== newUser.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };

      await axios.post(
        'http://localhost:5000/api/admin/users',
        { username: newUser.username, password: newUser.password },
        config
      );

      // Refresh the users list
      const res = await axios.get('http://localhost:5000/api/admin/users', config);
      setUsers(res.data);
      
      setSuccess('User added successfully');
      setNewUser({ username: '', password: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Error adding user');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    navigate('/admin');
  };

  return (
    <div>
      <div>
        <h2>Admin Dashboard</h2>
        <button onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div>
        <div>
          <h3>Add New User</h3>
          {error && <div>{error}</div>}
          {success && <div>{success}</div>}
          
          <form onSubmit={handleAddUser}>
            <div>
              <label>Username:</label>
              <input
                type="text"
                name="username"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                required
              />
            </div>
            
            <div>
              <label>Password:</label>
              <input
                type="password"
                name="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                required
                minLength="6"
              />
            </div>
            
            <div>
              <label>Confirm Password:</label>
              <input
                type="password"
                name="confirmPassword"
                value={newUser.confirmPassword}
                onChange={(e) => setNewUser({ ...newUser, confirmPassword: e.target.value })}
                required
                minLength="6"
              />
            </div>
            
            <button type="submit">
              Add User
            </button>
          </form>
        </div>

        <div>
          <h3>All Users</h3>
          {users.length === 0 ? (
            <p>No users found</p>
          ) : (
            <div>
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, index) => (
                    <tr key={index}>
                      <td>{user.username}</td>
                      <td>${user.balance ? user.balance.toFixed(2) : '0.00'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
