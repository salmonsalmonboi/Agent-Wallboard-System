const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// services/api.js
const API = process.env.REACT_APP_API_URL; // http://localhost:3001/api

export async function loginSupervisor(supervisorCode) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',               // ถ้าเซิร์ฟเวอร์ใช้คุกกี้
    body: JSON.stringify({
      agentCode: supervisorCode.toUpperCase()  // 👈 map key ให้ตรง backend
      // ถ้าแบ็กเอนด์ต้องการ snake_case ให้ใช้ agent_code แทน
      // agent_code: supervisorCode.toUpperCase()
    })
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Send Message
 */
export const sendMessage = async (messageData, token) => {
  const response = await fetch(`${API_BASE_URL}/messages/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(messageData)
  });

  if (!response.ok) {
    throw new Error('Failed to send message');
  }

  return response.json();
};

/**
 * Check Server Health
 */
export const checkServerHealth = async () => {
  const response = await fetch(API_BASE_URL.replace('/api', '/health'));
  return response.json();
};