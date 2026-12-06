# EcoCampus — Sustainable Plastic-Free Campus

**Tagline:** *Small Actions, Greener Future.*

A full-stack web application built for a college **Design Thinking PBL** project to help campuses reduce single-use plastic and encourage students to adopt eco-friendly habits.

## Features
- **Home Page**: EcoCampus mission, live plastic reduction statistics, and Green Champion of the Month spotlight.
- **Student Dashboard**: Profile banner, eco points, campus rank, milestone progress bar, quick-log eco-activities, achievement badges, and activity log.
- **Rewards & Leaderboard**: Earn points for eco-friendly actions (`Reusable Bottle: +10`, `Avoid Plastic: +10`, `Report Plastic Waste: +5`, `Campus Cleaning: +20`, `Plantation: +25`), Gold/Silver/Bronze podium, and Top 10 leaderboard.
- **Eco Challenges**: 7-Day Plastic-Free Challenge, Bring Your Own Bottle, Avoid Plastic Packaging, and more with visual day-by-day check-in pills.
- **Waste Reporting**: Report plastic waste with photo upload, campus location (`Main Canteen`, `Library Lawn`, `Academic Block`, `College Entrance`, `Sports Ground`, `Hostel Area`), and live status tracking (`Pending`, `In Progress`, `Resolved`).
- **Green Campus Map**: Interactive campus map with filterable pins for Water Refill Stations, Recycling Bins, and Waste Collection Points.
- **Admin Dashboard**: Manage demonstration student records (edit details, adjust points, assign Green Champion, delete) and update waste report statuses.

## Quick Start

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser. The SQLite database (`ecocampus.db`) is created and seeded automatically on first launch.

### Demo Accounts
- **Student:** `student@ecocampus.edu` / `Student@123`
- **Admin:** `admin@ecocampus.edu` / `Admin@123`

> *Note: Preloaded student profiles, points, and reports are demonstration data for college PBL presentation purposes, not real student records.*
