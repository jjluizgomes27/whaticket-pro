import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("EmailLabels", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      color: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "#5f6368"
      },
      parentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "EmailLabels", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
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
      createdAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      }
    });

    await queryInterface.createTable("EmailMessageLabels", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      emailMessageId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailMessages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      emailLabelId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailLabels", key: "id" },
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
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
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

    await queryInterface.addIndex("EmailLabels", ["companyId", "userId", "name"], {
      name: "email_labels_company_user_name_uniq",
      unique: true
    });
    await queryInterface.addIndex("EmailMessageLabels", ["companyId", "userId", "emailLabelId"], {
      name: "email_message_labels_company_user_label_idx"
    });
    await queryInterface.addIndex("EmailMessageLabels", ["emailMessageId", "emailLabelId", "userId"], {
      name: "email_message_labels_message_label_user_uniq",
      unique: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("EmailMessageLabels");
    await queryInterface.dropTable("EmailLabels");
  }
};
