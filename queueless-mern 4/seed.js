// Adds made-up past visits so the wait time model can be demonstrated
const mongoose = require('mongoose'), { Token } = require('./models');
(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/queueless');
  await Token.deleteMany({ day: 'sample' });
  await Token.insertMany(Array.from({ length: 240 }, (_, i) => {
    const count = (process.env.DOCTORS || 'Dr. Rao,Dr. Khan,Dr. Sharma,Dr. Reddy,Dr. Iyer').split(',').length;
    const doctor = i % count, t = new Date();
    t.setDate(t.getDate() - 1 - (i % 28));
    t.setHours(9 + (i * 7) % 8, 0, 0, 0);
    const m = (doctor % 2 ? 6 : 10) + (t.getHours() > 13 ? 2 : 0) + Math.random() * 3 - 1.5;
    return { day: 'sample', status: 'done', doctor, secret: 'sample-' + i,
      called_at: t.getTime(), done_at: Math.round(t.getTime() + m * 60000) };
  }));
  console.log('Added 240 SAMPLE visits (not real patient data).');
  await mongoose.disconnect();
})();
