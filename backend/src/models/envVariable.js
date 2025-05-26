import { Model, DataTypes } from 'sequelize';

class EnvVariable extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true
        },
        key: {
          type: DataTypes.STRING,
          allowNull: false
        },
        value: {
          type: DataTypes.STRING,
          allowNull: false
        },
        containerId: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: 'containers',
            key: 'id'
          }
        },
        isSecret: {
          type: DataTypes.BOOLEAN,
          defaultValue: false
        }
      },
      {
        sequelize,
        modelName: 'envVariable'
      }
    );
  }

  static associate() {
    this.belongsTo(this.sequelize.models.container, { foreignKey: 'containerId' });
  }

  // Remove sensitive data when converting to JSON if marked as secret
  toJSON() {
    const values = { ...this.get() };
    if (this.isSecret) {
      values.value = '********';
    }
    return values;
  }
}

export default EnvVariable;
