import { Model, DataTypes } from 'sequelize';

class DockerProject extends Model {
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
        description: {
          type: DataTypes.TEXT,
          allowNull: true
        },
        path: {
          type: DataTypes.STRING,
          allowNull: false
        },
        status: {
          type: DataTypes.ENUM('running', 'stopped', 'error'),
          defaultValue: 'stopped'
        },
        vmId: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: 'virtualMachines',
            key: 'id'
          }
        },
        composeFile: {
          type: DataTypes.TEXT,
          allowNull: true
        },
        lastDeployed: {
          type: DataTypes.DATE,
          allowNull: true
        }
      },
      {
        sequelize,
        modelName: 'dockerProject'
      }
    );
  }

  static associate() {
    this.belongsTo(this.sequelize.models.virtualMachine, { foreignKey: 'vmId' });
    this.hasMany(this.sequelize.models.container, { foreignKey: 'projectId' });
  }
}

export default DockerProject;
