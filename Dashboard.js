import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const [userData, setUserData] = useState({
    email: '',
    balance: 0,
    transactions: []
  });
  const [transaction, setTransaction] = useState({
    type: 'deposit',
    amount: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const config = {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        };

        const res = await axios.get('http://localhost:5000/api/user', config);
        setUserData({
          email: res.data.email,
          balance: res.data.balance,
          transactions: res.data.transactions || []
        });
      } catch (err) {
        console.error('Error fetching user data:', err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          navigate('/login');
        }
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleTransaction = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };

      const res = await axios.post(
        'http://localhost:5000/api/transaction',
        { type: transaction.type, amount: parseFloat(transaction.amount) },
        config
      );

      setUserData({
        ...userData,
        balance: res.data.balance,
        transactions: [
          {
            type: transaction.type,
            amount: parseFloat(transaction.amount),
            date: new Date()
          },
          ...userData.transactions
        ]
      });

      setSuccess(`${transaction.type} successful!`);
      setTransaction({ ...transaction, amount: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Error processing transaction');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  return (
    <div>
      <div>
        <h2>Welcome, {userData.email}</h2>
        <button onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div>
        <h3>Account Balance</h3>
        <h1>${userData.balance.toFixed(2)}</h1>
      </div>

      <div>
        <div>
          <h3>Make a Transaction</h3>
          {error && <div>{error}</div>}
          {success && <div>{success}</div>}
          
          <form onSubmit={handleTransaction}>
            <div>
              <label>Transaction Type:</label>
              <select
                value={transaction.type}
                onChange={(e) => setTransaction({ ...transaction, type: e.target.value })}
              >
                <option value="deposit">Deposit</option>
                <option value="withdraw">Withdraw</option>
              </select>
            </div>
            
            <div>
              <label>Amount ($):</label>
              <input
                type="number"
                value={transaction.amount}
                onChange={(e) => setTransaction({ ...transaction, amount: e.target.value })}
                min="0.01"
                step="0.01"
                required
              />
            </div>
            
            <button type="submit">
              {transaction.type === 'deposit' ? 'Deposit' : 'Withdraw'} Money
            </button>
          </form>
        </div>

        <div>
          <h3>Recent Transactions</h3>
          {userData.transactions.length === 0 ? (
            <p>No transactions yet</p>
          ) : (
            <ul>
              {userData.transactions.slice(0, 5).map((txn, index) => (
                <li key={index}>
                  <span>{txn.type === 'deposit' ? 'Deposit' : 'Withdrawal'}</span>
                  <span>${parseFloat(txn.amount).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
