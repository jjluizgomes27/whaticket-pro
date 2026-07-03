import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt
} from "sequelize-typescript";
import Company from "./Company";
import EmailAccount from "./EmailAccount";
import Queue from "./Queue";

@Table
class EmailAccountQueue extends Model<EmailAccountQueue> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => EmailAccount)
  @AllowNull(false)
  @Column
  emailAccountId: number;

  @BelongsTo(() => EmailAccount)
  emailAccount: EmailAccount;

  @ForeignKey(() => Queue)
  @AllowNull(false)
  @Column
  queueId: number;

  @BelongsTo(() => Queue)
  queue: Queue;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailAccountQueue;
