import { Model, DataTypes } from 'sequelize';

class VirtualMachine extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false
        },
        host: {
          type: DataTypes.STRING,
          allowNull: false
        },
        port: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 22
        },
        username: {
          type: DataTypes.STRING,
          allowNull: false
        },
        sshKey: {
          type: DataTypes.TEXT,
          allowNull: true
        },
        password: {
          type: DataTypes.STRING,
          allowNull: true
        },
        status: {
          type: DataTypes.ENUM('online', 'offline', 'unknown'),
          defaultValue: 'unknown'
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true
        },
        operatingSystem: {
          type: DataTypes.STRING,
          allowNull: true
        },
        lastConnection: {
          type: DataTypes.DATE,
          allowNull: true
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: 'users',
            key: 'id'
          }
        }
      },
      {
        sequelize,
        modelName: 'virtualMachine'
      }
    );
  }

  static associate() {
    this.belongsTo(this.sequelize.models.user, { foreignKey: 'userId' });
    this.hasMany(this.sequelize.models.dockerProject, { foreignKey: 'vmId' });
  }

  // Remove sensitive data when converting to JSON
  toJSON() {
    const values = { ...this.get() };
    delete values.password;
    delete values.sshKey;
    return values;
  }
}

export default VirtualMachine;
