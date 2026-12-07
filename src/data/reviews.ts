// Sample review generator using ONLY local /public/images/ assets until live verified guest reviews accumulate.
import { addDays, ratingLabel, today } from '../utils/dateAndPrice';

export type TravelerType = 'Couple' | 'Family' | 'Solo' | 'Friends' | 'Business';

export interface SampleReview {
  id: string;
  propertySlug: string;
  score: number;
  scoreLabel: string;
  reviewerName: string;
  travelerType: TravelerType;
  dateIso: string;
  stayedLabel: string;
  likedTags: string[];
  text: string;
  photos: string[];
  isVerified: boolean;
  isSample: boolean;
  managerResponse?: {
    managerName: string;
    dateIso: string;
    text: string;
  };
}

const TEMPLATES: Array<{
  score: number;
  travelerType: TravelerType;
  likedTags: string[];
  text: string;
}> = [
  {
    score: 10,
    travelerType: 'Couple',
    likedTags: ['cleanliness', 'breakfast included', '24-hour front desk'],
    text: 'Sample review: Peaceful farm stay atmosphere in Virijapara, Mankulam. Air conditioning worked well, free Wi-Fi was steady, and the breakfast plan was freshly cooked.',
  },
  {
    score: 9,
    travelerType: 'Family',
    likedTags: ['location', 'on-site parking', 'cleanliness'],
    text: 'Sample review: Easy drive from Viripara Waterfall (around 8 km) with spacious on-site parking and helpful 24-hour front desk assistance.',
  },
  {
    score: 9,
    travelerType: 'Solo',
    likedTags: ['staff & service', 'free wi-fi', 'value'],
    text: 'Sample review: Clean 1-bedroom studio with shower, AC, and peaceful views in Mankulam. Front desk coordinated airport cab options smoothly.',
  },
  {
    score: 10,
    travelerType: 'Couple',
    likedTags: ['mountain view', 'cleanliness', 'restaurants'],
    text: 'Sample review: Stayed in the Superior Mountain View room—spotless bath with hot shower and convenient on-site dining.',
  },
  {
    score: 8,
    travelerType: 'Business',
    likedTags: ['location', 'free wi-fi'],
    text: 'Sample review: Reliable Wi-Fi, calm setting in Bison Valley, Mankulam, and clear GST billing.',
  },
  {
    score: 9,
    travelerType: 'Friends',
    likedTags: ['nightclub', 'location', 'parking'],
    text: 'Sample review: Great stop for exploring Valara and Cheeyappara Waterfalls; enjoyed the evening lounge and easy check-in.',
  },
];

const NAMES = [
  'Aarav Menon', 'Priya Nair', 'Vikram Iyer', 'Sneha Kulkarni', 'Rohan Deshmukh',
  'Ananya Sharma', 'Karthik Subramanian', 'Meera Krishnan', 'Siddharth Rao', 'Divya Pillai',
  'Nikhil Verma', 'Kavya Reddy', 'Aditya Joshi', 'Shreya Chatterjee', 'Pranav Nambiar',
  'Nandini Hegde', 'Varun Kapoor', 'Pooja Malhotra', 'Deepak Thomas', 'Lakshmi Warrier',
  'Harishankar Babu', 'Ritu Agarwal',
];

const SAMPLE_REVIEW_PHOTOS = [
  '/images/IMG_1504.JPG',
  '/images/IMG_1008.jpg',
  '/images/IMG_1276.JPG',
  '/images/IMG_1324.JPG',
  '/images/IMG_1466.JPG',
];

const MANAGER_REPLIES = [
  'Thank you for staying at HIGH GUESTHOUSE in Mankulam, Munnar! Warm regards from Trivora Bookings Desk.',
  'We appreciate your feedback and look forward to hosting you again at HIGH GUESTHOUSE.',
  'Delighted you enjoyed our Virijapara views and dining! Safe travels from all of us at HighLand By Trivora.',
];

function buildScoreArray66(): number[] {
  const scores: number[] = [];
  for (let i = 0; i < 66; i += 1) {
    if (i % 3 === 0) scores.push(10);
    else if (i % 3 === 1) scores.push(9);
    else scores.push(8);
  }
  return scores;
}

export function getReviewsForProperty(
  propertySlug: string,
  targetCount: number,
  targetAverage: number,
  managerName = 'HIGH GUESTHOUSE Desk',
  referenceDate?: Date
): SampleReview[] {
  const baseToday = today(referenceDate);
  const count = Math.max(1, targetCount);
  const scores66 = buildScoreArray66();

  const reviews: SampleReview[] = [];
  for (let i = 0; i < count; i += 1) {
    const tpl = TEMPLATES[i % TEMPLATES.length];
    const daysAgo = Math.min(118, Math.floor((i * 115) / count) + 2);
    const dateIso = addDays(baseToday, -daysAgo);
    const monthYear = new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${dateIso}T00:00:00Z`));

    const score =
      count === 66
        ? scores66[i]
        : Math.min(10, Math.max(7, Math.round((targetAverage + (i % 2 === 0 ? 0.2 : -0.2)) * 10) / 10));

    const nights = (i % 4) + 1;
    const hasPhoto = count >= 10 ? i < 10 : i === 0;
    const hasReply = i < 5 && (count >= 5 || i === 0);

    reviews.push({
      id: `${propertySlug}-rev-${i + 1}`,
      propertySlug,
      score,
      scoreLabel: ratingLabel(score),
      reviewerName: NAMES[i % NAMES.length],
      travelerType: tpl.travelerType,
      dateIso,
      stayedLabel: `Stayed ${nights} ${nights === 1 ? 'night' : 'nights'} in ${monthYear}`,
      likedTags: tpl.likedTags,
      text: tpl.text,
      photos: hasPhoto ? [SAMPLE_REVIEW_PHOTOS[i % SAMPLE_REVIEW_PHOTOS.length]] : [],
      isVerified: true,
      isSample: true,
      ...(hasReply
        ? {
            managerResponse: {
              managerName,
              dateIso: addDays(dateIso, 1),
              text: MANAGER_REPLIES[i % MANAGER_REPLIES.length],
            },
          }
        : {}),
    });
  }

  return reviews;
}
