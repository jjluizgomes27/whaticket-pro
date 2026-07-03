import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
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
import EmailMessageLabel from "./EmailMessageLabel";

@Table
class EmailLabel extends Model<EmailLabel> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @Default("#5f6368")
  @Column
  color: string;

  @ForeignKey(() => EmailLabel)
  @Column
  parentId: number;

  @BelongsTo(() => EmailLabel, "parentId")
  parent: EmailLabel;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @HasMany(() => EmailMessageLabel)
  messageLabels: EmailMessageLabel[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailLabel;
