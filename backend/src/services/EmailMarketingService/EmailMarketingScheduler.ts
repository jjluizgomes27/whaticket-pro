import logger from "../../utils/logger";
import { processDueEmailMarketingCampaigns } from "./EmailMarketingService";

let started = false;

export const startEmailMarketingScheduler = (): void => {
  if (started) return;
  started = true;

  const run = async () => {
    try {
      await processDueEmailMarketingCampaigns();
    } catch (err: any) {
      logger.warn(`[EmailMarketingScheduler] ${err?.message || err}`);
    }
  };

  setTimeout(run, 20000);
  setInterval(run, 60000);
};
