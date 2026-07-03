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
import User from "./User";
import EmailMessage from "./EmailMessage";
import EmailLabel from "./EmailLabel";

@Table
class EmailMessageLabel extends Model<EmailMessageLabel> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => EmailMessage)
  @AllowNull(false)
  @Column
  emailMessageId: number;

  @BelongsTo(() => EmailMessage)
  emailMessage: EmailMessage;

  @ForeignKey(() => EmailLabel)
  @AllowNull(false)
  @Column
  emailLabelId: number;

  @BelongsTo(() => EmailLabel)
  label: EmailLabel;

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

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default EmailMessageLabel;
