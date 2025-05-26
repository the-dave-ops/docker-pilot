import { Model, DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';

class User extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true
        },
        email: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
          validate: {
            isEmail: true
          }
        },
        password: {
          type: DataTypes.STRING,
          allowNull: false
        },
        fullName: {
          type: DataTypes.STRING,
          allowNull: false
        },
        role: {
          type: DataTypes.ENUM('admin', 'user'),
          defaultValue: 'user'
        },
        subscriptionStatus: {
          type: DataTypes.ENUM('free', 'paying'),
          defaultValue: 'free'
        }
      },
      {
        sequelize,
        modelName: 'user',
        hooks: {
          beforeCreate: async (user) => {
            if (user.password) {
              user.password = await bcrypt.hash(user.password, 10);
            }
          },
          beforeUpdate: async (user) => {
            if (user.changed('password')) {
              user.password = await bcrypt.hash(user.password, 10);
            }
          }
        }
      }
    );
  }

  static associate() {
    this.hasMany(this.sequelize.models.virtualMachine, { foreignKey: 'userId' });
  }

  // Instance method to check password
  async checkPassword(password) {
    return await bcrypt.compare(password, this.password);
  }

  // Remove sensitive data when converting to JSON
  toJSON() {
    const values = { ...this.get() };
    delete values.password;
    return values;
  }
}

export default User;
