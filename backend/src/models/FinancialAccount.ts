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
  HasMany,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import FinancialTransaction from "./FinancialTransaction";

@Table
class FinancialAccount extends Model<FinancialAccount> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @AllowNull(false)
  @Default("bank")
  @Column
  type: string;

  @Column
  bankName: string;

  @Column
  accountNumber: string;

  @AllowNull(false)
  @Default(0)
  @Column(DataType.DECIMAL(14, 2))
  openingBalance: number;

  @AllowNull(false)
  @Default(true)
  @Column
  active: boolean;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => FinancialTransaction)
  transactions: FinancialTransaction[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default FinancialAccount;
