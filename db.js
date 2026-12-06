const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const path = require('path');
const os = require('os');

const dbPath = process.env.VERCEL
  ? path.join(os.tmpdir(), 'ecocampus.db')
  : path.join(__dirname, 'ecocampus.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    student_id TEXT UNIQUE,
    department TEXT DEFAULT 'General',
    year TEXT DEFAULT '1st Year',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    points INTEGER NOT NULL DEFAULT 0,
    is_champion INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    points INTEGER NOT NULL,
    note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    reward_points INTEGER NOT NULL,
    badge_name TEXT NOT NULL,
    icon TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    challenge_id INTEGER NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    progress_days INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    last_checkin_date TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, challenge_id)
  );

  CREATE TABLE IF NOT EXISTS waste_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location TEXT NOT NULL,
    zone TEXT NOT NULL,
    description TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium',
    photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'Pending',
    admin_note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS campus_stations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    building TEXT NOT NULL,
    floor_info TEXT NOT NULL,
    hours TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Operational',
    x_percent REAL NOT NULL,
    y_percent REAL NOT NULL
  );
`);

function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) return;

  const studentPass = bcrypt.hashSync('Student@123', 10);
  const adminPass = bcrypt.hashSync('Admin@123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, student_id, department, year, password_hash, role, points, is_champion)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Admin
  insertUser.run('Dr. Meera Kulkarni', 'admin@ecocampus.edu', 'ADM-001', 'Sustainability Cell', 'Faculty', adminPass, 'admin', 0, 0);

  // Sample demonstration students (12 students for rich Top 10 leaderboard)
  const sampleStudents = [
    ['Priyam Pal', 'priyam@ecocampus.edu', 'DEMO-2026-001', 'Computer Science', '3rd Year', 420, 1],
    ['Priya', 'student@ecocampus.edu', 'DEMO-2026-002', 'Computer Science', '2nd Year', 385, 0],
    ['Priyant', 'priyant@ecocampus.edu', 'DEMO-2026-003', 'Mechanical Engg', '3rd Year', 340, 0],
    ['Priyanka', 'priyanka@ecocampus.edu', 'DEMO-2026-004', 'Biotechnology', '4th Year', 295, 0],
    ['Prityaksh Singh', 'prityaksh@ecocampus.edu', 'DEMO-2026-005', 'Architecture', '2nd Year', 250, 0],
    ['Aarav Kulkarni', 'aarav@ecocampus.edu', 'DEMO-2026-006', 'Civil Engineering', '2nd Year', 215, 0],
    ['Ananya Deshmukh', 'ananya@ecocampus.edu', 'DEMO-2026-007', 'Electronics', '3rd Year', 190, 0],
    ['Rohan Joshi', 'rohan@ecocampus.edu', 'DEMO-2026-008', 'BBA', '1st Year', 165, 0],
    ['Sneha Reddy', 'sneha@ecocampus.edu', 'DEMO-2026-009', 'Computer Science', '1st Year', 140, 0],
    ['Vikram Gupta', 'vikram@ecocampus.edu', 'DEMO-2026-010', 'Biotechnology', '2nd Year', 120, 0],
    ['Diya Menon', 'diya@ecocampus.edu', 'DEMO-2026-011', 'Mechanical Engg', '2nd Year', 95, 0],
    ['Kabir Rao', 'kabir@ecocampus.edu', 'DEMO-2026-012', 'Architecture', '1st Year', 70, 0]
  ];

  for (const s of sampleStudents) {
    insertUser.run(s[0], s[1], s[2], s[3], s[4], studentPass, 'student', s[5], s[6]);
  }

  // Challenges
  const insertChallenge = db.prepare(`
    INSERT INTO challenges (slug, title, description, category, duration_days, reward_points, badge_name, icon)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const challenges = [
    [
      '7-day-plastic-free',
      '7-Day Plastic-Free Challenge',
      'Commit to zero single-use plastic for 7 consecutive days across campus meals, hydration, and stationery.',
      'Zero Plastic',
      7,
      70,
      'Plastic-Free Champion',
      'leaf'
    ],
    [
      'bring-your-own-bottle',
      'Bring Your Own Bottle',
      'Carry your reusable steel or glass water bottle for 5 days and refill at campus hydration stations.',
      'Hydration',
      5,
      50,
      'Hydration Hero',
      'droplets'
    ],
    [
      'avoid-plastic-packaging',
      'Avoid Plastic Packaging',
      'Choose unwrapped snacks, steel tiffins, and cloth tote bags instead of packaged canteen items for 5 days.',
      'Zero Waste',
      5,
      50,
      'Package-Free Pioneer',
      'shopping-bag'
    ],
    [
      'zero-plastic-canteen',
      'Zero-Plastic Canteen Week',
      'Dine in with reusable cutlery and plates at the Main Canteen and Food Court for a full week.',
      'Campus Dining',
      7,
      80,
      'Green Diner',
      'utensils'
    ],
    [
      'campus-cleanup-sprint',
      'Campus Clean-Up Sprint',
      'Participate in 3 campus litter-collection or segregation drives with your department eco-club.',
      'Community',
      3,
      60,
      'Campus Guardian',
      'sparkles'
    ]
  ];

  for (const c of challenges) {
    insertChallenge.run(...c);
  }

  // Sample activities for Priya Nair (id = 5) and top students
  const insertActivity = db.prepare(`
    INSERT INTO activities (user_id, type, title, points, note, created_at)
    VALUES (?, ?, ?, ?, ?, datetime('now', ?))
  `);

  const sampleActivities = [
    [2, 'plantation', 'Campus Plantation Drive', 25, 'Planted 2 neem saplings near Library Lawn', '-1 days'],
    [2, 'campus_cleaning', 'Campus Cleaning Drive', 20, 'Cleaned Sports Ground plastic litter', '-2 days'],
    [2, 'reusable_bottle', 'Used Reusable Bottle', 10, 'Refilled at Academic Block water station', '-3 days'],
    [3, 'reusable_bottle', 'Used Reusable Bottle', 10, 'Refilled 3 times at Academic Block', '-0 days'],
    [3, 'avoid_plastic', 'Avoided Single-Use Plastic', 10, 'Used steel tiffin at Main Canteen', '-1 days'],
    [3, 'campus_cleaning', 'Campus Cleaning Drive', 20, 'Joined Friday Green Sweep at Library Lawn', '-3 days'],
    [3, 'plantation', 'Campus Plantation Drive', 25, 'Planted bamboo sapling near College Entrance', '-5 days'],
    [3, 'report_waste', 'Reported Plastic Waste', 5, 'Reported plastic bottles near Main Canteen', '-4 days'],
    [4, 'plantation', 'Campus Plantation Drive', 25, 'Sapling care at Hostel Area', '-1 days'],
    [4, 'avoid_plastic', 'Avoided Single-Use Plastic', 10, 'Skipped plastic straw at Main Canteen', '-2 days'],
    [5, 'campus_cleaning', 'Campus Cleaning Drive', 20, 'College Entrance cleanup drive', '-2 days'],
    [6, 'reusable_bottle', 'Used Reusable Bottle', 10, 'Refilled at Sports Ground hydration point', '-1 days'],
    [7, 'avoid_plastic', 'Avoided Single-Use Plastic', 10, 'Brought cloth bag to Main Canteen', '-2 days']
  ];

  for (const a of sampleActivities) {
    insertActivity.run(...a);
  }

  // Sample user_challenges for Priya Nair (id = 3)
  const insertUC = db.prepare(`
    INSERT INTO user_challenges (user_id, challenge_id, progress_days, completed, last_checkin_date)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertUC.run(3, 1, 4, 0, '2026-12-05');
  insertUC.run(3, 2, 5, 1, '2026-12-04');
  insertUC.run(3, 3, 2, 0, '2026-12-05');

  // Sample waste reports
  const insertReport = db.prepare(`
    INSERT INTO waste_reports (user_id, location, zone, description, severity, photo_url, status, admin_note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  insertReport.run(
    3,
    'Behind Main Canteen Seating Area',
    'Main Canteen',
    'Overflowing bin with single-use plastic cups and food wrappers near the east exit.',
    'high',
    null,
    'In Progress',
    'Housekeeping team dispatched with extra recycling bins.',
    '-2 days'
  );
  insertReport.run(
    2,
    'Sports Ground Bleachers (North)',
    'Sports Ground',
    'Discarded PET water bottles left after the inter-department football match.',
    'medium',
    null,
    'Resolved',
    'Cleared and sorted into PET recycling stream. Added 2 new collection bins.',
    '-4 days'
  );
  insertReport.run(
    5,
    'Academic Block — Ground Floor Corridor',
    'Academic Block',
    'Packaging plastic and shrink-wrap piled near the vending machine.',
    'low',
    null,
    'Pending',
    '',
    '-1 days'
  );

  // Sample campus stations for Green Campus Map (6 core campus locations)
  const insertStation = db.prepare(`
    INSERT INTO campus_stations (name, type, building, floor_info, hours, status, x_percent, y_percent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const stations = [
    ['Library Lawn Hydration Hub', 'refill', 'Library Lawn', 'Near Reading Pavilion (RO + Chilled)', '7:00 AM - 10:00 PM', 'Operational', 24, 30],
    ['Academic Block Refill Point', 'refill', 'Academic Block', '1st Floor Near East Staircase', '7:30 AM - 7:00 PM', 'Operational', 52, 24],
    ['Main Canteen Water Station', 'refill', 'Main Canteen', 'Outside Main Entrance', '7:00 AM - 9:00 PM', 'Operational', 70, 56],
    ['Sports Ground Hydration Point', 'refill', 'Sports Ground', 'Beside Pavilion & Locker Rooms', '6:00 AM - 9:00 PM', 'Operational', 24, 72],

    ['Academic Block Recycling Kiosk', 'recycling', 'Academic Block', 'Central Courtyard (PET + Paper + Metal)', '24/7 Access', 'Operational', 48, 46],
    ['College Entrance Eco-Bin Bay', 'recycling', 'College Entrance', 'Main Security Gate Plaza', '24/7 Access', 'Operational', 16, 48],
    ['Hostel Area Recycling Station', 'recycling', 'Hostel Area', 'Hostel Common Mess Entrance', '24/7 Access', 'Operational', 80, 74],
    ['Library Lawn Segregated Bin', 'recycling', 'Library Lawn', 'South Pathway Bench Area', '7:00 AM - 10:00 PM', 'Operational', 30, 42],

    ['Hostel Area Recovery Hub', 'collection', 'Hostel Area', 'Service Yard Behind Block B', '8:00 AM - 6:00 PM', 'Operational', 64, 80],
    ['Main Canteen Collection Hub', 'collection', 'Main Canteen', 'Service Lane West', '7:00 AM - 9:00 PM', 'Operational', 60, 62],
    ['Sports Ground Collection Point', 'collection', 'Sports Ground', 'East Gate Exit', '8:00 AM - 8:00 PM', 'Operational', 38, 70],
    ['College Entrance Green Drop-Off', 'collection', 'College Entrance', 'Visitor Parking Eco-Booth', '8:30 AM - 6:00 PM', 'Operational', 36, 20]
  ];

  for (const st of stations) {
    insertStation.run(...st);
  }
}

seedDatabase();

module.exports = db;
