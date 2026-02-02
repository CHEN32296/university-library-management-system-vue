const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  realName: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM('student', 'teacher', 'admin'),
    allowNull: false,
    defaultValue: 'student'
  },
  studentId: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true
  },
  teacherId: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true
  },
  college: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('active', 'disabled'),
    allowNull: false,
    defaultValue: 'active'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  },
  deletedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  indexes: [
    // 为频繁查询的字段添加索引
    { name: 'idx_users_username', fields: ['username'], unique: true },
    { name: 'idx_users_email', fields: ['email'] },
    { name: 'idx_users_phone', fields: ['phone'] },
    { name: 'idx_users_role', fields: ['role'] },
    { name: 'idx_users_status', fields: ['status'] },
    { name: 'idx_users_student_id', fields: ['studentId'], unique: true },
    { name: 'idx_users_teacher_id', fields: ['teacherId'], unique: true },
    { name: 'idx_users_college', fields: ['college'] }
  ]
});

module.exports = User;