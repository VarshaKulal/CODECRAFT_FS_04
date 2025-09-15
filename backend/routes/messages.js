const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const verifyToken = require('../middleware/verifyToken');

// Get messages in a room (last 100)
router.get('/room/:roomId', verifyToken, async (req, res) => {
  const { roomId } = req.params;
  const messages = await Message.find({ room: roomId })
    .sort({ createdAt: 1 })
    .limit(100)
    .populate('sender', 'username');
  res.json(messages);
});

// Get private messages between logged user and other user
router.get('/private/:otherUserId', verifyToken, async (req, res) => {
  const me = req.user.id;
  const other = req.params.otherUserId;
  const messages = await Message.find({
    isPrivate: true,
    $or: [
      { sender: me, to: other },
      { sender: other, to: me }
    ]
  }).sort({ createdAt: 1 }).limit(200).populate('sender', 'username');
  res.json(messages);
});

module.exports = router;
