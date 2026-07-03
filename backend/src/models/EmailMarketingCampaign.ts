import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt
} from "sequelize-typescript";
import Company from "./Company";
import EmailAccount from "./EmailAccount";
import EmailMarketingRecipient from "./EmailMarketingRecipient";
import Queue from "./Queue";
import User from "./User";

@Table({ tableName: "EmailMarketingCampaigns" })
class EmailMarketingCampaign extends Model<EmailMarketingCampaign> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @AllowNull(false)
  @Column
  subject: string;

  @Column
  preheader: string;

  @Column(DataType.TEXT)
  bodyText: string;

  @AllowNull(false)
  @Default("")
  @Column(DataType.TEXT)
  html: string;

  @Column(DataType.TEXT)
  imageUrl: string;

  @Column
  imageName: string;

  @AllowNull(false)
  @Default("INATIVA")
  @Column
  status: string;

  @Column
  scheduledAt: Date;

  @Column
  startedAt: Date;

  @Column
  completedAt: Date;

  @AllowNull(false)
  @Default(120)
  @Column
  emailsPerHour: number;

  @AllowNull(false)
  @Default(true)
  @Column
  onlyActiveContacts: boolean;

  @AllowNull(false)
  @Default([])
  @Column(DataType.JSONB)
  tagIds: number[];

  @AllowNull(false)
  @Default({})
  @Column(DataType.JSONB)
  metadata: Record<string, any>;

  @AllowNull(false)
  @Default(0)
  @Column
  totalRecipients: number;

  @AllowNull(false)
  @Default(0)
  @Column
  sentCount: number;

  @AllowNull(false)
  @Default(0)
  @Column
  failedCount: number;

  @AllowNull(false)
  @Default(0)
  @Column
  skippedCount: number;

  @Column(DataType.TEXT)
  lastError: string;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => EmailAccount)
  @AllowNull(false)
  @Column
  accountId: number;

  @BelongsTo(() => EmailAccount)
  account: EmailAccount;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @ForeignKey(() => Queue)
  @Column
  queueId: number;

  @BelongsTo(() => Queue)
  queue: Queue;

  @HasMany(() => EmailMarketingRecipient)
  recipients: EmailMarketingRecipient[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailMarketingCampaign;
