const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// 座位模型
const Seat = sequelize.define('Seat', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  seatNumber: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  floor: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  },
  room: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: '图书馆自习室'
  },
  status: {
    type: DataTypes.ENUM('available', 'reserved', 'occupied', 'maintenance'),
    allowNull: false,
    defaultValue: 'available'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'seats',
  timestamps: true
});

module.exports = Seat;