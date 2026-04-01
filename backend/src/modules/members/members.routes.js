const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const membersController = require('./members.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../../uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${req.user.id}-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
});

// Member routes — defined BEFORE /:id to prevent wildcard collision
router.get('/profile', authenticate, membersController.getProfile);
router.put('/profile', authenticate, membersController.updateProfile);
router.post('/profile/photo', authenticate, upload.single('photo'), membersController.uploadPhoto);

// Admin-only routes
router.get('/', authenticate, requireRole(['admin']), membersController.getAllMembers);
router.get('/pending', authenticate, requireRole(['admin']), membersController.getPendingMembers);
router.get('/:id', authenticate, requireRole(['admin']), membersController.getMemberById);
router.post('/:id/approve', authenticate, requireRole(['admin']), membersController.approveMember);
router.post('/:id/reject', authenticate, requireRole(['admin']), membersController.rejectMember);
router.post('/:id/suspend', authenticate, requireRole(['admin']), membersController.suspendMember);

module.exports = router;
