const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const Complaint = require('../models/Complaint');
const User = require('../models/User');

const router = express.Router();

// Authentication middleware
const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required'
      });
    }

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    });
  }
};

// Role middleware
const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You are not authorized to perform this action'
      });
    }

    next();
  };
};

// Upload directory
const uploadDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      '-' +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname).toLowerCase();

    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// Create complaint - Citizen
router.post(
  '/',
  protect,
  allowRoles('citizen'),
  upload.single('image'),
  async (req, res) => {
    try {
      const {
        title,
        description,
        category,
        location
      } = req.body;

      if (!title || !description || !category || !location) {
        return res.status(400).json({
          message: 'Please fill in all required fields'
        });
      }

      const complaint = await Complaint.create({
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
        image: req.file ? `/uploads/${req.file.filename}` : '',
        reportedBy: req.user.id
      });

      const populatedComplaint = await Complaint.findById(
        complaint._id
      ).populate('reportedBy', 'name email');

      res.status(201).json({
        message: 'Complaint submitted successfully',
        complaint: populatedComplaint
      });
    } catch (error) {
      console.error('Create complaint error:', error);

      res.status(500).json({
        message: 'Failed to submit complaint'
      });
    }
  }
);

// Get complaints submitted by logged-in citizen
router.get('/my', protect, async (req, res) => {
  try {
    const complaints = await Complaint.find({
      reportedBy: req.user.id
    })
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    res.json(complaints);
  } catch (error) {
    console.error('Fetch my complaints error:', error);

    res.status(500).json({
      message: 'Failed to fetch complaints'
    });
  }
});

// Get all complaints - Admin
router.get(
  '/all',
  protect,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const complaints = await Complaint.find()
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 });

      res.json(complaints);
    } catch (error) {
      console.error('Fetch all complaints error:', error);

      res.status(500).json({
        message: 'Failed to fetch complaints'
      });
    }
  }
);

// Create worker - Admin
router.post(
  '/workers',
  protect,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({
          message: 'Please provide name, email and password'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          message: 'Password must be at least 6 characters long'
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail
      });

      if (existingUser) {
        return res.status(409).json({
          message: 'Email is already registered'
        });
      }

      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);

      const worker = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: 'worker'
      });

      res.status(201).json({
        message: 'Worker created successfully',
        worker: {
          id: worker._id,
          name: worker.name,
          email: worker.email,
          role: worker.role
        }
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: 'Email is already registered'
        });
      }

      console.error('Create worker error:', error);

      res.status(500).json({
        message: 'Failed to create worker'
      });
    }
  }
);

// Get all workers - Admin
router.get(
  '/workers',
  protect,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const workers = await User.find({
        role: 'worker'
      }).select('-password').sort({ createdAt: -1 });

      res.json(workers);
    } catch (error) {
      console.error('Fetch workers error:', error);

      res.status(500).json({
        message: 'Failed to fetch workers'
      });
    }
  }
);

// Assign complaint to worker - Admin
router.put(
  '/:id/assign',
  protect,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const { workerId } = req.body;

      if (!workerId) {
        return res.status(400).json({
          message: 'Please select a worker'
        });
      }

      const worker = await User.findOne({
        _id: workerId,
        role: 'worker'
      });

      if (!worker) {
        return res.status(404).json({
          message: 'Worker not found'
        });
      }

      const complaint = await Complaint.findById(req.params.id);

      if (!complaint) {
        return res.status(404).json({
          message: 'Complaint not found'
        });
      }

      if (complaint.status === 'Resolved') {
        return res.status(400).json({
          message: 'Resolved complaints cannot be assigned'
        });
      }

      complaint.assignedTo = worker._id;
      complaint.status = 'Assigned';

      await complaint.save();

      const updatedComplaint = await Complaint.findById(
        complaint._id
      )
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name email');

      res.json({
        message: 'Complaint assigned successfully',
        complaint: updatedComplaint
      });
    } catch (error) {
      console.error('Assign complaint error:', error);

      res.status(500).json({
        message: 'Failed to assign complaint'
      });
    }
  }
);

// Get complaints assigned to logged-in worker
router.get(
  '/worker/my',
  protect,
  allowRoles('worker'),
  async (req, res) => {
    try {
      const complaints = await Complaint.find({
        assignedTo: req.user.id
      })
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 });

      res.json(complaints);
    } catch (error) {
      console.error('Fetch assigned complaints error:', error);

      res.status(500).json({
        message: 'Failed to fetch assigned complaints'
      });
    }
  }
);

// Update complaint status - Assigned worker
router.put(
  '/:id/status',
  protect,
  allowRoles('worker'),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!['In Progress', 'Resolved'].includes(status)) {
        return res.status(400).json({
          message: 'Invalid complaint status'
        });
      }

      const complaint = await Complaint.findOne({
        _id: req.params.id,
        assignedTo: req.user.id
      });

      if (!complaint) {
        return res.status(404).json({
          message: 'Assigned complaint not found'
        });
      }

      complaint.status = status;

      await complaint.save();

      const updatedComplaint = await Complaint.findById(
        complaint._id
      )
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name email');

      res.json({
        message: 'Complaint status updated successfully',
        complaint: updatedComplaint
      });
    } catch (error) {
      console.error('Update complaint status error:', error);

      res.status(500).json({
        message: 'Failed to update complaint status'
      });
    }
  }
);

// Handle upload errors
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      message:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'Image size must be less than 5MB'
          : error.message
    });
  }

  if (error.message === 'Only image files are allowed') {
    return res.status(400).json({
      message: error.message
    });
  }

  next(error);
});

module.exports = router;