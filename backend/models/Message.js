const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '消息标题'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '消息内容'
  },
  audience: {
    type: DataTypes.ENUM('all', 'student', 'teacher'),
    defaultValue: 'all',
    comment: '消息接收对象'
  },
  status: {
    type: DataTypes.ENUM('sent', 'draft'),
    defaultValue: 'sent',
    comment: '消息状态'
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false,
    comment: '发送者ID'
  }
}, {
  timestamps: true,
  tableName: 'messages',
  comment: '系统消息表'
});

// 创建关联
const User = require('./User');
Message.belongsTo(User, {
  foreignKey: 'senderId',
  as: 'sender'
});

// 用户消息关联表
const UserMessage = sequelize.define('UserMessage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  messageId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Message,
      key: 'id'
    }
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否已读'
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '阅读时间'
  }
}, {
  timestamps: true,
  tableName: 'user_messages',
  comment: '用户消息关联表'
});

// 建立多对多关联
User.belongsToMany(Message, {
  through: UserMessage,
  as: 'messages',
  foreignKey: 'userId'
});

Message.belongsToMany(User, {
  through: UserMessage,
  as: 'users',
  foreignKey: 'messageId'
});

// 添加UserMessage到Message的关联
Message.hasMany(UserMessage, {
  foreignKey: 'messageId',
  as: 'userMessages'
});

UserMessage.belongsTo(Message, {
  foreignKey: 'messageId',
  as: 'message'
});

// 添加UserMessage到User的关联
User.hasMany(UserMessage, {
  foreignKey: 'userId',
  as: 'userMessages'
});

UserMessage.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

module.exports = { Message, UserMessage };