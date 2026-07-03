import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("FinancialAccounts", {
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
      type: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "bank"
      },
      bankName: {
        type: DataTypes.STRING,
        allowNull: true
      },
      accountNumber: {
        type: DataTypes.STRING,
        allowNull: true
      },
      openingBalance: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0
      },
      active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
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

    await queryInterface.createTable("FinancialCategories", {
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
      type: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "expense"
      },
      color: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "#607d8b"
      },
      active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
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

    await queryInterface.createTable("FinancialTransactions", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending"
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false
      },
      dueDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      paymentDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
      },
      recurrence: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "none"
      },
      origin: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "other"
      },
      documentNumber: {
        type: DataTypes.STRING,
        allowNull: true
      },
      channel: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "financial"
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {}
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      accountId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "FinancialAccounts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "FinancialCategories", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      contactId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      queueId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Queues", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      createdById: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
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

    await queryInterface.addIndex("FinancialAccounts", ["companyId", "active"], {
      name: "financial_accounts_company_active_idx"
    });
    await queryInterface.addIndex("FinancialCategories", ["companyId", "type", "active"], {
      name: "financial_categories_company_type_active_idx"
    });
    await queryInterface.addIndex("FinancialTransactions", ["companyId", "type", "status", "dueDate"], {
      name: "financial_transactions_company_type_status_due_idx"
    });
    await queryInterface.addIndex("FinancialTransactions", ["companyId", "queueId"], {
      name: "financial_transactions_company_queue_idx"
    });
    await queryInterface.addIndex("FinancialTransactions", ["companyId", "userId"], {
      name: "financial_transactions_company_user_idx"
    });
    await queryInterface.addIndex("FinancialTransactions", ["companyId", "contactId"], {
      name: "financial_transactions_company_contact_idx"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("FinancialTransactions");
    await queryInterface.dropTable("FinancialCategories");
    await queryInterface.dropTable("FinancialAccounts");
  }
};
