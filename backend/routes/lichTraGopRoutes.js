'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/authMiddleware');
const controller = require('../controllers/lichTraGopController');

const router = express.Router();

router.use(requireAuth);
router.use(requireRole('admin', 'khach_hang'));

router.get('/hop-dong/:ma_hop_dong', controller.getByContract);

module.exports = router;
