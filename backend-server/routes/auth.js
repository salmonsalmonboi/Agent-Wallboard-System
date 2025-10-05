const express = require('express');
const { getSQLiteDB } = require('../config/database');
const router = express.Router();

/**
 * POST /api/auth/login
 * Body: { agentCode: "SP001" }
 * Return:
 * {
 *   data: {
 *     user: { agentCode, agentName, role, teamId, teamName, email? },
 *     token: "dummy-token",   // ใส่จริงได้ภายหลัง หรือจะลบทิ้งก็ได้
 *     teamData: [ { agent_code, agent_name, role }, ... ]
 *   }
 * }
 */

// ============ Agent Login (สำหรับ agent-desktop) ============
router.post('/agent-login', (req, res) => {
  const agentCode = (req.body?.agentCode || req.body?.agent_code || '').toUpperCase().trim();
  if (!agentCode) return res.status(400).json({ error: 'Agent code is required' });

  const db = getSQLiteDB();
  const q = `
    SELECT a.*, t.team_name
    FROM agents a
    LEFT JOIN teams t ON a.team_id = t.team_id
    WHERE a.agent_code = ? AND a.is_active = 1
  `;
  db.get(q, [agentCode], (err, row) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    if (!row) return res.status(401).json({ error: 'Invalid agent code' });

    // ✅ ไม่บังคับให้เป็น supervisor — ให้ agent เข้าระบบได้
    return res.json({
      success: true,
      agent: {
        agentCode: row.agent_code,
        agentName: row.agent_name,
        role: row.role,            // 'agent' หรือ 'supervisor'
        teamId: row.team_id,
        teamName: row.team_name
      }
    });
  });
});
// ============================================================
router.post('/login', (req, res) => {
  const agentCode = (req.body?.agentCode || req.body?.agent_code || '').toUpperCase().trim();
  if (!agentCode) {
    return res.status(400).json({ message: 'Agent code is required' });
  }

  const db = getSQLiteDB();

  // ดึงข้อมูลผู้ใช้ + ชื่อทีม
  const qUser = `
    SELECT a.agent_code, a.agent_name, a.role, a.team_id, t.team_name, a.email
    FROM agents a
    LEFT JOIN teams t ON a.team_id = t.team_id
    WHERE a.agent_code = ? AND a.is_active = 1
  `;

  db.get(qUser, [agentCode], (err, user) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!user) return res.status(404).json({ message: 'Agent not found' });
    if (user.role !== 'supervisor') {
      return res.status(403).json({ message: 'This code is not a supervisor account' });
    }

    // ดึงสมาชิกทีมทั้งหมด (ให้แดชบอร์ดโชว์ได้ทันที)
    const qTeam = `
      SELECT agent_code, agent_name, role
      FROM agents
      WHERE team_id = ? AND is_active = 1
      ORDER BY agent_name
    `;
    db.all(qTeam, [user.team_id], (err2, teamRows) => {
      if (err2) return res.status(500).json({ message: 'Database error' });

      return res.json({
        data: {
          user: {
            agentCode: user.agent_code,
            agentName: user.agent_name,
            role:      user.role,
            teamId:    user.team_id,
            teamName:  user.team_name,
            email:     user.email || ''
          },
          token: 'dummy-token',       // ถ้าใช้ JWT จริง ค่อยเปลี่ยนเป็น token จริง
          teamData: teamRows || []
        }
      });
    });
  });
});

// Agent Logout (คงไว้เหมือนเดิม)
router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// Validate Agent (คงไว้เหมือนเดิม)
router.get('/validate/:agentCode', (req, res) => {
  const agentCode = (req.params.agentCode || '').toUpperCase();
  const db = getSQLiteDB();
  const query = `
    SELECT agent_code, agent_name, role
    FROM agents
    WHERE agent_code = ? AND is_active = 1
  `;
  db.get(query, [agentCode], (err, row) => {
    if (err || !row) return res.status(401).json({ valid: false });
    res.json({ valid: true, agent: row });
  });
});

module.exports = router;
