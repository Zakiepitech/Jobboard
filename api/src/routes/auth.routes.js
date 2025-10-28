const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { authRequired } = require('../middleware/auth');

// on accepte /signup ET /register (mappés sur la même action)
router.post('/signup',   ctrl.signup);
router.post('/register', ctrl.signup);
router.post('/register-company', ctrl.registerCompany);

router.post('/login',  ctrl.login);
router.post('/logout', ctrl.logout);

router.get('/me', authRequired, ctrl.me);
router.patch('/me', authRequired, ctrl.updateMe);

module.exports = router;

