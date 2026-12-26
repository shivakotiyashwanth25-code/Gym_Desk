const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Plan = require('./models/Plan');

const SAMPLE_PLANS = [
  {
    planName: 'Monthly Plan',
    description: 'Flexible 30-day full gym access ideal for getting started or short-term training.',
    duration: 30,
    price: 1500,
    features: [
      'Full gym floor & strength equipment',
      'Cardio zone access',
      'Locker room & shower facilities',
      'Basic fitness orientation',
    ],
  },
  {
    planName: 'Quarterly Plan',
    description: 'Our most popular 90-day membership designed to build consistent training habits.',
    duration: 90,
    price: 4000,
    features: [
      'Full gym floor & strength equipment',
      'Cardio & functional training zone',
      'Locker room & shower facilities',
      'Monthly progress check-in',
      '10% savings vs monthly',
    ],
  },
  {
    planName: 'Yearly Plan',
    description: 'Complete 365-day all-access club membership with maximum value all year round.',
    duration: 365,
    price: 14000,
    features: [
      'Unlimited full-club gym access',
      'Strength, cardio & functional zones',
      'Dedicated locker access',
      'Priority front-desk support',
      'Best annual value (22% savings)',
    ],
  },
];

const seed = async () => {
  await connectDB();

  const adminName = process.env.ADMIN_NAME || 'GymDesk Admin';
  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminPhone = process.env.ADMIN_PHONE || '9876543210';

  if (!adminEmail || !adminPassword) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env');
    await mongoose.connection.close();
    process.exit(1);
  }

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (existingAdmin) {
    console.log(`Admin account already exists: ${adminEmail}`);
  } else {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      phone: adminPhone,
      role: 'admin',
      approvalStatus: 'approved',
    });
    console.log(`Admin account created successfully: ${adminEmail}`);
  }

  // Optional sample plans seed when run with --plans
  if (process.argv.includes('--plans')) {
    for (const planData of SAMPLE_PLANS) {
      const existingPlan = await Plan.findOne({ planName: planData.planName });
      if (existingPlan) {
        console.log(`Plan already exists: ${planData.planName}`);
      } else {
        await Plan.create(planData);
        console.log(`Sample plan created: ${planData.planName}`);
      }
    }
  }

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch(async (error) => {
  console.error('Seed error:', error.message);
  await mongoose.connection.close();
  process.exit(1);
});
