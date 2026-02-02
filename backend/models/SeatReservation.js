const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');
const Seat = require('./Seat');

// 座位预约模型
const SeatReservation = sequelize.define('SeatReservation', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  seatId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Seat,
      key: 'id'
    }
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  timeSlot: {
    type: DataTypes.ENUM('morning', 'afternoon', 'evening'),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'used', 'canceled', 'expired'),
    allowNull: false,
    defaultValue: 'pending'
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
  tableName: 'seatReservations',
  timestamps: true
});

// 定义关联关系
User.hasMany(SeatReservation, { foreignKey: 'userId' });
SeatReservation.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Seat.hasMany(SeatReservation, { foreignKey: 'seatId' });
SeatReservation.belongsTo(Seat, { foreignKey: 'seatId', as: 'seat' });

module.exports = SeatReservation;