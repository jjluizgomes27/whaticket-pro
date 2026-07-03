import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  BelongsToMany,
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
import Queue from "./Queue";
import User from "./User";
import EmailAccountQueue from "./EmailAccountQueue";
import EmailAccountUser from "./EmailAccountUser";
import EmailMessage from "./EmailMessage";

@Table
class EmailAccount extends Model<EmailAccount> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @AllowNull(false)
  @Column
  email: string;

  @AllowNull(false)
  @Column
  username: string;

  @AllowNull(false)
  @Column(DataType.TEXT)
  password: string;

  @AllowNull(false)
  @Column
  imapHost: string;

  @Default(993)
  @Column
  imapPort: number;

  @Default(true)
  @Column
  imapSecure: boolean;

  @AllowNull(false)
  @Column
  smtpHost: string;

  @Default(465)
  @Column
  smtpPort: number;

  @Default(true)
  @Column
  smtpSecure: boolean;

  @Column
  fromName: string;

  @Default("")
  @Column(DataType.TEXT)
  signature: string;

  @Default(true)
  @Column
  syncEnabled: boolean;

  @Default(5)
  @Column
  syncIntervalMinutes: number;

  @Default("DISCONNECTED")
  @Column
  status: string;

  @Column(DataType.TEXT)
  lastError: string;

  @Column
  lastSyncAt: Date;

  @Default(0)
  @Column
  lastUid: number;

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

  @BelongsToMany(() => User, () => EmailAccountUser)
  users: Array<User & { EmailAccountUser: EmailAccountUser }>;

  @BelongsToMany(() => Queue, () => EmailAccountQueue)
  queues: Array<Queue & { EmailAccountQueue: EmailAccountQueue }>;

  @HasMany(() => EmailMessage)
  messages: EmailMessage[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailAccount;
