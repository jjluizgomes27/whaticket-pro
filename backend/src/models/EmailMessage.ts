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
import User from "./User";
import EmailAccount from "./EmailAccount";
import EmailMessageLabel from "./EmailMessageLabel";

@Table
class EmailMessage extends Model<EmailMessage> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => EmailAccount)
  @AllowNull(false)
  @Column
  accountId: number;

  @BelongsTo(() => EmailAccount)
  account: EmailAccount;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @HasMany(() => EmailMessageLabel)
  messageLabels: EmailMessageLabel[];

  @Column
  uid: number;

  @Column
  messageId: string;

  @Column
  threadId: string;

  @Default("INBOX")
  @Column
  mailbox: string;

  @Column
  fromName: string;

  @Column
  fromEmail: string;

  @Default([])
  @Column(DataType.JSONB)
  to: Array<{ name?: string; address: string }>;

  @Default([])
  @Column(DataType.JSONB)
  cc: Array<{ name?: string; address: string }>;

  @Default([])
  @Column(DataType.JSONB)
  bcc: Array<{ name?: string; address: string }>;

  @AllowNull(false)
  @Default("")
  @Column(DataType.TEXT)
  subject: string;

  @Default("")
  @Column(DataType.TEXT)
  text: string;

  @Default("")
  @Column(DataType.TEXT)
  html: string;

  @Default("")
  @Column(DataType.TEXT)
  snippet: string;

  @Column
  sentAt: Date;

  @Default(false)
  @Column
  read: boolean;

  @Default(false)
  @Column
  starred: boolean;

  @Default(false)
  @Column
  important: boolean;

  @Default("inbound")
  @Column
  direction: string;

  @Default("received")
  @Column
  status: string;

  @Default([])
  @Column(DataType.JSONB)
  labels: string[];

  @Column(DataType.TEXT)
  inReplyTo: string;

  @Column(DataType.TEXT)
  references: string;

  @Default({})
  @Column(DataType.JSONB)
  rawHeaders: Record<string, string>;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailMessage;
