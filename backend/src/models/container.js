import { Model, DataTypes } from 'sequelize';

class Container extends Model {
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
        dockerId: {
          type: DataTypes.STRING,
          allowNull: true
        },
        image: {
          type: DataTypes.STRING,
          allowNull: false
        },
        status: {
          type: DataTypes.ENUM('running', 'stopped', 'restarting', 'paused', 'exited', 'dead', 'error'),
          defaultValue: 'stopped'
        },
        status_details: {
          type: DataTypes.STRING,
          allowNull: true
        },
        ports: {
          type: DataTypes.JSON,
          allowNull: true
        },
        projectId: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: 'dockerProjects',
            key: 'id'
          }
        },
        created: {
          type: DataTypes.DATE,
          allowNull: true
        },
        lastStarted: {
          type: DataTypes.DATE,
          allowNull: true
        }
      },
      {
        sequelize,
        modelName: 'container'
      }
    );
  }

  static associate() {
    this.belongsTo(this.sequelize.models.dockerProject, { foreignKey: 'projectId' });
    this.hasMany(this.sequelize.models.envVariable, { foreignKey: 'containerId' });
  }
}

export default Container;
