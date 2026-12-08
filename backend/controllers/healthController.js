
const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');

async function getHealth(req, res) {
  try {
    const rows = await sequelize.query(
      'SELECT DATABASE() AS database_name, VERSION() AS mysql_version',
      {
        type: QueryTypes.SELECT
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Backend ket noi MySQL thanh cong',
      data: rows[0]
    });
  } catch (error) {
    console.error('Health check failed:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Khong the truy van MySQL'
    });
  }
}

module.exports = { getHealth };
