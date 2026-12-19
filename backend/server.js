require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const User = require('./models/User');
const Request = require('./models/Request');

const app = express();
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'https://lms-frontend-sable-six.vercel.app'
];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretleavemanagementkey';
const TOTAL_ANNUAL_LEAVE = 20;

// Database Connection
connectDB();

// Auth Middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

// Escape regex special characters
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Default Principal & Demo Accounts/Requests Seed
const seedDemoData = async () => {
    try {
        const demoUsers = [
            { role: 'principal', name: 'Principal', userid: 'admin', dept: 'ALL', password: 'admin' },
            { role: 'hod', name: 'Dr. Rajesh Kumar', userid: 'HOD001', dept: 'CSE', password: 'demo123' },
            { role: 'hod', name: 'Dr. Priya Nair', userid: 'HOD002', dept: 'ECE', password: 'demo123' },
            { role: 'staff', name: 'Prof. Anita Sharma', userid: 'STF001', dept: 'CSE', password: 'demo123', assignedHod: 'HOD001' },
            { role: 'staff', name: 'Prof. Vikram Rao', userid: 'STF002', dept: 'CSE', password: 'demo123', assignedHod: 'HOD001' },
            { role: 'student', name: 'Adith B', userid: 'STU001', dept: 'CSE', password: 'demo123', assignedStaff: 'STF001' },
            { role: 'student', name: 'Sneha Patel', userid: 'STU002', dept: 'CSE', password: 'demo123', assignedStaff: 'STF001' }
        ];

        for (const u of demoUsers) {
            const exists = await User.findOne({ role: u.role, userid: u.userid });
            if (!exists) {
                await User.create(u);
                console.log(`Seeded demo ${u.role}: ${u.userid}`);
            }
        }

        const requestCount = await Request.countDocuments();
        if (requestCount === 0) {
            const today = new Date();
            const fmt = (offsetDays) => {
                const d = new Date(today);
                d.setDate(d.getDate() + offsetDays);
                return d.toISOString().split('T')[0];
            };
            await Request.insertMany([
                {
                    name: 'Adith B', userid: 'STU001', role: 'Student', dept: 'CSE',
                    type: 'Medical', days: 2, available: 20,
                    fromDate: fmt(-10), toDate: fmt(-9),
                    reason: 'Fever and doctor-advised rest.', status: 'Approved'
                },
                {
                    name: 'Adith B', userid: 'STU001', role: 'Student', dept: 'CSE',
                    type: 'OD', days: 1, available: 18,
                    fromDate: fmt(2), toDate: fmt(2),
                    reason: 'Participating in Inter-College Hackathon.', status: 'Pending'
                },
                {
                    name: 'Sneha Patel', userid: 'STU002', role: 'Student', dept: 'CSE',
                    type: 'Personal', days: 2, available: 20,
                    fromDate: fmt(4), toDate: fmt(5),
                    reason: 'Attending sister wedding out of town.', status: 'Pending'
                },
                {
                    name: 'Prof. Anita Sharma', userid: 'STF001', role: 'Staff', dept: 'CSE',
                    type: 'Medical', days: 3, available: 20,
                    fromDate: fmt(-15), toDate: fmt(-13),
                    reason: 'Dental surgery recovery.', status: 'Approved'
                },
                {
                    name: 'Prof. Anita Sharma', userid: 'STF001', role: 'Staff', dept: 'CSE',
                    type: 'OD', days: 2, available: 17,
                    fromDate: fmt(3), toDate: fmt(4),
                    reason: 'IEEE Faculty Development Workshop.', status: 'Pending'
                },
                {
                    name: 'Dr. Rajesh Kumar', userid: 'HOD001', role: 'HOD', dept: 'CSE',
                    type: 'Personal', days: 2, available: 20,
                    fromDate: fmt(-20), toDate: fmt(-19),
                    reason: 'Family function.', status: 'Approved'
                },
                {
                    name: 'Dr. Rajesh Kumar', userid: 'HOD001', role: 'HOD', dept: 'CSE',
                    type: 'Emergency', days: 1, available: 18,
                    fromDate: fmt(5), toDate: fmt(5),
                    reason: 'Urgent personal travel.', status: 'Pending'
                }
            ]);
            console.log('Seeded demo leave requests.');
        }
    } catch (error) {
        console.error("Error seeding demo data:", error);
    }
};
seedDemoData();

// 1. AUTHENTICATION
app.post('/api/auth/login', async (req, res) => {
    try {
        const { role, name, userid, dept, password } = req.body;
        if (!role || !password) {
            return res.status(400).json({ success: false, message: 'Role and password are required' });
        }

        let user = null;
        if (role === 'principal') {
            if (!name || !name.trim()) {
                return res.status(400).json({ success: false, message: 'Name is required' });
            }
            user = await User.findOne({ role: 'principal', name: { $regex: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') } });
        } else {
            if (!userid || !dept) {
                return res.status(400).json({ success: false, message: 'User ID and department are required' });
            }
            user = await User.findOne({ role: role.toLowerCase(), userid: userid.trim(), dept });
        }

        if (!user) {
            return res.status(401).json({ success: false, message: 'Account not found' });
        }

        // Exact plain-text matching for seamless legacy transition
        if (user.password !== password) {
            return res.status(401).json({ success: false, message: 'Incorrect password' });
        }

        const token = jwt.sign({ id: user._id, role: user.role, userid: user.userid, dept: user.dept }, JWT_SECRET, { expiresIn: '8h' });
        
        // Convert to object and strip password before sending to client
        const userObj = user.toObject();
        userObj.id = userObj._id.toString();
        delete userObj.password;
        
        res.json({ success: true, token, user: userObj });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
});

app.post('/api/auth/change-password', async (req, res) => {
    try {
        const { role, userid, dept, oldPassword, newPassword } = req.body;
        if (role === 'principal') return res.status(403).json({ success: false, message: 'Cannot change principal password via API' });
        if (!userid || !dept || !oldPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'All password fields are required' });
        }

        const user = await User.findOne({ role: role.toLowerCase(), userid: userid.trim(), dept });
        if (!user) return res.status(404).json({ success: false, message: 'User account not found' });

        if (user.password !== oldPassword) return res.status(401).json({ success: false, message: 'Incorrect old password' });

        user.password = newPassword;
        await user.save();
        
        res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 2. USER MANAGEMENT
app.get('/api/users', authenticate, async (req, res) => {
    try {
        const users = await User.find({}, 'role name userid dept assignedStaff assignedHod -_id');
        res.json(users);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/users', authenticate, async (req, res) => {
    try {
        const { role, name, userid, dept, password, assignedStaff, assignedHod } = req.body;
        const normalizedRole = role?.toLowerCase();

        if (!normalizedRole || !name?.trim() || !userid?.trim() || !dept || !password) {
            return res.status(400).json({ success: false, message: 'All required fields must be provided.' });
        }

        const allowedCreation = { principal: 'hod', hod: 'staff', staff: 'student' };
        if (allowedCreation[req.user.role] !== normalizedRole) {
            return res.status(403).json({ success: false, message: 'Not authorized to create this role.' });
        }
        
        const existing = await User.findOne({ userid: userid.trim(), role: normalizedRole });
        if (existing) return res.status(400).json({ success: false, message: 'ID already exists mapping to this role.' });

        await User.create({
            role: normalizedRole,
            name: name.trim(),
            userid: userid.trim(),
            dept,
            password,
            assignedStaff: assignedStaff || null,
            assignedHod: assignedHod || null
        });
        
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.delete('/api/users/:role/:userid', authenticate, async (req, res) => {
    try {
        const { role, userid } = req.params;
        if (role.toLowerCase() === 'principal') {
            return res.status(403).json({ success: false, message: 'Cannot delete principal account.' });
        }
        const deleted = await User.findOneAndDelete({ role: role.toLowerCase(), userid });
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 3. LEAVE REQUESTS
app.get('/api/requests', authenticate, async (req, res) => {
    try {
        let requests = await Request.find();
        
        // Map _id to id to maintain frontend compatibility
        requests = requests.map(req => {
            const reqObj = req.toObject();
            reqObj.id = reqObj._id.toString();
            return reqObj;
        });

        res.json(requests);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/requests', authenticate, async (req, res) => {
    try {
        const { name, userid, role, dept, type, fromDate, toDate, reason } = req.body;
        if (!name || !userid || !role || !dept || !type || !fromDate || !toDate || !reason?.trim()) {
            return res.status(400).json({ success: false, message: 'All leave request fields are required.' });
        }

        const start = new Date(fromDate);
        const end = new Date(toDate);
        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
            return res.status(400).json({ success: false, message: 'Invalid date range.' });
        }
        const calculatedDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;

        const approvedLeaves = await Request.find({
            userid,
            role: { $regex: new RegExp(`^${escapeRegex(role)}$`, 'i') },
            status: 'Approved'
        });
        const takenDays = approvedLeaves.reduce((sum, r) => sum + r.days, 0);
        const remainingDays = Math.max(0, TOTAL_ANNUAL_LEAVE - takenDays);

        if (calculatedDays > remainingDays) {
            return res.status(400).json({
                success: false,
                message: `Requested ${calculatedDays} day(s) exceeds your remaining leave balance (${remainingDays} days).`
            });
        }

        await Request.create({
            name,
            userid,
            role,
            dept,
            type,
            days: calculatedDays,
            available: remainingDays,
            fromDate,
            toDate,
            reason: reason.trim()
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.put('/api/requests/:id/status', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status value.' });
        }
        if (req.user.role === 'student') {
            return res.status(403).json({ success: false, message: 'Students cannot approve or reject requests.' });
        }
        const updated = await Request.findByIdAndUpdate(id, { status }, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Leave request not found.' });
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT} (MongoDB)`);
});
