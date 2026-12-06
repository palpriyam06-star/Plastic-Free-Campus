const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');
const db = require('./db');
const { JWT_SECRET, authenticateToken, optionalAuth, requireAdmin } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure uploads directory exists (use /tmp on Vercel read-only filesystem)
const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'uploads')
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer config for waste report photo uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
    cb(null, `report-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed.'));
    }
  }
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));
app.use(express.static(path.join(__dirname, 'public')));

// Point rules
const ACTIVITY_RULES = {
  reusable_bottle: { title: 'Used Reusable Bottle', points: 10 },
  avoid_plastic: { title: 'Avoided Single-Use Plastic', points: 10 },
  report_waste: { title: 'Reported Plastic Waste', points: 5 },
  campus_cleaning: { title: 'Campus Cleaning Drive', points: 20 },
  plantation: { title: 'Campus Plantation Drive', points: 25 }
};

function computeBadges(user, activitiesCount, reportsCount, completedChallengesCount) {
  const badges = [
    {
      id: 'first_step',
      name: 'Green Starter',
      description: 'Joined EcoCampus and earned your first eco points',
      icon: 'sprout',
      unlocked: user.points >= 10
    },
    {
      id: 'bottle_hero',
      name: 'Hydration Hero',
      description: 'Reached 50+ eco points through sustainable habits',
      icon: 'droplets',
      unlocked: user.points >= 50
    },
    {
      id: 'waste_watcher',
      name: 'Waste Watcher',
      description: 'Submitted at least 1 plastic waste report on campus',
      icon: 'camera',
      unlocked: reportsCount >= 1
    },
    {
      id: 'challenge_finisher',
      name: 'Challenge Finisher',
      description: 'Completed at least 1 EcoCampus sustainability challenge',
      icon: 'award',
      unlocked: completedChallengesCount >= 1
    },
    {
      id: 'eco_warrior',
      name: 'Plastic-Free Warrior',
      description: 'Accumulated 200+ eco points for a greener campus',
      icon: 'shield-check',
      unlocked: user.points >= 200
    },
    {
      id: 'green_legend',
      name: 'Campus Eco Legend',
      description: 'Reached 350+ eco points or named Green Champion',
      icon: 'crown',
      unlocked: user.points >= 350 || user.is_champion === 1
    }
  ];
  return badges;
}

function getUserRank(userId) {
  const row = db.prepare(`
    SELECT COUNT(*) + 1 AS rank
    FROM users
    WHERE role = 'student' AND status = 'active'
      AND points > (SELECT points FROM users WHERE id = ?)
  `).get(userId);
  return row ? row.rank : 1;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    student_id: u.student_id,
    department: u.department,
    year: u.year,
    role: u.role,
    points: u.points,
    is_champion: Boolean(u.is_champion),
    status: u.status,
    created_at: u.created_at
  };
}

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', (req, res) => {
  const { name, email, student_id, department, year, password } = req.body;

  if (!name || name.trim().length < 2) {
    return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid college email address.' });
  }
  if (!student_id || student_id.trim().length < 3) {
    return res.status(400).json({ error: 'Please enter a valid Student ID (e.g., EC-2026-015).' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedStudentId = student_id.trim().toUpperCase();

  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existingEmail) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const existingSid = db.prepare('SELECT id FROM users WHERE student_id = ?').get(normalizedStudentId);
  if (existingSid) {
    return res.status(409).json({ error: 'This Student ID is already registered.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, student_id, department, year, password_hash, role, points)
    VALUES (?, ?, ?, ?, ?, ?, 'student', 10)
  `).run(
    name.trim(),
    normalizedEmail,
    normalizedStudentId,
    (department || 'Computer Science').trim(),
    (year || '1st Year').trim(),
    passwordHash
  );

  const newUserId = result.lastInsertRowid;
  db.prepare(`
    INSERT INTO activities (user_id, type, title, points, note)
    VALUES (?, 'reusable_bottle', 'Welcome Eco-Pledge Bonus', 10, 'Joined EcoCampus Plastic-Free Initiative')
  `).run(newUserId);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(newUserId);
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password, loginType } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: 'Your account is currently suspended. Contact campus admin.' });
  }

  if (loginType === 'admin' && user.role !== 'admin') {
    return res.status(403).json({ error: 'This account does not have Administrator access.' });
  }
  if (loginType === 'student' && user.role !== 'student') {
    return res.status(403).json({ error: 'Please use the Admin Login tab for administrator accounts.' });
  }

  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const activitiesCount = db.prepare('SELECT COUNT(*) AS count FROM activities WHERE user_id = ?').get(user.id).count;
  const reportsCount = db.prepare('SELECT COUNT(*) AS count FROM waste_reports WHERE user_id = ?').get(user.id).count;
  const completedChallenges = db.prepare('SELECT COUNT(*) AS count FROM user_challenges WHERE user_id = ? AND completed = 1').get(user.id).count;
  const activeChallenges = db.prepare('SELECT COUNT(*) AS count FROM user_challenges WHERE user_id = ? AND completed = 0').get(user.id).count;

  const rank = user.role === 'student' ? getUserRank(user.id) : null;
  const badges = computeBadges(user, activitiesCount, reportsCount, completedChallenges);

  res.json({
    user: sanitizeUser(user),
    rank,
    stats: {
      activitiesCount,
      reportsCount,
      completedChallenges,
      activeChallenges
    },
    badges
  });
});

// ==================== PUBLIC STATS & LEADERBOARD ====================

app.get('/api/stats/public', (_req, res) => {
  const totalStudents = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student' AND status = 'active'").get().count;
  const totalPoints = db.prepare("SELECT COALESCE(SUM(points), 0) AS sum FROM users WHERE role = 'student'").get().sum;
  const totalActivities = db.prepare('SELECT COUNT(*) AS count FROM activities').get().count;
  const resolvedReports = db.prepare("SELECT COUNT(*) AS count FROM waste_reports WHERE status = 'Resolved'").get().count;
  const totalReports = db.prepare('SELECT COUNT(*) AS count FROM waste_reports').get().count;

  // Derived impact metrics for realistic campus storytelling
  const plasticBottlesSaved = 1420 + totalActivities * 12 + Math.round(totalPoints * 0.8);
  const kgPlasticReduced = Number((plasticBottlesSaved * 0.025).toFixed(1));

  const champion = db.prepare(`
    SELECT id, name, department, year, points, student_id
    FROM users
    WHERE role = 'student' AND status = 'active'
    ORDER BY is_champion DESC, points DESC
    LIMIT 1
  `).get();

  res.json({
    totalStudents,
    totalPoints,
    totalActivities,
    resolvedReports,
    totalReports,
    plasticBottlesSaved,
    kgPlasticReduced,
    champion
  });
});

app.get('/api/leaderboard', optionalAuth, (req, res) => {
  const top10 = db.prepare(`
    SELECT id, name, student_id, department, year, points, is_champion
    FROM users
    WHERE role = 'student' AND status = 'active'
    ORDER BY points DESC, id ASC
    LIMIT 10
  `).all();

  const champion = db.prepare(`
    SELECT id, name, student_id, department, year, points
    FROM users
    WHERE role = 'student' AND status = 'active'
    ORDER BY is_champion DESC, points DESC
    LIMIT 1
  `).get();

  let currentUserRank = null;
  if (req.user && req.user.role === 'student') {
    const me = db.prepare('SELECT id, name, department, year, points FROM users WHERE id = ?').get(req.user.id);
    if (me) {
      currentUserRank = {
        ...me,
        rank: getUserRank(me.id)
      };
    }
  }

  res.json({
    leaderboard: top10.map((s, idx) => ({ ...s, rank: idx + 1, is_champion: Boolean(s.is_champion) })),
    champion,
    currentUserRank,
    pointRules: Object.entries(ACTIVITY_RULES).map(([type, info]) => ({ type, ...info }))
  });
});

// ==================== ACTIVITIES ====================

app.get('/api/activities', authenticateToken, (req, res) => {
  const activities = db.prepare(`
    SELECT id, type, title, points, note, created_at
    FROM activities
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 30
  `).all(req.user.id);

  res.json({ activities, rules: ACTIVITY_RULES });
});

app.post('/api/activities', authenticateToken, (req, res) => {
  if (req.user.role !== 'student') {
    return res.status(403).json({ error: 'Only student accounts earn activity points.' });
  }

  const { type, note } = req.body;
  const rule = ACTIVITY_RULES[type];
  if (!rule) {
    return res.status(400).json({ error: 'Invalid eco-activity type selected.' });
  }

  const cleanNote = (note || '').trim().slice(0, 200);

  db.prepare(`
    INSERT INTO activities (user_id, type, title, points, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.user.id, type, rule.title, rule.points, cleanNote);

  db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(rule.points, req.user.id);
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  res.status(201).json({
    message: `+${rule.points} Eco Points awarded for "${rule.title}"!`,
    pointsEarned: rule.points,
    totalPoints: updatedUser.points,
    rank: getUserRank(updatedUser.id)
  });
});

// ==================== ECO CHALLENGES ====================

app.get('/api/challenges', optionalAuth, (req, res) => {
  const challenges = db.prepare('SELECT * FROM challenges ORDER BY id ASC').all();
  let userProgressMap = {};

  if (req.user) {
    const rows = db.prepare('SELECT * FROM user_challenges WHERE user_id = ?').all(req.user.id);
    for (const r of rows) {
      userProgressMap[r.challenge_id] = r;
    }
  }

  const enriched = challenges.map((c) => {
    const prog = userProgressMap[c.id];
    const participants = db.prepare('SELECT COUNT(*) AS count FROM user_challenges WHERE challenge_id = ?').get(c.id).count;
    return {
      ...c,
      participants: participants + 18,
      progress_days: prog ? prog.progress_days : 0,
      completed: prog ? Boolean(prog.completed) : false,
      joined: Boolean(prog),
      last_checkin_date: prog ? prog.last_checkin_date : null
    };
  });

  res.json({ challenges: enriched });
});

app.post('/api/challenges/:id/checkin', authenticateToken, (req, res) => {
  if (req.user.role !== 'student') {
    return res.status(403).json({ error: 'Only student accounts can participate in challenges.' });
  }

  const challengeId = Number(req.params.id);
  const challenge = db.prepare('SELECT * FROM challenges WHERE id = ?').get(challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found.' });
  }

  let uc = db.prepare('SELECT * FROM user_challenges WHERE user_id = ? AND challenge_id = ?').get(req.user.id, challengeId);
  const today = new Date().toISOString().slice(0, 10);

  if (!uc) {
    db.prepare(`
      INSERT INTO user_challenges (user_id, challenge_id, progress_days, completed, last_checkin_date)
      VALUES (?, ?, 1, ?, ?)
    `).run(req.user.id, challengeId, challenge.duration_days <= 1 ? 1 : 0, today);

    const completedNow = challenge.duration_days <= 1;
    let bonusPoints = 0;
    if (completedNow) {
      bonusPoints = challenge.reward_points;
      db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(bonusPoints, req.user.id);
      db.prepare(`
        INSERT INTO activities (user_id, type, title, points, note)
        VALUES (?, 'challenge_bonus', ?, ?, ?)
      `).run(req.user.id, `Completed: ${challenge.title}`, bonusPoints, `Earned ${challenge.badge_name} badge`);
    }

    return res.json({
      message: completedNow
        ? `Challenge completed! +${bonusPoints} bonus Eco Points!`
        : `Joined "${challenge.title}"! Day 1/${challenge.duration_days} logged.`,
      progress_days: 1,
      completed: completedNow,
      bonusPoints
    });
  }

  if (uc.completed) {
    return res.status(400).json({ error: 'You have already completed this challenge!' });
  }

  const nextDays = Math.min(uc.progress_days + 1, challenge.duration_days);
  const completedNow = nextDays >= challenge.duration_days ? 1 : 0;

  db.prepare(`
    UPDATE user_challenges
    SET progress_days = ?, completed = ?, last_checkin_date = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextDays, completedNow, today, uc.id);

  let bonusPoints = 0;
  if (completedNow) {
    bonusPoints = challenge.reward_points;
    db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(bonusPoints, req.user.id);
    db.prepare(`
      INSERT INTO activities (user_id, type, title, points, note)
      VALUES (?, 'challenge_bonus', ?, ?, ?)
    `).run(req.user.id, `Completed: ${challenge.title}`, bonusPoints, `Earned ${challenge.badge_name} badge`);
  }

  res.json({
    message: completedNow
      ? `Congratulations! You completed "${challenge.title}" and earned +${bonusPoints} Eco Points!`
      : `Day ${nextDays}/${challenge.duration_days} checked in for "${challenge.title}"!`,
    progress_days: nextDays,
    completed: Boolean(completedNow),
    bonusPoints
  });
});

// ==================== WASTE REPORTING ====================

app.get('/api/reports', optionalAuth, (req, res) => {
  const mineOnly = req.query.mine === 'true';

  if (mineOnly && req.user) {
    const reports = db.prepare(`
      SELECT r.*, u.name AS reporter_name, u.student_id AS reporter_sid
      FROM waste_reports r
      JOIN users u ON r.user_id = u.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC, r.id DESC
    `).all(req.user.id);
    return res.json({ reports });
  }

  const reports = db.prepare(`
    SELECT r.*, u.name AS reporter_name, u.student_id AS reporter_sid
    FROM waste_reports r
    JOIN users u ON r.user_id = u.id
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT 50
  `).all();
  res.json({ reports });
});

app.post('/api/reports', authenticateToken, (req, res) => {
  upload.single('photo')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Invalid image upload.' });
    }

    const { location, zone, description, severity } = req.body;
    if (!location || location.trim().length < 3) {
      return res.status(400).json({ error: 'Please specify the exact campus location.' });
    }
    if (!zone || zone.trim().length < 2) {
      return res.status(400).json({ error: 'Please select a campus zone.' });
    }
    if (!description || description.trim().length < 8) {
      return res.status(400).json({ error: 'Please describe the plastic waste (at least 8 characters).' });
    }

    const validSeverity = ['low', 'medium', 'high'].includes(severity) ? severity : 'medium';
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const result = db.prepare(`
      INSERT INTO waste_reports (user_id, location, zone, description, severity, photo_url, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Pending')
    `).run(req.user.id, location.trim(), zone.trim(), description.trim(), validSeverity, photoUrl);

    let pointsAwarded = 0;
    if (req.user.role === 'student') {
      pointsAwarded = ACTIVITY_RULES.report_waste.points;
      db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(pointsAwarded, req.user.id);
      db.prepare(`
        INSERT INTO activities (user_id, type, title, points, note)
        VALUES (?, 'report_waste', 'Reported Plastic Waste', ?, ?)
      `).run(req.user.id, pointsAwarded, `${zone.trim()} — ${location.trim()}`);
    }

    const report = db.prepare(`
      SELECT r.*, u.name AS reporter_name, u.student_id AS reporter_sid
      FROM waste_reports r
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: pointsAwarded
        ? `Waste report submitted! +${pointsAwarded} Eco Points awarded.`
        : 'Waste report submitted!',
      pointsAwarded,
      report
    });
  });
});

// ==================== GREEN CAMPUS MAP ====================

app.get('/api/map/stations', (_req, res) => {
  const stations = db.prepare('SELECT * FROM campus_stations ORDER BY type, id').all();
  res.json({ stations });
});

// ==================== ADMIN ROUTES ====================

app.get('/api/admin/overview', authenticateToken, requireAdmin, (_req, res) => {
  const totalStudents = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student'").get().count;
  const activeStudents = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student' AND status = 'active'").get().count;
  const totalPoints = db.prepare("SELECT COALESCE(SUM(points), 0) AS sum FROM users WHERE role = 'student'").get().sum;
  const totalActivities = db.prepare('SELECT COUNT(*) AS count FROM activities').get().count;

  const reportStats = db.prepare(`
    SELECT status, COUNT(*) AS count
    FROM waste_reports
    GROUP BY status
  `).all();

  const activityByType = db.prepare(`
    SELECT type, COUNT(*) AS count, SUM(points) AS total_points
    FROM activities
    GROUP BY type
    ORDER BY count DESC
  `).all();

  const deptStats = db.prepare(`
    SELECT department, COUNT(*) AS students, SUM(points) AS points
    FROM users
    WHERE role = 'student'
    GROUP BY department
    ORDER BY points DESC
  `).all();

  res.json({
    summary: {
      totalStudents,
      activeStudents,
      totalPoints,
      totalActivities,
      plasticBottlesSaved: 1420 + totalActivities * 12 + Math.round(totalPoints * 0.8)
    },
    reportStats,
    activityByType,
    deptStats
  });
});

app.get('/api/admin/students', authenticateToken, requireAdmin, (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  let students = db.prepare(`
    SELECT id, name, email, student_id, department, year, points, is_champion, status, created_at
    FROM users
    WHERE role = 'student'
    ORDER BY points DESC, id ASC
  `).all();

  if (q) {
    students = students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.student_id || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
    );
  }

  res.json({ students: students.map((s) => ({ ...s, is_champion: Boolean(s.is_champion) })) });
});

app.patch('/api/admin/students/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const student = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").get(id);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  const { name, student_id, department, year, points, pointsDelta, reason, status, setChampion } = req.body;

  if (name && name.trim().length >= 2) {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name.trim(), id);
  }
  if (student_id && student_id.trim().length >= 3) {
    const cleanSid = student_id.trim().toUpperCase();
    const conflict = db.prepare('SELECT id FROM users WHERE student_id = ? AND id != ?').get(cleanSid, id);
    if (conflict) {
      return res.status(409).json({ error: 'Another student already uses that Student ID.' });
    }
    db.prepare('UPDATE users SET student_id = ? WHERE id = ?').run(cleanSid, id);
  }
  if (department && department.trim()) {
    db.prepare('UPDATE users SET department = ? WHERE id = ?').run(department.trim(), id);
  }
  if (year && year.trim()) {
    db.prepare('UPDATE users SET year = ? WHERE id = ?').run(year.trim(), id);
  }

  if (typeof points === 'number' && !Number.isNaN(points) && points >= 0) {
    const newPts = Math.trunc(points);
    const diff = newPts - student.points;
    db.prepare('UPDATE users SET points = ? WHERE id = ?').run(newPts, id);
    if (diff !== 0) {
      db.prepare(`
        INSERT INTO activities (user_id, type, title, points, note)
        VALUES (?, 'admin_adjustment', 'Admin Record Update', ?, ?)
      `).run(id, diff, (reason || 'Updated by Campus Admin').trim());
    }
  } else if (typeof pointsDelta === 'number' && pointsDelta !== 0) {
    const newPoints = Math.max(0, student.points + Math.trunc(pointsDelta));
    db.prepare('UPDATE users SET points = ? WHERE id = ?').run(newPoints, id);
    db.prepare(`
      INSERT INTO activities (user_id, type, title, points, note)
      VALUES (?, 'admin_adjustment', ?, ?, ?)
    `).run(
      id,
      pointsDelta > 0 ? 'Admin Bonus Points' : 'Admin Point Adjustment',
      Math.trunc(pointsDelta),
      (reason || 'Adjusted by Campus Admin').trim()
    );
  }

  if (status && ['active', 'suspended'].includes(status)) {
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  }

  if (setChampion === true) {
    db.prepare("UPDATE users SET is_champion = 0 WHERE role = 'student'").run();
    db.prepare('UPDATE users SET is_champion = 1 WHERE id = ?').run(id);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.json({ message: 'Student updated successfully.', student: sanitizeUser(updated) });
});

app.delete('/api/admin/students/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const student = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'student'").get(id);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ message: 'Student account deleted.' });
});

app.patch('/api/admin/reports/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { status, admin_note } = req.body;
  if (!['Pending', 'In Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({ error: 'Invalid report status.' });
  }

  const existing = db.prepare('SELECT * FROM waste_reports WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Waste report not found.' });
  }

  db.prepare(`
    UPDATE waste_reports
    SET status = ?, admin_note = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(status, (admin_note || '').trim(), id);

  const updated = db.prepare(`
    SELECT r.*, u.name AS reporter_name, u.student_id AS reporter_sid
    FROM waste_reports r
    JOIN users u ON r.user_id = u.id
    WHERE r.id = ?
  `).get(id);

  res.json({ message: `Report marked as ${status}.`, report: updated });
});

app.delete('/api/admin/reports/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM waste_reports WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Waste report not found.' });
  }
  db.prepare('DELETE FROM waste_reports WHERE id = ?').run(id);
  res.json({ message: 'Waste report deleted.' });
});

// SPA fallback to index.html
app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`EcoCampus server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
