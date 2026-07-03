import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("EmailAccountUsers", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      emailAccountId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailAccounts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      createdAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      }
    });

    await queryInterface.createTable("EmailAccountQueues", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      emailAccountId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailAccounts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      queueId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Queues", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      createdAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      }
    });

    await queryInterface.addIndex("EmailAccountUsers", ["emailAccountId", "userId"], {
      name: "email_account_users_account_user_uniq",
      unique: true
    });
    await queryInterface.addIndex("EmailAccountUsers", ["companyId", "userId"], {
      name: "email_account_users_company_user_idx"
    });
    await queryInterface.addIndex("EmailAccountQueues", ["emailAccountId", "queueId"], {
      name: "email_account_queues_account_queue_uniq",
      unique: true
    });
    await queryInterface.addIndex("EmailAccountQueues", ["companyId", "queueId"], {
      name: "email_account_queues_company_queue_idx"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("EmailAccountQueues");
    await queryInterface.dropTable("EmailAccountUsers");
  }
};
