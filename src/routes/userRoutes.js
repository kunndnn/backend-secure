const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.post('/', userController.createRecord);
router.get('/search', userController.searchRecords);
router.get('/:id', userController.getRecord);
router.put('/:id', userController.updateRecord);
router.delete('/:id', userController.deleteRecord);

module.exports = router;
