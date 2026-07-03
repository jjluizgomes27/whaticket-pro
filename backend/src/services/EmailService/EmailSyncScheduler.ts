import logger from "../../utils/logger";
import { syncAllDueAccounts } from "./EmailService";

let started = false;

export const startEmailSyncScheduler = (): void => {
  if (started) return;
  started = true;

  const run = async () => {
    try {
      await syncAllDueAccounts();
    } catch (err: any) {
      logger.warn(`[EmailSyncScheduler] ${err?.message || err}`);
    }
  };

  setTimeout(run, 15000);
  setInterval(run, 60000);
};
