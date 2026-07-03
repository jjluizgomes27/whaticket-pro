import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("EmailAccounts", {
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
      email: {
        type: DataTypes.STRING,
        allowNull: false
      },
      username: {
        type: DataTypes.STRING,
        allowNull: false
      },
      password: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      imapHost: {
        type: DataTypes.STRING,
        allowNull: false
      },
      imapPort: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 993
      },
      imapSecure: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      smtpHost: {
        type: DataTypes.STRING,
        allowNull: false
      },
      smtpPort: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 465
      },
      smtpSecure: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      fromName: {
        type: DataTypes.STRING,
        allowNull: true
      },
      signature: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      syncEnabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      syncIntervalMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 5
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "DISCONNECTED"
      },
      lastError: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      lastSyncAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      lastUid: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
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

    await queryInterface.createTable("EmailMessages", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      accountId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailAccounts", key: "id" },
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
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      uid: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      messageId: {
        type: DataTypes.STRING,
        allowNull: true
      },
      threadId: {
        type: DataTypes.STRING,
        allowNull: true
      },
      mailbox: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "INBOX"
      },
      fromName: {
        type: DataTypes.STRING,
        allowNull: true
      },
      fromEmail: {
        type: DataTypes.STRING,
        allowNull: true
      },
      to: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
      },
      cc: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
      },
      bcc: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
      },
      subject: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      html: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      snippet: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      sentAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      read: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      starred: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      important: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      direction: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "inbound"
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "received"
      },
      labels: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
      },
      inReplyTo: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      references: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      rawHeaders: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {}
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

    await queryInterface.addIndex("EmailAccounts", ["companyId", "email"], {
      name: "email_accounts_company_email_idx"
    });
    await queryInterface.addIndex("EmailMessages", ["companyId", "mailbox", "sentAt"], {
      name: "email_messages_company_mailbox_sent_idx"
    });
    await queryInterface.addIndex("EmailMessages", ["accountId", "mailbox", "uid"], {
      name: "email_messages_account_mailbox_uid_uniq",
      unique: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("EmailMessages");
    await queryInterface.dropTable("EmailAccounts");
  }
};
