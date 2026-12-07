import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';
import { DEFAULT_PROPERTY_SETTINGS } from '../src/config/siteConfig';
import { addDaysIso, getKolkataDateString, parseIsoDate } from '../src/lib/dates';
import { calculateServerStayPrice } from '../src/lib/pricing';

const prisma = new PrismaClient();

const FOLDER_IMAGES = [
  '/images/IMG_1504.JPG',
  '/images/IMG_1008.jpg',
  '/images/IMG_1009.jpg',
  '/images/IMG_1010.jpg',
  '/images/IMG_1214.JPG',
  '/images/IMG_1249.JPG',
  '/images/IMG_1273.JPG',
  '/images/IMG_1276.JPG',
  '/images/IMG_1280.JPG',
  '/images/IMG_1286.JPG',
  '/images/IMG_1310.JPG',
  '/images/IMG_1312.JPG',
  '/images/IMG_1317.JPG',
  '/images/IMG_1324.JPG',
  '/images/IMG_1344.JPG',
  '/images/IMG_1355.JPG',
  '/images/IMG_1376.JPG',
  '/images/IMG_1387.JPG',
  '/images/IMG_1404.JPG',
  '/images/IMG_1417.JPG',
  '/images/IMG_1422.JPG',
  '/images/IMG_1433.JPG',
  '/images/IMG_1439.JPG',
  '/images/IMG_1442.JPG',
  '/images/IMG_1449.JPG',
  '/images/IMG_1466.JPG',
  '/images/IMG_1470.JPG',
  '/images/IMG_1473.JPG',
  '/images/IMG_1485.JPG',
  '/images/IMG_1486.JPG',
  '/images/IMG_1489.JPG',
  '/images/IMG_1494.JPG',
  '/images/IMG_1503.JPG',
  '/images/IMG_1506.JPG',
  '/images/IMG_1507.JPG',
  '/images/IMG_1509.JPG',
  '/images/IMG_1520.JPG',
  '/images/IMG_1524.JPG',
  '/images/IMG_1528.JPG',
  '/images/IMG_1555.JPG',
  '/images/IMG_1558.JPG',
  '/images/IMG_1563.JPG',
  '/images/IMG_1564.JPG',
];

const ROOM_SEED = [
  {
    slug: 'standard-garden-view',
    name: 'Standard Garden View',
    sizeMetricLabel: '12 m²',
    sizeSqFtLabel: '129 ft²',
    sizeLabel: '12 m² / 129 ft²',
    bedType: '1 Double / King Bed',
    breakfastInr: 3131,
    roomOnlyInr: 3266,
    images: FOLDER_IMAGES.slice(1, 7),
  },
  {
    slug: 'superior-garden-view',
    name: 'Superior Garden View',
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 Queen / King Bed',
    breakfastInr: 3480,
    roomOnlyInr: 3654,
    images: FOLDER_IMAGES.slice(7, 13),
  },
  {
    slug: 'deluxe',
    name: 'Deluxe',
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 King Bed',
    breakfastInr: 3691,
    roomOnlyInr: 3875,
    images: FOLDER_IMAGES.slice(13, 19),
  },
  {
    slug: 'club-king-bed',
    name: 'Club King Bed',
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 Club King Bed',
    breakfastInr: 4007,
    roomOnlyInr: 4208,
    images: FOLDER_IMAGES.slice(19, 25),
  },
  {
    slug: 'superior-mountain-view',
    name: 'Superior Mountain View',
    sizeMetricLabel: '12 to 13 m²',
    sizeSqFtLabel: '129 to 140 ft²',
    sizeLabel: '12 to 13 m² / 129 to 140 ft²',
    bedType: '1 King / Queen Bed',
    breakfastInr: 4007,
    roomOnlyInr: 4208,
    images: FOLDER_IMAGES.slice(25, 31),
  },
];

async function main() {
  console.info('Seeding HighLand By Trivora (HIGH GUESTHOUSE, Munnar)...');

  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.creditNote.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.roomBlock.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.review.deleteMany();
  await prisma.ratePlan.deleteMany();
  await prisma.roomImage.deleteMany();
  await prisma.room.deleteMany();
  await prisma.propertyImage.deleteMany();
  await prisma.property.deleteMany();
  await prisma.helpArticle.deleteMany();
  await prisma.helpCategory.deleteMany();
  await prisma.user.deleteMany();
  await prisma.siteSetting.deleteMany();

  // 1. Settings
  await prisma.siteSetting.create({
    data: {
      key: 'high_guesthouse_settings',
      valueJson: DEFAULT_PROPERTY_SETTINGS as unknown as Prisma.InputJsonValue,
    },
  });

  // 2. Admin account from env + 3 Demo customers
  const adminHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
  const demoHash = await bcrypt.hash('DemoUser@123', 10);

  const [adminUser, demoUser1, demoUser2, demoUser3] = await Promise.all([
    prisma.user.create({
      data: {
        email: env.ADMIN_EMAIL.toLowerCase(),
        name: 'Trivora Admin',
        phone: '9498497100',
        passwordHash: adminHash,
        role: 'ADMIN',
        isDemo: false,
      },
    }),
    prisma.user.create({
      data: {
        email: 'aarav.demo@example.in',
        name: 'Aarav Menon (Demo)',
        phone: '+91 98450 11223',
        address: 'Kochi, Kerala',
        passwordHash: demoHash,
        role: 'USER',
        isDemo: true,
        notes: 'Demo customer account — safe to delete via Admin or CLI.',
      },
    }),
    prisma.user.create({
      data: {
        email: 'priya.demo@example.in',
        name: 'Priya Nair (Demo)',
        phone: '+91 98450 22334',
        address: 'Bengaluru, Karnataka',
        passwordHash: demoHash,
        role: 'USER',
        isDemo: true,
        notes: 'Demo customer account.',
      },
    }),
    prisma.user.create({
      data: {
        email: 'vikram.demo@example.in',
        name: 'Vikram Iyer (Demo)',
        phone: '+91 98450 33445',
        address: 'Chennai, Tamil Nadu',
        passwordHash: demoHash,
        role: 'USER',
        isDemo: true,
        notes: 'Demo customer account.',
      },
    }),
  ]);

  // 3. Single Property: HIGH GUESTHOUSE
  const property = await prisma.property.create({
    data: {
      slug: 'high-guesthouse',
      name: 'HIGH GUESTHOUSE',
      typeLabel: 'Guest house',
      roomCategoryLabel: 'Farm stay',
      locationLabel: 'Mankulam, Munnar, Kerala',
      address: DEFAULT_PROPERTY_SETTINGS.address,
      altAddress: DEFAULT_PROPERTY_SETTINGS.altAddress,
      email: DEFAULT_PROPERTY_SETTINGS.email,
      bookingsPhone: DEFAULT_PROPERTY_SETTINGS.bookingsPhone,
      otherPhone: DEFAULT_PROPERTY_SETTINGS.otherPhone,
      whatsappNumber: DEFAULT_PROPERTY_SETTINGS.whatsappNumber,
      googleMapsUrl: DEFAULT_PROPERTY_SETTINGS.googleMapsUrl,
      shortDescription:
        'Located in Virijapara, Mankulam (Bison Valley, Munnar), HIGH GUESTHOUSE offers 5 private air-conditioned farm stay room types with free Wi-Fi, 24-hour front desk, on-site dining, airport transfer support, and car parking.',
      longDescription:
        'Set along the verdant hills of Virijapara, Mankulam in Munnar, Idukki District, HIGH GUESTHOUSE welcomes travelers to a calm, locally hosted Kerala retreat close to Viripara Waterfall (7.8 km), Valara Waterfalls (11.9 km), and Cheeyappara Waterfalls (12.1 km). Every stay includes air conditioning, free in-room Wi-Fi, 1 bedroom/studio with an attached shower bathroom, and on-site parking.',
      badge: 'Guest house',
      starRating: 4,
      rating: 9.0,
      reviewCount: 66,
      highlights: [
        { title: 'Airport transfer', subtitle: 'Additional charges may apply; to request contact the property.' },
        { title: 'Front desk [24-hour]', subtitle: '24-hour front desk support.' },
        { title: 'Air conditioning', subtitle: 'Climate-controlled rooms.' },
        { title: 'Nightclub', subtitle: 'On-site evening social lounge.' },
        { title: 'Smoking area', subtitle: 'Designated outdoor smoking area.' },
      ],
      facilities: [
        'Car park [on-site]',
        'Front desk [24-hour]',
        'Restaurants',
        'Airport transfer',
        'Pets allowed',
        'Nightclub',
        'Smoking area',
        'Facilities for disabled guests',
        'Air conditioning',
        'Free Wi-Fi in rooms',
      ],
      amenityGroups: {
        relax: ['Nightclub'],
        dining: ['Restaurants'],
        services: ['Facilities for disabled guests', 'Smoking area'],
        access: ['Front desk [24-hour]', 'Pets allowed'],
        gettingAround: ['Airport transfer', 'Car park [on-site]'],
        internet: ['Free Wi-Fi (in rooms)'],
      },
      closestLandmarks: [
        { name: 'Viripara Waterfall', distance: '7.8 km' },
        { name: 'Valara Waterfalls', distance: '11.9 km' },
        { name: 'Cheeyappara Waterfalls', distance: '12.1 km' },
        { name: 'Meridian Hospital', distance: '13.2 km' },
        { name: 'Kurians Hospital', distance: '13.3 km' },
      ],
      airports: [
        { name: 'Cochin International Airport (COK)', distance: '56.8 km' },
        { name: 'Coimbatore International Airport (CJB)', distance: '101.4 km' },
      ],
      publicTransport: [{ name: 'Town Bus Station', distance: '17.0 km' }],
      hospitals: [{ name: 'Meridian Hospital', distance: '13.2 km' }],
      distanceFootnote:
        'Distances shown are straight-line distances on the map. Actual travel distances may vary.',
      policies: {
        checkIn: 'From 12:00 PM until 11:00 PM',
        checkOut: 'Until 11:00 AM',
        groupRule: 'When booking more than 5 rooms, different policies and additional supplements may apply.',
        extraBeds: 'Extra beds, if available, depend on the room chosen; please ask the property.',
        announcement:
          'Please note that any changes in tax structure due to government policies will result in revised taxes, which will be applicable to all reservations and will be charged additionally during check out.',
      },
    },
  });

  await prisma.propertyImage.createMany({
    data: FOLDER_IMAGES.map((url, idx) => ({
      propertyId: property.id,
      url,
      alt: `HIGH GUESTHOUSE Munnar photo ${idx + 1}`,
      categoryTag: idx === 0 ? 'Exterior' : idx % 2 === 0 ? 'Rooms' : 'Views',
      sortOrder: idx,
    })),
  });

  // 4. Exact 5 Room Types with 2 Rate Plans each
  const createdRooms = [];
  for (let i = 0; i < ROOM_SEED.length; i += 1) {
    const r = ROOM_SEED[i];
    const room = await prisma.room.create({
      data: {
        propertyId: property.id,
        slug: r.slug,
        name: r.name,
        roomTypeLabel: 'Farm stay',
        sizeMetricLabel: r.sizeMetricLabel,
        sizeSqFtLabel: r.sizeSqFtLabel,
        sizeLabel: r.sizeLabel,
        bedType: r.bedType,
        roomCount: 1,
        bedCount: 1,
        bathroomCount: 1,
        maxSleeps: 2,
        inventory: 1,
        description: `${r.name} (${r.sizeLabel}) — 1 bedroom/studio, 1 bathroom with shower, free Wi-Fi, air conditioning, and on-site parking for up to 2 adults.`,
        amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', '1 bathroom with shower'],
        sortOrder: i,
      },
    });

    await prisma.roomImage.createMany({
      data: r.images.map((url, imgIdx) => ({
        roomId: room.id,
        url,
        alt: `HIGH GUESTHOUSE ${r.name} room, Munnar`,
        sortOrder: imgIdx,
      })),
    });

    const [breakfastPlan, roomOnlyPlan] = await Promise.all([
      prisma.ratePlan.create({
        data: {
          roomId: room.id,
          code: 'breakfast',
          name: 'Breakfast included',
          weekdayPriceInr: r.breakfastInr,
          weekendPriceInr: r.breakfastInr,
          cancellationPolicy: 'Non-refundable, pay now',
          isRefundable: false,
          sortOrder: 0,
        },
      }),
      prisma.ratePlan.create({
        data: {
          roomId: room.id,
          code: 'room_only',
          name: 'Room only',
          weekdayPriceInr: r.roomOnlyInr,
          weekendPriceInr: r.roomOnlyInr,
          cancellationPolicy: 'Non-refundable, pay now',
          isRefundable: false,
          sortOrder: 1,
        },
      }),
    ]);

    createdRooms.push({ room, breakfastPlan, roomOnlyPlan });
  }

  // 5. Demo Bookings (marked isDemo: true for quick testing)
  const todayIso = getKolkataDateString();
  const ci1 = addDaysIso(todayIso, 20);
  const co1 = addDaysIso(ci1, 2);
  const quote1 = calculateServerStayPrice({
    weekdayPriceInr: createdRooms[0].breakfastPlan.weekdayPriceInr,
    weekendPriceInr: createdRooms[0].breakfastPlan.weekendPriceInr,
    checkInIso: ci1,
    checkOutIso: co1,
    roomsCount: 1,
  });

  await prisma.booking.create({
    data: {
      bookingCode: 'HGB-DEMO-1001',
      userId: demoUser1.id,
      propertyId: property.id,
      roomId: createdRooms[0].room.id,
      ratePlanId: createdRooms[0].breakfastPlan.id,
      checkInDate: parseIsoDate(ci1),
      checkOutDate: parseIsoDate(co1),
      nights: quote1.nights,
      roomsCount: 1,
      adults: 2,
      children: 0,
      guestName: demoUser1.name,
      guestEmail: demoUser1.email,
      guestPhone: demoUser1.phone || '+91 98450 11223',
      nightlyRateInr: quote1.averageNightlyInr,
      taxablePaise: quote1.taxablePaise,
      gstRatePct: quote1.gstRatePct,
      cgstPaise: quote1.cgstPaise,
      sgstPaise: quote1.sgstPaise,
      gstPaise: quote1.gstPaise,
      roundOffPaise: quote1.roundOffPaise,
      totalInr: quote1.grandTotalInr,
      payNowPercent: 100,
      amountDueNowInr: quote1.grandTotalInr,
      status: 'PAYMENT_SUBMITTED',
      isDemo: true,
      internalNotes: 'Demo pending-review booking for admin testing',
      payments: {
        create: {
          amountInr: quote1.grandTotalInr,
          method: 'UPI',
          upiId: DEFAULT_PROPERTY_SETTINGS.upiId,
          utr: '434299881100DEMO',
          status: 'SUBMITTED',
        },
      },
    },
  });

  const ci2 = addDaysIso(todayIso, 25);
  const co2 = addDaysIso(ci2, 2);
  const quote2 = calculateServerStayPrice({
    weekdayPriceInr: createdRooms[1].breakfastPlan.weekdayPriceInr,
    weekendPriceInr: createdRooms[1].breakfastPlan.weekendPriceInr,
    checkInIso: ci2,
    checkOutIso: co2,
    roomsCount: 1,
  });

  await prisma.booking.create({
    data: {
      bookingCode: 'HGB-DEMO-1002',
      userId: demoUser2.id,
      propertyId: property.id,
      roomId: createdRooms[1].room.id,
      ratePlanId: createdRooms[1].breakfastPlan.id,
      checkInDate: parseIsoDate(ci2),
      checkOutDate: parseIsoDate(co2),
      nights: quote2.nights,
      roomsCount: 1,
      adults: 2,
      children: 0,
      guestName: demoUser2.name,
      guestEmail: demoUser2.email,
      guestPhone: demoUser2.phone || '+91 98450 22334',
      nightlyRateInr: quote2.averageNightlyInr,
      taxablePaise: quote2.taxablePaise,
      gstRatePct: quote2.gstRatePct,
      cgstPaise: quote2.cgstPaise,
      sgstPaise: quote2.sgstPaise,
      gstPaise: quote2.gstPaise,
      roundOffPaise: quote2.roundOffPaise,
      totalInr: quote2.grandTotalInr,
      payNowPercent: 100,
      amountDueNowInr: quote2.grandTotalInr,
      status: 'PENDING_PAYMENT',
      holdExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      isDemo: true,
      internalNotes: 'Demo unpaid hold booking',
    },
  });

  const ci3 = addDaysIso(todayIso, 30);
  const co3 = addDaysIso(ci3, 2);
  const quote3 = calculateServerStayPrice({
    weekdayPriceInr: createdRooms[3].roomOnlyPlan.weekdayPriceInr,
    weekendPriceInr: createdRooms[3].roomOnlyPlan.weekendPriceInr,
    checkInIso: ci3,
    checkOutIso: co3,
    roomsCount: 1,
  });

  await prisma.booking.create({
    data: {
      bookingCode: 'HGB-DEMO-1003',
      userId: demoUser3.id,
      propertyId: property.id,
      roomId: createdRooms[3].room.id,
      ratePlanId: createdRooms[3].roomOnlyPlan.id,
      checkInDate: parseIsoDate(ci3),
      checkOutDate: parseIsoDate(co3),
      nights: quote3.nights,
      roomsCount: 1,
      adults: 2,
      children: 0,
      guestName: demoUser3.name,
      guestEmail: demoUser3.email,
      guestPhone: demoUser3.phone || '+91 98450 33445',
      nightlyRateInr: quote3.averageNightlyInr,
      taxablePaise: quote3.taxablePaise,
      gstRatePct: quote3.gstRatePct,
      cgstPaise: quote3.cgstPaise,
      sgstPaise: quote3.sgstPaise,
      gstPaise: quote3.gstPaise,
      roundOffPaise: quote3.roundOffPaise,
      totalInr: quote3.grandTotalInr,
      payNowPercent: 100,
      amountDueNowInr: quote3.grandTotalInr,
      status: 'PAYMENT_REJECTED',
      isDemo: true,
      internalNotes: 'Demo rejected booking awaiting re-upload',
      payments: {
        create: {
          amountInr: quote3.grandTotalInr,
          method: 'UPI',
          upiId: DEFAULT_PROPERTY_SETTINGS.upiId,
          utr: 'INVALID-UTR-99',
          status: 'REJECTED',
          rejectReason: 'Sample demo rejection: screenshot UTR did not match statement.',
          reviewedById: adminUser.id,
          reviewedAt: new Date(),
        },
      },
    },
  });

  // 6. Sample Review explicitly flagged isSample: true
  await prisma.review.create({
    data: {
      propertyId: property.id,
      userId: demoUser1.id,
      overallScore: 9.0,
      cleanlinessScore: 9.2,
      staffScore: 9.4,
      amenitiesScore: 8.8,
      conditionScore: 9.1,
      travelerType: 'Couple',
      likedTags: ['cleanliness', 'free wi-fi', '24-hour front desk'],
      comment:
        'Sample review: Quiet garden view room in Virijapara, Mankulam with AC, free Wi-Fi, and easy access to Viripara Waterfall.',
      photos: ['/images/IMG_1504.JPG'],
      stayedLabel: 'Stayed 2 nights',
      isSample: true,
      isPublished: true,
      managerName: 'HIGH GUESTHOUSE Desk',
      managerResponse: 'Sample reply: Thank you for staying at HIGH GUESTHOUSE, Munnar!',
      managerRespondedAt: new Date(),
    },
  });

  // 7. Support Help Category & Articles
  const helpCat = await prisma.helpCategory.create({
    data: {
      slug: 'bookings',
      name: 'Bookings & Check-in',
      description: 'Managing stays, check-in hours, and UPI payments at HIGH GUESTHOUSE',
      icon: 'calendar',
      sortOrder: 1,
    },
  });

  await prisma.helpArticle.createMany({
    data: [
      {
        categoryId: helpCat.id,
        slug: 'upi-payment-verification',
        title: 'How UPI payment and UTR confirmation work',
        summary: 'Pay via UPI QR or deep link, upload your screenshot + UTR, and receive your GST invoice.',
        contentMarkdown:
          'After clicking Continue to payment, pay using the HIGH GUESTHOUSE UPI QR code or Google Pay / PhonePe / Paytm deep links, upload your screenshot (JPG/PNG/WebP up to 5 MB), and submit the UTR. Once verified by admin, your GST invoice and receipt PDFs become available immediately.',
        tags: ['upi', 'utr', 'payment'],
        isPopular: true,
      },
      {
        categoryId: helpCat.id,
        slug: 'check-in-check-out-timings',
        title: 'Check-in, check-out & airport transfers',
        summary: 'Check-in 12:00 PM – 11:00 PM; Check-out until 11:00 AM.',
        contentMarkdown:
          'Standard check-in is from 12:00 PM until 11:00 PM and check-out is until 11:00 AM. Call 9498497100 to arrange Cochin (COK) or Coimbatore (CJB) airport transfers (additional charges may apply).',
        tags: ['checkin', 'airport'],
        isPopular: true,
      },
    ],
  });

  console.info('Seed completed cleanly.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
