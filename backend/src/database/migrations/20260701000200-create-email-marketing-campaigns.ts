import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("EmailMarketingCampaigns", {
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
      subject: {
        type: DataTypes.STRING,
        allowNull: false
      },
      preheader: {
        type: DataTypes.STRING,
        allowNull: true
      },
      bodyText: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      html: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ""
      },
      imageUrl: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      imageName: {
        type: DataTypes.STRING,
        allowNull: true
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "INATIVA"
      },
      scheduledAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      startedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      completedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      emailsPerHour: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 120
      },
      onlyActiveContacts: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      tagIds: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {}
      },
      totalRecipients: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      sentCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      failedCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      skippedCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      lastError: {
        type: DataTypes.TEXT,
        allowNull: true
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
        allowNull: false,
        references: { model: "EmailAccounts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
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
      createdAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE(6),
        allowNull: false
      }
    });

    await queryInterface.createTable("EmailMarketingRecipients", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending"
      },
      attempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      lastError: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      sentAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      processedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      campaignId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "EmailMarketingCampaigns", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      contactId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },
      emailMessageId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: "EmailMessages", key: "id" },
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

    await queryInterface.addIndex("EmailMarketingCampaigns", ["companyId", "status", "scheduledAt"], {
      name: "email_marketing_campaigns_company_status_schedule_idx"
    });
    await queryInterface.addIndex("EmailMarketingCampaigns", ["companyId", "userId"], {
      name: "email_marketing_campaigns_company_user_idx"
    });
    await queryInterface.addIndex("EmailMarketingCampaigns", ["companyId", "queueId"], {
      name: "email_marketing_campaigns_company_queue_idx"
    });
    await queryInterface.addIndex("EmailMarketingRecipients", ["campaignId", "status"], {
      name: "email_marketing_recipients_campaign_status_idx"
    });
    await queryInterface.addIndex("EmailMarketingRecipients", ["campaignId", "email"], {
      name: "email_marketing_recipients_campaign_email_idx",
      unique: true
    });
    await queryInterface.addIndex("EmailMarketingRecipients", ["companyId", "sentAt"], {
      name: "email_marketing_recipients_company_sent_idx"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("EmailMarketingRecipients");
    await queryInterface.dropTable("EmailMarketingCampaigns");
  }
};
