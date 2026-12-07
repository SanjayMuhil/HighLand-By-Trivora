import { Router } from 'express';
import { getKolkataDateString, getUpcomingWeekendRange } from '../lib/dates';
import { getPropertySettings } from '../lib/settings';

const router = Router();

router.get('/settings-public', async (_req, res, next) => {
  try {
    const settings = await getPropertySettings();
    res.json({
      propertyName: settings.propertyName,
      brandName: settings.brandName,
      address: settings.address,
      altAddress: settings.altAddress,
      email: settings.email,
      bookingsPhone: settings.bookingsPhone,
      otherPhone: settings.otherPhone,
      whatsappNumber: settings.whatsappNumber,
      googleMapsUrl: settings.googleMapsUrl,
      upiId: settings.upiId,
      gstin: settings.gstin,
      gstLowSlabMaxInr: settings.gstLowSlabMaxInr,
      gstLowPct: settings.gstLowPct,
      gstHighPct: settings.gstHighPct,
      holdMinutes: settings.holdMinutes,
      payNowPercent: settings.payNowPercent,
      weekendDealPercent: settings.weekendDealPercent,
      showOriginalPrice: settings.showOriginalPrice,
      serverDates: {
        todayKolkata: getKolkataDateString(),
        upcomingWeekend: getUpcomingWeekendRange(),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
