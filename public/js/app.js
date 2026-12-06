const appEl = document.getElementById('app');

function showToast(message, isError = false) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.innerHTML = `<i data-lucide="${isError ? 'alert-circle' : 'check-circle-2'}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  if (window.lucide) lucide.createIcons({ icons: lucide.icons, nameAttr: 'data-lucide' });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 250);
  }, 3400);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openModal(html) {
  const backdrop = document.getElementById('modalBackdrop');
  const card = document.getElementById('modalCard');
  card.innerHTML = html;
  backdrop.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.add('hidden');
}

document.getElementById('modalBackdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modalBackdrop') closeModal();
});

function refreshIcons() {
  if (window.lucide) lucide.createIcons();
}

function updateNavbar() {
  const user = api.getUser();
  const loginBtn = document.getElementById('navLoginBtn');
  const userPill = document.getElementById('navUserPill');
  const studentLinks = document.querySelectorAll('.auth-student-only');
  const adminLinks = document.querySelectorAll('.auth-admin-only');

  if (user) {
    loginBtn.classList.add('hidden');
    userPill.classList.remove('hidden');
    const initials = user.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    document.getElementById('navAvatar').textContent = initials;
    document.getElementById('navUserName').textContent = user.name.split(' ')[0];
    document.getElementById('navUserPts').textContent =
      user.role === 'admin' ? 'Campus Admin' : `${user.points} pts`;

    studentLinks.forEach((el) => el.classList.toggle('hidden', user.role !== 'student'));
    adminLinks.forEach((el) => el.classList.toggle('hidden', user.role !== 'admin'));
  } else {
    loginBtn.classList.remove('hidden');
    userPill.classList.add('hidden');
    studentLinks.forEach((el) => el.classList.add('hidden'));
    adminLinks.forEach((el) => el.classList.add('hidden'));
  }

  const currentHash = (window.location.hash || '#home').replace('#', '');
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === currentHash);
  });
}

function navigate(route) {
  window.location.hash = `#${route}`;
}

document.getElementById('mobileToggle').addEventListener('click', () => {
  document.getElementById('navLinks').classList.toggle('open');
});

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    document.getElementById('navLinks').classList.remove('open');
  });
});

document.getElementById('userPillBtn').addEventListener('click', () => {
  const user = api.getUser();
  if (!user) return navigate('auth');
  navigate(user.role === 'admin' ? 'admin' : 'dashboard');
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  api.clearSession();
  updateNavbar();
  showToast('Logged out successfully.');
  navigate('home');
});

async function syncUserSession() {
  if (!api.getToken()) return null;
  try {
    const data = await api.get('/auth/me');
    api.setSession(api.getToken(), data.user);
    updateNavbar();
    return data;
  } catch {
    api.clearSession();
    updateNavbar();
    return null;
  }
}

// ==================== PAGE 1: HOME ====================
async function renderHome() {
  const stats = await api.get('/stats/public');
  const champ = stats.champion;

  appEl.innerHTML = `
    <section class="hero page-enter">
      <div class="container hero-grid">
        <div>
          <div class="hero-badge">
            <i data-lucide="leaf"></i>
            <span>Design Thinking PBL • Sustainable Campus</span>
          </div>
          <h1>Building a <span>Plastic-Free</span> College Campus Together</h1>
          <p class="hero-tagline">Small Actions, Greener Future.</p>
          <p class="hero-desc">
            EcoCampus empowers students and faculty to replace single-use plastics with everyday sustainable habits,
            track real-time eco impact, report plastic waste hotspots, and earn rewards for a cleaner campus.
          </p>
          <div class="hero-cta">
            <a href="#challenges" class="btn btn-primary">
              <i data-lucide="compass"></i>
              <span>Explore Now</span>
            </a>
            <a href="#leaderboard" class="btn btn-secondary">
              <i data-lucide="trophy"></i>
              <span>Rewards &amp; Leaderboard</span>
            </a>
            ${!api.getToken() ? `
            <button type="button" id="quickDemoStudentBtn" class="btn btn-secondary">
              <i data-lucide="sparkles"></i>
              <span>Try Student Demo</span>
            </button>` : `
            <a href="#dashboard" class="btn btn-secondary">
              <i data-lucide="layout-dashboard"></i>
              <span>My Dashboard</span>
            </a>`}
          </div>
        </div>

        <div class="hero-visual-card">
          <div class="hero-visual-top">
            <span class="badge badge-green"><i data-lucide="activity"></i> Live Campus Impact</span>
            <span style="font-size:0.8rem;color:var(--text-muted)">Updated Today</span>
          </div>
          <div class="impact-ring">
            <div class="impact-ring-icon"><i data-lucide="recycle"></i></div>
            <div>
              <strong style="font-size:1.55rem;color:var(--primary-dark);display:block">${stats.plasticBottlesSaved.toLocaleString()}</strong>
              <span style="font-size:0.88rem;color:var(--text-muted)">Single-Use Plastic Bottles Saved</span>
            </div>
          </div>
          <div class="mini-stats-grid">
            <div class="mini-stat">
              <strong>${stats.kgPlasticReduced} kg</strong>
              <span>Plastic Waste Prevented</span>
            </div>
            <div class="mini-stat">
              <strong>${stats.totalStudents}</strong>
              <span>Active Eco-Students</span>
            </div>
            <div class="mini-stat">
              <strong>${stats.resolvedReports} / ${stats.totalReports}</strong>
              <span>Waste Reports Resolved</span>
            </div>
            <div class="mini-stat">
              <strong>${stats.totalPoints.toLocaleString()}</strong>
              <span>Campus Eco Points</span>
            </div>
          </div>
          ${champ ? `
          <div style="margin-top:16px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <i data-lucide="crown" style="color:#d97706"></i>
              <div>
                <div style="font-size:0.74rem;color:#92400e;font-weight:700">GREEN CHAMPION OF THE MONTH</div>
                <div style="font-weight:700;font-size:0.95rem">${escapeHtml(champ.name)} (${escapeHtml(champ.department)})</div>
              </div>
            </div>
            <span class="badge badge-amber">${champ.points} pts</span>
          </div>` : ''}
        </div>
      </div>
    </section>

    <section class="section page-enter">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Plastic Reduction Statistics</h2>
            <p>Measurable campus sustainability driven by student participation.</p>
          </div>
          <a href="#leaderboard" class="btn btn-secondary btn-sm">View Leaderboard</a>
        </div>
        <div class="stats-row">
          <div class="stat-card">
            <div class="stat-icon"><i data-lucide="cup-soda"></i></div>
            <div><h3>${stats.plasticBottlesSaved.toLocaleString()}</h3><p>Plastic Bottles Avoided</p></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon"><i data-lucide="scale"></i></div>
            <div><h3>${stats.kgPlasticReduced} kg</h3><p>Single-Use Plastic Cut</p></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon"><i data-lucide="sparkles"></i></div>
            <div><h3>${stats.totalActivities}</h3><p>Eco Activities Logged</p></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon"><i data-lucide="check-circle"></i></div>
            <div><h3>${stats.resolvedReports}</h3><p>Hotspots Cleaned Up</p></div>
          </div>
        </div>
      </div>
    </section>

    <section class="section page-enter">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>How EcoCampus Works</h2>
            <p>Three simple pillars to make our college plastic-free.</p>
          </div>
        </div>
        <div class="grid-3">
          <div class="card">
            <div class="stat-icon" style="margin-bottom:14px"><i data-lucide="flame"></i></div>
            <h3 style="margin-bottom:8px">Join Eco Challenges</h3>
            <p style="color:var(--text-muted);font-size:0.92rem;margin-bottom:14px">
              Take the 7-Day Plastic-Free Challenge, carry your own bottle, and skip plastic packaging.
            </p>
            <a href="#challenges" class="btn btn-secondary btn-sm">Start Challenge</a>
          </div>
          <div class="card">
            <div class="stat-icon" style="margin-bottom:14px"><i data-lucide="camera"></i></div>
            <h3 style="margin-bottom:8px">Report Plastic Waste</h3>
            <p style="color:var(--text-muted);font-size:0.92rem;margin-bottom:14px">
              Snap a photo of overflowing bins or plastic litter on campus and track cleanup status live.
            </p>
            <a href="#report" class="btn btn-secondary btn-sm">Report Hotspot</a>
          </div>
          <div class="card">
            <div class="stat-icon" style="margin-bottom:14px"><i data-lucide="trophy"></i></div>
            <h3 style="margin-bottom:8px">Earn Points &amp; Badges</h3>
            <p style="color:var(--text-muted);font-size:0.92rem;margin-bottom:14px">
              Climb the Top 10 Leaderboard, unlock achievement badges, and win Green Champion of the Month.
            </p>
            <a href="#leaderboard" class="btn btn-secondary btn-sm">See Rewards</a>
          </div>
        </div>
      </div>
    </section>
  `;
  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 2: STUDENT DASHBOARD ====================
async function renderDashboard() {
  const meData = await syncUserSession();
  if (!meData) {
    showToast('Please log in as a student to view your dashboard.', true);
    return navigate('auth');
  }
  if (meData.user.role === 'admin') {
    return navigate('admin');
  }

  const [actRes, chalRes] = await Promise.all([
    api.get('/activities'),
    api.get('/challenges')
  ]);

  const { user, rank, stats, badges } = meData;
  const nextMilestone = Math.ceil((user.points + 1) / 100) * 100;
  const milestonePct = Math.min(100, Math.round((user.points / nextMilestone) * 100));
  const tierName = user.points >= 350 ? 'Campus Eco Legend' : user.points >= 200 ? 'Plastic-Free Warrior' : user.points >= 100 ? 'Green Advocate' : 'Eco Starter';
  const initials = user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const personalBottlesSaved = Math.max(5, Math.round(user.points * 0.8));

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px">
        <div>
          <h1>Student Sustainability Dashboard</h1>
          <p>Track your eco points, plastic-free habits, challenge streaks, and campus ranking.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a href="#report" class="btn btn-secondary btn-sm"><i data-lucide="camera"></i> Report Waste (+5 pts)</a>
          <a href="#challenges" class="btn btn-primary btn-sm"><i data-lucide="flame"></i> Eco Challenges</a>
        </div>
      </div>
    </div>

    <div class="container page-enter">
      <div class="profile-banner">
        <div style="display:flex;align-items:center;gap:16px">
          <div class="profile-avatar-lg">${escapeHtml(initials)}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <h2 style="color:white;font-size:1.5rem">${escapeHtml(user.name)}</h2>
              <span class="badge" style="background:rgba(255,255,255,0.22);color:white">${tierName}</span>
            </div>
            <p style="color:rgba(255,255,255,0.88);font-size:0.9rem">
              ${escapeHtml(user.student_id)} • ${escapeHtml(user.department)} • ${escapeHtml(user.year)}
            </p>
          </div>
        </div>
        <div style="display:flex;gap:22px;flex-wrap:wrap">
          <div>
            <div style="font-size:1.65rem;font-weight:800;font-family:'Plus Jakarta Sans',sans-serif">${user.points} pts</div>
            <small style="color:rgba(255,255,255,0.85)">Total Eco Points</small>
          </div>
          <div>
            <div style="font-size:1.65rem;font-weight:800;font-family:'Plus Jakarta Sans',sans-serif">#${rank}</div>
            <small style="color:rgba(255,255,255,0.85)">Campus Rank</small>
          </div>
          <div>
            <div style="font-size:1.65rem;font-weight:800;font-family:'Plus Jakarta Sans',sans-serif">~${personalBottlesSaved}</div>
            <small style="color:rgba(255,255,255,0.85)">Bottles Saved</small>
          </div>
        </div>
      </div>
      <div class="stats-row" style="margin-bottom:24px">
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="award"></i></div>
          <div><h3>${user.points}</h3><p>Total Eco Points</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="trophy"></i></div>
          <div><h3>#${rank}</h3><p>Campus Rank</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="check-square"></i></div>
          <div><h3>${stats.activitiesCount}</h3><p>Activities Completed</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="flame"></i></div>
          <div><h3>${stats.completedChallenges}</h3><p>Challenges Completed</p></div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:24px">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h3>Progress to Next Eco Tier</h3>
            <span class="badge badge-green">${user.points} / ${nextMilestone} pts</span>
          </div>
          <div class="progress-track" style="margin-bottom:10px">
            <div class="progress-fill" style="width:${milestonePct}%"></div>
          </div>
          <p style="font-size:0.86rem;color:var(--text-muted)">
            Earn <strong>${nextMilestone - user.points} more points</strong> to reach the ${nextMilestone}-point milestone!
          </p>
          <hr style="border:none;border-top:1px solid var(--border);margin:18px 0" />
          <h4 style="margin-bottom:12px">Quick Log Eco-Activity</h4>
          <div class="activity-actions-grid">
            <button class="action-tile" data-log-activity="reusable_bottle">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <i data-lucide="droplets" style="color:var(--primary)"></i>
                <span class="badge badge-green">+10 pts</span>
              </div>
              <strong>Reusable Bottle</strong>
              <small style="color:var(--text-muted)">Refilled at campus station</small>
            </button>
            <button class="action-tile" data-log-activity="avoid_plastic">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <i data-lucide="shopping-bag" style="color:var(--primary)"></i>
                <span class="badge badge-green">+10 pts</span>
              </div>
              <strong>Avoid Plastic</strong>
              <small style="color:var(--text-muted)">Skipped single-use items</small>
            </button>
            <button class="action-tile" data-log-activity="campus_cleaning">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <i data-lucide="sparkles" style="color:var(--primary)"></i>
                <span class="badge badge-green">+20 pts</span>
              </div>
              <strong>Campus Cleaning</strong>
              <small style="color:var(--text-muted)">Joined cleanup drive</small>
            </button>
            <button class="action-tile" data-log-activity="plantation">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <i data-lucide="trees" style="color:var(--primary)"></i>
                <span class="badge badge-green">+25 pts</span>
              </div>
              <strong>Plantation</strong>
              <small style="color:var(--text-muted)">Planted a campus sapling</small>
            </button>
          </div>
        </div>

        <div class="card">
          <h3 style="margin-bottom:14px">My Challenge Progress</h3>
          ${chalRes.challenges.slice(0, 4).map((c) => {
            const pct = Math.round((c.progress_days / c.duration_days) * 100);
            return `
              <div style="margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:5px">
                  <strong>${escapeHtml(c.title)}</strong>
                  <span>${c.completed ? '<span class="badge badge-green">Completed</span>' : `${c.progress_days}/${c.duration_days} days`}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%"></div>
                </div>
                <div class="day-pills" aria-label="Daily progress">
                  ${Array.from({ length: c.duration_days }, (_, i) => {
                    const done = i < c.progress_days;
                    return `<span class="day-pill ${done ? 'done' : ''}" title="Day ${i + 1}">${done ? '✓' : i + 1}</span>`;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
          <a href="#challenges" class="btn btn-secondary btn-sm" style="margin-top:6px">Manage All Challenges</a>
        </div>
      </div>

      <div class="card" style="margin-bottom:24px">
        <h3 style="margin-bottom:14px">Achievement Badges</h3>
        <div class="badges-grid">
          ${badges.map((b) => `
            <div class="badge-card ${b.unlocked ? '' : 'locked'}">
              <div class="badge-icon-wrap"><i data-lucide="${escapeHtml(b.icon)}"></i></div>
              <strong style="display:block;font-size:0.9rem;margin-bottom:4px">${escapeHtml(b.name)}</strong>
              <p style="font-size:0.78rem;color:var(--text-muted)">${escapeHtml(b.description)}</p>
              <span class="badge ${b.unlocked ? 'badge-green' : 'badge-gray'}" style="margin-top:8px">
                ${b.unlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:14px">Recent Activity Log</h3>
        ${actRes.activities.length === 0 ? '<p style="color:var(--text-muted)">No activities logged yet. Start by logging an eco-action above!</p>' : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Activity</th><th>Note</th><th>Points</th><th>Date</th></tr>
            </thead>
            <tbody>
              ${actRes.activities.map((a) => `
                <tr>
                  <td><strong>${escapeHtml(a.title)}</strong></td>
                  <td style="color:var(--text-muted)">${escapeHtml(a.note || '—')}</td>
                  <td><span class="badge badge-green">${a.points > 0 ? `+${a.points}` : a.points} pts</span></td>
                  <td style="color:var(--text-muted)">${escapeHtml(a.created_at.slice(0, 10))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`}
      </div>
    </div>
  `;

  document.querySelectorAll('[data-log-activity]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.logActivity;
      try {
        const res = await api.post('/activities', { type });
        showToast(res.message);
        renderDashboard();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 3: REWARDS & LEADERBOARD ====================
async function renderLeaderboard() {
  const data = await api.get('/leaderboard');
  const user = api.getUser();
  const top3 = data.leaderboard.slice(0, 3);
  const champ = data.champion;

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container">
        <h1>Rewards &amp; Campus Leaderboard</h1>
        <p>Earn eco points for plastic-free actions, unlock badges, and compete for Green Champion of the Month.</p>
      </div>
    </div>

    <div class="container page-enter">
      ${champ ? `
      <div class="card" style="background:linear-gradient(135deg,#fffbeb 0%,#ecfdf5 100%);border-color:#fcd34d;margin-bottom:24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:18px">
        <div style="display:flex;align-items:center;gap:16px">
          <div style="width:60px;height:60px;border-radius:16px;background:linear-gradient(135deg,#fbbf24,#d97706);color:white;display:flex;align-items:center;justify-content:center">
            <i data-lucide="crown" style="width:30px;height:30px"></i>
          </div>
          <div>
            <span class="badge badge-amber" style="margin-bottom:6px">Green Champion of the Month</span>
            <h2>${escapeHtml(champ.name)}</h2>
            <p style="color:var(--text-muted);font-size:0.92rem">${escapeHtml(champ.student_id)} • ${escapeHtml(champ.department)} • ${escapeHtml(champ.year)}</p>
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-size:2rem;font-weight:800;color:var(--primary-dark);font-family:'Plus Jakarta Sans',sans-serif">${champ.points} pts</div>
          <small style="color:var(--text-muted)">Leading Campus Sustainability</small>
        </div>
      </div>` : ''}

      <div class="card" style="margin-bottom:24px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
          <div>
            <h3>Earn Eco Points</h3>
            <p style="color:var(--text-muted);font-size:0.88rem">Click any eco-friendly action below to log it and earn instant points.</p>
          </div>
          ${!user ? `<a href="#auth" class="btn btn-primary btn-sm">Login to Earn Points</a>` : ''}
        </div>
        <div class="activity-actions-grid">
          ${data.pointRules.map((rule) => `
            <button class="action-tile" data-reward-action="${escapeHtml(rule.type)}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <i data-lucide="leaf" style="color:var(--primary)"></i>
                <span class="badge badge-green">+${rule.points} pts</span>
              </div>
              <strong>${escapeHtml(rule.title)}</strong>
              <small style="color:var(--text-muted)">${rule.type === 'report_waste' ? 'Submit a waste report' : 'Tap to log activity'}</small>
            </button>
          `).join('')}
        </div>
      </div>

      <h3 style="margin-bottom:14px">Top 3 Gold, Silver &amp; Bronze Rankings</h3>
      <div class="podium-grid">
        ${top3.map((s, idx) => {
          const rankNum = idx + 1;
          const medalLabel = rankNum === 1 ? 'Gold #1' : rankNum === 2 ? 'Silver #2' : 'Bronze #3';
          return `
            <div class="podium-card rank-${rankNum}">
              <div class="medal-badge">#${rankNum}</div>
              <span class="badge ${rankNum === 1 ? 'badge-amber' : 'badge-gray'}" style="margin-bottom:8px">${medalLabel}</span>
              <h3>${escapeHtml(s.name)}</h3>
              <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:10px">${escapeHtml(s.department)} • ${escapeHtml(s.year)}</p>
              <div style="font-size:1.5rem;font-weight:800;color:var(--primary-dark)">${s.points} pts</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:10px">
          <h3>Top 10 Student Leaderboard</h3>
          ${data.currentUserRank ? `<span class="badge badge-green">Your Rank: #${data.currentUserRank.rank} (${data.currentUserRank.points} pts)</span>` : ''}
        </div>
        <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px">
          <i data-lucide="info" style="width:14px;height:14px;vertical-align:middle"></i>
          Note: Sample demonstration data for college PBL presentation (not real student records). All records can be edited in the Admin Dashboard.
        </p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Rank</th><th>Student</th><th>Department</th><th>Year</th><th>Eco Points</th></tr>
            </thead>
            <tbody>
              ${data.leaderboard.map((s) => `
                <tr class="${user && user.id === s.id ? 'highlight-row' : ''}">
                  <td>
                    ${s.rank === 1 ? '🥇 #1' : s.rank === 2 ? '🥈 #2' : s.rank === 3 ? '🥉 #3' : `#${s.rank}`}
                  </td>
                  <td>
                    <strong>${escapeHtml(s.name)}</strong>
                    ${s.is_champion ? '<span class="badge badge-amber" style="margin-left:6px">Champion</span>' : ''}
                  </td>
                  <td>${escapeHtml(s.department)}</td>
                  <td>${escapeHtml(s.year)}</td>
                  <td><span class="badge badge-green">${s.points} pts</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-reward-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.rewardAction;
      if (type === 'report_waste') {
        return navigate('report');
      }
      if (!api.getToken()) {
        showToast('Please log in as a student to earn Eco Points.', true);
        return navigate('auth');
      }
      try {
        const res = await api.post('/activities', { type });
        showToast(res.message);
        await syncUserSession();
        renderLeaderboard();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 4: ECO CHALLENGES ====================
async function renderChallenges() {
  const data = await api.get('/challenges');

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container">
        <h1>Eco Challenges</h1>
        <p>Build lasting plastic-free habits with daily check-ins and earn bonus Eco Points &amp; badges.</p>
      </div>
    </div>

    <div class="container page-enter">
      <div class="grid-2">
        ${data.challenges.map((c) => {
          const pct = Math.round((c.progress_days / c.duration_days) * 100);
          return `
            <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <span class="badge badge-green">${escapeHtml(c.category)}</span>
                  <span class="badge badge-amber">+${c.reward_points} Bonus Pts</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
                  <div class="stat-icon"><i data-lucide="${escapeHtml(c.icon)}"></i></div>
                  <div>
                    <h3>${escapeHtml(c.title)}</h3>
                    <small style="color:var(--text-muted)">${c.duration_days}-Day Challenge • ${c.participants} students joined</small>
                  </div>
                </div>
                <p style="color:var(--text-muted);font-size:0.92rem;margin-bottom:16px">${escapeHtml(c.description)}</p>
                <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:6px">
                  <span>Progress: <strong>${c.progress_days} / ${c.duration_days} days</strong></span>
                  <span>${pct}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%"></div>
                </div>
                <div class="day-pills" aria-label="Daily progress">
                  ${Array.from({ length: c.duration_days }, (_, i) => {
                    const done = i < c.progress_days;
                    return `<span class="day-pill ${done ? 'done' : ''}" title="Day ${i + 1}">${done ? '✓' : i + 1}</span>`;
                  }).join('')}
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:8px;border-top:1px solid var(--border)">
                <span style="font-size:0.8rem;color:var(--text-muted)"><i data-lucide="award" style="width:14px;height:14px;vertical-align:middle"></i> Badge: ${escapeHtml(c.badge_name)}</span>
                ${c.completed
                  ? `<span class="badge badge-green"><i data-lucide="check"></i> Completed</span>`
                  : `<button class="btn btn-primary btn-sm" data-checkin-id="${c.id}">
                      ${c.joined ? 'Check In Next Day' : 'Join Challenge'}
                    </button>`}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.querySelectorAll('[data-checkin-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!api.getToken()) {
        showToast('Please log in as a student to join challenges.', true);
        return navigate('auth');
      }
      try {
        const res = await api.post(`/challenges/${btn.dataset.checkinId}/checkin`, {});
        showToast(res.message);
        await syncUserSession();
        renderChallenges();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 5: WASTE REPORTING ====================
async function renderReport() {
  const user = api.getUser();
  const data = await api.get('/reports');

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container">
        <h1>Plastic Waste Reporting</h1>
        <p>Spot plastic litter or overflowing bins on campus? Report it with a photo and earn +5 Eco Points.</p>
      </div>
    </div>

    <div class="container page-enter">
      <div class="grid-2" style="align-items:start">
        <div class="card">
          <h3 style="margin-bottom:6px">Submit a Waste Report</h3>
          <p style="color:var(--text-muted);font-size:0.88rem;margin-bottom:18px">Our campus sustainability team reviews reports daily.</p>

          <form id="wasteReportForm" novalidate>
            <div class="form-group">
              <label for="reportZone">Campus Zone *</label>
              <select id="reportZone" class="form-control" required>
                <option value="">Select campus location...</option>
                <option value="Main Canteen">Main Canteen</option>
                <option value="Library Lawn">Library Lawn</option>
                <option value="Academic Block">Academic Block</option>
                <option value="College Entrance">College Entrance</option>
                <option value="Sports Ground">Sports Ground</option>
                <option value="Hostel Area">Hostel Area</option>
              </select>
            </div>

            <div class="form-group">
              <label for="reportLocation">Exact Spot / Landmark *</label>
              <input type="text" id="reportLocation" class="form-control" placeholder="e.g., Near East Staircase Vending Machine" required />
            </div>

            <div class="form-group">
              <label for="reportSeverity">Severity Level</label>
              <select id="reportSeverity" class="form-control">
                <option value="low">Low — Few plastic wrappers/bottles</option>
                <option value="medium" selected>Medium — Noticeable litter or full bin</option>
                <option value="high">High — Overflowing plastic waste hotspot</option>
              </select>
            </div>

            <div class="form-group">
              <label for="reportDesc">Description *</label>
              <textarea id="reportDesc" class="form-control" rows="3" placeholder="Describe the type and amount of plastic waste..." required></textarea>
            </div>

            <div class="form-group">
              <label for="reportPhoto">Upload Photograph (JPG/PNG/WEBP, max 5MB)</label>
              <input type="file" id="reportPhoto" class="form-control" accept="image/*" />
              <div id="photoPreviewWrap" class="hidden" style="margin-top:10px">
                <img id="photoPreview" alt="Preview" style="max-height:160px;border-radius:10px;border:1px solid var(--border)" />
              </div>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%">
              <i data-lucide="send"></i>
              <span>${user ? 'Submit Report & Earn +5 Points' : 'Login Required to Submit'}</span>
            </button>
          </form>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
            <h3>Track Report Status</h3>
            <span class="badge badge-green" id="reportCountBadge">${data.reports.length} Reports</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
            <button type="button" class="btn btn-primary btn-sm" data-report-filter="All">All</button>
            <button type="button" class="btn btn-secondary btn-sm" data-report-filter="Pending">Pending</button>
            <button type="button" class="btn btn-secondary btn-sm" data-report-filter="In Progress">In Progress</button>
            <button type="button" class="btn btn-secondary btn-sm" data-report-filter="Resolved">Resolved</button>
          </div>
          <div id="reportsListWrap" style="display:flex;flex-direction:column;gap:12px;max-height:540px;overflow-y:auto"></div>
        </div>
      </div>
    </div>
  `;

  let reportFilter = 'All';
  function renderReportsList() {
    const filtered = reportFilter === 'All'
      ? data.reports
      : data.reports.filter((r) => r.status === reportFilter);
    document.getElementById('reportCountBadge').textContent = `${filtered.length} Reports`;
    const listWrap = document.getElementById('reportsListWrap');
    if (filtered.length === 0) {
      listWrap.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem">No reports in this status category.</p>';
      return;
    }
    listWrap.innerHTML = filtered.map((r) => {
      const statusClass = r.status === 'Resolved' ? 'badge-green' : r.status === 'In Progress' ? 'badge-blue' : 'badge-amber';
      return `
        <div style="border:1px solid var(--border);border-radius:14px;padding:14px;background:var(--bg)">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
            <div>
              <strong style="font-size:0.95rem">${escapeHtml(r.zone)}</strong>
              <div style="font-size:0.82rem;color:var(--text-muted)">${escapeHtml(r.location)}</div>
            </div>
            <span class="badge ${statusClass}">${escapeHtml(r.status)}</span>
          </div>
          <p style="font-size:0.87rem;margin-bottom:8px">${escapeHtml(r.description)}</p>
          ${r.photo_url ? `<img src="${escapeHtml(r.photo_url)}" alt="Waste report" style="max-height:140px;border-radius:10px;margin-bottom:8px;border:1px solid var(--border)" />` : ''}
          ${r.admin_note ? `<div style="font-size:0.8rem;color:var(--primary-dark);background:var(--surface-soft);padding:8px 10px;border-radius:8px;margin-bottom:6px"><strong>Admin Note:</strong> ${escapeHtml(r.admin_note)}</div>` : ''}
          <div style="font-size:0.76rem;color:var(--text-muted);display:flex;justify-content:space-between">
            <span>Reported by ${escapeHtml(r.reporter_name)}</span>
            <span>${escapeHtml(r.created_at.slice(0, 10))}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  document.querySelectorAll('[data-report-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      reportFilter = btn.dataset.reportFilter;
      document.querySelectorAll('[data-report-filter]').forEach((b) => {
        b.className = b === btn ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      });
      renderReportsList();
    });
  });

  renderReportsList();

  const photoInput = document.getElementById('reportPhoto');
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        document.getElementById('photoPreview').src = e.target.result;
        document.getElementById('photoPreviewWrap').classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    }
  });

  document.getElementById('wasteReportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!api.getToken()) {
      showToast('Please log in to submit a waste report.', true);
      return navigate('auth');
    }
    const zone = document.getElementById('reportZone').value.trim();
    const location = document.getElementById('reportLocation').value.trim();
    const severity = document.getElementById('reportSeverity').value;
    const description = document.getElementById('reportDesc').value.trim();
    const photo = photoInput.files[0];

    if (!zone || location.length < 3 || description.length < 8) {
      return showToast('Please fill in zone, exact location, and description (min 8 chars).', true);
    }

    const fd = new FormData();
    fd.append('zone', zone);
    fd.append('location', location);
    fd.append('severity', severity);
    fd.append('description', description);
    if (photo) fd.append('photo', photo);

    try {
      const res = await api.post('/reports', fd);
      showToast(res.message);
      await syncUserSession();
      renderReport();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 6: GREEN CAMPUS MAP ====================
async function renderMap() {
  const data = await api.get('/map/stations');
  let activeFilter = 'all';
  let selectedId = data.stations[0]?.id || null;

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container">
        <h1>Green Campus Map</h1>
        <p>Locate water refill stations, segregated recycling bins, and waste collection points across campus.</p>
      </div>
    </div>

    <div class="container page-enter">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px">
        <button class="btn btn-primary btn-sm" data-map-filter="all">All Stations (${data.stations.length})</button>
        <button class="btn btn-secondary btn-sm" data-map-filter="refill">💧 Water Refill Stations</button>
        <button class="btn btn-secondary btn-sm" data-map-filter="recycling">♻️ Recycling Bins</button>
        <button class="btn btn-secondary btn-sm" data-map-filter="collection">📦 Waste Collection Points</button>
      </div>

      <div class="map-layout">
        <div class="card" style="padding:16px">
          <div class="campus-map-canvas" id="campusMapCanvas">
            <svg viewBox="0 0 800 500" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
              <!-- Campus pathways & green lawns -->
              <rect x="0" y="0" width="800" height="500" fill="#ecfdf5"/>
              <path d="M120 250 L680 250 M400 70 L400 430" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
              <circle cx="400" cy="250" r="62" fill="#d1fae5" stroke="#ffffff" stroke-width="10"/>
              <text x="400" y="255" text-anchor="middle" font-size="12" fill="#065f46" font-weight="700">MAIN QUAD</text>
              <!-- Buildings -->
              <rect x="140" y="100" width="130" height="75" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="205" y="142" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">Library Lawn</text>

              <rect x="350" y="75" width="140" height="68" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="420" y="113" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">Academic Block</text>

              <rect x="65" y="210" width="120" height="68" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="125" y="248" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">College Entrance</text>

              <rect x="490" y="265" width="150" height="75" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="565" y="307" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">Main Canteen</text>

              <rect x="120" y="315" width="155" height="75" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="197" y="357" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">Sports Ground</text>

              <rect x="575" y="370" width="135" height="65" rx="12" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
              <text x="642" y="406" text-anchor="middle" font-size="11" fill="#065f46" font-weight="600">Hostel Area</text>
            </svg>
            <div id="mapPinsLayer"></div>
          </div>
          <div id="selectedStationCard" style="margin-top:14px;padding:14px;background:var(--surface-soft);border-radius:12px;border:1px solid var(--border)"></div>
        </div>

        <div class="card">
          <h3 style="margin-bottom:12px">Campus Stations</h3>
          <div class="station-list" id="stationList"></div>
        </div>
      </div>
    </div>
  `;

  function renderStations() {
    const filtered = activeFilter === 'all'
      ? data.stations
      : data.stations.filter((s) => s.type === activeFilter);

    if (!filtered.some((s) => s.id === selectedId)) {
      selectedId = filtered[0]?.id || null;
    }

    const pinsLayer = document.getElementById('mapPinsLayer');
    pinsLayer.innerHTML = filtered.map((s) => {
      const icon = s.type === 'refill' ? 'droplets' : s.type === 'recycling' ? 'recycle' : 'package';
      return `
        <button class="map-pin pin-${s.type} ${s.id === selectedId ? 'selected' : ''}"
          style="left:${s.x_percent}%;top:${s.y_percent}%"
          title="${escapeHtml(s.name)}"
          data-pin-id="${s.id}">
          <i data-lucide="${icon}" style="width:16px;height:16px"></i>
        </button>
      `;
    }).join('');

    const listEl = document.getElementById('stationList');
    listEl.innerHTML = filtered.map((s) => {
      const typeLabel = s.type === 'refill' ? 'Water Refill' : s.type === 'recycling' ? 'Recycling Bin' : 'Waste Collection';
      const badgeCls = s.type === 'refill' ? 'badge-blue' : s.type === 'recycling' ? 'badge-green' : 'badge-amber';
      return `
        <div class="station-item ${s.id === selectedId ? 'selected' : ''}" data-station-id="${s.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong style="font-size:0.9rem">${escapeHtml(s.name)}</strong>
            <span class="badge ${badgeCls}">${typeLabel}</span>
          </div>
          <div style="font-size:0.8rem;color:var(--text-muted)">${escapeHtml(s.building)} • ${escapeHtml(s.floor_info)}</div>
        </div>
      `;
    }).join('');

    const sel = filtered.find((s) => s.id === selectedId);
    const detailEl = document.getElementById('selectedStationCard');
    if (sel) {
      detailEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong>${escapeHtml(sel.name)}</strong>
            <div style="font-size:0.85rem;color:var(--text-muted)">${escapeHtml(sel.building)} — ${escapeHtml(sel.floor_info)}</div>
            <div style="font-size:0.8rem;color:var(--primary-dark);margin-top:4px">Hours: ${escapeHtml(sel.hours)}</div>
          </div>
          <span class="badge badge-green">${escapeHtml(sel.status)}</span>
        </div>
      `;
    } else {
      detailEl.innerHTML = '<p style="color:var(--text-muted)">No stations match this filter.</p>';
    }

    document.querySelectorAll('[data-pin-id], [data-station-id]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedId = Number(el.dataset.pinId || el.dataset.stationId);
        renderStations();
      });
    });

    refreshIcons();
  }

  document.querySelectorAll('[data-map-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.mapFilter;
      document.querySelectorAll('[data-map-filter]').forEach((b) => {
        b.className = b === btn ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      });
      renderStations();
    });
  });

  renderStations();
}

// ==================== PAGE 7: ADMIN DASHBOARD ====================
async function renderAdmin() {
  const user = api.getUser();
  if (!user || user.role !== 'admin') {
    showToast('Admin access required. Please log in as Administrator.', true);
    return navigate('auth');
  }

  const [overview, studentsRes, reportsRes] = await Promise.all([
    api.get('/admin/overview'),
    api.get('/admin/students'),
    api.get('/reports')
  ]);

  appEl.innerHTML = `
    <div class="page-header page-enter">
      <div class="container">
        <h1>Admin Sustainability Dashboard</h1>
        <p>Manage students, award or adjust eco points, resolve plastic waste reports, and monitor campus metrics.</p>
      </div>
    </div>

    <div class="container page-enter">
      <div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:12px 16px;margin-bottom:20px;display:flex;align-items:center;gap:10px;font-size:0.88rem;color:var(--primary-dark)">
        <i data-lucide="info"></i>
        <span><strong>Demonstration Mode:</strong> All preloaded student profiles, points, and reports are sample demonstration data (not real student records) and can be edited or deleted below.</span>
      </div>
      <div class="stats-row" style="margin-bottom:24px">
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="users"></i></div>
          <div><h3>${overview.summary.totalStudents}</h3><p>Registered Students</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="award"></i></div>
          <div><h3>${overview.summary.totalPoints.toLocaleString()}</h3><p>Total Eco Points</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="activity"></i></div>
          <div><h3>${overview.summary.totalActivities}</h3><p>Logged Activities</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i data-lucide="cup-soda"></i></div>
          <div><h3>${overview.summary.plasticBottlesSaved.toLocaleString()}</h3><p>Plastic Bottles Saved</p></div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:24px">
        <div class="card">
          <h3 style="margin-bottom:14px">Department Sustainability Breakdown</h3>
          ${overview.deptStats.map((d) => {
            const maxPts = Math.max(...overview.deptStats.map((x) => x.points), 1);
            const pct = Math.round((d.points / maxPts) * 100);
            return `
              <div style="margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:4px">
                  <strong>${escapeHtml(d.department)} (${d.students})</strong>
                  <span>${d.points} pts</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="card">
          <h3 style="margin-bottom:14px">Waste Reports Overview</h3>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px">
            ${overview.reportStats.map((r) => `
              <div style="flex:1;min-width:110px;padding:14px;background:var(--bg);border:1px solid var(--border);border-radius:12px;text-align:center">
                <strong style="font-size:1.4rem;color:var(--primary-dark);display:block">${r.count}</strong>
                <span style="font-size:0.8rem;color:var(--text-muted)">${escapeHtml(r.status)}</span>
              </div>
            `).join('')}
          </div>
          <h4 style="margin-bottom:10px">Activity Volume by Type</h4>
          ${overview.activityByType.map((a) => `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:0.86rem">
              <span>${escapeHtml(a.type.replace(/_/g, ' '))}</span>
              <strong>${a.count} ${a.count === 1 ? 'action' : 'actions'} (${a.total_points} pts)</strong>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card" style="margin-bottom:24px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <h3>Manage Students &amp; Eco Points</h3>
          <input type="search" id="adminStudentSearch" class="form-control" style="max-width:280px" placeholder="Search name, ID, department..." />
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Student</th><th>ID &amp; Dept</th><th>Points</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody id="adminStudentsBody">
              ${studentsRes.students.map((s) => renderAdminStudentRow(s)).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:14px">Manage Plastic Waste Reports</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Location &amp; Zone</th><th>Reporter</th><th>Details</th><th>Status</th><th>Update</th></tr>
            </thead>
            <tbody>
              ${reportsRes.reports.map((r) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(r.zone)}</strong>
                    <div style="font-size:0.8rem;color:var(--text-muted)">${escapeHtml(r.location)}</div>
                  </td>
                  <td>${escapeHtml(r.reporter_name)}</td>
                  <td style="max-width:280px">
                    <div style="font-size:0.84rem">${escapeHtml(r.description)}</div>
                    ${r.photo_url ? `<a href="${escapeHtml(r.photo_url)}" target="_blank" style="color:var(--primary);font-size:0.78rem;font-weight:600">View Photo</a>` : ''}
                  </td>
                  <td>
                    <select class="form-control" style="min-width:130px;padding:6px 10px" data-report-status="${r.id}">
                      <option value="Pending" ${r.status === 'Pending' ? 'selected' : ''}>Pending</option>
                      <option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                      <option value="Resolved" ${r.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                    </select>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-primary btn-sm" data-save-report="${r.id}">Save</button>
                      <button class="btn btn-danger btn-sm" data-delete-report="${r.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  function renderAdminStudentRow(s) {
    return `
      <tr>
        <td>
          <strong>${escapeHtml(s.name)}</strong>
          ${s.is_champion ? '<span class="badge badge-amber" style="margin-left:6px">Champion</span>' : ''}
          <div style="font-size:0.78rem;color:var(--text-muted)">${escapeHtml(s.email)}</div>
        </td>
        <td>
          <div>${escapeHtml(s.student_id)}</div>
          <small style="color:var(--text-muted)">${escapeHtml(s.department)} • ${escapeHtml(s.year)}</small>
        </td>
        <td><span class="badge badge-green">${s.points} pts</span></td>
        <td><span class="badge ${s.status === 'active' ? 'badge-green' : 'badge-red'}">${escapeHtml(s.status)}</span></td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" data-edit-student="${s.id}"
              data-s-name="${escapeHtml(s.name)}"
              data-s-sid="${escapeHtml(s.student_id)}"
              data-s-dept="${escapeHtml(s.department)}"
              data-s-year="${escapeHtml(s.year)}"
              data-s-pts="${s.points}"
              data-s-status="${escapeHtml(s.status)}">Edit</button>
            <button class="btn btn-secondary btn-sm" data-adjust-pts="${s.id}" data-student-name="${escapeHtml(s.name)}">± Pts</button>
            <button class="btn btn-secondary btn-sm" data-make-champ="${s.id}" title="Set Green Champion">👑</button>
            <button class="btn btn-danger btn-sm" data-delete-student="${s.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }

  function bindAdminStudentEvents() {
    document.querySelectorAll('[data-edit-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.editStudent;
        openModal(`
          <h3 style="margin-bottom:12px">Edit Student Record</h3>
          <form id="editStudentForm">
            <div class="form-group">
              <label>Full Name</label>
              <input type="text" id="editSName" class="form-control" value="${escapeHtml(btn.dataset.sName)}" required />
            </div>
            <div class="grid-2" style="gap:10px">
              <div class="form-group">
                <label>Student ID</label>
                <input type="text" id="editSSid" class="form-control" value="${escapeHtml(btn.dataset.sSid)}" required />
              </div>
              <div class="form-group">
                <label>Eco Points</label>
                <input type="number" id="editSPts" class="form-control" min="0" value="${Number(btn.dataset.sPts)}" required />
              </div>
            </div>
            <div class="grid-2" style="gap:10px">
              <div class="form-group">
                <label>Department</label>
                <input type="text" id="editSDept" class="form-control" value="${escapeHtml(btn.dataset.sDept)}" required />
              </div>
              <div class="form-group">
                <label>Year</label>
                <select id="editSYear" class="form-control">
                  <option ${btn.dataset.sYear === '1st Year' ? 'selected' : ''}>1st Year</option>
                  <option ${btn.dataset.sYear === '2nd Year' ? 'selected' : ''}>2nd Year</option>
                  <option ${btn.dataset.sYear === '3rd Year' ? 'selected' : ''}>3rd Year</option>
                  <option ${btn.dataset.sYear === '4th Year' ? 'selected' : ''}>4th Year</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Account Status</label>
              <select id="editSStatus" class="form-control">
                <option value="active" ${btn.dataset.sStatus === 'active' ? 'selected' : ''}>active</option>
                <option value="suspended" ${btn.dataset.sStatus === 'suspended' ? 'selected' : ''}>suspended</option>
              </select>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end">
              <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        `);
        document.getElementById('editStudentForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.patch(`/admin/students/${sid}`, {
              name: document.getElementById('editSName').value.trim(),
              student_id: document.getElementById('editSSid').value.trim(),
              points: Number(document.getElementById('editSPts').value),
              department: document.getElementById('editSDept').value.trim(),
              year: document.getElementById('editSYear').value,
              status: document.getElementById('editSStatus').value
            });
            closeModal();
            showToast('Student record updated.');
            renderAdmin();
          } catch (err) {
            showToast(err.message, true);
          }
        });
      });
    });

    document.querySelectorAll('[data-adjust-pts]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.adjustPts;
        const name = btn.dataset.studentName;
        openModal(`
          <h3 style="margin-bottom:8px">Adjust Eco Points</h3>
          <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:16px">Student: <strong>${escapeHtml(name)}</strong></p>
          <form id="adjustPtsForm">
            <div class="form-group">
              <label>Points Change (e.g. 20 or -10)</label>
              <input type="number" id="ptsDeltaInput" class="form-control" value="15" required />
            </div>
            <div class="form-group">
              <label>Reason / Note</label>
              <input type="text" id="ptsReasonInput" class="form-control" placeholder="e.g., Campus Eco-Club Volunteer Bonus" required />
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end">
              <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Apply Points</button>
            </div>
          </form>
        `);
        document.getElementById('adjustPtsForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const delta = Number(document.getElementById('ptsDeltaInput').value);
            const reason = document.getElementById('ptsReasonInput').value;
            await api.patch(`/admin/students/${sid}`, { pointsDelta: delta, reason });
            closeModal();
            showToast('Points updated successfully.');
            renderAdmin();
          } catch (err) {
            showToast(err.message, true);
          }
        });
      });
    });

    document.querySelectorAll('[data-make-champ]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.patch(`/admin/students/${btn.dataset.makeChamp}`, { setChampion: true });
          showToast('Green Champion of the Month updated!');
          renderAdmin();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    document.querySelectorAll('[data-delete-student]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this student account?')) return;
        try {
          await api.delete(`/admin/students/${btn.dataset.deleteStudent}`);
          showToast('Student account deleted.');
          renderAdmin();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  bindAdminStudentEvents();

  document.getElementById('adminStudentSearch').addEventListener('input', async (e) => {
    const res = await api.get(`/admin/students?q=${encodeURIComponent(e.target.value)}`);
    document.getElementById('adminStudentsBody').innerHTML = res.students.map((s) => renderAdminStudentRow(s)).join('');
    bindAdminStudentEvents();
  });

  document.querySelectorAll('[data-save-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.saveReport;
      const status = document.querySelector(`[data-report-status="${id}"]`).value;
      try {
        await api.patch(`/admin/reports/${id}`, { status, admin_note: `Status updated to ${status} by Admin` });
        showToast(`Report #${id} marked as ${status}.`);
        renderAdmin();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('[data-delete-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this waste report?')) return;
      try {
        await api.delete(`/admin/reports/${btn.dataset.deleteReport}`);
        showToast('Waste report deleted.');
        renderAdmin();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  refreshIcons();
  const quickDemoBtn = document.getElementById('quickDemoStudentBtn');
  if (quickDemoBtn) {
    quickDemoBtn.addEventListener('click', async () => {
      try {
        const res = await api.post('/auth/login', {
          email: 'student@ecocampus.edu',
          password: 'Student@123',
          loginType: 'student'
        });
        api.setSession(res.token, res.user);
        updateNavbar();
        showToast(`Signed in as demo student ${res.user.name}!`);
        navigate('dashboard');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

// ==================== PAGE 8: LOGIN & REGISTRATION ====================
function renderAuth() {
  let activeTab = 'student-login';

  appEl.innerHTML = `
    <div class="container page-enter">
      <div class="auth-wrapper card">
        <div style="text-align:center;margin-bottom:20px">
          <span class="badge badge-green" style="margin-bottom:8px">EcoCampus Portal</span>
          <h2>Welcome to EcoCampus</h2>
          <p style="color:var(--text-muted);font-size:0.9rem">Sign in or register to track your plastic-free impact.</p>
        </div>

        <div class="tabs">
          <button class="tab-btn active" data-auth-tab="student-login">Student Login</button>
          <button class="tab-btn" data-auth-tab="student-register">Register</button>
          <button class="tab-btn" data-auth-tab="admin-login">Admin Login</button>
        </div>

        <div id="authFormContainer"></div>
      </div>
    </div>
  `;

  function renderAuthForm() {
    const container = document.getElementById('authFormContainer');

    if (activeTab === 'student-login') {
      container.innerHTML = `
        <form id="loginForm" novalidate>
          <div class="form-group">
            <label for="loginEmail">College Email</label>
            <input type="email" id="loginEmail" class="form-control" placeholder="student@ecocampus.edu" required />
          </div>
          <div class="form-group">
            <label for="loginPassword">Password</label>
            <input type="password" id="loginPassword" class="form-control" placeholder="Enter password" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-bottom:10px">Login as Student</button>
          <button type="button" id="demoStudentBtn" class="btn btn-secondary btn-sm" style="width:100%">
            Fill Demo Student (Priya)
          </button>
        </form>
      `;

      document.getElementById('demoStudentBtn').addEventListener('click', () => {
        document.getElementById('loginEmail').value = 'student@ecocampus.edu';
        document.getElementById('loginPassword').value = 'Student@123';
      });

      document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const email = document.getElementById('loginEmail').value.trim();
          const password = document.getElementById('loginPassword').value;
          const res = await api.post('/auth/login', { email, password, loginType: 'student' });
          api.setSession(res.token, res.user);
          updateNavbar();
          showToast(`Welcome back, ${res.user.name}!`);
          navigate('dashboard');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    } else if (activeTab === 'admin-login') {
      container.innerHTML = `
        <form id="adminLoginForm" novalidate>
          <div class="form-group">
            <label for="adminEmail">Administrator Email</label>
            <input type="email" id="adminEmail" class="form-control" placeholder="admin@ecocampus.edu" required />
          </div>
          <div class="form-group">
            <label for="adminPassword">Password</label>
            <input type="password" id="adminPassword" class="form-control" placeholder="Enter admin password" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-bottom:10px">Login as Admin</button>
          <button type="button" id="demoAdminBtn" class="btn btn-secondary btn-sm" style="width:100%">
            Fill Demo Admin (Dr. Meera Kulkarni)
          </button>
        </form>
      `;

      document.getElementById('demoAdminBtn').addEventListener('click', () => {
        document.getElementById('adminEmail').value = 'admin@ecocampus.edu';
        document.getElementById('adminPassword').value = 'Admin@123';
      });

      document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const email = document.getElementById('adminEmail').value.trim();
          const password = document.getElementById('adminPassword').value;
          const res = await api.post('/auth/login', { email, password, loginType: 'admin' });
          api.setSession(res.token, res.user);
          updateNavbar();
          showToast('Signed in to Admin Panel.');
          navigate('admin');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    } else {
      container.innerHTML = `
        <form id="registerForm" novalidate>
          <div class="form-group">
            <label for="regName">Full Name *</label>
            <input type="text" id="regName" class="form-control" placeholder="e.g., Tanvi Kulkarni" required />
          </div>
          <div class="form-group">
            <label for="regEmail">College Email *</label>
            <input type="email" id="regEmail" class="form-control" placeholder="tanvi@ecocampus.edu" required />
          </div>
          <div class="grid-2" style="gap:12px">
            <div class="form-group">
              <label for="regSid">Student ID *</label>
              <input type="text" id="regSid" class="form-control" placeholder="EC-2026-099" required />
            </div>
            <div class="form-group">
              <label for="regYear">Year</label>
              <select id="regYear" class="form-control">
                <option>1st Year</option>
                <option>2nd Year</option>
                <option>3rd Year</option>
                <option>4th Year</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="regDept">Department</label>
            <select id="regDept" class="form-control">
              <option>Computer Science</option>
              <option>Mechanical Engg</option>
              <option>Civil Engineering</option>
              <option>Biotechnology</option>
              <option>Electronics</option>
              <option>Architecture</option>
              <option>BBA</option>
            </select>
          </div>
          <div class="grid-2" style="gap:12px">
            <div class="form-group">
              <label for="regPass">Password (min 6 chars) *</label>
              <input type="password" id="regPass" class="form-control" required />
            </div>
            <div class="form-group">
              <label for="regConfirm">Confirm Password *</label>
              <input type="password" id="regConfirm" class="form-control" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">Create Student Account (+10 Welcome Pts)</button>
        </form>
      `;

      document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const student_id = document.getElementById('regSid').value.trim();
        const year = document.getElementById('regYear').value;
        const department = document.getElementById('regDept').value;
        const password = document.getElementById('regPass').value;
        const confirmPass = document.getElementById('regConfirm').value;

        if (name.length < 2) return showToast('Please enter your full name.', true);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast('Please enter a valid email address.', true);
        if (student_id.length < 3) return showToast('Please enter a valid Student ID.', true);
        if (password.length < 6) return showToast('Password must be at least 6 characters.', true);
        if (password !== confirmPass) return showToast('Passwords do not match.', true);

        try {
          const res = await api.post('/auth/register', { name, email, student_id, year, department, password });
          api.setSession(res.token, res.user);
          updateNavbar();
          showToast('Account created! +10 Welcome Eco Points awarded!');
          navigate('dashboard');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }
  }

  document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.authTab;
      document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      renderAuthForm();
    });
  });

  renderAuthForm();
}

// ==================== ROUTER ====================
async function handleRoute() {
  const route = (window.location.hash || '#home').replace('#', '').toLowerCase();
  updateNavbar();

  try {
    if (route === 'dashboard') await renderDashboard();
    else if (route === 'leaderboard') await renderLeaderboard();
    else if (route === 'challenges') await renderChallenges();
    else if (route === 'report') await renderReport();
    else if (route === 'map') await renderMap();
    else if (route === 'admin') await renderAdmin();
    else if (route === 'auth') renderAuth();
    else await renderHome();
  } catch (err) {
    appEl.innerHTML = `
      <div class="container" style="padding:60px 20px;text-align:center">
        <h2>Something went wrong</h2>
        <p style="color:var(--text-muted);margin:10px 0 20px">${escapeHtml(err.message)}</p>
        <a href="#home" class="btn btn-primary">Return Home</a>
      </div>
    `;
  }
}

window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', async () => {
  await syncUserSession();
  await handleRoute();
});
