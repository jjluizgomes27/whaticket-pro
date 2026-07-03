import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt
} from "sequelize-typescript";
import Company from "./Company";
import Contact from "./Contact";
import EmailMarketingCampaign from "./EmailMarketingCampaign";
import EmailMessage from "./EmailMessage";

@Table({ tableName: "EmailMarketingRecipients" })
class EmailMarketingRecipient extends Model<EmailMarketingRecipient> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  email: string;

  @Column
  name: string;

  @AllowNull(false)
  @Default("pending")
  @Column
  status: string;

  @AllowNull(false)
  @Default(0)
  @Column
  attempts: number;

  @Column(DataType.TEXT)
  lastError: string;

  @Column
  sentAt: Date;

  @Column
  processedAt: Date;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => EmailMarketingCampaign)
  @AllowNull(false)
  @Column
  campaignId: number;

  @BelongsTo(() => EmailMarketingCampaign)
  campaign: EmailMarketingCampaign;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => EmailMessage)
  @Column
  emailMessageId: number;

  @BelongsTo(() => EmailMessage)
  emailMessage: EmailMessage;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailMarketingRecipient;
