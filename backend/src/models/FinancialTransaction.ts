import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Default,
  ForeignKey,
  BelongsTo,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import Contact from "./Contact";
import Queue from "./Queue";
import User from "./User";
import FinancialAccount from "./FinancialAccount";
import FinancialCategory from "./FinancialCategory";

@Table
class FinancialTransaction extends Model<FinancialTransaction> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  type: string;

  @AllowNull(false)
  @Default("pending")
  @Column
  status: string;

  @AllowNull(false)
  @Column
  title: string;

  @Column(DataType.TEXT)
  description: string;

  @AllowNull(false)
  @Column(DataType.DECIMAL(14, 2))
  amount: number;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  dueDate: string;

  @Column(DataType.DATEONLY)
  paymentDate: string;

  @AllowNull(false)
  @Default("none")
  @Column
  recurrence: string;

  @AllowNull(false)
  @Default("other")
  @Column
  origin: string;

  @Column
  documentNumber: string;

  @AllowNull(false)
  @Default("financial")
  @Column
  channel: string;

  @AllowNull(false)
  @Default({})
  @Column(DataType.JSONB)
  metadata: Record<string, unknown>;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => FinancialAccount)
  @Column
  accountId: number;

  @BelongsTo(() => FinancialAccount)
  account: FinancialAccount;

  @ForeignKey(() => FinancialCategory)
  @Column
  categoryId: number;

  @BelongsTo(() => FinancialCategory)
  category: FinancialCategory;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Queue)
  @Column
  queueId: number;

  @BelongsTo(() => Queue)
  queue: Queue;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @ForeignKey(() => User)
  @Column
  createdById: number;

  @BelongsTo(() => User, "createdById")
  createdBy: User;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default FinancialTransaction;
